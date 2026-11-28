/* Art-directed gallop: articulated shoulder/hip, knee/hock and fetlock chains. */
(function(root){'use strict';const T=Math.PI*2;
function rotate(p,a){return [p[0],p[1]*Math.cos(a)-p[2]*Math.sin(a),p[1]*Math.sin(a)+p[2]*Math.cos(a)];}
function deform(point,phase,running=true){let p=Array.from(point.slice(0,3)),part=point[9],w=point[10],q=phase*T,t=running?q:0,bob=running?.10*Math.cos(2*q):0;
 if(part>=10&&part<22){const leg=Math.floor((part-10)/3),bone=(part-10)%3,front=leg<2,side=leg%2===0?-1:1,beat=t+(front?0:2.6)+(side===1?.48:0),upper=running?.72*Math.cos(beat)+(front?0:-.15):(front?0:.22),bend=running?(front?1.55:-1.45)*Math.max(0,Math.sin(beat)):(front?.05:-.45),ankle=running?-.25*Math.cos(beat):.15,L=front?.59:.58,M=front?.52:.53;
  p=rotate(p,upper+(bone>0?bend:0)+(bone>1?ankle:0));if(bone>0){const a=rotate([0,-L,0],upper);p=p.map((v,i)=>v+a[i]);}if(bone>1){const b=rotate([0,-M,0],upper+bend);p=p.map((v,i)=>v+b[i]);}p=p.map((v,i)=>v+[side*.32,.40,front?.55:-.86][i]);
 }
 if(part===1){const a=running?.055*Math.sin(q-.4):0;p=rotate([p[0],p[1]-.80,p[2]-.55],a).map((v,i)=>v+[0,.80,.55][i]);}
 if(part===2||part===3||part===4){p[0]+=.12*w*Math.sin(q*2-w*7+point[1]*4);p[1]+=.12*w*Math.sin(q*3-w*6+point[2]*3);p[2]-=.13*w*(1+Math.sin(q*2-w*5));}

 p[1]+=bob;return p;}
const GLSL=`
vec3 horseRotate(vec3 p,float a){return vec3(p.x,p.y*cos(a)-p.z*sin(a),p.y*sin(a)+p.z*cos(a));}
vec3 horseDeform(vec3 p,float part,float w){float q=u_phase*T,t=u_running>.5?q:0.;
 if(part>=10.&&part<22.){float leg=floor((part-10.)/3.),bone=mod(part-10.,3.);bool front=leg<2.;float side=mod(leg,2.)==0.?-1.:1.,beat=t+(front?0.:2.6)+(side==1.?.48:0.);
 float a=u_running>.5?.72*cos(beat)+(front?0.:-.15):(front?0.:.22),b=u_running>.5?(front?1.55:-1.45)*max(0.,sin(beat)):(front?.05:-.45),c=u_running>.5?-.25*cos(beat):.15;
 p=horseRotate(p,a+(bone>0.?b:0.)+(bone>1.?c:0.));if(bone>0.)p+=horseRotate(vec3(0.,front?-.59:-.58,0.),a);if(bone>1.)p+=horseRotate(vec3(0.,front?-.52:-.53,0.),a+b);p+=vec3(side*.32,.40,front?.55:-.86);}
 if(part==1.)p=horseRotate(p-vec3(0.,.80,.55),u_running>.5?.055*sin(q-.4):0.)+vec3(0.,.80,.55);
 if(part==2.||part==3.||part==4.){p.x+=.12*w*sin(q*2.-w*7.+p.y*4.);p.y+=.12*w*sin(q*3.-w*6.+p.z*3.);p.z-=.13*w*(1.+sin(q*2.-w*5.));}

 p.y+=(u_running>.5?.10*cos(q*2.):0.);return p;}
`;
const api={deform,GLSL,LOOP_SECONDS:.8};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HorseMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this);
