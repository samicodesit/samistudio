import {pixelIcons,tipIcons} from './icons.mjs';

const tips=tipIcons.map((shape,i)=>TIP_SLOTS[i]?.map(n=>{
  if(n>=0)return shape[n];
  const [x,y,d]=shape[-n-1];
  return [x,y,d,0];
})||shape);

export function sprite(key,paused){
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  if(!ctx)return null;
  c.width=c.height=186;ctx.translate(18,18);c.className='glyph';c.setAttribute('aria-hidden','true');
  const badge=key==='stream'||key==='search';
  const tip=key==='coffee';
  let points=tip?tips[0]:pixelIcons[key],goal=points,flight,start,raf,lit=-10000,index=0;
  // Carry the current tangent across a reversal. Slots are fixed, so no
  // nearest-neighbour searches or new point arrays run inside a frame.
  const moving=tip?points.map(p=>[...p,0,0]):null;
  let previous=0;
  function travel(now){
    const age=now-start,dt=Math.max(8,now-previous);
    if(paused()||age>=690){points=goal;flight=null;return}
    const carry=age*Math.max(0,1-age/168)**3;
    for(let i=0;i<flight.length;i++){
      const [x,y,tone,vx,vy,lag,duration,bend]=flight[i],dest=goal[i],p=moving[i];
      const u=Math.max(0,Math.min(1,(age-lag)/duration));
      const q=1-(1-u)**3*(1+3*u),arc=bend*16*u*u*(1-u)**2;
      const dx=dest[0]-x,dy=dest[1]-y;
      const X=x+dx*q-dy*arc+vx*carry,Y=y+dy*q+dx*arc+vy*carry;
      p[4]=(X-p[0])/dt;p[5]=(Y-p[1])/dt;
      p[0]=X;p[1]=Y;p[2]=dest[2];p[3]=tone+(dest[3]-tone)*q;
    }
    previous=now;points=moving;
  }
  const halo=document.createElement('canvas');halo.width=halo.height=36;
  const brush=halo.getContext('2d');if(!brush)return null;
  const g=brush.createRadialGradient(18,18,0,18,18,18);
  g.addColorStop(0,'#f5faffbc');g.addColorStop(.33,'#f0f7ff39');g.addColorStop(1,'#e1eaff00');
  brush.fillStyle=g;brush.fillRect(0,0,36,36);
  function paint(now){
    const age=paused()?10000:now-lit;
    if(flight)travel(now);
    ctx.clearRect(-18,-18,186,186);
    ctx.fillStyle='#fafaff';
    for(const [x,y,delay,tone] of points){
      if(tone<=.001)continue;
      const peak=flight?300+delay*.93:delay+48;
      const pulse=age<770?Math.exp(-((age-peak)**2)/8500):0;
      const size=(key==='search'?3.26:key==='stream'?4.15:4.8)+(badge?.48:.95)*pulse,X=x*6+3,Y=y*6+3;
      ctx.globalAlpha=Math.min(1,tone*(badge?.053+.24*pulse:.17+.44*pulse));
      ctx.drawImage(halo,X-18,Y-18);
      ctx.globalAlpha=Math.min(1,tone*(.96+.8*pulse));
      ctx.fillRect(X-size/2,Y-size/2,size,size);
    }
    if(flight||age<770)raf=requestAnimationFrame(paint);
  }
  c.shine=()=>{lit=performance.now();cancelAnimationFrame(raf);paint(lit)};
  if(tip)c.morph=next=>{
    const dir=next>index?1:-1;
    goal=tips[next];index=next;
    if(paused()){flight=null;points=goal;c.shine();return}
    flight=points.map(([x,y,,tone,vx=0,vy=0],i)=>{
      const [tx,ty]=goal[i],seed=(i*137%233)/233;
      const band=next===3?Math.hypot(tx-12,ty-12)/12:(24-ty)/24;
      const lag=83*band+21*seed;
      const bend=dir*(.11+.08*Math.sin(tx*.42+ty*.21));
      return [x,y,tone,vx,vy,lag,361+135*band+66*seed,bend];
    });
    if(points!==moving)points.forEach((p,i)=>{moving[i][0]=p[0];moving[i][1]=p[1]});
    previous=start=performance.now();c.shine();
  };
  paint(performance.now());
  return c;
}
