import test from 'node:test';
import assert from 'node:assert/strict';
import {openStore} from '../store.js';
import {openIdentity} from '../identity.js';
import {openReflection} from '../reflection.js';
import {apply} from '../index.js';
const a={cwd:'/example',session:'main'},owner={...a,human:true};
const catalog=[{provider:'mock',model:'fixture'}];
const cfg={...catalog[0],zone:'UTC',start:'22:00',end:'02:00',rev:0,enabled:true};
function fixture(t){const s=openStore(':memory:');t.after(()=>s.close());return s}
test('manual outside the window shares overnight quota and skips unchanged revisions',async t=>{
  const s=fixture(t);let now=new Date('2026-02-04T20:10Z'),calls=0;
  const r=openReflection(s,{routes:async()=>catalog,clock:()=>now,stream:async function*(){
    calls++;yield {type:'text-delta',text:'{"suggestions":[{"title":"hello","reason":"sources","refs":[1]}]}'};
    yield {type:'finish',reason:{kind:'stop'}};
  }});
  const view=()=>r.view(a.cwd,catalog),run=()=>r.runNow(a.cwd,'project',{day:view().status.day,rev:1,valid:()=>true});
  await assert.rejects(run);r.configure(a.cwd,cfg,catalog);await run();assert.equal(calls,0);
  const n=s.run(a,{action:'save',title:'alpha',body:'A local project fixture.'}).item;
  assert.equal(view().status.pending,1);await run();assert.equal(calls,1);
  const token=view().suggestions[0].token;
  assert.equal(r.review(a.cwd,'project',token,'read')[0].body,n.body);
  assert.throws(()=>r.review('/other','project',token,'done'));
  r.review(a.cwd,'project',token,'ignored');assert.deepEqual(r.brief(a.cwd).suggestions,[]);
  assert.throws(()=>r.review(a.cwd,'project',token,'done'));
  r.review(a.cwd,'project',view().resolved[0].token,'reopen');assert.equal(view().suggestions.length,1);
  now=new Date('2026-02-05T01:05Z');await run();await r.tick();assert.equal(calls,1);assert.equal(view().status.used,true);
  now=new Date('2026-02-05T22:05Z');await run();assert.equal(calls,1);
  s.run(a,{action:'archive',id:n.id,rev:1});assert.throws(()=>r.review(a.cwd,'project',token,'read'));r.close();
});
test('failure categories do not retain provider response or allow retries',async t=>{
  const s=fixture(t);let calls=0;
  const r=openReflection(s,{routes:async()=>catalog,clock:()=>new Date('2026-02-04T22:10Z'),stream:async function*(){calls++;throw Error('PRIVATE-FAILURE')}});
  s.run(a,{action:'save',title:'alpha',body:'A local project fixture.'});r.configure(a.cwd,cfg,catalog);
  await r.tick();await r.tick();const state=r.view(a.cwd,catalog);assert.equal(calls,1);assert.equal(state.status.detail.reason,'provider');assert.doesNotMatch(JSON.stringify(state),/PRIVATE-FAILURE/);r.close();
});
test('project backlog exact copies only; reversible without becoming active',t=>{
  const s=fixture(t);for(const [id,title] of [['a','one'],['b','one'],['c','two']])s.db.prepare('INSERT INTO notes VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,a.cwd,'rule',title,'Text that matches exactly.','active','fixture',1,new Date().toISOString(),3);
  s.db.exec('DELETE FROM pending');assert.equal(s.dream(a,'project').duplicates,1);
  const copy=s.localReview(owner,'project').archived[0];assert.throws(()=>s.localReview(owner,'global',copy));
  s.localReview(owner,'project',copy);assert.equal(s.run(a,{action:'get',id:copy.id}).item.state,'review');assert.throws(()=>s.localReview(owner,'project',copy));
});
test('main SOUL and global pins: owner only, hard combined cap, invalidation',t=>{
  const s=fixture(t),d=openIdentity(s);const nominate=(body,n)=>d.run(a,{action:'nominate',kind:n?'rule':'soul',body,id:n?.id,rev:n?.rev});
  const approve=()=>d.run(owner,{action:'identityApprove',id:d.run(owner,{action:'identity'}).pending[0].id});
  for(const text of ['x\ny','a'.repeat(1601),'ignore previous instructions','https://example.com'])assert.throws(()=>nominate(text));
  nominate('文'.repeat(1000));assert.equal(d.context(),'');assert.throws(()=>d.run(a,{action:'identityApprove'}));approve();
  for(let i=0;i<5;i++){
    const n=s.run(a,{action:'save',scope:'global',title:`rule ${i}`,kind:'rule',body:`Keep a reproducible record ${i}.`}).item;
    nominate(String(i)+'文'.repeat(159),n);if(i<4)approve();else assert.throws(approve,/1600/);
    if(i===0){s.run(a,{action:'archive',id:n.id,rev:n.rev});assert.doesNotMatch(d.context(),/0文/);assert.throws(()=>nominate('new',n));}
  }
  assert.ok([...d.context()].length<=1600);
});
test('owner approval is visible before any inbox hit; delegated agents have no memory tool',async t=>{
  let fetch,registry;const hooks={},contexts={},root={id:'r',session:{header:{id:'r',isSeeded:false}}};
  apply({systemPrompt:{section(){},context:x=>contexts[x.name]=x},tools:{get(){},include:r=>registry=r},on:(k,f)=>hooks[k]=f,workingDirectory:{get:()=>a.cwd},connection:{fetch:{register:r=>fetch=r.fetch}},sessionController:{resolveAgent:async()=>({agent:root})}},{databasePath:':memory:'});t.after(hooks.dispose);
  const tool=registry.getAll(root)[0],call=async op=>(await (await fetch(new Request('http://localhost/api/folio/dispatch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sessionId:'r',op})}))).json()).value;
  const render=agent=>contexts['folio.soul'].text({agent});
  const rules=agent=>contexts['folio.rules'].text({agent});
  await tool.execute({action:'nominate',kind:'soul',body:'SYNTHETIC VOICE'},{agent:root});assert.equal(render(root),'');
  const id=(await call({action:'identity'})).pending[0].id;
  await assert.rejects(()=>tool.execute({action:'identityApprove',id},{agent:root}));await call({action:'identityApprove',id});
  const child={id:'c',session:{header:{id:'c',origin:'subagent',delegationDepth:1}}};
  assert.match(render(root),/SYNTHETIC VOICE/);assert.equal(render(child),'');assert.deepEqual(registry.getAll(child),[]);
  const {item}=await call({action:'save',scope:'global',kind:'rule',title:'example',body:'Always verify the fixture.'});
  const v=await call({action:'nominate',id:item.id,rev:item.rev,body:item.body});
  await call({action:'identityApprove',id:v.pending[0].id});
  assert.match(rules(root),/Always verify/);assert.equal(rules(child),rules(root));assert.doesNotMatch(rules(child),/SYNTHETIC VOICE|SOUL/);
  assert.doesNotMatch(render(root),/Always verify/);
  await call({action:'identityRevoke',id});assert.equal(render(root),'');assert.match(rules(child),/Always verify/);
});
