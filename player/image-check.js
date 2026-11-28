/* Opt-in browser integration checks: /components?image-check=1#image-surfaces */
(async function(){'use strict';
if(new URLSearchParams(location.search).get('image-check')!=='1')return;
const report=document.createElement('pre');report.id='image-check-results';report.setAttribute('role','status');document.getElementById('image-surfaces').prepend(report);const passed=[];
const assert=(v,label)=>{if(!v)throw Error(label);passed.push(label);report.textContent='RUNNING / '+passed.join('\n');};
const I=GlyphImage,A=GlyphProgram,pixels={width:2,height:2,data:new Uint8ClampedArray([255,0,0,255,0,255,0,255,0,0,255,255,255,255,0,255])},image=I.fromPixels(pixels,{columns:2,rows:2});
let el;try{
 for(const renderer of ['webgl2','canvas']){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=200;const engine=GlyphPlayer.createRenderer(canvas,{renderer,transparent:true,capture:true}),bundle=I.createProgram(A,image,{preset:'plane',size:24}),frame=bundle.sample(0);
  engine.setPointBuffers(frame.descriptor,frame.buffers,frame.colors);engine.render(frame.descriptor,0);
  if(renderer==='webgl2')assert(engine.kind==='webgl2','real WebGL2 is available');
  let data;if(engine.gl){data=new Uint8Array(200*200*4);engine.gl.readPixels(0,0,200,200,engine.gl.RGBA,engine.gl.UNSIGNED_BYTE,data);}else data=canvas.getContext('2d').getImageData(0,0,200,200).data;
  let red=0,green=0,blue=0;for(let i=0;i<data.length;i+=4){if(data[i]>40&&data[i+1]<10&&data[i+2]<10)red++;if(data[i+1]>40&&data[i]<10&&data[i+2]<10)green++;if(data[i+2]>40&&data[i]<10&&data[i+1]<10)blue++;}
  assert(red>0&&green>0&&blue>0,engine.kind+' renders independent red, green and blue cells');engine.dispose();
 }
 el=document.createElement('glyph-image-surface');el.setAttribute('paused','');el.style.cssText='width:200px;height:200px;position:fixed;left:-2000px;top:0';el.configure({image,options:{preset:'ripple'}});document.body.append(el);
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));el.draw();assert(el.stats.instances===4,'native component renders four image cells');
 const saved=el.image;try{el.options={colorField:()=>[NaN,0,0]};}catch{}assert(el.image===saved,'invalid color field preserves the installed image');
 el.setView({yaw:.8});assert(el._scene.camera.yaw===.8,'view changes independently of cell colors');
 const lose=el.engine.gl?.getExtension('WEBGL_lose_context');if(lose){await new Promise(resolve=>{el.canvas.addEventListener('webglcontextlost',resolve,{once:true});lose.loseContext();});await new Promise(resolve=>setTimeout(resolve,150));const restored=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Context restoration timed out')),4000);el.canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(timer);resolve();},{once:true});});lose.restoreContext();await restored;el.draw();assert(el.stats.instances===4&&el.engine.pointColors.get('image')[0]===1,'context restoration retains per-cell RGB');}
 const c=document.createElement('canvas');c.width=4;c.height=2;c.getContext('2d').fillRect(0,0,4,2);const blob=await new Promise(resolve=>c.toBlob(resolve));
 assert(await el.loadFile(blob,{columns:4}),'local PNG decodes into cells');assert(el.image.aspect===2&&el.image.count===8,'local PNG preserves image dimensions and sampling');
 const previous=el.image,pending=el.loadFile(blob,{columns:4});el.cancelLoad();assert(await pending===false&&el.image===previous,'cancelled image decode cannot replace the current surface');
 el.remove();document.body.append(el);el.draw();assert(el.stats.instances===8,'disconnect and reconnect rebuild the image component');
 const program=el.program,grid=el.image,geometry=el._imageBundle.sample(0).buffers.get('image').slice();
 const photoResult=await el.receivePhoto({width:1,height:1,data:new Uint8ClampedArray([0,220,255,255])});
 assert(photoResult.hasPhoto&&photoResult.revision===1,'receivePhoto commits RGB appearance state');
 assert(el.program===program&&el.image===grid&&el._imageBundle.sample(0).buffers.get('image').every((v,i)=>v===geometry[i]),'photo receipt preserves program, grid and geometry');
 assert(el.engine.pointColors.get('image')[2]===1,'photo receipt reaches the real renderer RGB buffer');
 assert((await el.receivePhoto(blob)).hasPhoto&&el.program===program,'local PNG receipt decodes and changes colors on the same program');
 const received=el.appearanceState,oldColors=el._imageBundle.sample(0).colors.get('image').slice();try{await el.receivePhoto({width:1,height:1,data:new Uint8Array(3)});}catch{}
 assert(el.appearanceState.revision===received.revision&&el._imageBundle.sample(0).colors.get('image').every((v,i)=>v===oldColors[i]),'invalid photo preserves state and rendered colors');
 const receiving=el.receivePhoto(blob);el.cancelLoad();assert(await receiving===false&&el.appearanceState.revision===received.revision,'cancelled photo cannot commit color state');
 el.resetPhoto();assert(!el.appearanceState.hasPhoto&&el.program===program,'reset colors restores underlying appearance without replacing geometry');
 // Make the fixture visible so the independent appearance clock runs, even with geometry paused.
 el.style.left='0';el.style.opacity='.001';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 el.photoTransition={duration:.3,mode:'sweep',stagger:.65};let intermediate=false;
 const completed=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Photo transition timed out')),3000);el.addEventListener('glyph-photo-progress',function progress(e){if(e.detail.progress>0&&e.detail.progress<1)intermediate=true;if(e.detail.progress===1){clearTimeout(timer);el.removeEventListener('glyph-photo-progress',progress);resolve();}});if(el.media.matches){clearTimeout(timer);resolve();}});
 await el.receivePhoto({width:1,height:1,data:new Uint8ClampedArray([255,0,255,255])});await completed;
 assert(el.appearance.transitionState.progress===1&&(el.media.matches||intermediate),'real appearance clock flows through intermediate colors while geometry is paused');
 assert(el.program===program&&el.image===grid&&el._imageBundle.sample(0).buffers.get('image').every((v,i)=>v===geometry[i]),'animated receipt preserves every geometry buffer value');


 report.textContent='PASS / '+passed.length+' image component checks\n'+passed.join('\n');
}catch(e){report.textContent='FAIL / '+e.message+'\n'+passed.join('\n');console.error(e);}finally{el?.remove();}
})();
