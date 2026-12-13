import {pixelIcons,tipIcons} from './icons.mjs';

// Find a low-travel pairing of the lit phosphors. New and retiring points
// share a start or end with their closest neighbour in the other drawing.
function match(a,b){
  if(a.length>b.length)return match(b,a).map(([v,u])=>[u,v]);
  const n=a.length,m=b.length;
  const cost=a.map(p=>b.map(q=>(p[0]-q[0])**2+(p[1]-q[1])**2));
  const u=new Float64Array(n+1),v=new Float64Array(m+1),prev=new Int32Array(m+1),owner=new Int32Array(m+1);
  for(let i=1;i<=n;i++){
    const seen=new Uint8Array(m+1),d=new Float64Array(m+1).fill(Infinity);
    owner[0]=i;
    let j=0;
    do{
      seen[j]=1;
      const r=owner[j];
      let best=Infinity,k=0;
      for(let h=1;h<=m;h++)if(!seen[h]){
        const w=cost[r-1][h-1]-u[r]-v[h];
        if(w<d[h]){d[h]=w;prev[h]=j}
        if(d[h]<best){best=d[h];k=h}
      }
      for(let h=0;h<=m;h++){
        if(seen[h]){u[owner[h]]+=best;v[h]-=best}
        else d[h]-=best;
      }
      j=k;
    }while(owner[j]);
    do{owner[j]=owner[prev[j]];j=prev[j]}while(j);
  }
  return b.map((q,i)=>{
    const row=owner[i+1]-1;
    if(row>=0)return [a[row],q];
    const p=a.reduce((best,p,h)=>cost[h][i]<cost[best][i]?h:best,0);
    return [[a[p][0],a[p][1],q[2],0],q];
  });
}

export function sprite(key,paused){
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  if(!ctx)return null;
  c.width=c.height=186;ctx.translate(18,18);c.className='glyph';c.setAttribute('aria-hidden','true');
  const badge=key==='stream'||key==='search';
  let points=pixelIcons[key],goal=points,pairs=null,start,raf,lit=-10000;
  const halo=document.createElement('canvas');halo.width=halo.height=36;
  const brush=halo.getContext('2d');if(!brush)return null;
  const g=brush.createRadialGradient(18,18,0,18,18,18);
  g.addColorStop(0,'#f5faffbc');g.addColorStop(.33,'#f0f7ff39');g.addColorStop(1,'#e1eaff00');
  brush.fillStyle=g;brush.fillRect(0,0,36,36);
  function paint(now){
    const age=paused()?10000:now-lit;
    if(pairs){
      if(paused()||now-start>=425){points=goal;pairs=null}
      else points=pairs.map(([a,b])=>{
        const lag=42+2.6*(a[0]-12)+.07*b[2];
        const t=Math.max(0,Math.min(1,(now-start-lag)/318)),q=t*t*(3-2*t);
        const dx=b[0]-a[0],dy=b[1]-a[1],arc=.58*q*(1-q);
        return [a[0]+dx*q-dy*arc,a[1]+dy*q+dx*arc,b[2],a[3]+(b[3]-a[3])*q];
      });
    }
    ctx.clearRect(-18,-18,186,186);
    ctx.fillStyle='#fafaff';
    for(const [x,y,delay,tone] of points){
      if(tone<=.001)continue;
      const pulse=age<770?Math.exp(-((age-delay-48)**2)/8500):0;
      const size=(key==='search'?3.26:key==='stream'?4.15:4.8)+(badge?.48:.95)*pulse,X=x*6+3,Y=y*6+3;
      ctx.globalAlpha=Math.min(1,tone*(badge?.053+.24*pulse:.25+.75*pulse));
      ctx.drawImage(halo,X-18,Y-18);
      ctx.globalAlpha=Math.min(1,tone*(.96+.8*pulse));
      ctx.fillRect(X-size/2,Y-size/2,size,size);
    }
    if(pairs||age<770)raf=requestAnimationFrame(paint);
  }
  c.shine=()=>{lit=performance.now();cancelAnimationFrame(raf);paint(lit)};
  c.morph=i=>{goal=tipIcons[i];pairs=match(points.filter(p=>p[3]>.02),goal);start=performance.now();c.shine()};
  paint(performance.now());
  return c;
}
