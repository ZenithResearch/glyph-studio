/* Seeded 3D horse anatomy; stable points with articulated bone attachments. */
(function(root){'use strict';
const T=Math.PI*2;
function generate({seed=731,detail=1}={}){
 if(!Number.isInteger(seed)||![.7,1,1.35].includes(detail))throw Error('Invalid horse options');
 const data=[],parts={},step=.043/detail;
 const pearl=[1.,.90,.56],violet=[1.,.43,.045],dark=[.34,.032,.003],rose=[1.,.19,.012];
 function put(p,n,c,part=0,w=0,a=.8,glyph=-1){const length=Math.hypot(...n);n=n.map(v=>v/length);let i=data.length/16,h=Math.sin(i*127.1+seed*311.7)*43758.5453;h-=Math.floor(h);data.push(...p,...n,...c,part,w,h*T,a,0,0,glyph);parts[part]=(parts[part]||0)+1;}
 function ell(c,r,color,part=0,tilt=0,opacity=.8){const rows=Math.max(6,Math.ceil(Math.PI*Math.max(...r)/step));for(let i=1;i<rows;i++){const a=i/rows*Math.PI,s=Math.sin(a),cols=Math.max(8,Math.ceil(T*Math.max(r[0],r[2])*s/step));for(let j=0;j<cols;j++){const b=(j+(i%2)*.5)/cols*T,p=[r[0]*s*Math.cos(b),r[1]*Math.cos(a),r[2]*s*Math.sin(b)];let n=p.map((v,k)=>v/(r[k]*r[k])),l=Math.hypot(...n);n=n.map(v=>v/l);const rot=q=>[q[0],q[1]*Math.cos(tilt)-q[2]*Math.sin(tilt),q[1]*Math.sin(tilt)+q[2]*Math.cos(tilt)];put(rot(p).map((v,k)=>v+c[k]),rot(n),color,part,0,opacity);}}}
 // Barrel, muscular croup and chest, with a tapered sloping neck.
 ell([0,.39,-.25],[.43,.54,1.02],violet);
 ell([0,.52,-.90],[.43,.48,.48],violet);
 ell([0,.49,.46],[.42,.57,.43],pearl);
 ell([0,1.02,.71],[.29,.72,.34],violet,1,.36);
 ell([0,1.58,1.01],[.235,.40,.34],pearl,1,.45);
 ell([0,1.44,1.36],[.19,.25,.43],violet,1,.30);
 ell([0,1.30,1.65],[.24,.16,.22],rose,1);
 // Raised ears and eye sockets; inset dark nostrils frame a pale facial blaze.
 for(const side of [-1,1]){
  ell([side*.155,1.96,.96],[.075,.18,.10],pearl,1,side*.14);
  ell([side*.157,1.97,1.037],[.030,.115,.019],dark,1,side*.14,.65);
  ell([side*.217,1.65,1.18],[.038,.052,.060],dark,1);
  ell([side*.244,1.675,1.19],[.014,.018,.022],pearl,1,0,1);
  ell([side*.168,1.34,1.78],[.047,.036,.026],dark,1);
 }
 for(let i=0;i<95;i++){const u=i/94;put([.032*Math.sin(u*14),1.83-.48*u,1.23+.43*u],[0,.30,.95],pearl,1,0,.95,6);}
 // Every limb has three separate rigid bone surfaces. Rest geometry is local to its bone.
 for(let leg=0;leg<4;leg++){
  const front=leg<2,lens=front?[.59,.52,.25]:[.58,.53,.25];
  for(let bone=0;bone<3;bone++){
   const L=lens[bone],r=bone===0?(front?.12:.16):bone===1?.063:.055;
   const rows=Math.ceil(L/step),cols=Math.max(10,Math.ceil(T*r/step));
   for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){const u=i/rows,a=j/cols*T,taper=1-.34*u;put([Math.cos(a)*r*taper,-u*L,Math.sin(a)*r*taper],[Math.cos(a),0,Math.sin(a)],bone===0?violet:pearl,10+leg*3+bone,0,.9);}
   ell([0,0,0],[r*1.07,r*1.07,r*1.07],pearl,10+leg*3+bone);
   if(bone===2)ell([0,-L+.025,.055],[.095,.095,.15],dark,10+leg*3+bone);
  }
 }
 // Flame filaments grow out of the crest, then stream behind the horse.
 // The white-gold roots, orange midflame and red tips keep a readable glyph surface.
 function fire(u){return u<.22?[1.,.88,.46]:u<.58?[1.,.43,.025]:[.90,.085,.003];}
 for(let hair=0;hair<140;hair++)for(let i=0;i<30;i++){
  const u=i/29,v=hair/139,a=hair*2.39996,len=.70+.90*(.5+.5*Math.sin(hair*17.3));
  put([.15*Math.sin(a)+u*.54*Math.sin(a*2),1.91-v*1.05+u*(.21+.24*Math.sin(a)),.86-v*.48-u*len],[Math.cos(a),.5,Math.sin(a)],fire(u),2,u,.66*(1-.7*u),i%7===0?6:-1);
 }
 for(let hair=0;hair<70;hair++)for(let i=0;i<42;i++){
  const u=i/41,a=hair*2.39996,r=.11*Math.sqrt(hair/70);
  put([r*Math.cos(a)+.15*u*Math.sin(a*2),.63-.20*u+r*Math.sin(a)+.18*u*u,-1.24-1.45*u],[Math.cos(a),.1,Math.sin(a)],fire(u),3,u,.70*(1-.68*u));
 }
 // Short tongues lift away from the back, shoulder and flanks.
 for(let hair=0;hair<72;hair++)for(let i=0;i<22;i++){
  const u=i/21,a=hair*2.39996,v=(hair%18)/17,z=.45-v*1.48;
  put([(.42+.70*u)*Math.cos(a)+.08*u*Math.sin(a*3),.48+.50*Math.sin(a)+.32*u,z-1.65*u],[Math.cos(a),Math.sin(a),0],fire(u),4,u,.48*(1-.8*u));
 }
 return {species:'horse',seed,detail,data:new Float32Array(data),count:data.length/16,parts,spacing:step};
}
const api={generate,STRIDE:16};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HorseGeometry=api;
})(typeof globalThis!=='undefined'?globalThis:this);
