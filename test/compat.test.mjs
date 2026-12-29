import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {apply} from '../index.js';
const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
const client=readFileSync(new URL('../client.js',import.meta.url),'utf8');
const folioStart=client.indexOf('.folio {');const folioCSS=client.slice(folioStart,client.indexOf('}',folioStart));

test('DSH 0.4 manifest and view layout',()=>{
  assert.match(pkg.engines.dsh,/\^0\.4\.0-rc\.2/);
  assert.doesNotMatch(client,/data-conversation-composer-overlay/);
  assert.match(folioCSS,/flex:\s*1 1 0/);
  assert.match(folioCSS,/margin-block:\s*1px calc\(-1 \* var\(--dsh-composer-height, 152px\)\)/);
  assert.doesNotMatch(folioCSS,/height:\s*100%/);
});

test('DSH 0.4: model routes come from ctx.llm providers and catalogs',async t=>{
  const root={id:'r',session:{header:{id:'r',cwd:'/a',isSeeded:false}}};
  const h={};let registry,rpc;
  const ctx={on:(k,f)=>h[k]=f,workingDirectory:{get:()=>'/a'},
    tools:{include:r=>registry=r,get:(name,agent)=>registry.get(name,agent)},
    systemPrompt:{section:()=>{},context:()=>{}},connection:{fetch:{register:r=>rpc=r.fetch}},
    sessionController:{resolveAgent:async()=>({agent:root})},
    llm:{listProviders:()=>[{id:'alpha'},{id:'broken'}],listModels:async id=>{if(id==='broken')throw Error('down');return [{id:'m1'},{id:'m2'}]},stream(){}},
  };
  apply(ctx,{databasePath:':memory:'});t.after(h.dispose);
  const res=await rpc(new Request('http://localhost/api/folio/dispatch',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sessionId:'r',op:{action:'dreamSettings'}})}));
  const json=await res.json();
  assert.equal(json.ok,true);
  assert.deepEqual(json.value.routes,[{provider:'alpha',model:'m1'},{provider:'alpha',model:'m2'}]);
});
