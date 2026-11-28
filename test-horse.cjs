const assert=require('node:assert/strict');const G=require('./dist/horse-geometry.js'),M=require('./dist/horse-motion.js');
for(const detail of [.7,1,1.35]){const g=G.generate({detail});assert.deepEqual(g.data,G.generate({detail}).data);assert.equal(g.data.length,g.count*16);assert(g.count>10000&&g.count<45000);let moved=0;
for(let i=0;i<g.data.length;i+=16){const p=g.data.subarray(i,i+16);assert([...p].every(Number.isFinite));assert(Math.abs(Math.hypot(...p.subarray(3,6))-1)<1e-5);const a=M.deform(p,0),b=M.deform(p,1),c=M.deform(p,.25);assert(a.every((v,k)=>Math.abs(v-b[k])<1e-6));assert(c.every(Number.isFinite));if(Math.hypot(...a.map((v,k)=>v-c[k]))>.02)moved++;for(let f=0;f<16;f++)assert(M.deform(p,f/16).every(v=>Number.isFinite(v)&&Math.abs(v)<4));}
assert(moved>g.count*.5);for(let part=10;part<22;part++)assert(g.parts[part]>0);console.log(`${detail}: ${g.count} seeded glyphs; finite poses, four bone chains and closed stride`);}
assert.throws(()=>G.generate({detail:2}));
