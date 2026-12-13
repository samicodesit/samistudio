import {badge} from './marks.mjs';
import {trace,bars,layer,ribbon,cup,bun,dome,rim,knob,rays,rayAngle} from './contours.mjs';

const {PI,cos,sin,round,hypot}=Math,T=2*PI;
const ellipse=([x,y,w,h],a)=>[x+w*cos(a),y+h*sin(a)];

// Sample thin paths at subcell spacing. Each lamp takes its intensity
// from the closest part of the stroke instead of accumulating hot spots.
function glyph(draw,scale=10.6){
  const cells=new Map();
  function point([x,y],delay,tone=1,width=1){
    const px=12+x*scale,py=12+y*scale;
    for(let i=Math.floor(px);i<=Math.ceil(px);i++)for(let j=Math.floor(py);j<=Math.ceil(py);j++){
      const d=hypot(px-i,py-j);
      const light=tone*Math.min(1,.6+width*.5-d);
      if(light<.22||i<0||j<0||i>24||j>24)continue;
      const key=j*25+i;
      if((cells.get(key)?.[3]||0)<light)cells.set(key,[i,j,round(delay),light]);
    }
  }
  function path(fn,start,duration,light=1,width=1){
    const n=96;
    for(let i=0;i<=n;i++){
      const u=i/n,xy=fn(u);
      if(xy)point(xy,start+duration*u,light,width);
    }
  }
  function line([x,y],[a,b],start,duration,light,width){
    path(u=>[x+(a-x)*u,y+(b-y)*u],start,duration,light,width);
  }
  draw(path,line,point);
  return [...cells.values()];
}

export const pixelIcons={
  get search(){return badge(true)},
  growth:glyph((path,line)=>{
    bars.forEach((v,i)=>{
      const x=(i*3.5-9)/10.6;
      line([x,.83],[x,.83-.83*v],24+22*i,106,.69,1.38);
    });
    line([-.98,.98],[.95,.98],22,175,.38,.85);
    const arrow=trace.map(([x,y])=>[x,y-.105]);
    for(let i=1;i<arrow.length;i++)line(arrow[i-1],arrow[i],30+i*35,38,1.07,1.16);
    line([.49,-.94],arrow.at(-1),206,54,1.1,1.2);
    line(arrow.at(-1),[.86,-.55],260,54,1.1,1.2);
  }),
  build:glyph((path,line)=>{
    for(const j of [1,0,-1]){
      const t=18+70*(1-j);
      for(const side of [-1,1]){
        const edge=(u,v)=>side<0?layer(j,u,v):layer(j,v,u);
        line(edge(1,1),edge(-1,1),t,75,1.06,1.24);
        // Keep the rear edges of the lower plates behind the leading edges.
        line(edge(-1,1),edge(-1,-1),t+75,75,j<0?1:.36,j<0?1.2:.88);
      }
    }
  }),
  collabs:glyph(path=>{
    // Two bands of the same inclined ribbon, with a gap at the underpass.
    for(const offset of [-.058,.058]){
      path(u=>{
        const [x,y,hidden]=ribbon(u*T,offset);
        return hidden?null:[x,y];
      },0,333,offset<0?1:.75,1.27);
    }
  }),
  get stream(){return badge(false)},
  coffee:glyph((path,line)=>{
    path(u=>ellipse([-.04,.6,.92,.19],PI*u),0,146,.92,1.15);
    for(const s of [-1,1])path(u=>cup(s,1-u),38,103,1.1,1.2);
    path(u=>ellipse([-.054,-.13,.669,.162],T*u),114,110,1.07,1.05);
    path(u=>ellipse([.58,.08,.32,.24],(u-.5)*3.76),82,82,1,1.1);
    line([-.39,.614],[.28,.614],12,60,.76);
    for(let j=-1;j<=1;j++)path(u=>[j*.28+.058*sin(6*u),-.446-u*(j?.39:.57)],162+29*j,145,.9,1.06);
  }),
};
export const tipIcons=[
  pixelIcons.coffee,
  glyph((path,line,point)=>{
    path(u=>bun(PI*u,1),137,174,1.09,1.23);
    line([-.804,-.138],[.804,-.138],123,122,.95,1.04);
    for(const x of [-.36,0,.36])point([x,-.44+x*x*.48],242+90*x,.89,1.28);
    path(u=>[1.7*(u-.5),.084+.064*sin(T*3*u)],55,179,.94,1.12);
    line([-.79,.31],[.79,.31],62,167,.73,1.35);
    path(u=>[.786*cos(PI*u),.47+.235*Math.min(1,2.1*sin(PI*u))],6,161,1.07,1.27);
  },11.4),
  glyph((path,line)=>{
    path(u=>ellipse(rim,PI*u),6,148,1,1.24);
    line([-.98,.38],[.98,.38],51,143,1,1.14);
    path(u=>dome(u*PI,1),75,154,1.08,1.32);
    // Enlarge the thin loop by one cell so that the hole stays open.
    const [x,y,w,h]=knob;
    path(u=>ellipse([x,y-.072,w+.04,h+.055],T*u),207,105,1.09,.97);
    path(u=>[-.49*sin(PI*u/2),.18-.53*cos(PI*u/2)],168,102,.57,.97);
    line([.73,-.48],[.73,-.24],265,64,1,.95);
    line([.61,-.36],[.85,-.36],250,54,.96,.96);
  }),
  glyph((path,line)=>{
    rays.forEach((r,j)=>{
      const a=rayAngle(j);
      line([0,0],[r*cos(a),r*sin(a)],12+7*j,165+4*j,j%3===0?.85:1,1.24);
    });
  }),
];
