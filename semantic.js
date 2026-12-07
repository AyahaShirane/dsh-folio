import http from 'node:http';
import https from 'node:https';
import { createHash } from 'node:crypto';
import { isAbsolute } from 'node:path';
import { scanSensitive } from './vendor/sensitive-scan.js';

// Direct requests never use proxy environment variables or follow redirects.
const TIMEOUT = 2200;
const MAX_ROWS = 128, BATCH = 16, SHORTLIST = 24, PAGE = 16;
const vectors = new Map();
const key = text => createHash('sha256').update(text).digest('hex');
const clean = row => `${row.title}\n${row.body}`;
const safe = text => typeof text === 'string' && !scanSensitive(text);
// Unknown or malformed assessments fail closed for automatic injection.
export const autoScore = Symbol('automatic semantic score');
export function injectionWeight(store,row) {
  try { const a=store.assess(row); return a?.eligible === true && Number.isFinite(a.weight) && a.weight >= 0 ? a.weight : null; }
  catch { return null; }
}
function post(endpoint, route, body, signal) {
  return new Promise((resolve,reject) => {
    if (signal?.aborted) return reject(new Error('aborted'));
    const bytes = JSON.stringify(body);
    const url=new URL(endpoint); const transport=url.protocol==='https:'?https:http;
    const req = transport.request({host:url.hostname.replace(/^\[|\]$/g,''),port:url.port||undefined,path:route,method:'POST',headers:{'content-type':'application/json','content-length':Buffer.byteLength(bytes)},agent:false}, res => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error('model service rejected request')); return; }
      let data = '', length = 0;
      res.on('data', chunk => { length += chunk.length; if (length > 2_000_000) req.destroy(new Error('response too large')); else data += chunk; });
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch { reject(new Error('invalid model response')); } });
      res.on('error', reject);
    });
    const timer = setTimeout(() => req.destroy(new Error('model timeout')), TIMEOUT);
    const abort = () => req.destroy(new Error('aborted'));
    signal?.addEventListener('abort',abort,{once:true});
    req.on('close', () => {clearTimeout(timer); signal?.removeEventListener('abort',abort);});
    req.on('error', reject); req.end(bytes);
  });
}
function cosine(a,b) {
  if (!Array.isArray(a) || !Array.isArray(b) || !a.length || a.length !== b.length) return NaN;
  let dot=0, aa=0, bb=0;
  for (let i=0;i<a.length;i++) { if (!Number.isFinite(a[i]) || !Number.isFinite(b[i])) return NaN; dot+=a[i]*b[i]; aa+=a[i]*a[i]; bb+=b[i]*b[i]; }
  return aa && bb ? dot/Math.sqrt(aa*bb) : NaN;
}
async function embeddings(endpoint,generation,texts,signal,check) {
  const result = new Array(texts.length), missing = [];
  for (let i=0;i<texts.length;i++) { const k=key(endpoint+'\n'+generation+'\n'+texts[i]); if (vectors.has(k)) result[i]=vectors.get(k); else missing.push({i,k,text:texts[i]}); }
  for (let start=0;start<missing.length;start+=BATCH) {
    if (!check()) throw Error('candidate changed');
    const batch=missing.slice(start,start+BATCH);
    const out=await post(endpoint,'/v1/embeddings',{model:'bge-m3',input:batch.map(x=>x.text)},signal);
    if (!Array.isArray(out.data) || out.data.length!==batch.length) throw Error('invalid embeddings');
    const ordered = new Array(batch.length);
    for (const v of out.data) { if (!Number.isInteger(v.index) || v.index<0 || v.index>=batch.length || ordered[v.index] || !Array.isArray(v.embedding) || !v.embedding.length || v.embedding.length>4096 || v.embedding.some(n=>!Number.isFinite(n))) throw Error('invalid embedding'); ordered[v.index]=v.embedding; }
    for (let j=0;j<batch.length;j++) { result[batch[j].i]=ordered[j]; if(vectors.size>=512) vectors.delete(vectors.keys().next().value); vectors.set(batch[j].k,ordered[j]); }
  }
  return result;
}
function allowedScopes(actor,arg) {
  if (!actor || !isAbsolute(actor.cwd || '') || !actor.session) throw Error('缺少会话或项目上下文');
  if (arg.scope == null) return [actor.cwd,'*'];
  if (arg.scope==='project') return [actor.cwd];
  if (arg.scope==='global') return ['*'];
  if (arg.scope==='unassigned' && actor.human) return [':unassigned'];
  throw Error('未知或不可访问的范围');
}
function local(store,actor,arg) { return {...store.run(actor,{...arg,action:'search'}),mode:'local'}; }
function current(store,row,scopes,kind) {
  const now=store.db.prepare('SELECT * FROM notes WHERE id=?').get(row.id);
  return now && now.state==='active' && scopes.includes(now.scope) && (!kind || now.kind===kind) && now.rev===row.rev && now.scope===row.scope && now.title===row.title && now.body===row.body ? now : null;
}
function output(rows,offset,mode) { return {items:rows.slice(offset,offset+PAGE).map(n=>({...n,body:n.body.slice(0,150),truncated:n.body.length>150})),total:rows.length,mode}; }

/** Automatic recall: independent, conservative thresholds; never expose scores as instructions. */
export async function autoSemantic(store,actor,query,signal) {
  const settings=store.semanticSettings(); if(!settings.enabled || !settings.url) return [];
  const endpoint=settings.url, generation=store.db.prepare('SELECT rev FROM semantic_settings WHERE id=1').get()?.rev;
  const enabled=()=>{const current=store.semanticSettings();return current.enabled && current.url===endpoint && store.db.prepare('SELECT rev FROM semantic_settings WHERE id=1').get()?.rev===generation};
  if (typeof query !== 'string' || query.length < 2 || query.length > 900 || !safe(query) || signal?.aborted) return [];
  const scopes=allowedScopes(actor,{});
  const candidates=store.db.prepare("SELECT * FROM notes WHERE scope IN (?,?) AND state='active' ORDER BY updated DESC,id LIMIT ?").all(scopes[0],scopes[1],MAX_ROWS).filter(row=>clean(row).length<=12000 && safe(clean(row)) && injectionWeight(store,row)!==null);
  if (!candidates.length) return [];
  try {
    const deadline=signal ? AbortSignal.any([signal,AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000);
    const vectors=await embeddings(endpoint,generation,[query,...candidates.map(clean)],deadline,()=>enabled() && candidates.every(row=>{const now=current(store,row,scopes);return now && injectionWeight(store,now)!==null}));
    const short=candidates.map((row,i)=>({row,sim:cosine(vectors[0],vectors[i+1])})).filter(x=>{const now=current(store,x.row,scopes);return Number.isFinite(x.sim)&&x.sim>=0.55&&now&&injectionWeight(store,now)!==null}).sort((a,b)=>b.sim-a.sim||a.row.id.localeCompare(b.row.id)).slice(0,SHORTLIST);
    if (!short.length || !enabled()) return [];
    const response=await post(endpoint,'/v1/rerank',{model:'bge-reranker-base',query,documents:short.map(x=>clean(x.row))},deadline);
    if (!enabled()) return [];
    if (!Array.isArray(response.results) || response.results.length!==short.length) return [];
    const seen=new Set(), accepted=[];
    for (const item of response.results) {
      if (!Number.isInteger(item.index)||item.index<0||item.index>=short.length||seen.has(item.index)||!Number.isFinite(item.relevance_score)) return [];
      seen.add(item.index);
      const row=current(store,short[item.index].row,scopes);
      const weight=row && injectionWeight(store,row);
      if (row && weight!==null && item.relevance_score>=0.80) accepted.push({row,score:item.relevance_score*weight,base:item.relevance_score});
    }
    return accepted.sort((a,b)=>b.score-a.score||a.row.id.localeCompare(b.row.id)).slice(0,2).map(x=>Object.defineProperty(x.row,autoScore,{value:x.base}));
  } catch { return []; }
}

/** Semantic search for an explicitly requested search; no indexing or persistence. */
export async function hybridSearch(store,actor,arg,signal) {
  if (!arg || typeof arg!=='object') throw Error('缺少请求');
  const scopes=allowedScopes(actor,arg);
  // Delegate unusual states and unsupported actions unchanged to local store semantics.
  if (arg.action && arg.action!=='search') return {...store.run(actor,arg),mode:'local'};
  if ((arg.state != null && arg.state!=='active') || scopes.includes(':unassigned')) return local(store,actor,arg);
  // Validate query through the existing implementation, before any network request.
  const lexical=store.ranked(actor,{...arg,action:'search'});
  const settings=store.semanticSettings(); if(!settings.enabled || !settings.url) return local(store,actor,arg);
  const endpoint=settings.url, generation=store.db.prepare('SELECT rev FROM semantic_settings WHERE id=1').get()?.rev;
  const enabled=()=>{const current=store.semanticSettings();return current.enabled && current.url===endpoint && store.db.prepare('SELECT rev FROM semantic_settings WHERE id=1').get()?.rev===generation};
  if (!safe(arg.q) || signal?.aborted) return local(store,actor,arg);
  const offset=Number.isSafeInteger(arg.offset)&&arg.offset>=0?arg.offset:0;
  const sql=`SELECT * FROM notes WHERE scope IN (${scopes.map(()=>'?').join(',')}) AND state='active' ${arg.kind?'AND kind=?':''} ORDER BY updated DESC,id ASC LIMIT ?`;
  const candidates=store.db.prepare(sql).all(...scopes,...(arg.kind?[arg.kind]:[]),MAX_ROWS).filter(r=>safe(clean(r)) && clean(r).length<=12000);
  if (!candidates.length) return local(store,actor,arg);
  try {
    const deadline=signal ? AbortSignal.any([signal,AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000);
    const embedded=await embeddings(endpoint,generation,[arg.q,...candidates.map(clean)],deadline,()=>enabled() && candidates.every(r=>current(store,r,scopes,arg.kind)));
    const lexicalRank=new Map(lexical.map((r,i)=>[r.id,i]));
    const preliminary=candidates.map((r,i)=>({row:r,sim:cosine(embedded[0],embedded[i+1]),lex:lexicalRank.get(r.id)})).filter(x=>Number.isFinite(x.sim));
    preliminary.sort((a,b)=>(b.sim+(b.lex==null?0:1/(10+b.lex)))-(a.sim+(a.lex==null?0:1/(10+a.lex))) || a.row.id.localeCompare(b.row.id));
    const short=preliminary.filter(x=>current(store,x.row,scopes,arg.kind)).slice(0,SHORTLIST);
    if (!short.length || !enabled()) return local(store,actor,arg);
    const rerank=await post(endpoint,'/v1/rerank',{model:'bge-reranker-base',query:arg.q,documents:short.map(x=>clean(x.row))},deadline);
    if (!enabled()) return local(store,actor,arg);
    if (!Array.isArray(rerank.results) || rerank.results.length!==short.length) throw Error('invalid rerank');
    const scores=new Map();
    for (const x of rerank.results) { if (!Number.isInteger(x.index)||x.index<0||x.index>=short.length||scores.has(x.index)||!Number.isFinite(x.relevance_score)) throw Error('invalid rerank score'); scores.set(x.index,x.relevance_score); }
    const merged=new Map();
    for (const row of lexical) { const valid=current(store,row,scopes,arg.kind); if(valid) merged.set(row.id,{row:{...row,...valid},score:1/(20+lexicalRank.get(row.id))}); }
    short.forEach((entry,i)=>{ const valid=current(store,entry.row,scopes,arg.kind); if (!valid) return; const score=scores.get(i); if (score<0.1 && entry.lex==null) return; const previous=merged.get(valid.id); merged.set(valid.id,{row:previous?.row??valid,score:(previous?.score??0)+score/20+Math.max(0,entry.sim)/100}); });
    const rows=[...merged.values()].sort((a,b)=>b.score-a.score||a.row.id.localeCompare(b.row.id)).map(x=>x.row);
    return output(rows,offset,'hybrid');
  } catch { return local(store,actor,arg); }
}
