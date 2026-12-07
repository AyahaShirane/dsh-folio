import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { openStore } from '../store.js';
import { hybridSearch } from '../semantic.js';

const actor={cwd:'/project',session:'test',human:true};
function add(store,id,scope,state,body,kind='fact') { store.db.prepare('INSERT INTO notes VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,scope,kind,id,body,state,'test',1,'2026-01-01',3); }
function mockService(callback) {
  const original=http.request, calls=[];
  http.request=(options,onResponse)=>{
    const req=new EventEmitter(); req.destroy=error=>{queueMicrotask(()=>{req.emit('error',error);req.emit('close')});};
    req.end=bytes=>{const input=JSON.parse(bytes); calls.push({options,input}); queueMicrotask(()=>{
      callback?.(options,input);
      const response=new PassThrough(); response.statusCode=200; onResponse(response);
      const data=options.path.endsWith('embeddings')?{data:input.input.map((_,index)=>({index,embedding:index===0?[1,0]:[0.9,0.1]}))}:{results:input.documents.map((_,index)=>({index,relevance_score:0.9-index/100}))};
      response.end(JSON.stringify(data)); req.emit('close');
    });}; return req;
  };
  return {calls,restore:()=>{http.request=original}};
}
test('default off, address validation and explicit opt-in',async()=>{
  const store=openStore(':memory:'); add(store,'default','/project','active','synthetic default document'); const mock=mockService();
  try {
    assert.deepEqual(store.semanticSettings(),{enabled:false,url:''});
    assert.equal((await hybridSearch(store,actor,{action:'search',q:'synthetic default'})).mode,'local'); assert.equal(mock.calls.length,0);
    for(const url of ['file:///tmp/x','http://user:pass@localhost','http://localhost/path','http://localhost/?x=1']) assert.throws(()=>store.setSemanticSettings({enabled:true,url}));
    assert.throws(()=>store.setSemanticSettings({enabled:true,url:''}));
    store.setSemanticSettings({enabled:true,url:'http://trusted.example:1234'});
    assert.equal((await hybridSearch(store,actor,{action:'search',q:'synthetic default'})).mode,'hybrid');
    assert.ok(mock.calls.every(c=>c.options.host==='trusted.example' && c.options.port==='1234'));
    store.setSemanticSettings({enabled:false,url:'http://trusted.example:1234'});const count=mock.calls.length;
    assert.equal((await hybridSearch(store,actor,{action:'search',q:'synthetic default'})).mode,'local');assert.equal(mock.calls.length,count);
  } finally {mock.restore();store.close()}
});
test('changed or disabled endpoint rejects in-flight results and isolates vector cache',async()=>{
  const store=openStore(':memory:');add(store,'race','/project','active','unique race cache content');
  store.setSemanticSettings({enabled:true,url:'http://first.example'});
  let changed=false;const mock=mockService(options=>{if(options.path.endsWith('rerank')&&!changed){changed=true;store.setSemanticSettings({enabled:false,url:'http://first.example'});store.setSemanticSettings({enabled:true,url:'http://second.example'})}});
  try {const arg={action:'search',q:'unique race cache query'};
    assert.equal((await hybridSearch(store,actor,arg)).mode,'local');
    const n=mock.calls.length;assert.equal((await hybridSearch(store,actor,arg)).mode,'hybrid');
    assert.equal(mock.calls[n].options.host,'second.example');assert.equal(mock.calls[n].options.path,'/v1/embeddings');assert.equal(mock.calls[n].input.input.length,2);
  } finally {mock.restore();store.close()}
});
test('hybrid transmits only safe active in-scope rows and revalidates races',async()=>{
  const store=openStore(':memory:'); store.setSemanticSettings({enabled:true,url:'http://model.example:8791'});
  add(store,'valid','/project','active','synthetic red fruit');
  add(store,'global','*','active','synthetic green fruit');
  add(store,'outside','/other','active','synthetic private outside');
  add(store,'hidden','/project','hidden','synthetic private hidden');
  add(store,'review','/project','review','synthetic private review');
  add(store,'secret','/project','active','-----BEGIN PRIVATE KEY-----');
  const mock=mockService((options)=>{if(options.path.endsWith('rerank'))store.db.prepare("UPDATE notes SET state='hidden',rev=rev+1 WHERE id='valid'").run();});
  try {
    const out=await hybridSearch(store,actor,{action:'search',q:'synthetic fruit'});
    assert.equal(out.mode,'hybrid'); assert.ok(!out.items.some(x=>x.id==='valid'));
    assert.ok(out.items.some(x=>x.id==='global'));
    const sent=JSON.stringify(mock.calls); for(const forbidden of ['private outside','private hidden','private review','PRIVATE KEY']) assert.ok(!sent.includes(forbidden));
    assert.deepEqual(mock.calls.map(x=>x.options.path),['/v1/embeddings','/v1/rerank']);
    assert.ok(mock.calls.every(x=>x.options.host==='model.example' && x.options.agent===false));
  } finally {mock.restore();store.close();}
});
test('sensitive queries, non-active searches and aborts stay local',async()=>{
  const store=openStore(':memory:'); store.setSemanticSettings({enabled:true,url:'http://model.example:8791'}); add(store,'review','/project','review','synthetic archived word');
  const mock=mockService();
  try {
    const sensitive=await hybridSearch(store,actor,{action:'search',q:'-----BEGIN PRIVATE KEY-----'}); assert.equal(sensitive.mode,'local');
    const review=await hybridSearch(store,actor,{action:'search',q:'synthetic',state:'review',scope:'project'}); assert.equal(review.mode,'local'); assert.equal(review.items[0].id,'review');
    const controller=new AbortController();controller.abort();
    assert.equal((await hybridSearch(store,actor,{action:'search',q:'synthetic'},controller.signal)).mode,'local');
    assert.equal(mock.calls.length,0);
  } finally {mock.restore();store.close();}
});
test('in-flight abort cancels remote work and falls back',async()=>{
  const store=openStore(':memory:'); store.setSemanticSettings({enabled:true,url:'http://model.example:8791'}); add(store,'abort-item','/project','active','abort example document');
  const original=http.request; const controller=new AbortController(); let destroyed=false;
  http.request=()=>{const req=new EventEmitter();req.end=()=>queueMicrotask(()=>controller.abort());req.destroy=error=>{destroyed=true;queueMicrotask(()=>{req.emit('error',error);req.emit('close')})};return req};
  try {const result=await hybridSearch(store,actor,{action:'search',q:'abort example query'},controller.signal);assert.equal(result.mode,'local');assert.equal(destroyed,true)} finally {http.request=original;store.close()}
});

test('redirect is rejected without forwarding input',async()=>{
  const store=openStore(':memory:'); store.setSemanticSettings({enabled:true,url:'http://model.example:8791'}); add(store,'redirect-item','/project','active','unique redirect safety document');
  const original=http.request; let count=0;
  http.request=(_opts,onResponse)=>{count++; const req=new EventEmitter();req.destroy=()=>{};req.end=()=>queueMicrotask(()=>{const res=new PassThrough();res.statusCode=302;res.headers={location:'http://elsewhere/'};onResponse(res);res.end();req.emit('close')});return req};
  try {const result=await hybridSearch(store,actor,{action:'search',q:'unique redirect safety'});assert.equal(result.mode,'local');assert.equal(count,1)} finally {http.request=original;store.close()}
});
test('network failure falls back and pagination keeps requested scope',async()=>{
  const store=openStore(':memory:'); store.setSemanticSettings({enabled:true,url:'http://model.example:8791'}); for(let i=0;i<20;i++)add(store,`id${i}`,'/project','active',`synthetic pagination entry ${i}`);
  add(store,'global','*','active','synthetic pagination global');
  const original=http.request; http.request=()=>{const e=new EventEmitter();e.end=()=>queueMicrotask(()=>{e.emit('error',Error('unavailable'));e.emit('close')});e.destroy=()=>{};return e};
  try {
    const arg={action:'search',q:'synthetic pagination',scope:'project',offset:16};
    const result=await hybridSearch(store,actor,arg); const local=store.run(actor,arg);
    assert.equal(result.mode,'local'); assert.equal(result.total,local.total); assert.deepEqual(result.items,local.items); assert.ok(!result.items.some(x=>x.id==='global'));
  } finally {http.request=original;store.close();}
});
