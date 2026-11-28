import { defineImageSurface, schema, methods } from '@glyph/author';

type Props = { depth:number; tint:number };
type State = { depth:number; tint:number };
const method = methods<State>();
const bounded = schema.number({minimum:0,maximum:1});

export default defineImageSurface<Props,State>({
  name:'Chromatic image sheet',
  description:'Local image RGB on a rippled sheet, with typed depth and tint controls.',
  atomic:'molecule',
  props:schema.object({depth:bounded,tint:bounded}),
  defaults:{depth:.65,tint:0},
  render:{characters:'●',size:9,duration:12,fps:30},
  surface(u,v,c,p) {
    const depth=Number(c.params.depth ?? p.depth);
    const z=depth*(.65*Math.sin(u*Math.PI*4+c.phase*Math.PI*2)+.35*Math.cos(v*Math.PI*4));
    return [(u-.5)*c.width*(5-z)/5,(.5-v)*c.height*(5-z)/5,z];
  },
  colorField(c,p) {
    const tint=Number(c.params.tint ?? p.tint);
    const band=Math.max(0,1-Math.abs(c.u-(.5+.4*Math.sin(c.phase*Math.PI*2)))*8)*tint;
    return [c.color[0]*(1-band)+.05*band,c.color[1]*(1-band)+.95*band,c.color[2]*(1-band)+band];
  },
  photoTransition:{duration:2.8,mode:'radial',stagger:.7,easing:'smoothstep'},
  component:{
    state:schema.object({depth:bounded,tint:bounded}),
    initial:p=>({depth:p.depth,tint:p.tint}),
    methods:{
      sculpt:method(bounded,bounded,(state,depth)=>({state:{...state,depth},result:depth}),{description:'Set the surface ripple depth, preserving the source image colors.'}),
      illuminate:method(bounded,bounded,(state,tint)=>({state:{...state,tint},result:tint}),{description:'Set a cyan cell-color field independently of geometry.'})
    },
    organize:(s,b)=>[{id:'depth',label:'DEPTH / '+s.depth.toFixed(2),x:b.width*.32,y:b.height/2},{id:'tint',label:'COLOR FIELD / '+s.tint.toFixed(2),x:b.width*.7,y:b.height/2}],
    params:s=>({depth:s.depth,tint:s.tint})
  }
});
