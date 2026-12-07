import {test} from 'node:test';import assert from 'node:assert/strict';import {openStore} from '../store.js';
test('model-led filing requires the bound origin + cwd, evidence, allowlist and matching revision; single-step undo preserves source',t=>{
 const s=openStore(':memory:');t.after(()=>s.close());const a={cwd:'/steward',origin:'/steward',session:'parent'},b={...a,origin:'/elsewhere'};
 s.db.exec("INSERT INTO curator_grant VALUES('/steward'); INSERT INTO curator_target VALUES('/meter'); INSERT INTO notes VALUES('legacy',':unassigned','project','校准项目','旧测试表明基准电源选型已更换。','review','mneme:memories',1,'2026-01-01',3)");
 const file={action:'assign',id:'legacy',target:'/meter',rev:1,reason:'旧记录明确记录仪表校准项目决策。'};
 assert.equal(s.run(b,{action:'inbox'}).total,0);assert.throws(()=>s.run(b,file));assert.throws(()=>s.run(a,{...file,reason:''}));assert.throws(()=>s.run(a,{...file,target:'/other'}));
 assert.equal(s.run(a,{action:'inbox'}).total,1);const n=s.run(a,file).item;assert.equal(n.state,'active');assert.equal(n.scope,'/meter');assert.throws(()=>s.run(a,{action:'get',id:'legacy'}));assert.equal(s.run(a,{action:'inbox'}).total,0);
 assert.throws(()=>s.run(b,{action:'undoAssign',id:'legacy',rev:2}));assert.throws(()=>s.run(a,{action:'undoAssign',id:'legacy',rev:1}));const prior=s.run(a,{action:'undoAssign',id:'legacy',rev:2}).item;assert.equal(prior.scope,':unassigned');assert.equal(prior.rev,3);assert.equal(prior.state,'review');
 const audit={id:'legacy',scope:'unassigned'};const archived=s.run(a,{...audit,action:'archive',rev:3}).item;assert.equal(archived.state,'archived');assert.throws(()=>s.run(b,{...audit,action:'restore',rev:4}));assert.throws(()=>s.run(a,{...audit,action:'restore',rev:3}));const back=s.run(a,{...audit,action:'restore',rev:4}).item;assert.equal(back.state,'review');assert.equal(back.scope,':unassigned');assert.equal(s.run(a,{action:'inbox'}).total,1);assert.equal(s.assess(back).eligible,false);
});
