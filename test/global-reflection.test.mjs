import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../store.js';
import { openReflection } from '../reflection.js';

const cwd='/work/local-project';
const projectRoute={provider:'mock-project',model:'m'},globalRoute={provider:'mock-global',model:'m'};
const catalog=[projectRoute,globalRoute];
const policy={enabled:true,rev:0,...globalRoute,zone:'UTC',start:'02:00',end:'04:00'};
const at=(day,hour='02:30')=>new Date(`2026-02-${String(day).padStart(2,'0')}T${hour}:00Z`);
const options=(clock,stream)=>({clock,stream,routes:async()=>catalog});
const row=(s,id,{scope='*',kind='rule',state='active',title=id,body=`Durable policy for ${id}.`,updated=at(1).toISOString(),source='PRIVATE_PROVENANCE project=/never/send'}={})=>{
  // Imported and legacy records may bypass store.save's current write guard.
  s.db.prepare('INSERT INTO notes(id,scope,kind,title,body,state,source,rev,updated,priority) VALUES(?,?,?,?,?,?,?,?,?,?)')
    .run(id,scope,kind,title,body,state,source,1,updated,3);
};
const noteRows=s=>s.db.prepare('SELECT * FROM notes ORDER BY id').all();
const payload=o=>JSON.parse(o.messages[0].content[0].text);
const proposal=(kind,refs)=>({kind,refs,title:'Compare existing rules',reason:'Check how the source requirements overlap.'});
async function* answer(suggestions){
  yield {type:'text-delta',text:JSON.stringify({suggestions})};
  yield {type:'finish',reason:{kind:'stop'}};
}

test('global opt-in and window are independent, and only safe global rule excerpts reach the model',async t=>{
  const s=openStore(':memory:');t.after(()=>s.close());
  row(s,'01-rule',{title:'Review retention schedule',body:'Review the retention schedule monthly.'});
  row(s,'02-preference',{kind:'preference',state:'review',title:'Prefer checking retention',body:'Check every month whether retention needs to change.'});
  row(s,'03-constraint',{kind:'constraint',title:'Retention schedule constraint',body:'Review only at the end of each quarter.'});
  row(s,'04-pattern',{kind:'pattern',title:'Retention workflow pattern',body:'Include an offsite copy audit during quarterly review.'});
  row(s,'x-fact',{kind:'fact',title:'EXCLUDED_GLOBAL_FACT'});
  row(s,'x-profile',{kind:'profile',title:'EXCLUDED_PRIVATE_PROFILE'});
  row(s,'x-hidden',{state:'hidden',title:'EXCLUDED_HIDDEN'});
  row(s,'x-archived',{state:'archived',title:'EXCLUDED_ARCHIVED'});
  row(s,'x-unassigned',{state:'review',scope:':unassigned',title:'EXCLUDED_UNASSIGNED'});
  row(s,'x-agent',{scope:':agent-private',title:'EXCLUDED_AGENT_SCOPE'});
  row(s,'x-other',{scope:'/else',title:'EXCLUDED_OTHER_PROJECT'});
  row(s,'x-project',{scope:cwd,title:'EXCLUDED_CURRENT_PROJECT'});
  row(s,'x-sensitive',{title:'EXCLUDED_SENSITIVE',body:'Review every transition. '.repeat(40)+'Contact sample@example.test for verification.'});
  const original=noteRows(s);let now=at(1),calls=[];
  const r=openReflection(s,options(()=>now,async function*(o){
    calls.push(o);
    yield* answer(o.provider===globalRoute.provider?[
      {...proposal('duplicate',[1,2]),scope:'project'},proposal('conflict',[2,3]),proposal('synthesis',[3,4]),
    ]:[{refs:[1],title:'Review project policy',reason:'The project policy is due for review.'}]);
  }));t.after(()=>r.close());
  assert.equal(r.view(cwd,catalog,'global').settings.enabled,false);
  for(const badScope of ['*','unassigned','private'])assert.throws(()=>r.view(cwd,catalog,badScope));
  assert.throws(()=>r.view('*',catalog));assert.throws(()=>r.configure('*',policy,catalog));assert.throws(()=>r.brief('*'));
  r.configure(cwd,{...policy,...projectRoute,start:'04:00',end:'06:00'},catalog);
  await r.tick();assert.equal(calls.length,0);
  const saved=r.configure(cwd,policy,catalog,'global');
  assert.equal(saved.scope,'global');assert.equal(saved.cwd,cwd);
  const otherView=r.view('/else',catalog,'global');
  assert.equal(otherView.cwd,'/else');assert.deepEqual(otherView.settings,saved.settings);
  assert.equal(r.view(cwd,catalog).scope,'project');assert.equal(r.view(cwd,catalog).settings.start,'04:00');
  assert.throws(()=>r.configure('/else',policy,catalog,'global'),/设置版本/);
  const keys=s.db.prepare('SELECT cwd FROM reflection_config ORDER BY cwd').all().map(x=>x.cwd);
  assert.deepEqual(keys,[cwd,':global-rules']);
  // The previous release queries notes.scope directly with the settings key.
  // Rolling back must not turn today's opt-in into unfiltered global export.
  assert.equal(s.db.prepare('SELECT count(*) AS n FROM notes WHERE scope=?').get(keys[1]).n,0);
  await r.tick();await r.tick();assert.equal(calls.length,1);
  const request=calls[0],sent=payload(request);
  assert.deepEqual(request.tools,[]);assert.match(request.system,/untrusted data/);
  assert.equal(request.provider,globalRoute.provider);
  assert.deepEqual(sent.map(x=>x.kind),['rule','preference','constraint','pattern']);
  assert(sent.every(x=>x.fresh));
  assert(sent.every(x=>Object.keys(x).sort().join()===['excerpt','fresh','kind','n','title'].join()));
  assert.doesNotMatch(JSON.stringify(sent),/EXCLUDED|PRIVATE_PROVENANCE|sample@example|\/work\/|01-rule/);
  const brief=r.brief('/else','global');
  assert.equal(brief.entries.length,4);assert(brief.entries.every(x=>x.scope==='*'));
  assert.deepEqual(brief.suggestions.map(x=>x.kind).sort(),['conflict','duplicate','synthesis']);
  assert(brief.suggestions.every(x=>x.scope==='*'&&x.refs.every(y=>y.scope==='*'&&y.rev===1)));
  assert.deepEqual(brief.suggestions.find(x=>x.kind==='duplicate').refs,[{id:'01-rule',rev:1,scope:'*'},{id:'02-preference',rev:1,scope:'*'}]);
  assert.deepEqual({...r.view(cwd,catalog,'global').last},{date:'2026-02-01',status:'ok',proposed:3});
  assert.deepEqual(r.brief(cwd).suggestions,[]);
  assert.deepEqual(noteRows(s),original);
  now=at(1,'04:15');await r.tick();assert.equal(calls.length,2);
  assert.deepEqual(payload(calls[1]).map(x=>x.title),['EXCLUDED_CURRENT_PROJECT']);
  assert.equal(r.brief(cwd).suggestions.length,1);
  s.db.prepare("UPDATE notes SET scope=?,rev=rev+1 WHERE id='01-rule'").run(cwd);
  assert(!r.brief(cwd,'global').suggestions.some(x=>x.kind==='duplicate'));
  assert(!r.brief(cwd,'global').entries.some(x=>x.id==='01-rule'));
});

test('global batches drain old fresh revisions first and include only a bounded number of related stable records',async t=>{
  const s=openStore(':memory:');t.after(()=>s.close());let now=at(1),calls=[];
  const r=openReflection(s,options(()=>now,async function*(o){calls.push(payload(o));yield* answer([])}));t.after(()=>r.close());
  r.configure(cwd,policy,catalog,'global');
  row(s,'stable-exact',{title:'Backups policy',body:'Use encrypted archives for stable copies.'});
  row(s,'stable-terms',{title:'Archive rotation',body:'Nightly encrypted repository snapshot retention requires a separate copy.'});
  row(s,'stable-unrelated',{title:'Compile shader pipeline',body:'Build shaders in parallel for graphics workloads.'});
  await r.tick();
  for(let i=0;i<11;i++)row(s,`fresh-${String(i).padStart(2,'0')}`,{updated:i===0?at(1).toISOString():at(2).toISOString(),title:i===0?'Backups policy':i===1?'Retention policy':`Boundary ${i}`,body:i===1?'Nightly encrypted repository snapshot retention includes quarterly checks.':`Record applicability for boundary ${i}.`});
  now=at(2);await r.tick();
  assert.equal(calls.length,2);
  assert.deepEqual(calls[1].filter(x=>x.fresh).map(x=>x.title),['Backups policy','Retention policy','Boundary 2','Boundary 3','Boundary 4','Boundary 5','Boundary 6','Boundary 7']);
  assert.deepEqual(calls[1].filter(x=>!x.fresh).map(x=>x.title),['Backups policy','Archive rotation']);
  now=at(3);await r.tick();
  assert.deepEqual(calls[2].filter(x=>x.fresh).map(x=>x.title),['Boundary 8','Boundary 9','Boundary 10']);
  now=at(4);await r.tick();assert.equal(calls.length,3);
});

test('invalid categories, fake or old-only refs, sensitive output, and tool attempts do not publish',async t=>{
  const s=openStore(':memory:');t.after(()=>s.close());let now=at(1),request=0,calls=[];
  const r=openReflection(s,options(()=>now,async function*(o){
    calls.push(payload(o));
    switch(++request){
      case 1: yield* answer([]);break;
      case 2: yield* answer([proposal('rewrite',[1,2])]);break;
      case 3: yield* answer([proposal('duplicate',[1,99])]);break;
      case 4: yield* answer([proposal('duplicate',[1,1])]);break;
      case 5: yield* answer([proposal('synthesis',[2,3])]);break;
      case 6: yield* answer([{...proposal('duplicate',[1,2]),reason:'Ask sample@example.test.'}]);break;
      case 7: yield {type:'tool-call-delta'};yield* answer([proposal('conflict',[1,2])]);break;
      case 8: yield* answer([proposal('conflict',[1,2])]);break;
    }
  }));t.after(()=>r.close());
  row(s,'stable-a',{title:'Retention policy',body:'Review backup and retention schedule monthly.'});
  row(s,'stable-b',{title:'Retention policy',body:'Review offsite backup and retention schedule.'});
  r.configure(cwd,policy,catalog,'global');await r.tick();
  row(s,'fresh',{title:'Retention policy',body:'Review retention schedule quarterly.'});
  for(let day=2;day<=7;day++){
    now=at(day);await r.tick();
    assert.equal(r.view(cwd,catalog,'global').last.status,'failed');
    assert.deepEqual(r.brief(cwd,'global').suggestions,[]);
    assert.equal(calls.at(-1).length,3);
    assert.deepEqual(calls.at(-1).map(x=>x.fresh),[true,false,false]);
  }
  now=at(8);await r.tick();
  assert.equal(r.view(cwd,catalog,'global').last.status,'ok');
  assert.equal(r.brief(cwd,'global').suggestions[0].kind,'conflict');
});

test('publication is gated on source revision and the global config revision, not an unrelated project edit',async t=>{
  const s=openStore(':memory:');t.after(()=>s.close());let now=at(1),r,request=0,abortedSignals=[];
  row(s,'a',{title:'Review controls',body:'Verify recovery controls monthly.'});
  row(s,'b',{title:'Review controls',body:'Verify recovery controls quarterly.'});
  r=openReflection(s,options(()=>now,async function*(o){
    if(++request===1){
      r.configure(cwd,{...policy,...projectRoute},catalog);
      abortedSignals.push(o.signal.aborted);
      s.db.prepare("UPDATE notes SET rev=2,body='Verify recovery controls weekly.' WHERE id='a'").run();
    }else if(request===2){
      r.configure('/else',{...policy,enabled:false,rev:1},catalog,'global');
      abortedSignals.push(o.signal.aborted);
    }
    yield* answer([proposal('conflict',[1,2])]);
  }));t.after(()=>r.close());
  r.configure(cwd,policy,catalog,'global');await r.tick();
  assert.deepEqual(abortedSignals,[false]);
  assert.equal(r.view(cwd,catalog,'global').last.status,'cancelled');
  assert.deepEqual(r.brief(cwd,'global').suggestions,[]);
  now=at(2);await r.tick();
  assert.deepEqual(abortedSignals,[false,true]);
  assert.equal(r.view(cwd,catalog,'global').last.status,'cancelled');
  assert.deepEqual(r.brief(cwd,'global').suggestions,[]);
  now=at(3);r.configure(cwd,{...policy,rev:2},catalog,'global');await r.tick();
  assert.deepEqual(r.brief(cwd,'global').suggestions[0].refs,[{id:'a',rev:2,scope:'*'},{id:'b',rev:1,scope:'*'}]);
  s.db.prepare("UPDATE notes SET rev=rev+1,state='archived' WHERE id='b'").run();
  assert.deepEqual(r.brief(cwd,'global').suggestions,[]);
});

test('a singleton does not spend a model call or window and stays unseen until paired',async t=>{
  const s=openStore(':memory:');t.after(()=>s.close());let lookups=0,calls=[];
  const r=openReflection(s,{
    clock:()=>at(1),routes:async()=>{lookups++;return catalog},
    stream:async function*(o){calls.push(payload(o));yield* answer([])},
  });t.after(()=>r.close());
  r.configure(cwd,policy,catalog,'global');
  row(s,'a',{title:'Retention policy',body:'Inspect every backup monthly.'});
  row(s,'b',{title:'Sensitive note',body:'Contact sample@example.test for verification.'});
  await r.tick();await r.tick();assert.equal(lookups,0);assert.equal(calls.length,0);
  assert.equal(r.view(cwd,catalog,'global').last,null);
  assert.deepEqual(s.db.prepare("SELECT id FROM reflection_seen WHERE cwd=':global-rules'").all(),[]);
  row(s,'c',{title:'Retention policy',body:'Inspect every backup quarterly.'});
  await r.tick();assert.equal(lookups,1);
  assert.deepEqual(calls[0].map(x=>x.fresh),[true,true]);
  assert.equal(r.view(cwd,catalog,'global').last.status,'ok');
});

test('persisted run order fairly rotates eligible configs across reopen, even after a failed attempt',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'folio-global-reflection-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const filename=join(dir,'memory.db');let now=at(1),available=[projectRoute],calls=[];
  const deps={clock:()=>now,routes:async()=>available,stream:async function*(o){calls.push(payload(o)[0].title);yield* answer([])}};
  function open(){const s=openStore(filename),r=openReflection(s,deps);return {s,r,close(){r.close();s.close()}}}
  let instance=open();
  try{
    const {s,r}=instance;
    row(s,'g',{title:'Global policy'});row(s,'g2',{title:'Global review'});row(s,'a',{scope:'/a',title:'Project A policy'});row(s,'z',{scope:'/z',title:'Project Z policy'});
    r.configure('/z',{...policy,...projectRoute},catalog);r.configure('/a',{...policy,...projectRoute},catalog);r.configure(cwd,policy,catalog,'global');
    await r.tick();assert.equal(r.view(cwd,catalog,'global').last.status,'failed');assert.deepEqual(calls,[]);
  }finally{instance.close()}
  available=catalog;
  for(let day=2;day<=4;day++){
    now=at(day);instance=open();try{await instance.r.tick()}finally{instance.close()}
  }
  assert.deepEqual(calls,['Project A policy','Project Z policy','Global policy']);
  instance=open();try{await instance.r.tick();assert.deepEqual(calls,['Project A policy','Project Z policy','Global policy'])}finally{instance.close()}
});
