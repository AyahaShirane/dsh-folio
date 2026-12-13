import test from 'node:test';import assert from 'node:assert/strict';
import {openStore} from '../store.js';import {extractPreference} from '../runtime.js';import {apply} from '../index.js';
const A={cwd:'/a',session:'one',human:false};const B={...A,cwd:'/b'};
function fixture(t){const s=openStore(':memory:');t.after(()=>s.close());return s}
const draft={action:'save',kind:'fact',title:'基准电压',body:'基准设计电压为 12 V。'};

test('DSH 0.3: root-only registry and separate model controller',async t=>{
  const root={id:'r',session:{header:{id:'r',cwd:'/a',isSeeded:false}}};
  const h={};let registry,rpc;
  apply({on:(k,f)=>h[k]=f,workingDirectory:{get:()=>'/a'},
    tools:{include:r=>registry=r,get:(name,agent)=>registry.get(name,agent)},
    systemPrompt:{section:()=>{},context:()=>{}},connection:{fetch:{register:r=>rpc=r.fetch}},
    sessionController:{resolveAgent:async()=>({agent:root})},
    get:key=>key==='modelController'?{catalog:async()=>({groups:[{id:'mock',models:[{id:'m'}]}]})}:undefined,
  },{databasePath:':memory:'});t.after(h.dispose);
  const tool=registry.get('folio_memory',root);assert.equal(tool.name,'folio_memory');
  assert.deepEqual(registry.getAll(root),[tool]);assert.equal(registry.get('other',root),undefined);
  for(const scope of [undefined,{},...['parentSession','isSeeded'].map(key=>({id:'r',session:{header:{...root.session.header,[key]:true}}}))]){
    assert.deepEqual(registry.getAll(scope),[]);assert.equal(registry.get(tool.name,scope),undefined);
  }
  const result=await rpc(new Request('http://localhost/api/folio/dispatch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sessionId:'r',op:{action:'dreamSettings'}})}));
  assert.deepEqual((await result.json()).value.routes,[{provider:'mock',model:'m'}]);
});
test('同题冲突隔离；明确选择版本；修改必须 CAS',t=>{const s=fixture(t),n=s.run(A,draft).item;
  assert.equal(s.run(A,draft).item.id,n.id);const r=s.run(A,{...draft,body:'基准设计电压为 24 V。'}).item;
  assert.equal(r.state,'review');assert.equal(s.run(A,{action:'search',q:'基准电压'}).total,0);
  assert.throws(()=>s.run(A,{action:'update',id:n.id,rev:1,body:'不可静默改写电压。'}));
  s.run(A,{action:'restore',id:r.id,rev:r.rev});assert.throws(()=>s.run(A,{action:'restore',id:n.id,rev:2}));
  assert.equal(s.run(A,{action:'archive',id:r.id,rev:2}).item.state,'archived');
  assert.equal(s.run(A,{action:'list',state:'active'}).total,0);assert.equal(s.run(B,{action:'list',state:'review'}).total,0);
});
test('未归类仅限人，隐藏项不可由 ID 或写入端点访问',t=>{const s=fixture(t);const n=s.run(A,draft).item;
  s.db.prepare("UPDATE notes SET scope=':unassigned',state='review' WHERE id=?").run(n.id);
  for(const arg of [{action:'get',id:n.id,scope:'unassigned'},{action:'assign',id:n.id,rev:1,scope:'global'},{action:'list',scope:'unassigned'}])assert.throws(()=>s.run(A,arg));
  const op={...A,human:true};assert.equal(s.run(op,{action:'get',id:n.id,scope:'unassigned'}).item.id,n.id);
  assert.equal(s.run(op,{action:'assign',id:n.id,rev:1,scope:'project'}).item.scope,A.cwd);
  s.db.exec("UPDATE notes SET state='hidden'");for(const action of ['get','restore','update','archive'])assert.throws(()=>s.run(op,{action,id:n.id,rev:2}));
  assert.equal(s.run(op,{action:'list'}).total,0);
});
test('自动画像保留直接证据，两次不同会话才提升，不复活归档项',t=>{const s=fixture(t);
  for(const v of ['例如我偏好英文回复','我偏好这次使用中文','“我偏好中文”','我偏好中文？','I prefer it for now'])assert.equal(extractPreference(v),null);
  const p=extractPreference('全局：我偏好用中文回答。');assert.equal(p.scope,'global');
  const observe=(a,id)=>s.observe(a,p.title,p.body,id,p.scope).item;
  const n=observe(A,'message-1');assert.equal(n.state,'review');observe(A,'message-2');assert.equal(s.dream(A).profiles,0);
  observe({...A,session:'two'},'message-3');assert.equal(s.dream(A).profiles,1);
  const profile=s.run(B,{action:'profile'}).items;assert.equal(profile.length,1);assert.equal(profile[0].id,n.id);
  s.run(A,{action:'archive',id:n.id,rev:profile[0].rev});assert.equal(observe({...A,session:'three'},'message-4'),undefined);
  for(const body of ['短','-----BEGIN PRIVATE KEY-----','重复'.repeat(100)])assert.throws(()=>s.run(A,{...draft,body}));
});
test('Host: 管理 RPC 验权、同一业务入口、非人输入清空、并行旧插件不注入、子代理工具不可见',async t=>{
 const handlers={},root={id:'root',session:{header:{id:'root',isSeeded:false}}};const child={id:'kid',session:{header:{id:'kid',isSeeded:false,parentSession:'root'}}};let legacy=false,tool,when,provider,rpc;
 const ctx={on:(k,f)=>handlers[k]=f,workingDirectory:{get:()=>'/a'},tools:{get:()=>legacy?{}:undefined,register:(t,opt)=>{tool=t;when=opt.when}},systemPrompt:{section:()=>{},context:c=>provider=c},connection:{fetch:{register:route=>rpc=route.fetch}},sessionController:{resolveAgent:async id=>({agent:id==='root'?root:child})}};
 apply(ctx,{databasePath:':memory:'});t.after(()=>handlers.dispose());const signal=new AbortController().signal;
 const dispatch=async(op,json=true)=>(await rpc(new Request('http://localhost/api/folio/dispatch',{method:'POST',headers:{'Content-Type':json?'application/json':'text/plain'},body:JSON.stringify({sessionId:'root',op}),signal}))).json();
 assert.equal((await dispatch(draft,false)).ok,false); const made=await dispatch(draft);assert.ok(made.ok);
 const search=await tool.execute({action:'search',q:'基准电压'},{agent:root}); assert.equal(search.items[0].id,made.value.item.id);
 assert.equal(when({agent:child}),false);await assert.rejects(()=>tool.execute({action:'list'},{agent:child}));
 const claim=(agent,kind='user')=>handlers['agent/inbox/claimed']({agent,message:{role:'user',id:'q',source:{kind},content:[{type:'text',text:'基准电压'}]}});
 claim(root);assert.ok(provider.text({agent:root}).includes(made.value.item.id));claim(child);assert.equal(provider.text({agent:child}),'');
 legacy=true;assert.equal(provider.text({agent:root}),'');legacy=false;claim(root,'subagent');assert.equal(provider.text({agent:root}),'');
});

test('常驻系统段与命中无关，不包含私有记录，子会话/旧提供方/未获工具的步骤不渲染',async t=>{
 const root={id:'r',session:{header:{id:'r',isSeeded:false}}};const hooks={},sections=[];let tool,context,legacy=false;
 const ctx={on:(k,v)=>hooks[k]=v,workingDirectory:{get:()=>'/private'},tools:{get:(n,a,set)=>n==='memory_save'?legacy:n==='folio_memory'&&set?.allows!==false?tool:undefined,register:v=>tool=v},systemPrompt:{section:s=>sections.push(s),context:c=>context=c},connection:{fetch:{register:()=>{}}}};
 apply(ctx,{databasePath:':memory:'});t.after(hooks.dispose);assert.equal(sections.length,1);const s=sections[0];assert.equal(s.name,'folio.memory-practice');const main=s.text({agent:root});assert.match(main,/folio_memory/);assert.match(main,/search/i);assert.match(main,/save/i);assert.ok(Buffer.byteLength(main)<1024);assert.equal(context.text({agent:root}),'');
 await tool.execute({action:'save',title:'PRIVATE-SENTINEL',body:'这是假想的私密条目，绝不能进入常驻提示。'},{agent:root});assert.equal(s.text({agent:root}),main);assert.doesNotMatch(main,/PRIVATE-SENTINEL|私密条目/);
 for(const header of [{parentSession:'p'},{origin:'subagent'},{isSeeded:true}])assert.equal(s.text({agent:{...root,session:{header:{...root.session.header,...header}}}}),'');assert.equal(s.text({}),'');assert.equal(s.text({agent:root,toolSet:{allows:false}}),'');legacy=true;assert.equal(s.text({agent:root}),'');
});
