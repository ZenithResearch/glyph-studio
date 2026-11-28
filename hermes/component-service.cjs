'use strict';
// Shared by UI HTTP and native/MCP callers. This service never evaluates author code.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),definitions=require('./plugin/glyph-studio/component-tools.json');
const fail=(status,code,message)=>{throw Object.assign(Error(message),{status,code});};
async function call(name,args,{typescript,agent}){
 const tool=definitions.find(t=>t.name===name);if(!tool)fail(404,'unknown_tool','Unknown component tool.');
 const props=tool.parameters.properties;
 if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!Object.hasOwn(props,k)))fail(400,'invalid_arguments','Use only documented tool arguments.');
 for(const key of tool.parameters.required||[])if(!Object.hasOwn(args,key))fail(400,'invalid_arguments','Missing '+key+'.');
 for(const [key,value] of Object.entries(args)){const s=props[key];if(s.type==='integer'?(!Number.isSafeInteger(value)||value<(s.minimum??0)):typeof value!=='string'||value.length<(s.minLength??0)||value.length>(s.maxLength??100000)||s.pattern&&!new RegExp(s.pattern).test(value)||s.enum&&!s.enum.includes(value))fail(400,'invalid_arguments','Invalid '+key+'.');}
 if(name==='glyph_component_schema')return {ok:true,version:1,language:'typescript',entry:'defineImageSurface',declarations:fs.readFileSync(path.join(__dirname,'../language/author.d.ts'),'utf8'),example:fs.readFileSync(path.join(__dirname,'../language/examples/image-sheet.glyph.ts'),'utf8'),tools:definitions,preview:'/math#language',semantics:{pixels:'Local browser resources, excluded from source, prompts, saved presets and tool responses.',surface:'Normalized UV + stable cell context + props → finite XYZ.',colorField:'Stable cell context + props → RGB channels in [0,1].',photoTransition:'Optional duration/mode/stagger/easing plus sample(cell,props) → finite blend [0,1] on a separate normalized receipt clock. Preview photo bytes stay local to the isolated worker.',draft:'Source only; revision checked.',save:'Source plus compiler-produced module; no host execution or automatic visual attestation.'}};
 if(name==='glyph_component_read'){if(args.id){const preset=typescript.state.presets.find(p=>p.id===args.id);if(!preset)fail(404,'component_not_found','No such saved TypeScript component.');return {ok:true,preset:structuredClone(preset),revision:typescript.state.revision};}return {ok:true,revision:typescript.state.revision,draft:typescript.draft(),components:typescript.summary()};}
 if(name==='glyph_component_compile')return require('../language/service.cjs').compileRequest({source:args.source});
 if(name==='glyph_component_draft_update'){
  if(args.expected_revision!==typescript.draft().revision)fail(409,'revision_conflict','Read the latest TypeScript draft before editing.');
  const compiled=await require('../language/service.cjs').compileRequest({source:args.source});
  if(!compiled.ok)return {...compiled,applied:false};
  return {ok:true,draft:typescript.commit(args.source,args.expected_revision),manifest:compiled.manifest,applied:true,saved:false,preview:'Pending isolated browser preview.'};
 }
 if(name==='glyph_component_save'){
  if(args.id&&!typescript.state.presets.some(p=>p.id===args.id))fail(404,'component_not_found','Update an existing id or omit id for a new variation.');
  const preset={version:1,kind:'typescript-component',id:args.id||'component-'+crypto.randomUUID(),name:args.name,description:args.description,source:typescript.draft().source};
  const result=await typescript.save({preset,expected_revision:args.expected_revision,expected_draft_revision:args.expected_draft_revision});
  return {ok:true,id:preset.id,revision:result.revision,draft_revision:result.draft.revision,saved:true,validation:'compiled',visualReview:false,imagesSaved:false};
 }
 if(name==='glyph_designer_prompt')return agent.start(args.prompt,args.provider||'hermes','typescript',args.preview_feedback);
 if(name==='glyph_designer_status')return agent.status(undefined,'typescript');
 if(name==='glyph_designer_cancel'){const status=agent.status(undefined,'typescript');if(status.job?.id!==args.job_id||status.job?.target!=='typescript'||status.job?.status!=='running')fail(409,'job_conflict','The named TypeScript job is no longer running.');return agent.cancel();}
}
module.exports={call,definitions};
