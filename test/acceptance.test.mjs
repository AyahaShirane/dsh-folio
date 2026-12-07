import test from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '../store.js';
import { makeContext, rootSession, directText } from '../runtime.js';
const actor = {cwd:'/projects/a',session:'A',human:true};
test('冻结的召回哨兵：作用域优先，中文与技术标识有命中，空问题不注入', t=>{
  const s=openStore(':memory:'); t.after(()=>s.close());
  const save=(title,body,scope='project',a=actor)=>s.run(a,{action:'save',title,body,scope,kind:'decision'}).item;
  const p=save('电源测量取样电阻','本项目电源测量采用四端取样电阻以避免引线的影响。');
  const g=save('Podman Quadlet 服务部署','独立服务统一使用 Podman Quadlet，重启后验证服务。','global');
  const b=save('电源测量取样电阻','工装 B 配置不能透露给项目 A。','project',{...actor,cwd:'/projects/b'});
  for(const [q,id] of [['取样电阻',p.id],['怎么部署 Quadlet 服务？',g.id],['Podman',g.id]]) assert.equal(s.run(actor,{action:'search',q}).items[0].id,id);
  assert.throws(()=>s.run(actor,{action:'get',id:b.id}));
  for(const q of ['谢谢','换一个','海龟游泳技巧','继续']) assert.equal(makeContext(s,actor,q),'');
  const ctx=makeContext(s,actor,'取样电阻'); assert.ok(ctx.includes(p.id)); assert.ok(!ctx.includes(b.id));assert.ok(Buffer.byteLength(ctx)<=1024);
});
test('真实直接输入与顶层身份是必要条件',()=>{
  const h={id:'A',isSeeded:false}; const agent={id:'A',session:{header:h}};
  assert.equal(rootSession(agent),true);
  for(const patch of [{parentSession:'P'},{delegationDepth:1},{origin:'subagent'},{isSeeded:true}]) assert.equal(rootSession({id:'A',session:{header:{...h,...patch}}}),false);
  assert.equal(rootSession({}),false);
  for(const kind of ['runtime-context','model','tool','subagent','schedule','goal']) assert.equal(directText({role:'user',source:{kind},content:[{type:'text',text:'我偏好简短'}]}),'');
});
