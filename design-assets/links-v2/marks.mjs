// Vector outlines projected onto the phosphor grid.
// https://about.x.com/en/who-we-are/brand-toolkit
// https://static.kick.com/kick-logo.svg
const X='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817-5.966 6.817H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zM17.083 19.77h1.833L7.084 4.126H5.117z';
const kick=[
  "M0 .028h7.7v5.32h2.561v-2.66h2.562V.028h7.7v7.996H17.96v2.66h-2.562v2.66h2.562v2.66h2.562V24h-7.699v-2.66h-2.562v-2.66H7.7V24H0V.028Z",
  "M23.113.028h7.699V24h-7.7V.028Z",
  "M35.95.028v2.66h-2.562v18.638h2.562v2.66h12.838V15.99h-7.7V7.994h7.7V0H35.95v.028Z",
  "M51.364.028h7.7v5.32h2.561v-2.66h2.562V.028h7.7v7.996h-2.563v2.66h-2.562v2.66h2.563v2.66h2.561V24h-7.699v-2.66h-2.562v-2.66h-2.562V24h-7.699V.028Z"
];

// Supersample the small glyphs for legible diagonals. The large light
// sculptures use the same paths, including the negative space inside X.
function sample(path,width,height,sourceWidth,sourceHeight,left,top,visit){
  const c=document.createElement('canvas'),s=4;
  c.width=width*s;c.height=height*s;
  const g=c.getContext('2d');
  if(!g||typeof Path2D==="undefined")return;
  g.scale(c.width/sourceWidth,c.height/sourceHeight);g.translate(-left,-top);
  g.fill(new Path2D(path),'evenodd');
  const data=g.getImageData(0,0,c.width,c.height).data;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let alpha=0;
    for(let b=0;b<s;b++)for(let a=0;a<s;a++)alpha+=data[((y*s+b)*c.width+x*s+a)*4+3];
    if(alpha>0)visit(x,y,alpha/(255*s*s));
  }
}
export function badge(isX){
  const points=[];
  if(isX)sample(X,29,26,21.573,19.5,1.254,2.25,(x,y,a)=>{
    if(a>.09)points.push([12+(x-14)*.648,12+(y-12.5)*.648,y*9+x*3,Math.min(1,1.04*a**.94)]);
  });
  else sample(kick[0],16,18,20.523,24,0,0,(x,y,a)=>{
    points.push([x+4.5,y+3.5,x*14+y*5,(.6+.17*Math.cos(.32*x+.28*y))*a]);
  });
  return points;
}
export function sign(isX){
  const points=[];
  const w=isX?139:150,h=isX?126:50;
  sample(isX?X:kick.join(''),w,h,isX?21.573:72,isX?19.5:24,isX?1.254:0,isX?2.25:0,(x,y,a)=>{
    if(a<.45)return;
    const px=((x+.5)-w*.5)*(isX?1.66:2.17)/w;
    const py=((y+.5)-h*.5)*(isX?1.66:2.17)/w;
    points.push([px,py,(isX?.387:.655)*a,1,px+.39*py]);
  });
  return points;
}
