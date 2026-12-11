import test from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '../store.js';
import { apply } from '../index.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const a={cwd:'/synthetic/project',session:'root'};
const title='核对测量依据', body='记录仪器量程，并先扣除探头的固定偏移。';
function seed(s,id,{scope='*',kind='rule',state='active',text=body,name=title,priority=3}={}){
  s.db.prepare('INSERT INTO notes VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,scope,kind,name,text,state,'fixture',1,'2026-12-11T00:00:00.000Z',priority);
}
const list=s=>Object.fromEntries(s.db.prepare('SELECT id,state FROM notes').all().map(r=>[r.id,r.state]));
const tidy=s=>s.run(a,{action:'dream',scope:'global'});

test('global pass reads old records outside pending; only exact global copies are archived, and undo returns to review',t=>{
  const s=openStore(':memory:',{clock:()=>Date.parse('2026-12-12T00:00:00Z')});t.after(()=>s.close());
  seed(s,'keeper',{priority:5});seed(s,'copy');seed(s,'negation',{text:'记录仪器量程，但不要扣除探头的固定偏移。'});
  seed(s,'other-title',{name:'一项不同适用条件'});seed(s,'other-kind',{kind:'decision'});seed(s,'project',{scope:a.cwd});seed(s,'hidden',{state:'hidden'});seed(s,'review',{state:'review'});seed(s,'unassigned',{scope:':unassigned'});
  s.db.exec('DELETE FROM pending');
  assert.deepEqual(tidy(s),{reviewed:2,duplicates:1,conflicts:0,profiles:0});
  assert.deepEqual(list(s),{keeper:'active',copy:'archived',negation:'active','other-title':'active','other-kind':'active',project:'active',hidden:'hidden',review:'review',unassigned:'active'});
  const audit=s.db.prepare('SELECT reason,previous FROM changes WHERE id=?').get('copy');assert.equal(audit.reason,'global-rule-exact:keeper');assert.equal(JSON.parse(audit.previous).body,body);
  assert.throws(()=>s.run(a,{action:'restore',id:'copy',rev:1}));
  assert.equal(s.run(a,{action:'restore',id:'copy',rev:2}).item.state,'review');
  assert.equal(tidy(s).duplicates,0);s.dream(a);assert.equal(list(s).negation,'active');assert.equal(list(s).keeper,'active');assert.equal(list(s).copy,'review');
});

test('explicit project tidy never touches the global queue',t=>{
  const s=openStore(':memory:');t.after(()=>s.close());
  for(const id of ['a','b'])seed(s,id,{kind:'decision'});
  assert.equal(s.run(a,{action:'dream',scope:'project'}).reviewed,0);
  assert.deepEqual(list(s),{a:'active',b:'active'});
  assert.equal(s.run(a,{action:'dream'}).duplicates,1);
});

test('dedup preserves independent verification, does not touch disputed or sensitive groups, and limits writes',t=>{
  const s=openStore(':memory:',{clock:()=>Date.parse('2026-12-12T00:00:00Z')});t.after(()=>s.close());
  for(let i=0;i<21;i++)seed(s,`dup${i}`,{priority:i===0?5:3});
  for(const [id,outcome] of [['dup1','confirmed'],['dup2','confirmed']])s.run(a,{action:'verify',id,rev:1,outcome,evidenceDate:'2026-12-11',evidenceSource:'record',evidence:'合成测试的独立公开来源及编号。'});
  for(const id of ['uncertain','counterpart'])seed(s,id,{name:'未确定的检查'});
  s.run(a,{action:'verify',id:'uncertain',rev:1,outcome:'uncertain',evidenceDate:'2026-12-11',evidenceSource:'record',evidence:'合成测试的相反来源及编号。'});
  for(const id of ['secret1','secret2'])seed(s,id,{text:'-----BEGIN PRIVATE KEY-----'});
  assert.equal(tidy(s).duplicates,16);assert.equal(tidy(s).duplicates,3);assert.equal(tidy(s).duplicates,0);
  const active=Object.entries(list(s)).filter(([,v])=>v==='active').map(([id])=>id).sort();assert.deepEqual(active,['counterpart','dup1','dup2','secret1','secret2','uncertain']);
});

test('turn hook runs once for a direct root, not on delegated work or without human input',t=>{
  const dir=mkdtempSync(join(tmpdir(),'folio-global-'));
  const databasePath=join(dir,'folio.db');t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const seeded=openStore(databasePath);seed(seeded,'a');seed(seeded,'b');seeded.close();
  const hooks={};const agent={id:'root',session:{header:{id:'root',cwd:a.cwd,isSeeded:false}}};
  const ctx={on:(k,f)=>hooks[k]=f,workingDirectory:{get:()=>a.cwd},tools:{get:()=>undefined,register(){}},systemPrompt:{section(){},context(){}},connection:{fetch:{register(){}}},llm:{stream(){throw Error('no model calls')}}};
  apply(ctx,{databasePath});t.after(()=>hooks.dispose());
  const inspect=openStore(databasePath);t.after(()=>inspect.close());
  hooks['agent/turn-stopping']({agent});assert.equal(list(inspect).b,'active');
  const claim=agent=>hooks['agent/inbox/claimed']({agent,message:{role:'user',source:{kind:'user'},content:[{type:'text',text:'Synthetic check'}]}});
  const child={id:'child',session:{header:{id:'child',cwd:a.cwd,isSeeded:false,parentSession:'root'}}};claim(child);hooks['agent/turn-stopping']({agent:child});assert.equal(list(inspect).b,'active');
  claim(agent);hooks['agent/turn-stopping']({agent});assert.equal(list(inspect).b,'archived');
  seed(inspect,'c');hooks['agent/turn-stopping']({agent});assert.equal(list(inspect).c,'active');
});
