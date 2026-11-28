/* Bounded, geometry-only calibration history. Playback interpolates saved fits, never trains a model. */
(function(root){'use strict';
const node=typeof module!=='undefined'&&module.exports,F=node?require('./face-shape.js'):root.GlyphFaceShape,C=node?require('./capture.js'):root.GlyphCapture,KEYS=['front','left','right','up','down'];
function decode(value){
 const fail=()=>{throw Error('Invalid face scan replay version 1.');};
 if(!value||value.type!=='glyph-face-scan-replay'||value.version!==1||value.method!=='rgb-multiview-landmarks-v1'||value.depth!=='estimated'||value.topology!==F.OPEN||!Array.isArray(value.states)||value.states.length<2||value.states.length>31)fail();
 let previous=null;
 const states=value.states.map((s,i)=>{
  if(!s||s.frames!==i||!Number.isFinite(s.elapsed)||s.elapsed<0||s.elapsed>86400000||i===0&&s.elapsed!==0||previous&&s.elapsed<previous.elapsed||!Number.isFinite(s.reprojectionRms)||s.reprojectionRms<0||s.reprojectionRms>.1||s.view!==(i?KEYS.find(k=>s.views?.[k]===(previous.views[k]+1)):'initial')||!s.views||Object.keys(s.views).length!==5||!KEYS.every(k=>Number.isInteger(s.views[k])&&s.views[k]>=0&&s.views[k]<=6&&(!previous||s.views[k]===previous.views[k]+(k===s.view?1:0)))||KEYS.reduce((n,k)=>n+s.views[k],0)!==i)fail();
  const vector=(v,n,lo,hi)=>{if(!v||v.length!==n)fail();const out=Array.from(v);if(!out.every(x=>Number.isFinite(x)&&x>=lo&&x<=hi))fail();return Object.freeze(out);};
  previous=Object.freeze({frames:i,elapsed:s.elapsed,view:s.view,views:Object.freeze({...s.views}),reprojectionRms:s.reprojectionRms,positions:vector(s.positions,1404,-10000,10000),confidence:vector(s.confidence,468,0,1)});return previous;
 });
 return Object.freeze({type:value.type,version:1,method:value.method,depth:'estimated',topology:F.OPEN,states:Object.freeze(states)});
}
function dense(points){const items=F.bindings(4,F.OPEN),out=new Float32Array(items.length*3);items.forEach(({ids,weights},i)=>{for(let k=0;k<3;k++)out[i*3+k]=ids.reduce((v,id,j)=>v+points[id*3+k]*weights[j],0);});return out;}
function sample(history,step){if(!Number.isFinite(step))throw Error('Replay step must be finite.');const t=Math.max(0,Math.min(history.states.length-1,step)),i=Math.floor(t),a=history.states[i],b=history.states[Math.min(i+1,history.states.length-1)],mix=t-i,p=new Float64Array(1404);for(let j=0;j<p.length;j++)p[j]=a.positions[j]+(b.positions[j]-a.positions[j])*mix;return {positions:dense(p),state:a,next:b,mix,step:t,elapsed:a.elapsed+(b.elapsed-a.elapsed)*mix};}
function surface(history){const s=history.states.at(-1),template=F.demo();return C.surface({...template,positions:dense(s.positions),origin:'camera-approximation',label:'Face scan from local geometry replay',mesh:{positions:s.positions,triangles:F.triangles(F.OPEN),confidence:s.confidence},scan:{method:history.method,depth:'estimated',projection:'weak-perspective',cameraCalibrated:false,status:s.frames===30?'complete':'partial',frames:s.frames,views:s.views,reprojectionRms:s.reprojectionRms}});}
const api={decode,encode:value=>decode(value),dense,sample,surface};if(node)module.exports=api;else root.GlyphFaceReplay=api;
})(globalThis);
