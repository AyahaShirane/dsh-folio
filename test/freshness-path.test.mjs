import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {openStore} from '../store.js';
import {makeContext} from '../runtime.js';
import {autoSemantic} from '../semantic.js';
const actor={cwd:'/freshness-test',session:'test',human:true};
function fixture(){
 const s=openStore(':memory:');s.setSemanticSettings({enabled:true,url:'http://model.example:8791'});const put=s.db.prepare('INSERT INTO notes VALUES(?,?,?,?,?,?,?,?,?,?)');
 const add=(id,body=`freshness test body ${id}`)=>put.run(id,actor.cwd,'fact',`freshness ${id}`,body,'active','synthetic',1,'2026-01-01',3);
 return {s,add};
}
function fakeNetwork(onRequest=()=>{}){
 const original=http.request,calls=[];
 http.request=(options,callback)=>{const req=new EventEmitter();req.destroy=()=>{};req.end=bytes=>{const data=JSON.parse(bytes);calls.push({path:options.path,data});queueMicrotask(()=>{
   onRequest(options,data,calls);
   const res=new PassThrough();res.statusCode=200;callback(res);
   const result=options.path.endsWith('embeddings')?{data:data.input.map((_,index)=>({index,embedding:[1,0]}))}:{results:data.documents.map((_,index)=>({index,relevance_score:0.95}))};
   res.end(JSON.stringify(result));req.emit('close');
 })};return req};
 return {calls,restore:()=>{http.request=original}};
}
test('lexical injection filters stale and reorders by rank times weight; explicit search/get retain stale',()=>{
 const {s,add}=fixture();add('a');add('b');add('c');
 const original=s.ranked;
 s.ranked=()=>[
  {id:'a',scope:actor.cwd,title:'freshness a',body:'freshness test body a',rank:10,match:{coverage:1,hits:2}},
  {id:'b',scope:actor.cwd,title:'freshness b',body:'freshness test body b',rank:4,match:{coverage:1,hits:2}},
  {id:'c',scope:actor.cwd,title:'freshness c',body:'freshness test body c',rank:3,match:{coverage:1,hits:2}}
 ];
 s.assess=r=>r.id==='a'?{eligible:false,weight:1}:r.id==='b'?{eligible:true,weight:.2}:{eligible:true,weight:1};
 try {const out=makeContext(s,actor,'freshness test');assert.ok(!out.includes('"a"'));assert.ok(out.indexOf('"c"')<out.indexOf('"b"'));
 s.ranked=original;assert.ok(s.run(actor,{action:'search',q:'freshness'}).items.some(x=>x.id==='a'));assert.equal(s.run(actor,{action:'get',id:'a'}).item.id,'a');
 }finally{s.close()}
});
test('automatic semantic excludes stale before sending and weights final rerank',async()=>{
 const {s,add}=fixture();add('a','synthetic eligible weaker');add('b','synthetic eligible stronger');add('stale','synthetic expired never send');
 s.assess=r=>r.id==='stale'?{eligible:false,weight:1}:{eligible:true,weight:r.id==='a'?.1:1};
 const net=fakeNetwork();
 try{const rows=await autoSemantic(s,actor,'query about synthetic meaning 471');assert.deepEqual(rows.map(r=>r.id),['b','a']);assert.equal(net.calls.length,2);assert.ok(!JSON.stringify(net.calls).includes('expired never send'))}finally{net.restore();s.close()}
});
test('eligibility change between batches cancels further sends',async()=>{
 const {s,add}=fixture();for(let i=0;i<17;i++)add(`item-${i}`);let fresh=true;
 s.assess=r=>({eligible:r.id!=='item-0'||fresh,weight:1});
 const net=fakeNetwork((_o,_d,calls)=>{if(calls.length===1)fresh=false});
 try{const rows=await autoSemantic(s,actor,'other synthetic query 990');assert.deepEqual(rows,[]);assert.equal(net.calls.length,1)}finally{net.restore();s.close()}
});
test('final assessment uses current eligibility and weight after rerank',async()=>{
 const {s,add}=fixture();add('a','return freshness alpha');add('b','return freshness beta');add('c','return freshness gamma');let phase=false;
 s.assess=r=>({eligible:!(phase&&r.id==='a'),weight:phase&&r.id==='b'?.1:1});
 const net=fakeNetwork(o=>{if(o.path.endsWith('rerank'))phase=true});
 try{const rows=await autoSemantic(s,actor,'new synthetic query 991');assert.deepEqual(rows.map(x=>x.id),['c','b']);}finally{net.restore();s.close()}
});
