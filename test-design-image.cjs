'use strict';
const assert=require('node:assert/strict'),D=require('./player/design-system.js'),I=require('./player/image-surface.js'),A=require('./player/program.js'),F=require('./player/flow-core.js'),{compile}=require('./language/compiler.cjs');
const catalog=D.catalog();assert.equal(catalog.components[0].id,'image-surface');assert.equal(catalog.components[0].atomic,'molecule');assert.equal(catalog.appearances[0].id,'image-color');assert.equal(catalog.appearances[0].target,'appearance');assert.equal(D.preset('appearance','image-color').atomic,'atom');
assert.equal(D.preset('component','image-surface').parts.length,3);assert.throws(()=>D.scene({object:'image-surface'}));
const pixels=I.samplePixels();let count=0;
for(const preset of catalog.components[0].surfaces){
 const definition=D.imageDefinition({surface:preset,columns:32,animate:true}),roundtrip=I.definition(JSON.parse(JSON.stringify(definition)));assert.deepEqual(roundtrip,definition);
 const bundle=I.fromDefinition(A,pixels,roundtrip),source=I.componentSource(roundtrip),compiled=compile(source);assert(compiled.ok,JSON.stringify(compiled.diagnostics));assert.equal(compiled.manifest.componentKind,'image-surface');
 // The template is maintained repository code, not an untrusted agent proposal.
 const create=new Function(compiled.previewSource+'\nreturn create;')(),product=create(A,F,{}, {imageAPI:I,image:bundle.image});assert.equal(product.metadata.atomic,'molecule');
 for(const phase of [0,.27,.75]){const expected=bundle.sample(phase),actual=product.sample(phase);assert.deepEqual(actual.colors.get('image'),expected.colors.get('image'));const points=actual.buffers.get('image'),target=expected.buffers.get('image');assert.equal(points.length,target.length);for(let i=0;i<points.length;i++)assert(Math.abs(points[i]-target[i])<1e-6,preset+' geometry parity at '+i);}
 count++;
}
const image=I.fromPixels(pixels,{columns:32}),surface=new A.Surface((u,v)=>[u*2,v*3,Math.sin(u*2)]),mapped=I.map(A,image,surface),p=mapped.sample(0).buffers.get('image');for(const cell of image.cells){assert(Math.abs(p[cell.index*6]-cell.u*2)<1e-6);assert(Math.abs(p[cell.index*6+1]-cell.v*3)<1e-6);}assert.deepEqual(mapped.sample(.25).colors.get('image'),new Float32Array(image.cells.flatMap(c=>c.color)));
const definition=D.imageDefinition();for(const bad of [{...definition,atomic:'atom'},{...definition,extra:'value'},{...definition,appearance:{...definition.appearance,behavior:'mask'}},{...definition,sampling:{columns:512,alphaCutoff:128}},{...definition,surface:{preset:'unknown',depth:1}},{...definition,camera:{yaw:Infinity,pitch:0,distance:5}}])assert.throws(()=>I.definition(bad));
for(const bad of [{surface:'unknown'},{columns:0},{depth:NaN},{characters:''},{animate:'yes'},{url:'https://example.com/photo.png'}])assert.throws(()=>D.imageDefinition(bad));
const copied=D.catalog();copied.components[0].parts[0].id='changed';assert.equal(D.catalog().components[0].parts[0].id,'surface');assert.equal(catalog.objects.length,10);assert.equal(catalog.behaviors.length,8);
console.log('PASS first-class molecule/appearance catalog, '+count+' exported TypeScript/runtime geometry+RGB parity checks, reusable existing-surface mapping, strict data-only definitions and unchanged legacy catalogs');
