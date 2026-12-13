import { openAssessment } from './assessment.js';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, openSync, closeSync, chmodSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { homedir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { createBM25Index, tokenize } from './vendor/bm25.js';
import { evaluateMemoryQuality, textSimilarity } from './vendor/quality-filter.js';
import { scanSensitive } from './vendor/sensitive-scan.js';

const STAMP=0x464f4c31, PAGE=16, WRITABLE=['fact','decision','preference','constraint','rule','pitfall','profile'];
const PROFILE=new Set(['preference','profile','constraint','rule']);
export const GLOBAL_RULE_KINDS=Object.freeze(['rule','preference','constraint','pattern']);
const isGlobalRule=r=>r.scope==='*'&&GLOBAL_RULE_KINDS.includes(r.kind);
const globalRuleKindsSql=GLOBAL_RULE_KINDS.map(()=>'?').join(',');
const norm=s=>s.normalize('NFC').trim().replace(/\s+/gu,' ');
const topic=s=>norm(s).toLowerCase();
const now=()=>new Date().toISOString();
const fail=m=>{throw Error(m)};
const text=(x,n,name)=>typeof x==='string'&&x.trim()&&x.length<=n?x.trim():fail(`无效的 ${name}（最多 ${n} 字符）`);
const simpleStop=new Set('怎么 如何 我们 请问 一个 这个 可以 使用 需要 问题 进行 这些 帮我 请帮 帮忙 的是 然后 关于 谢谢 继续 好的 项目 什么 the how do we is it in my of need to for can you please and this that with use'.split(' '));
export function terms(q){return [...new Set(tokenize(q).filter(t=>t.length>=2&&!simpleStop.has(t)))].slice(0,48)}
export const defaultPath=()=>join(homedir(),'.dsh','folio','memory.db');

export function openStore(path=defaultPath(),{clock=Date.now}={}){
  if(path!==':memory:'){
    if(!isAbsolute(path)) fail('数据库需要绝对路径');
    mkdirSync(dirname(path),{recursive:true,mode:0o700});
    if(!existsSync(path)){try{closeSync(openSync(path,'wx',0o600))}catch(e){if(e.code!=='EEXIST')throw e}}
  }
  const db=new DatabaseSync(path); const prep=q=>db.prepare(q);
  try {
    const app=prep('PRAGMA application_id').get().application_id;
    if(app!==STAMP && (app!==0 || prep('SELECT count(*) n FROM sqlite_master').get().n))fail('拒绝打开非 Folio 数据库');
    if(prep('PRAGMA user_version').get().user_version>1)fail('需要更新版本的 Folio');
    if(path!==':memory:'&&(statSync(path).mode&0o077))chmodSync(path,0o600);
    db.exec(`PRAGMA busy_timeout=1500; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; BEGIN IMMEDIATE;
    PRAGMA application_id=${STAMP}; PRAGMA user_version=1;
    CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY NOT NULL, scope TEXT NOT NULL, kind TEXT NOT NULL,title TEXT NOT NULL,body TEXT NOT NULL,state TEXT NOT NULL CHECK(state IN ('active','review','hidden','archived')),source TEXT NOT NULL,rev INTEGER NOT NULL CHECK(rev>=1),updated TEXT NOT NULL,priority INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS visible ON notes(scope,state,kind,updated);
    CREATE TABLE IF NOT EXISTS changes(seq INTEGER PRIMARY KEY, id TEXT NOT NULL, rev INTEGER NOT NULL, reason TEXT NOT NULL, previous TEXT NOT NULL, time TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS pending(id TEXT PRIMARY KEY REFERENCES notes(id));
    CREATE TABLE IF NOT EXISTS curator_grant(cwd TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS curator_target(cwd TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS semantic_settings(id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL, url TEXT NOT NULL, rev INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS generation(value INTEGER NOT NULL); INSERT INTO generation SELECT 0 WHERE NOT EXISTS(SELECT 1 FROM generation);
    CREATE TRIGGER IF NOT EXISTS folio_new AFTER INSERT ON notes BEGIN UPDATE generation SET value=value+1; INSERT OR IGNORE INTO pending VALUES(NEW.id); END;
    CREATE TRIGGER IF NOT EXISTS folio_edit AFTER UPDATE ON notes BEGIN UPDATE generation SET value=value+1; INSERT OR IGNORE INTO pending VALUES(NEW.id); END;
    CREATE TABLE IF NOT EXISTS sightings(id TEXT NOT NULL REFERENCES notes(id), session TEXT NOT NULL, message TEXT NOT NULL, PRIMARY KEY(id,session));
    COMMIT;`);
  } catch(e){db.close();throw e}
  let quality;try{quality=openAssessment(db,clock)}catch(e){db.close();throw e}
  const {assess}=quality;
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}};
  const byId=id=>prep('SELECT * FROM notes WHERE id=?').get(id);
  function put(row,reason,previous){
    if(previous){
      prep('INSERT INTO changes(id,rev,reason,previous,time) VALUES (?,?,?,?,?)').run(row.id,previous.rev,reason,JSON.stringify(previous),now());
      row={...row,rev:previous.rev+1,updated:now()};
      prep('UPDATE notes SET scope=?,kind=?,title=?,body=?,state=?,source=?,rev=?,updated=?,priority=? WHERE id=?').run(row.scope,row.kind,row.title,row.body,row.state,row.source,row.rev,row.updated,row.priority,row.id);
    }else{
      prep('INSERT INTO notes(id,scope,kind,title,body,state,source,rev,updated,priority) VALUES (?,?,?,?,?,?,?,?,?,?)').run(row.id,row.scope,row.kind,row.title,row.body,row.state,row.source,row.rev,row.updated,row.priority);
    }
    quality.recordQuality(row);return row;
  }
  function steward(a){return a.origin===a.cwd&&!!prep('SELECT 1 FROM curator_grant WHERE cwd=?').get(a.cwd)}
  function eligible(a,row,unassigned=false){return row&&row.state!=='hidden'&&(row.scope==='*'||row.scope===a.cwd||(unassigned&&(a.human||steward(a))&&row.scope===':unassigned'))}
  function validateActor(a){if(!a||!isAbsolute(a.cwd||'')||!a.session)fail('缺少会话或项目上下文')}
  function scopeOf(a,scope){if(scope==='global')return '*';if(scope==='project'||scope==null)return a.cwd;if(scope==='unassigned'&&(a.human||steward(a)))return ':unassigned';fail('未知或不可访问的范围')}
  function peers(row){return prep("SELECT * FROM notes WHERE scope=? AND id!=? AND state='active'").all(row.scope,row.id)}
  function problems(row,others,near=true){
    const exact=others.find(x=>norm(x.body)===norm(row.body));
    const clash=others.filter(x=>topic(x.title)===topic(row.title)&&norm(x.body)!==norm(row.body));
    const similar=near&&!exact&&!clash.length&&others.find(x=>row.body.length>=24&&Math.min(x.body.length,row.body.length)/Math.max(x.body.length,row.body.length)>.85&&textSimilarity(row.body,x.body)>.93);
    return {exact,clash,similar};
  }
  function prepareFields(arg,old){
    const title=text(arg.title??old?.title,220,'标题'),body=text(arg.body??old?.body,Math.max(8192,old?.body.length||0),'正文');
    const kind=arg.kind??old?.kind??'fact'; if(kind!==old?.kind&&!WRITABLE.includes(kind))fail('未知记忆类型');
    const risk=scanSensitive(`${title}\n${body}`); if(risk)fail(`内容可能包含敏感信息：${risk.label}`);
    if(evaluateMemoryQuality({type:kind,title,content:body},{minContentLength:5}).tags.some(t=>t==='short_content'||t==='repetitive'))fail('正文过短或高度重复，请写成一条独立事实');
    return {title,body,kind};
  }
  function save(a,arg,observer){
    const f=prepareFields(arg); const scope=scopeOf(a,arg.scope); if(scope===':unassigned')fail('新记忆需要明确范围');
    const row={...f,id:randomUUID(),scope,source:observer?`quote:${a.session}/${observer}`:`${a.human?'operator':'agent'}:${a.session}`,state:observer?'review':'active',rev:1,updated:now(),priority:3};
    const others=prep("SELECT * FROM notes WHERE scope=? AND state IN ('active','review')").all(scope);
    const {exact,clash,similar}=problems(row,others);
    if(exact)return {item:exact,outcome:'existing'};
    if(observer && prep("SELECT 1 FROM notes WHERE scope=? AND state IN ('hidden','archived') AND body=?").get(scope,row.body))return {outcome:'suppressed'};
    if(clash.length||similar)row.state='review';
    // An incompatible version never silently replaces a fact. Explicit tool writes freeze both;
    // a weak automatic observation only raises a candidate, not a veto over confirmed memory.
    if(!observer)for(const x of clash)if(x.state==='active')put({...x,state:'review'},'conflict',x);
    return {item:put(row,'save'),outcome:row.state};
  }
  const cache=new Map();let cachedGen=-1;
  function corpus(a,arg){
    const state=arg.state??'active';if(!['active','review','archived'].includes(state))fail('无效状态');
    const scopes=arg.scope?[scopeOf(a,arg.scope)]:[a.cwd,'*']; const gen=prep('SELECT value FROM generation').get().value;
    if(gen!==cachedGen){cache.clear();cachedGen=gen}const key=JSON.stringify([scopes,state,arg.kind||'']);if(cache.has(key))return cache.get(key);
    const rows=prep(`SELECT * FROM notes WHERE scope IN (${scopes.map(()=>'?').join(',')}) AND state=? ${arg.kind?' AND kind=?':''} ORDER BY updated DESC,id ASC`).all(...scopes,state,...(arg.kind?[arg.kind]:[]));
    const data={rows}; if(cache.size>=6)cache.delete(cache.keys().next().value);cache.set(key,data);return data;
  }
  function ranked(a,arg){
    const q=text(arg.q,2048,'查询'),tokens=terms(q);if(!tokens.length)return [];
    const data=corpus(a,arg);
    data.index??=createBM25Index(data.rows.map(n=>({...n,content:n.body})));
    const raw=data.index.search(tokens.join(' '),{limit:data.rows.length});
    const scored=raw.map(({score,content,...n})=>{
      const title=n.title.toLowerCase(),hay=`${title}\n${content.toLowerCase()}`;
      const hits=tokens.filter(t=>hay.includes(t)), strong=hits.some(t=>title.includes(t)&&(t.length>=3||/\p{Script=Han}/u.test(t)));
      const coverage=hits.length/tokens.length;
      return {...n,match:{hits:hits.length,coverage,strong},rank:score+.38*coverage+(strong?.22:0)+(n.scope===a.cwd?.04:0)};
    });return scored.sort((x,y)=>y.rank-x.rank||x.id.localeCompare(y.id));
  }
  function read(a,arg){
    if(arg.action==='reviewDue'){
      const offset=Number.isSafeInteger(arg.offset)&&arg.offset>=0?arg.offset:0;
      const all=corpus(a,{scope:arg.scope}).rows.filter(n=>!arg.globalRules||isGlobalRule(n)).map(n=>({id:n.id,rev:n.rev,scope:n.scope,title:n.title,assessment:assess(n)})).filter(n=>n.assessment.freshness!=='current');
      all.sort((a,b)=>a.assessment.weight-b.assessment.weight||a.id.localeCompare(b.id));return {total:all.length,items:all.slice(offset,offset+8)};
    }
    if(arg.action==='inbox'){
      const canFile=steward(a),scopes=canFile?[a.cwd,'*',':unassigned']:[a.cwd,'*'];
      const rows=prep(`SELECT * FROM notes WHERE state='review' AND scope IN (${scopes.map(()=>'?').join(',')}) ORDER BY priority DESC,updated DESC,id`).all(...scopes);
      const start=Number.isSafeInteger(arg.offset)&&arg.offset>0?arg.offset:0;
      return {total:rows.length,items:rows.slice(start,start+6).map(n=>({id:n.id,rev:n.rev,kind:n.kind,title:n.title,scope:n.scope,excerpt:n.body.slice(0,100)})),...(canFile?{filingTargets:prep('SELECT cwd FROM curator_target ORDER BY cwd').all().map(r=>r.cwd)}:{})};
    }
    if(arg.action==='get'){
      const r=byId(text(arg.id,180,'ID'));if(!eligible(a,r,arg.scope==='unassigned'))fail('没有可见的这条记忆');
      const offset=Number.isSafeInteger(arg.offset)&&arg.offset>=0?arg.offset:0;
      return {item:{...r,body:r.body.slice(offset,offset+12000)},bodyLength:r.body.length,assessment:assess(r,true)};
    }
    const offset=Number.isSafeInteger(arg.offset)&&arg.offset>=0?arg.offset:0;
    let rows=arg.action==='search'?ranked(a,arg):corpus(a,arg).rows;
    if(arg.action==='profile')rows=rows.filter(r=>PROFILE.has(r.kind));
    return {items:rows.slice(offset,offset+PAGE).map(n=>({...n,body:n.body.slice(0,150),truncated:n.body.length>150})),total:rows.length};
  }
  function mutate(a,arg){
    if(arg.action==='save')return save(a,arg);
    const old=byId(text(arg.id,180,'ID'));
    if(arg.action==='undoAssign'){
      if(!steward(a)||!old||old.state==='hidden'||old.rev!==arg.rev)fail('不可撤销或版本已变化');
      const ch=prep('SELECT previous,reason FROM changes WHERE id=? AND rev=? ORDER BY seq DESC LIMIT 1').get(old.id,old.rev-1);
      if(!ch?.reason.startsWith('file:'))fail('只能撤销最近一笔模型归类');
      const prior=JSON.parse(ch.previous);if(prior.scope!==':unassigned'||prior.state!=='review')fail('不属于迁移队列');
      return {item:put(prior,`undo-file:${a.session}`,old)};
    }
    if(!eligible(a,old,arg.action==='assign'||arg.scope==='unassigned'))fail('没有可见的这条记忆');
    if(old.rev!==arg.rev)fail('版本已变化，请重新打开条目');
    if(arg.action==='verify')return quality.record(a,arg,old,put);
    let row={...old},audit=arg.action;
    if(arg.action==='assign'){
      if(old.scope!==':unassigned'||(!a.human&&!steward(a)))fail('不是本会话可归类的条目');
      if(!a.human){if(old.state!=='review')fail('仅归类待审条目');const why=text(arg.reason,240,'证据或理由');if(why.length<6||scanSensitive(why))fail('请给出不含敏感信息的依据');audit=`file:${a.session}:${why}`}
      if(arg.target){if(!steward(a)||arg.scope==='global'||!prep('SELECT 1 FROM curator_target WHERE cwd=?').get(arg.target))fail('不允许这个归类目标');row.scope=arg.target}
      else {if(!['global','project'].includes(arg.scope))fail('需要目标范围');row.scope=scopeOf(a,arg.scope)}
      if(old.state==='review')row.state='active';
    }else if(arg.action==='archive')row.state='archived';
    else if(arg.action==='restore'){
      if(old.scope===':unassigned'){if(old.state!=='archived')fail('只能将已归档的未归类条目放回待审');row.state='review'}
      else if(old.state==='archived'&&/^(global-rule-exact|identical):/.test(prep('SELECT reason FROM changes WHERE id=? AND rev=? ORDER BY seq DESC LIMIT 1').get(old.id,old.rev-1)?.reason))row.state='review';
      else row.state='active';
    }
    else if(arg.action==='update'){row={...row,...prepareFields(arg,old)};}
    else fail('未知写操作');
    if(row.state==='active'){
      const {clash,exact}=problems(row,peers(row),false);if(exact||clash.length)fail('已有同题或相同有效记忆，请先核对并归档多余版本');
    }
    return {item:put(row,audit,old)};
  }
  // A separate pass handles the existing global corpus, including imports no longer queued.
  // Byte-identical title, body and kind only. Never fuzzy-match instructions or resolve disputes.
  function exactPass(scope='*'){
    const global=scope==='*';
    const report={reviewed:0,duplicates:0,conflicts:0,profiles:0};
    const groups=prep(`SELECT kind,title,body FROM notes WHERE scope=? AND state='active' ${global?`AND kind IN (${globalRuleKindsSql})`:''} GROUP BY kind,title,body HAVING count(*)>1 ORDER BY kind,title,body`).all(scope,...(global?GLOBAL_RULE_KINDS:[]));
    for(const g of groups){
      if(report.duplicates>=16)break;
      if(scanSensitive(g.title+'\n'+g.body))continue;
      const copies=prep("SELECT * FROM notes WHERE scope=? AND state='active' AND kind=? AND title=? AND body=? ORDER BY priority DESC,updated ASC,id").all(scope,g.kind,g.title,g.body).map(row=>({row,check:assess(row,true)}));
      report.reviewed+=copies.length;
      if(copies.some(x=>!x.check.eligible))continue;
      // Prefer verified evidence and keep other independently verified copies for audit.
      const keeper=copies.find(x=>x.check.verdict==='confirmed')??copies[0];
      for(const x of copies){
        if(report.duplicates>=16)break;
        if(x===keeper||x.check.verdict!=='unchecked')continue;
        put({...x.row,state:'archived'},`${global?'global-rule-exact':'identical'}:${keeper.row.id}`,x.row);report.duplicates++;
      }
    }
    return report;
  }
  function dreamGlobalRules(){return tx(()=>exactPass())}
  function localReview(a,scope,undo){
    validateActor(a);if(!a.human)fail('仅供所有者操作');
    const key=scopeOf(a,scope),global=key==='*';
    const archived=()=>prep(`SELECT n.id,n.rev,n.title,n.kind,c.time FROM notes n JOIN changes c ON n.id=c.id AND n.rev=c.rev+1 WHERE n.scope=? AND n.state='archived' AND c.reason LIKE ? ORDER BY c.seq DESC LIMIT 16`).all(key,global?'global-rule-exact:%':'identical:%');
    if(undo)tx(()=>{
      if(!archived().some(r=>r.id===undo.id&&r.rev===undo.rev))fail('版本已变化，请刷新');
      mutate(a,{action:'restore',id:undo.id,rev:undo.rev});
    });
    const topics=new Map(),due=[],conflicts=[];
    for(const n of prep("SELECT * FROM notes WHERE scope=? AND state IN ('active','review') ORDER BY updated DESC,id").iterate(key)){
      if((global&&!isGlobalRule(n))||scanSensitive(n.title+'\n'+n.body))continue;
      const item={id:n.id,rev:n.rev,title:n.title};
      if(n.state==='active'&&assess(n).freshness!=='current')due.push(item);
      const k=topic(n.title);if(!k)continue;
      const prior=topics.get(k);
      if(!prior)topics.set(k,{item,body:n.body});
      else if(prior.body!==n.body)conflicts.push([prior.item,item]);
    }
    return {due:due.slice(0,8),dueTotal:due.length,conflicts:conflicts.slice(0,8),conflictTotal:conflicts.length,archived:archived()};
  }
  function dream(a,scope){return tx(()=>{
    validateActor(a);
    const report=exactPass(a.cwd);
    const work=prep('SELECT n.* FROM notes n JOIN pending USING(id) WHERE scope IN (?,?) ORDER BY pending.rowid LIMIT 32').all(a.cwd,scope==='project'?a.cwd:'*');
    report.reviewed+=work.length;
    for(const seed of work){const r=byId(seed.id);
      if(r.state==='active'&&!isGlobalRule(r)){
        const {exact,clash,similar}=problems(r,peers(r).filter(x=>!isGlobalRule(x)));
        if(exact){
          // Never archive on punctuation/case folding or override an independent check.
          if(r.scope==='*'&&r.kind===exact.kind&&r.title===exact.title&&r.body===exact.body&&!scanSensitive(r.title+'\n'+r.body)&&assess(r,true).eligible&&assess(r,true).verdict==='unchecked'&&assess(exact,true).eligible){put({...r,state:'archived'},`identical:${exact.id}`,r);report.duplicates++}
        }
        else if(clash.length){for(const x of [r,...clash])put({...x,state:'review'},'dream-conflict',x);report.conflicts+=clash.length}
        else if(similar){put({...r,state:'review'},`near:${similar.id}`,r);report.conflicts++}
      }else if(r.state==='review'&&r.source.startsWith('quote:')&&prep('SELECT count(*) n FROM sightings WHERE id=?').get(r.id).n>=2){
        const {exact,clash,similar}=problems(r,peers(r));if(!exact&&!clash.length&&!similar){put({...r,state:'active'},'two independent sessions',r);report.profiles++}
      }
      prep('DELETE FROM pending WHERE id=?').run(r.id);
    }return report;
  })}
  function observe(a,title,body,message,scope='project'){
    validateActor(a);return tx(()=>{const result=save(a,{kind:'preference',title,body,scope},message);
      const n=result.item;if(n&&n.source.startsWith('quote:')){const res=prep('INSERT OR IGNORE INTO sightings VALUES(?,?,?)').run(n.id,a.session,message);if(res.changes)prep('INSERT OR IGNORE INTO pending VALUES(?)').run(n.id)}return result});
  }
  function run(a,arg){validateActor(a);if(!arg||typeof arg!=='object')fail('缺少请求');if(['get','list','search','profile','inbox','reviewDue'].includes(arg.action))return read(a,arg);if(arg.action==='dream')return arg.scope==='global'?dreamGlobalRules():dream(a,arg.scope);return tx(()=>mutate(a,arg))}
  function semanticSettings(){const row=prep('SELECT enabled,url FROM semantic_settings WHERE id=1').get();return {enabled:row?.enabled===1,url:row?.url||''}}
  function setSemanticSettings(input){
    if(!input || typeof input.enabled!=='boolean' || typeof input.url!=='string' || input.url.length>2048)fail('无效的语义服务设置');
    const url=input.url.trim();
    if(url){let parsed;try{parsed=new URL(url)}catch{fail('地址必须是完整的 HTTP 或 HTTPS 地址')}
      if(!['http:','https:'].includes(parsed.protocol)||parsed.username||parsed.password||parsed.pathname!=='/'||parsed.search||parsed.hash)fail('地址仅支持 HTTP(S) 源地址，不允许凭据、路径或参数');}
    if(input.enabled&&!url)fail('启用前请填写可信服务地址');
    return tx(()=>{prep('INSERT INTO semantic_settings VALUES(1,?,?,1) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled,url=excluded.url,rev=semantic_settings.rev+1').run(input.enabled?1:0,url);db.exec('UPDATE generation SET value=value+1');return semanticSettings()});
  }
  return {db,run,ranked,observe,dream,localReview,assess,semanticSettings,setSemanticSettings,timeKey:quality.timeKey,close:()=>db.close()};
}
