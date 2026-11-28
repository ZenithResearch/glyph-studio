(function(){'use strict';
const $=id=>document.getElementById(id),I=GlyphImage,preview=$('image-preview'),source=$('image-source'),ctx=source.getContext('2d',{willReadFrequently:true});let pixels,animate=false,loadEpoch=0,sampledPixels,sampledColumns,sampledImage;
// Code-native source artwork. Image pixels only color the glyph cells in the preview.
function sample(){source.width=600;source.height=750;ctx.fillStyle='#24313c';ctx.fillRect(0,0,600,750);const gradient=ctx.createLinearGradient(0,0,600,750);gradient.addColorStop(0,'#ff672e');gradient.addColorStop(.52,'#f49969');gradient.addColorStop(1,'#8c6cde');ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(300,340,240,0,Math.PI*2);ctx.fill();ctx.save();ctx.beginPath();ctx.arc(300,340,240,0,Math.PI*2);ctx.clip();for(let i=0;i<14;i++){ctx.fillStyle=i%2?'#1d2938':'#d2f171';ctx.fillRect(10,240+i*16,580,7);}ctx.restore();ctx.fillStyle='#d2f171';ctx.font='bold 75px sans-serif';ctx.fillText('ANGLE',42,106);ctx.font='bold 65px sans-serif';ctx.fillText('MATTER',42,666);ctx.font='17px monospace';ctx.fillStyle='#b9cac6';ctx.fillText('PERSPECTIVE IS A MATERIAL.',44,707);ctx.fillStyle='#e9f3da';ctx.beginPath();ctx.arc(455,190,38,0,Math.PI*2);ctx.fill();pixels=ctx.getImageData(0,0,source.width,source.height);}
function field(c){const band=Math.max(0,1-Math.abs(c.u-(.5+.45*Math.sin(c.phase*Math.PI*2)))*7)*.9;return c.color.map((v,i)=>v*(1-band)+[.05,.95,1][i]*band);}
function view(){const degrees=Number($('image-yaw').value);preview.setView({yaw:degrees*Math.PI/180});$('image-yaw-value').textContent=degrees+'°';$('image-view-label').textContent=degrees===0?'FRONT / REFERENCE VIEW':'SIDE VIEW / '+degrees+'°';}
function rebuild(){try{const depth=Number($('image-depth').value),columns=Number($('image-density').value),size=columns===64?12:columns===96?9:7;
 if(sampledPixels!==pixels||sampledColumns!==columns){sampledImage=I.fromPixels(pixels,{columns});sampledPixels=pixels;sampledColumns=columns;}
 preview.configure({image:sampledImage,options:{preset:$('image-preset').value,depth,characters:$('image-glyph').value,size,animate,...($('image-field').checked?{colorField:field}:{})}});view();
 if(animate||$('image-field').checked)preview.play();else preview.pause();
 $('image-depth-value').textContent=depth.toFixed(2);$('image-count').textContent=preview.image.count.toLocaleString()+' COLORED CELLS';$('image-preset-note').textContent=I.presets.find(p=>p.id===$('image-preset').value).description;
 $('image-status').textContent=$('image-field').checked?'The cyan field changes cell RGB directly. Image coordinates stay fixed.':'RGB is sampled into each cell. Turning the surface preserves its image color.';
 }catch(e){$('image-status').textContent=e.message;}}
for(const p of I.presets)$('image-preset').append(new Option(p.name,p.id));$('image-preset').value='anamorphic';
for(const id of ['image-preset','image-density','image-glyph','image-field'])$(id).addEventListener('change',rebuild);$('image-depth').oninput=rebuild;$('image-yaw').oninput=view;
$('image-front').onclick=()=>{$('image-yaw').value='0';view();};$('image-side').onclick=()=>{$('image-yaw').value='58';view();};
$('image-motion').onclick=()=>{animate=!animate;$('image-motion').textContent=animate?'Stop geometry':'Animate geometry';rebuild();};
preview.addEventListener('glyph-error',e=>$('image-status').textContent=e.detail.message);
$('image-file').onchange=async()=>{const file=$('image-file').files[0];if(!file)return;const epoch=++loadEpoch;let bitmap;try{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>32*1024*1024)throw Error('Choose a PNG, JPEG, or WebP under 32 MB.');
 bitmap=await createImageBitmap(file);if(epoch!==loadEpoch)return;if(bitmap.width*bitmap.height>16777216)throw Error('Choose an image under 16 megapixels.');
 // Decode locally, keeping the source dimensions and aspect ratio.
 const staging=document.createElement('canvas');staging.width=bitmap.width;staging.height=bitmap.height;const s=staging.getContext('2d',{willReadFrequently:true});s.drawImage(bitmap,0,0);const next=s.getImageData(0,0,staging.width,staging.height);
 I.fromPixels(next,{columns:Number($('image-density').value)});pixels=next;source.width=bitmap.width;source.height=bitmap.height;ctx.drawImage(bitmap,0,0);$('image-source-name').textContent=file.name;rebuild();
 }catch(e){$('image-status').textContent=e.message;}finally{bitmap?.close();}};
sample();rebuild();
})();
