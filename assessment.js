// Freshness and evidence are separate from query relevance. None of the read paths mutate memory.
import { createHash } from 'node:crypto';
import { evaluateMemoryQuality } from './vendor/quality-filter.js';
import { scanSensitive } from './vendor/sensitive-scan.js';
const DAY=86400000, halfLife={snapshot:7,operational:90,durable:null};
const signature=r=>createHash('sha256').update(JSON.stringify([r.scope,r.kind,r.title,r.body])).digest('hex');
const day=ms=>Math.floor(ms/DAY);
function infer(r){
 const txt=r.title+'\n'+r.body;
 if(['preference','constraint','rule','decision'].includes(r.kind))return 'durable';
 if(/历史快照|历史基线|不代表此刻|归档基线|结项记录|historical (?:snapshot|baseline)/iu.test(txt))return 'durable';
 if(/(?:当前|目前|此刻|今日|今天|刚刚|现在).{0,16}(?:在线|离线|运行中|可用|不可用|价格|库存|报价|负载|延迟|版本)|(?:当前|实时)(?:状态|可用性|库存|负载)|(?:今日|当日)(?:价格|报价)|\b(?:currently (?:online|offline|running|available)|in stock today|current (?:price|stock|load|version|status))\b/iu.test(txt))return 'snapshot';
 if(['pattern','pitfall'].includes(r.kind))return 'durable';
 return 'operational';
}
export function openAssessment(db,clock=Date.now){
 const stmt=s=>db.prepare(s);
 db.exec(`BEGIN IMMEDIATE;
 CREATE INDEX IF NOT EXISTS folio_change_version ON changes(id,rev);
 CREATE TABLE IF NOT EXISTS folio_recorded(id TEXT PRIMARY KEY REFERENCES notes(id),stamp TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS folio_checks(id TEXT NOT NULL REFERENCES notes(id),revision INTEGER NOT NULL,signature TEXT NOT NULL,policy TEXT NOT NULL,outcome TEXT NOT NULL,source TEXT NOT NULL,evidence TEXT NOT NULL,observed TEXT NOT NULL,checked TEXT NOT NULL,session TEXT NOT NULL,PRIMARY KEY(id,revision));
 CREATE TABLE IF NOT EXISTS folio_quality(id TEXT PRIMARY KEY REFERENCES notes(id),revision INTEGER NOT NULL,score INTEGER NOT NULL,tags TEXT NOT NULL);
 CREATE TRIGGER IF NOT EXISTS folio_record_origin AFTER INSERT ON notes BEGIN INSERT OR IGNORE INTO folio_recorded VALUES(NEW.id,NEW.updated); END;
 INSERT OR IGNORE INTO folio_recorded SELECT n.id,coalesce((SELECT json_extract(c.previous,'$.updated') FROM changes c WHERE c.id=n.id ORDER BY c.rev,c.seq LIMIT 1),n.updated) FROM notes n WHERE NOT EXISTS(SELECT 1 FROM folio_recorded b WHERE b.id=n.id);
 COMMIT;`);
 const anchor=stmt('SELECT stamp FROM folio_recorded WHERE id=?'), latest=stmt('SELECT * FROM folio_checks WHERE id=? ORDER BY revision DESC LIMIT 1');
 const cachedQuality=stmt('SELECT score,tags FROM folio_quality WHERE id=? AND revision=?');
 function recordQuality(r){const {score,tags}=evaluateMemoryQuality({type:r.kind,title:r.title,content:r.body},{minContentLength:5});stmt('INSERT OR REPLACE INTO folio_quality VALUES(?,?,?,?)').run(r.id,r.rev,score,JSON.stringify(tags));return {score,tags}}
 db.exec('BEGIN IMMEDIATE');try{for(const r of stmt('SELECT n.* FROM notes n LEFT JOIN folio_quality f ON f.id=n.id WHERE f.revision IS NULL OR n.rev!=f.revision').all())recordQuality(r);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 const cache=new Map();
 function measure(r){
   const hit=cache.get(r.id);if(hit&&hit.rev===r.rev&&hit.scope===r.scope)return hit;
   const c=latest.get(r.id),same=c&&c.signature===signature(r),policy=same?c.policy:infer(r);
   const stored=cachedQuality.get(r.id,r.rev);const {score,tags}=stored?{score:stored.score,tags:JSON.parse(stored.tags)}:evaluateMemoryQuality({type:r.kind,title:r.title,content:r.body},{minContentLength:5});
   const info={rev:r.rev,scope:r.scope,policy,score,tags,stamp:anchor.get(r.id)?.stamp??r.updated,c,same};if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(r.id,info);return info;
 }
 function assess(r,detail=false){
   const m=measure(r),{policy,score,tags,c,same}=m;
   const verdict=same?c.outcome:(c&&c.outcome!=='confirmed'?'needs-evidence':'unchecked');
   const verified=verdict==='confirmed';const base=verified?c.observed:m.stamp,ms=Date.parse(base),today=day(clock());
   const ageDays=Number.isFinite(ms)&&day(ms)<=today?today-day(ms):null,H=halfLife[policy];
   const recency=H==null?1:ageDays==null?0:2**(-ageDays/H);const overdue=H!=null&&(ageDays==null||ageDays>=2*H);
   const flagged=!['unchecked','confirmed'].includes(verdict);const state=flagged?'needs-evidence':overdue?'expired':H!=null&&ageDays>=H?'due':'current';
   const eligible=r.state==='active'&&!flagged&&!overdue;
   return {policy,freshness:state,verdict,ageDays,halfLifeDays:H,structureScore:score,weight:eligible?recency*(0.65+0.35*score/100)*(verified?1:0.92):0,eligible,...(detail?{tags,recordedAt:m.stamp,lastCheck:same?{date:c.checked,evidenceDate:c.observed,source:c.source,evidence:c.evidence,outcome:c.outcome,revision:c.revision}:null}: {})};
 }
 function record(a,arg,old,put){
   if(!['project','global',undefined].includes(arg.scope)||!['active','review'].includes(old.state)||![a.cwd,'*'].includes(old.scope))throw Error('只复核本项目或全局可见的有效/待审记忆');
   if(!['confirmed','uncertain','contradicted'].includes(arg.outcome)||!['user','measurement','document','record'].includes(arg.evidenceSource))throw Error('需要核验结论和证据类型');
   if(typeof arg.evidence!=='string'||arg.evidence.trim().length<10||arg.evidence.length>360||scanSensitive(arg.evidence))throw Error('请提供可复查的证据出处与观察（10–360 字符，不含秘密）');
   const observed=arg.evidenceDate;const parsed=typeof observed==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(observed)?Date.parse(observed+'T00:00:00Z'):NaN;
   if(!Number.isFinite(parsed)||new Date(parsed).toISOString().slice(0,10)!==observed||day(parsed)>day(clock()))throw Error('请填写真实证据日期 YYYY-MM-DD（UTC），不能来自未来');
   const oldInfo=measure(old),policy=arg.policy??oldInfo.policy;
   if(!Object.hasOwn(halfLife,policy))throw Error('无效时效类别');
   const row=put({...old},`evidence:${arg.outcome}`,old),checked=new Date(clock()).toISOString();
   stmt('INSERT INTO folio_checks VALUES(?,?,?,?,?,?,?,?,?,?)').run(row.id,row.rev,signature(row),policy,arg.outcome,arg.evidenceSource,arg.evidence.trim(),observed,checked,a.session);cache.delete(row.id);
   return {item:row,outcome:arg.outcome,assessment:assess(row,true)};
 }
 return {assess,record,recordQuality,timeKey:()=>day(clock())};
}
