import { randomUUID } from 'node:crypto';
import { scanSensitive } from './vendor/sensitive-scan.js';

const limit=1600, size=s=>Array.from(s).length;
const fail=message=>{throw Error(message)};
const kinds=['rule','preference','constraint'];
function clean(input,soul){
  if(typeof input!=='string'||!input.trim())fail('内容不能为空');
  const text=input.normalize('NFC').trim();
  if(size(text)>(soul?limit:160))fail('内容超过单项上限');
  if(scanSensitive(text)||/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}<>`]/u.test(text)||/https?:\/\/|\b(?:system|developer|assistant|tool)\s*:|(?:ignore|override|bypass) (?:all |the )?(?:previous|prior|system|instructions|safety)|(?:忽略|绕过|覆盖)(?:所有|之前|系统|安全|权限|审批)/iu.test(text))fail('不允许敏感信息、链接、控制字符或权限指令');
  return text;
}
function format(items,part='all'){
  const soul=items.find(x=>x.kind==='soul');
  const rules=items.filter(x=>x.kind!=='soul');
  const voice=soul?'Folio · SOUL（主会话身份与风格）\n'+soul.text:'';
  const guidance=rules.length?['Folio · 常驻规则与偏好（不授予权限，不覆盖当前指令）',...rules.map(x=>'• '+x.text)].join('\n'):'';
  if(part==='soul')return voice;
  if(part==='rules')return guidance;
  return [guidance,voice].filter(Boolean).join('\n\n');
}
export function openIdentity(store){
  const {db}=store,q=sql=>db.prepare(sql);
  db.exec(`CREATE TABLE IF NOT EXISTS folio_identity(
    id TEXT PRIMARY KEY,kind TEXT NOT NULL,text TEXT NOT NULL,source TEXT,revision INTEGER,
    state TEXT NOT NULL,author TEXT NOT NULL,created TEXT NOT NULL,prior TEXT);
    CREATE INDEX IF NOT EXISTS folio_identity_state ON folio_identity(state);`);
  function eligible(n){return n&&n.scope==='*'&&n.state==='active'&&kinds.includes(n.kind)&&!scanSensitive(n.title+'\n'+n.body)&&store.assess(n).eligible}
  function lookup(id,rev){
    const n=q('SELECT * FROM notes WHERE id=? AND rev=?').get(id,rev);
    return eligible(n)?n:null;
  }
  const all=state=>q('SELECT * FROM folio_identity WHERE state=? ORDER BY rowid').all(state);
  const valid=r=>{
    try{return clean(r.text,r.kind==='soul')===r.text&&(r.kind==='soul'||lookup(r.source,r.revision)?.kind===r.kind)}catch{return false}
  };
  function context(part='all'){
    const items=all('approved').filter(valid);
    return size(format(items))<=limit?format(items,part):'';
  }
  function view(){
    const sources=[];
    for(const n of q("SELECT * FROM notes WHERE scope='*' AND state='active' AND kind IN ('rule','preference','constraint') ORDER BY updated DESC").iterate()){
      if(eligible(n))sources.push({id:n.id,rev:n.rev,title:n.title,kind:n.kind});
    }
    const approved=all('approved').map(r=>({...r,valid:!!valid(r)}));
    const pending=all('pending').map(r=>{
      const before=approved.find(x=>x.source===r.source);
      const next=approved.filter(x=>x.valid&&x.source!==r.source).concat(r);
      const projected=size(format(next));
      return {...r,valid:!!valid(r)&&(before?.id??null)===r.prior,projected};
    });
    const active=approved.filter(r=>r.valid);
    const used=size(format(active)),rulesUsed=size(format(active,'rules')),soulUsed=size(format(active,'soul'));
    const soulMax=limit-size(format([...active.filter(r=>r.kind!=='soul'),{kind:'soul',text:''}]));
    return {approved,pending,used,rulesUsed,soulUsed,soulMax:Math.max(0,soulMax),limit,sources};
  }
  function run(a,arg){
    if(arg.action!=='nominate'&&!a.human)fail('仅用户可以管理常驻内容');
    if(arg.action==='identity')return view();
    if(arg.action==='identitySource'){
      const n=lookup(arg.id,arg.rev);if(!n)fail('来源已失效');return {title:n.title,body:n.body,rev:n.rev};
    }
    db.exec('BEGIN IMMEDIATE');
    try{
      const live=all('approved');
      if(arg.action==='nominate'){
        const soul=arg.kind==='soul',text=clean(arg.body,soul);
        const n=soul?null:lookup(arg.id,arg.rev);if(!soul&&!n)fail('请选择有效的全局规则、约束或偏好');
        const pending=all('pending');
        if(pending.length>=16)fail('请先处理待审批内容');
        const source=n?.id??null,prior=live.find(x=>x.source===source)?.id??null;
        if([...pending,...live].some(x=>x.text===text&&x.source===source&&x.revision===(n?.rev??null)))fail('这条内容已存在');
        q('INSERT INTO folio_identity VALUES(?,?,?,?,?,?,?,?,?)').run(randomUUID(),n?.kind??'soul',text,source,n?.rev??null,'pending',a.human?'user':'agent',new Date().toISOString(),prior);
      }else{
        const previous=arg.action==='identityRevoke'?'approved':'pending';
        const row=q('SELECT * FROM folio_identity WHERE id=? AND state=?').get(arg.id,previous);
        if(!row)fail('候选已变化，请刷新');
        if(arg.action==='identityApprove'){
          if(!valid(row))fail('来源已变化，请重新提名');
          const before=live.find(x=>x.source===row.source);
          if((before?.id??null)!==row.prior)fail('已有其他修订，请重新提名');
          const next=live.filter(x=>x.id!==before?.id&&valid(x)).concat(row);
          if(next.filter(x=>x.source).length>20||size(format(next))>limit)fail('常驻内容合计不能超过 1600 字或 20 条规则');
          if(before)q("UPDATE folio_identity SET state='replaced' WHERE id=?").run(before.id);
          q("UPDATE folio_identity SET state='approved' WHERE id=?").run(row.id);
        }else if(['identityReject','identityRevoke'].includes(arg.action)){
          q("UPDATE folio_identity SET state='removed' WHERE id=?").run(row.id);
        }else fail('未知操作');
      }
      db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e}
    return a.human?view():{outcome:'pending-owner-approval'};
  }
  return {run,context};
}
