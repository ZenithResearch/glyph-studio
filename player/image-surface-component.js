/* Image surfaces are ordinary optional Program components; no camera or face dependency. */
(function(root){'use strict';const I=root.GlyphImage,A=root.GlyphProgram;
class GlyphImageSurface extends A.GlyphProgramElement{
 constructor(){super();this._imageOptions={};this._imageLoad=0;this._appearanceEpoch=0;}
 configure({image=this.image,options=this._imageOptions}={}){const validated=I.options(options),next=I.createProgram(A,image,validated);this.cancelLoad();this._installed=null;this._imageBundle=next;this._appearanceEpoch++;this._photoFailed=false;this._imageOptions=validated;this.program=next.program;this.draw();return this;}
 set image(value){this.configure({image:value});}
 get image(){return this._imageBundle?.image||null;}
 set options(value){const validated=I.options(value);if(this.image)this.configure({options:validated});else this._imageOptions=validated;}
 get options(){return {...this._imageOptions,camera:this._imageOptions.camera?{...this._imageOptions.camera}:undefined};}
 installComponent(create,{flowCore,props={}}={}){if(typeof create!=='function'||!flowCore||!this.image)throw Error('Supply a compiled create function, flowCore, and a local image first.');const product=create(A,flowCore,props,{imageAPI:I,image:this.image});if(!(product?.program instanceof A.Program)||typeof product.sample!=='function'||product.metadata?.kind!=='image-surface')throw Error('Install a compiled defineImageSurface component.');product.sample(0);const definition=product.component?flowCore.definition(product.component):null;this.cancelLoad();this._installed={product,flowCore,definition,state:definition?.initial??null};this._imageBundle=product;this._appearanceEpoch++;this._photoFailed=false;this.program=product.program;this.draw();return this;}
 get interface(){return this._installed?.definition?.interface.describe()||null;}
 get state(){return this._installed?structuredClone(this._installed.state):null;}
 invoke(method,payload){const instance=this._installed;if(!instance?.definition)throw Error('Install a typed image component first.');const next=instance.flowCore.prepare(instance.definition,instance.state,payload,method),previous=this.program.params;try{this.program.setParams(instance.product.params?instance.product.params(next.state):next.state);instance.product.sample(this.frame/this.total);}catch(e){this.program.setParams(previous);throw e;}instance.state=next.state;this.draw();return structuredClone(next.result);}
 get appearance(){if(!this._imageBundle)throw Error('Configure the receiving component first.');if(!this._imageBundle.appearance)this._imageBundle=I.photoBehavior(this._imageBundle,{transition:this._photoTransition});return this._imageBundle.appearance;}
 set photoTransition(value){const next=I.photoTransition(value);this._imageBundle?.appearance?.configureTransition(next);this._photoTransition=next;}
 get photoTransition(){return this._photoTransition?{...this._photoTransition}:undefined;}
 get appearanceState(){return this.appearance.state;}
 invokeAppearance(method,payload){const result=this.appearance.invoke(method,payload);this.cancelLoad();this._photoFailed=false;this._photoLast=0;this.draw();this.updatePlayback();this.dispatchEvent(new CustomEvent('glyph-appearance-change',{detail:result}));return result;}
 updatePlayback(){super.updatePlayback();this.updatePhotoPlayback();}
 updatePhotoPlayback(){const a=this._imageBundle?.appearance;if(this._photoFailed||!a?.transitionState.active||!this.isConnected||!this.visible||document.hidden){cancelAnimationFrame(this._photoAnimation);this._photoAnimation=0;this._photoLast=0;return;}if(this.media.matches){cancelAnimationFrame(this._photoAnimation);this._photoAnimation=0;this._photoLast=0;a.seek(1);this.draw();this.dispatchEvent(new CustomEvent('glyph-photo-progress',{detail:a.transitionState}));return;}if(!this._photoAnimation)this._photoAnimation=requestAnimationFrame(now=>{this._photoAnimation=0;try{const elapsed=this._photoLast?Math.min(.1,(now-this._photoLast)/1000):0;this._photoLast=now;a.advance(elapsed);this.draw();this.dispatchEvent(new CustomEvent('glyph-photo-progress',{detail:a.transitionState}));this.updatePhotoPlayback();}catch(e){this._photoLast=0;this._photoFailed=true;this.error(e);}});}
 async stagePhoto(input){
  const appearance=this.appearance,epoch=++this._imageLoad;if(!(input instanceof Blob))return appearance.offer(input);
  if(input.size>32*1024*1024||!['image/png','image/jpeg','image/webp'].includes(input.type))throw Error('Choose a PNG, JPEG, or WebP under 32 MB.');
  const bitmap=await createImageBitmap(input);try{if(epoch!==this._imageLoad)return null;if(bitmap.width*bitmap.height>16777216)throw Error('Choose an image under 16 megapixels.');const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);if(epoch!==this._imageLoad)return null;return appearance.offer(pixels);}finally{bitmap.close();}
 }
 async receivePhoto(input){const appearance=this.appearance,epoch=this._imageLoad+1,payload=await this.stagePhoto(input);return payload&&epoch===this._imageLoad&&this._imageBundle?.appearance===appearance?this.invokeAppearance('receivePhoto',payload):false;}
 resetPhoto(){this.cancelLoad();return this.invokeAppearance('resetPhoto',{});}
 appearanceAdapter(){return {element:this,describe:()=>({kind:'appearance-behavior',name:'Image color receiver',description:'A local photo changes RGB state on existing cells; surface geometry and component logic remain intact.',interface:this.appearance.describe(),interfaceRevision:this._appearanceEpoch,revision:this.appearanceState.revision,ready:!!this._imageBundle}),read:()=>this.appearanceState,invoke:(method,payload)=>({result:this.invokeAppearance(method,payload)})};}
 setView({yaw=0,pitch=0,distance=5}={}){const camera=I.options({camera:{yaw,pitch,distance}}).camera;if(this._scene){Object.assign(this._scene.camera,camera);this.draw();}}
 async loadFile(file,sampling={}){
  if(!(file instanceof Blob)||file.size>32*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPEG, or WebP image under 32 MB.');
  const epoch=++this._imageLoad,bitmap=await createImageBitmap(file);try{
   if(epoch!==this._imageLoad)return false;if(bitmap.width*bitmap.height>16777216)throw Error('Choose an image under 16 megapixels.');
   const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);
   const image=I.fromPixels(ctx.getImageData(0,0,canvas.width,canvas.height),sampling);if(epoch!==this._imageLoad)return false;this.image=image;return true;
  }finally{bitmap.close();}
 }
 cancelLoad(){this._imageLoad++;}
 disconnectedCallback(){this.cancelLoad();cancelAnimationFrame(this._photoAnimation);this._photoAnimation=0;this._photoLast=0;super.disconnectedCallback();}
 draw(){if(!this._imageBundle||!this.engine)return;try{const phase=this.frame/this.total,frame=this._imageBundle.sample(phase);this._buffers=frame.buffers;this.engine.setPointBuffers(this._scene,frame.buffers,frame.colors);this.engine.render(this._scene,phase);this.positionAnchors(phase);}catch(e){this.pause();this.error(e);}}
}
if(!customElements.get('glyph-image-surface'))customElements.define('glyph-image-surface',GlyphImageSurface);
})(globalThis);
