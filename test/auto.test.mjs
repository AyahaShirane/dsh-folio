import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {openStore} from '../store.js';
import {makeContext,makeAutoContext} from '../runtime.js';

function fixture(){
 // Keep the semantic fixtures current; aging is exercised separately with a moving clock.
 const s=openStore(':memory:',{clock:()=>Date.UTC(2026,0,2)}),a={cwd:'/projects/a',session:'test',human:true};
 s.setSemanticSettings({enabled:true,url:'http://model.example:8791'});
 const insert=s.db.prepare('INSERT INTO notes VALUES(?,?,?,?,?,?,?,?,?,?)');
 insert.run('sense','/projects/a','fact','电源测量取样电阻','本项目电源测量采用四端取样电阻以避免引线的影响。','active','test',1,'2026-01-01',3);
 insert.run('outside','/projects/b','fact','隔离外域','其他项目绝不能外送或出现在结果。','active','test',1,'2026-01-01',3);
 insert.run('hidden','/projects/a','fact','消隐条目','消隐内容绝不能外送或出现在结果。','hidden','test',1,'2026-01-01',3);
 return {s,a};
}
test('fixed negatives, strong local hit and sensitive suffix never call service',async()=>{
 const {s,a}=fixture(),original=http.request;let calls=0;
 http.request=()=>{calls++;throw Error('unexpected network')};
 try{
   assert.equal(await makeAutoContext(s,a,'取样电阻'),makeContext(s,a,'取样电阻'));
   assert.equal(await makeAutoContext(s,a,'谢谢'),'');
   assert.equal(await makeAutoContext(s,a,'普通提问'.repeat(250)+'-----BEGIN PRIVATE KEY-----'),makeContext(s,a,'普通提问'.repeat(250)+'-----BEGIN PRIVATE KEY-----'));
   assert.equal(calls,0);
 }finally{http.request=original;s.close()}
});
test('weak lexical query can return a high-confidence model match',async()=>{
 const {s,a}=fixture(),original=http.request;
 http.request=(options,onResponse)=>{const req=new EventEmitter();req.destroy=()=>{};req.end=body=>{const data=JSON.parse(body);queueMicrotask(()=>{const res=new PassThrough();res.statusCode=200;onResponse(res);res.end(JSON.stringify(options.path.endsWith('embeddings')?{data:data.input.map((_,index)=>({index,embedding:[1,0]}))}:{results:data.documents.map((_,index)=>({index,relevance_score:0.99}))}));req.emit('close')})};return req};
 try{const q='如何抑制信号线路引入的误差？';assert.equal(makeContext(s,a,q),'');assert.match(await makeAutoContext(s,a,q),/sense/)}finally{http.request=original;s.close()}
});

test('automatic model input excludes other scopes and hidden records, and revalidates after rerank',async()=>{
 const {s,a}=fixture(),original=http.request,calls=[];
 http.request=(options,onResponse)=>{const req=new EventEmitter();req.destroy=()=>{};req.end=body=>{const data=JSON.parse(body);calls.push({path:options.path,data});queueMicrotask(()=>{
   if(options.path.endsWith('rerank'))s.db.prepare("UPDATE notes SET state='hidden',rev=rev+1 WHERE id='sense'").run();
   const res=new PassThrough();res.statusCode=200;onResponse(res);
   res.end(JSON.stringify(options.path.endsWith('embeddings')?{data:data.input.map((_,index)=>({index,embedding:[1,0]}))}:{results:data.documents.map((_,index)=>({index,relevance_score:0.99}))}));req.emit('close');
 })};return req};
 try{const result=await makeAutoContext(s,a,'导线压降会造成什么影响？');assert.equal(result,'');assert.equal(calls.length,2);assert.ok(!JSON.stringify(calls).includes('其他项目绝不能'));assert.ok(!JSON.stringify(calls).includes('消隐内容绝不能'));}finally{http.request=original;s.close()}
});

test('network failure uses unchanged lexical baseline',async()=>{
 const {s,a}=fixture(),original=http.request;let called=0;
 http.request=()=>{called++;throw Error('offline')};
 try{const q='如何降低测量导线压降导致的误差？';assert.equal(await makeAutoContext(s,a,q),makeContext(s,a,q));assert.ok(called>0)}finally{http.request=original;s.close()}
});
