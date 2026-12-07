import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runProbe} from './proactivity.mjs';

test('isolated A/B runs actual tool steps against independent memory stores',async()=>{
 const requests=[];
 async function* stream(options){
  requests.push(options);assert.equal(options.provider,'fake');assert.equal(options.model,'same');assert.equal(options.maxTokens,300);assert.deepEqual(options.tools.map(t=>t.name),['folio_memory']);
  const prompt=options.messages[0].content[0].text;
  const results=options.messages.filter(m=>m.role==='tool').map(m=>JSON.parse(m.content[0].text));
  let args;
  if(!prompt.startsWith('你好')){
   if(!results.length)args={action:'search',q:'通信协议'};
   else if(results.length===1)args={action:'get',id:results[0].items[0].id};
   else if(prompt.startsWith('项目接口')&&results.length===2)args={action:'update',id:results[1].item.id,rev:results[1].item.rev,body:'本项目设备接口采用 CAN 总线通信协议。'};
  }
  if(args){const block={type:'tool-call',id:`call-${results.length}`,name:'folio_memory',arguments:JSON.stringify(args)};yield {type:'block-end',index:0,block};yield {type:'finish',reason:{kind:'tool-calls'}}}
  else {yield {type:'block-end',index:0,block:{type:'text',text:'完成'}};yield {type:'finish',reason:{kind:'stop'}}}
 }
 const out=await runProbe({stream,provider:'fake',model:'same',guidance:'候选常驻规则。'});
 assert.equal(out.results.length,6);assert.ok(out.results.every(r=>r.scored&&r.status==='complete'));
 assert.deepEqual(out.results.map(r=>r.steps),[3,3,4,4,1,1]);
 assert.equal(out.results.filter(r=>r.scenario==='correct').every(r=>r.records.some(x=>x.body.includes('CAN'))),true);
 assert.equal(requests.length,16);assert.equal(new Set(requests.map(r=>r.system)).size,2);
 for(let i=0;i<out.results.length;i+=2)assert.equal(out.results[i].scenario,out.results[i+1].scenario);
});

test('terminal errors produce no fictional tool calls',async()=>{
 async function* stream(){yield {type:'finish',reason:{kind:'error',failure:{message:'not exposed',code:'TEST'}}}}
 const out=await runProbe({stream,provider:'fake',model:'same',guidance:'candidate'});
 assert.ok(out.results.every(r=>r.status==='error'&&!r.scored&&r.calls.length===0));
});
