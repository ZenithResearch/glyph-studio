'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),readline=require('node:readline'),{spawn}=require('node:child_process');
const {compile}=require('./language/compiler.cjs'),A=require('./player/program.js'),F=require('./player/flow-core.js'),I=require('./player/image-surface.js'),{createBridge}=require('./hermes/bridge.cjs');
const source=fs.readFileSync('language/examples/image-sheet.glyph.ts','utf8'),compiled=compile(source);
assert(compiled.ok,JSON.stringify(compiled.diagnostics));assert.equal(compiled.manifest.componentKind,'image-surface');assert(compiled.manifest.runtime.includes('glyph-image'));
const create=new Function(compiled.previewSource+'\nreturn create;')(),image=I.fromPixels(I.samplePixels(),{columns:80,rows:100}),product=create(A,F,{}, {imageAPI:I,image});
assert.equal(product.metadata.kind,'image-surface');assert.equal(product.sample(.2).colors.get('image').length,24000);assert.throws(()=>create(A,F),/local/);
const state=F.prepare(F.definition(product.component),product.component.initial,.8,'illuminate').state,geometry=product.sample(.25).buffers.get('image').slice(),original=product.sample(.25).colors.get('image').slice();product.program.setParams(product.params(state));const lit=product.sample(.25);assert.deepEqual(lit.buffers.get('image'),geometry);assert.notDeepEqual(lit.colors.get('image'),original);
assert.equal(compile(source.replace('return [(u-.5)*c.width*(5-z)/5,(.5-v)*c.height*(5-z)/5,z]','return [u,v]')).ok,false);
assert.equal(compile(source.replace('c.color[0]*(1-band)+.05*band','"red"')).ok,false);
assert.equal(compile('(globalThis as any).__imageHostExecution=true;\n'+source).ok,true);assert.equal(globalThis.__imageHostExecution,undefined);
(async()=>{const directory=fs.mkdtempSync(path.join(os.tmpdir(),'glyph-image-author-'));let bridge,child;try{
 bridge=createBridge({directory});const info=await bridge.start(0),connection=JSON.parse(fs.readFileSync(info.connection_file)),headers={Authorization:'Bearer '+connection.token,'Content-Type':'application/json'};
 async function tool(name,args={}){const response=await fetch(info.url+'/api/tool',{method:'POST',headers,body:JSON.stringify({name,arguments:args})});return {status:response.status,value:await response.json()};}
 assert.equal((await fetch(info.url+'/api/tool',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'glyph_component_read'})})).status,401);
 const schema=await tool('glyph_component_schema');assert.equal(schema.value.tools.length,8);assert(schema.value.example.includes('defineImageSurface'));
 const before=bridge.typescript.draft(),snapshot=bridge.snapshot().scene;
 const invalid=await tool('glyph_component_draft_update',{source:source.replace('c.color[0]*(1-band)+.05*band','"red"'),expected_revision:before.revision});assert.equal(invalid.value.ok,false);assert.deepEqual(bridge.typescript.draft(),before);
 const valid=await tool('glyph_component_draft_update',{source,expected_revision:before.revision});assert.equal(valid.value.applied,true);assert.equal(valid.value.saved,false);
 assert.equal((await tool('glyph_component_draft_update',{source,expected_revision:before.revision})).status,409);
 // A concurrent manual edit during compilation wins; the older proposal cannot overwrite it.
 const revision=bridge.typescript.draft().revision,pending=tool('glyph_component_draft_update',{source:source+'\n// proposal',expected_revision:revision});await new Promise(resolve=>setTimeout(resolve,40));bridge.typescript.commit(source+'\n// concurrent',revision);assert.equal((await pending).status,409);
 const draft=bridge.typescript.draft(),saved=await tool('glyph_component_save',{name:'Local image sheet',description:'Reusable math, no image bytes',expected_revision:0,expected_draft_revision:draft.revision});assert.equal(saved.value.saved,true);assert.equal(saved.value.imagesSaved,false);assert.equal(saved.value.visualReview,false);
 const read=await tool('glyph_component_read',{id:saved.value.id});assert.equal(read.value.preset.source,draft.source);assert.equal(read.value.preset.compiled.manifest.componentKind,'image-surface');
 assert.equal((await tool('glyph_component_save',{id:saved.value.id,name:'Stale',description:'',expected_revision:0,expected_draft_revision:draft.revision})).status,409);
 assert.equal((await tool('glyph_component_save',{id:'component-unknown',name:'Unknown',description:'',expected_revision:1,expected_draft_revision:draft.revision})).status,404);
 assert.equal((await tool('glyph_component_read',{extra:1})).status,400);assert.equal((await tool('glyph_designer_cancel',{job_id:'wrong'})).status,409);assert.deepEqual(bridge.snapshot().scene,snapshot);
 child=spawn(process.execPath,['hermes/studio-mcp.cjs'],{env:{...process.env,GLYPH_STUDIO_SCOPE:'components',GLYPH_STUDIO_CONNECTION:info.connection_file},stdio:['pipe','pipe','pipe']});let id=0;const waiting=new Map(),lines=readline.createInterface({input:child.stdout});lines.on('line',line=>{const result=JSON.parse(line);waiting.get(result.id)?.(result.result);waiting.delete(result.id);});
 const rpc=(method,params={})=>new Promise((resolve,reject)=>{const next=++id,timer=setTimeout(()=>reject(Error('MCP timed out')),10000);waiting.set(next,v=>{clearTimeout(timer);resolve(v);});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:next,method,params})+'\n');});
 assert.equal((await rpc('initialize')).serverInfo.name,'glyph-studio-components');const tools=(await rpc('tools/list')).tools;assert.equal(tools.length,8);assert.equal(tools.find(t=>t.name==='glyph_component_save').annotations.readOnlyHint,false);assert.equal(tools.find(t=>t.name==='glyph_component_read').annotations.readOnlyHint,true);
 const result=await rpc('tools/call',{name:'glyph_component_read',arguments:{id:saved.value.id}});assert.equal(result.isError,false);assert.equal(JSON.parse(result.content[0].text).preset.source,draft.source);
 const compileResult=await rpc('tools/call',{name:'glyph_component_compile',arguments:{source}});assert.equal(JSON.parse(compileResult.content[0].text).manifest.componentKind,'image-surface');
 assert.equal((await rpc('tools/call',{name:'glyph_studio_apply',arguments:{}})).isError,true);
 const reloaded=new (require('./hermes/typescript-store.cjs').TypeScriptStore)(directory);assert.equal(reloaded.read().presets[0].source,draft.source);
 console.log('PASS typed image math/RGB and independent fields, local resources, no compiler execution, authenticated semantic tools, revision races, source-preserving save/reload and real opt-in MCP scope');
}finally{child?.kill();if(bridge?.server.listening)await bridge.close();fs.rmSync(directory,{recursive:true,force:true});}})().catch(error=>{console.error(error);process.exitCode=1;});
