/* Runs only in an opaque-origin, network-disabled preview worker. */
(()=>{'use strict';
const send=postMessage.bind(globalThis),A=GlyphProgram,F=GlyphFlowCore;
let product,program,component,state,from=[],transitionAt=0;
function layout(){return component?F.organized(component,state,{width:600,height:170}):[];}
function sync(){if(component)program.setParams(product.params?product.params(state):state);}
function sample(phase){return product.sample?product.sample(phase):program.sample(phase);}
function frame(phase){const sampled=sample(phase),buffers=[...sampled.buffers].map(([id,array])=>[id,array.slice()]),colors=sampled.colors?[...sampled.colors].map(([id,array])=>[id,array.slice()]):null,target=layout(),progress=Math.min(1,(performance.now()-transitionAt)/((component?.motion.duration||1)*1000));const prior=new Map(from.map(m=>[m.id,m]));const marks=target.map(m=>F.morph(prior.get(m.id)||m,m,progress,component.motion));send({type:'frame',descriptor:sampled.descriptor,phase,buffers,colors,marks,photoTransition:product.appearance?.transitionState},[...buffers,...(colors||[])].map(([,a])=>a.buffer));}
onmessage=e=>{try{const m=e.data;if(m.type==='init'){
 let resources;if(globalThis.GlyphImage){const I=GlyphImage;let image;resources={imageAPI:I,get image(){if(!image){const p=m.imagePixels||I.samplePixels();if(!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<2||p.height<2||p.width*p.height>12000||!p.data||p.data.length!==p.width*p.height*4)throw Error('Preview images allow at most 12000 RGBA cells.');image=I.fromPixels({...p,data:new Uint8ClampedArray(p.data)},{columns:p.width,rows:p.height});}return image;}};}
 product=new Function('A','F','resources','"use strict";\n'+m.source+'\nreturn create(A,F,undefined,resources);')(A,F,resources);
 if(product?.metadata?.kind==='image-surface')product=GlyphImage.photoBehavior(product,{transition:product.photoTransition||{duration:2.8,mode:'radial',stagger:.7}});
 if(!product||!(product.program instanceof A.Program))throw Error('create(A,F) must return {program: new A.Program(...)}.');
 program=product.program;if(program.entries.reduce((n,e)=>n+e.buffer.length/6,0)>12000)throw Error('Studio previews allow at most 12000 points.');
 component=product.component?F.definition(product.component):null;state=component?.initial??null;sync();
 const audit=program.audit({frames:8});if(component){layout();F.morph({x:0,y:0,z:0},{id:'audit',x:1,y:1,z:1},.5,component.motion);}
 send({type:'ready',audit,signature:component?.interface?.describe()||null,state});frame(0);
 }else if(m.type==='frame'){if(product.appearance)product.appearance.advance(m.elapsed||0);frame(m.phase);}
 else if(m.type==='photoReset'){if(!product.appearance)throw Error('Compile an image component first.');const result=product.appearance.invoke('resetPhoto',{});send({type:'photoReceipt',requestId:m.requestId,result,transition:product.appearance.transitionState});frame(m.phase||0);}
 else if(m.type==='photo'){
 if(!product.appearance)throw Error('Compile an image-surface component to receive photo colors.');
 const p=m.pixels;if(!p||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width*p.height>12000||!p.data||p.data.length!==p.width*p.height*4)throw Error('Photo previews allow at most 12000 RGBA pixels.');
 const result=product.appearance.invoke('receivePhoto',product.appearance.offer({...p,data:new Uint8ClampedArray(p.data)}));if(m.reducedMotion)product.appearance.seek(1);send({type:'photoReceipt',requestId:m.requestId,result,transition:product.appearance.transitionState});frame(m.phase||0);
 }
 else if(m.type==='invoke'){
 if(!component?.interface)throw Error('This program has no component interface.');
 const next=F.prepare(component,state,m.payload,m.method),previousState=state,previousParams=program.params;
 const previous=layout();try{state=next.state;sync();layout();sample(m.phase||0);}catch(error){state=previousState;program.setParams(previousParams);throw error;}
 from=previous;transitionAt=performance.now();send({type:'receipt',requestId:m.requestId,method:m.method,result:next.result,state,signature:component.interface.describe()});frame(m.phase||0);
 }
 }catch(error){send({type:'error',message:String(error.message||error).slice(0,1000)});}};
})();
