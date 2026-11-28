'use strict';
const assert=require('node:assert/strict'),I=require('./player/image-surface.js'),A=require('./player/program.js');
const pixels={width:2,height:2,data:new Uint8ClampedArray([255,0,0,255,0,255,0,255,0,0,255,255,255,255,255,0])};
const image=I.fromPixels(pixels,{columns:2,rows:2});assert.equal(image.count,3);assert.deepEqual(image.cells.map(c=>c.color),[[1,0,0],[0,1,0],[0,0,1]]);assert.deepEqual(image.cells.map(c=>c.id),[0,1,2]);
pixels.data.fill(0);assert.deepEqual(image.cells[0].color,[1,0,0]);assert.throws(()=>image.cells[0].color[0]=0);assert.throws(()=>I.fromPixels(pixels));
const wide=I.fromPixels({width:4,height:2,data:new Uint8Array(32).fill(255)},{columns:4});assert.equal(wide.rows,2);assert.equal(wide.width3D/wide.height3D,2);
const plane=I.createProgram(A,image,{preset:'plane'}),base=plane.sample(0);assert.deepEqual(Array.from(base.colors.get('image')),[1,0,0,0,1,0,0,0,1]);
const planePoints=base.buffers.get('image').slice();
for(const preset of I.presets){const b=I.createProgram(A,image,{preset:preset.id,depth:1.2,animate:true});assert.equal(b.sample(.37).buffers.get('image').length,18);assert.deepEqual(b.sample(.5).colors.get('image'),base.colors.get('image'));assert.equal(b.program.audit({frames:4}).valid,true);}
const illusion=I.createProgram(A,image,{preset:'anamorphic',depth:1.2}),points=illusion.sample(0).buffers.get('image');let changed=false;
for(let i=0;i<points.length;i+=6){assert(Math.abs(points[i]/(5-points[i+2])-planePoints[i]/5)<1e-7);assert(Math.abs(points[i+1]/(5-points[i+2])-planePoints[i+1]/5)<1e-7);changed||=Math.abs(points[i+2])>.01;}assert(changed);
const surface=new A.Surface((u,v,c)=>[u,v,c.depth],{u:[-2,2],v:[3,7]}),custom=I.createProgram(A,image,{surface,depth:.4,colorField:c=>c.id===1?[.25,.5,1]:c.color});assert.deepEqual(Array.from(custom.sample(0).buffers.get('image').slice(0,2)),[-1,4]);assert.deepEqual(Array.from(custom.sample(0).colors.get('image').slice(3,6)),[.25,.5,1]);
const motion=I.createProgram(A,image,{surface:(u,v,c)=>[u,v,Math.sin(c.phase*Math.PI*2)],animate:true});const first=motion.sample(0).buffers.get('image').slice();assert.notDeepEqual(first,motion.sample(.25).buffers.get('image'));assert.deepEqual(first,motion.sample(0).buffers.get('image'));
let bad=false;const atomic=I.createProgram(A,image,{surface:(u,v)=>[u,v,bad?NaN:1],colorField:c=>bad?[NaN,0,0]:c.color});const good=atomic.sample(0),savedPoints=good.buffers.get('image').slice(),savedColors=good.colors.get('image').slice();bad=true;assert.throws(()=>atomic.sample(.3));assert.deepEqual(good.buffers.get('image'),savedPoints);assert.deepEqual(good.colors.get('image'),savedColors);
for(const options of [{depth:NaN},{depth:2},{preset:'face'},{colorField:()=>[2,0,0]},{surface:()=>[0,Infinity,0]},{camera:{distance:1}},{characters:''},{animate:1}])assert.throws(()=>I.createProgram(A,image,options));
assert.throws(()=>I.fromPixels({width:2,height:2,data:new Float32Array(16)}));assert.throws(()=>I.fromPixels({width:2,height:2,data:new Uint8Array(16)},{columns:512,rows:512}));
console.log('Image surfaces: RGB cell identity, alpha cells, aspect ratio, eight presets, perspective alignment, custom math, deterministic animation and atomic invalid-frame rejection passed.');
