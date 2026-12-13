import {sculpt} from './morph.mjs';
// The scene is a light map, sampled on a fixed screen lattice.
// The moving water reads from the same lights as the buildings above it.
const {floor,round,exp,abs,sin,cos,min,max,hypot}=Math;
const unit=x=>min(1,max(0,x));
function hash(x,y){
  let n=Math.imul(x+971,374761393)^Math.imul(y+109,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

export function harbor(canvas,poster=false){
  const area=canvas.parentElement,ctx=canvas.getContext('2d'),glow=area.querySelector('#bloom'),blur=glow.getContext('2d');
  if(!ctx||!blur)return null;
  let W,H,water,grid,depth,lights,random,falloff,frame,phone,scale;
  let time=3.7,last,raf,paused=false,visible=true,signal=-10;
  let shapes,focus="";
  let pointX=-500,pointY=-500;
  function put(x,y,z){
    x=round(x);y=round(y);
    if(x>=0&&x<W&&y>=0&&y<H)lights[y*W+x]=max(lights[y*W+x],z);
  }
  function line(a,b,c,d,z,r=.53){
    const dx=c-a,dy=d-b,len=dx*dx+dy*dy||1;
    for(let y=max(0,floor(min(b,d)-2));y<=min(H-1,max(b,d)+2);y++)
    for(let x=max(0,floor(min(a,c)-2));x<=min(W-1,max(a,c)+2);x++){
      const p=unit(((x-a)*dx+(y-b)*dy)/len);
      const distance=(x-a-p*dx)**2+(y-b-p*dy)**2;
      if(distance<6)put(x,y,z*exp(-distance/(2*r*r)));
    }
  }
  function bridge(){
    const s=scale,Y=water;
    const cable=(x,y,u,v,z,r)=>line(x*s,Y-y*s,u*s,Y-v*s,z,r);
    for(let j=0;j<3;j++)cable(4+j*6,15,54+j*1.35,94-j*3,.85-j*.08,.42);
    for(let j=0;j<14;j++){
      const x=54+j*1.07,y=95-j*2.9;
      cable(x,y,69+j*8,15,.76-j*.012,.39);
    }
    cable(54,95,67.9,57,1.3,1.0*s+.18);
    cable(67.9,57,52,15,1.05,1.03*s+.22);
    cable(67.9,57,60,15,.76,.62*s);
    cable(53,95,63.8,56,.85,.39);
    cable(63.8,56,48.5,15,.6,.4);
    cable(0,14,192,14,.91,.48);
    cable(0,12,192,12,.35,.36);
    for(const x of [12,50,53,56,59,101,145]){
      cable(x,12,x,1,x>47&&x<61?.26:.35,.55);
    }
    for(let x=5;x<180;x+=10){
      cable(x,14,x,18,.27,.39);
      put(x*s,Y-18*s,.74+hash(x,3)*.65);
    }
    put(54*s,Y-95*s,1.5);
  }
  function skyline(){
    const s=scale;
    // Faces of the cantilevered towers at the Kop van Zuid.
    function tower(offset,base,width,height,skew,light){
      const x0=round(W-offset*s),w=round(width*s),y0=round(water-(base+height)*s),bottom=round(water-base*s);
      const split=round(w*.72);
      for(let x=0;x<w;x++){
        const X=x0+x;
        if(X<0||X>=W)continue;
        const dy=round(skew*(x<split?x/split:(w-x)/(w-split))*s);
        for(let y=y0+dy;y<bottom;y++){
          const row=y-y0-dy;
          const seed=hash(X,y),band=hash(x0,floor(row/2));
          let v=.035+.076*seed;
          if(row===0||y===bottom-1)v=.85+.24*seed;
          else if(x===0||x===split||x===w-1)v=.34+.21*seed;
          else if(row%2===0){
            v=.076+.185*band+seed*.094;
            if(hash(floor(X/2),y)>.78)v+=.14+seed*.37;
            if(seed>.935)v=1.12;
          }else if(x%3===0)v=.175;
          lights[y*W+X]=v*light*(x>split?.46:1);
        }
      }
    }
    for(const [x,w,h] of [[169,12,22],[153,15,30],[139,11,45],[123,19,33],[104,17,68],[85,14,73],[64,17,49],[35,10,57],[19,12,63],[6,14,45]])tower(x,0,w,h,1,.62);
    tower(115,0,20,71,-2,.94);
    tower(111,71,12,5,-1,.88);
    line(W-105*s,water-76*s,W-105*s,water-85*s,.7,.42);
    put(W-105*s,water-85*s,1.25);
    for(const [a,b,w,delta,h] of [[94,13,22,-4,80],[69,13,24,1,86],[42,13,24,-3,81]]){
      tower(a,b,w,31,-1,1);
      tower(a+delta,44,w,h-44,-2,1.08);
    }
    tower(98,0,84,14,-1,.75);
    tower(129,0,17,23,1,.87);
    tower(27,0,14,32,1,.78);
    tower(17,0,23,24,-1,1);
    tower(70,0,33,8,1,.71);
  }
  function resize(){
    grid=parseFloat(getComputedStyle(area).getPropertyValue('--step'));
    const w=Math.ceil(area.clientWidth/grid),h=Math.ceil(area.clientHeight/grid);
    if(w===W&&h===H&&phone===(grid<3)||!w||!h)return;
    W=w;H=h;phone=grid<3;
    water=round(H*(poster?.747:phone?.73:.72));
    scale=min((water-(phone?10:11))/96,phone?W/321:(W-500/grid)/304,phone?1.12:1.6);
    if(poster)scale=W/384;
    depth=min(H-water,round((phone?48:71)*scale));
    for(const item of [canvas,glow]){
      item.width=W;item.height=H;
      item.style.width=W*grid+'px';item.style.height=H*grid+'px';
    }
    frame=ctx.createImageData(W,H);
    lights=new Float32Array(W*H);random=new Float32Array(W*H);
    falloff=new Float32Array(W);
    for(let x=0;x<W;x++){
      const dx=abs(x-W/2)*grid;
      const v=unit((dx-242)/min(145,W*grid/2-250));
      falloff[x]=phone||poster?1:v*v*(3-2*v);
      for(let y=0;y<H;y++)random[x+y*W]=hash(x,y);
      const high=round((4+hash(floor(x/4),99)*10+hash(floor(x/10),9)*9)*scale);
      for(let y=0;y<high;y++){
        const a=hash(x,y+191);
        put(x,water-y,(y===high-1?.27:a>.92?.49:.1)*(.46+.54*hash(x,73)));
      }
    }
    bridge();skyline();
    for(let x=0;x<W;x++){
      const v=hash(x,983);
      put(x,water-1,.21+.82*v**4);
      put(x,water,.14+.38*hash(x,899));
      if(v>.925)put(x,water-2,1.15);
    }
    shapes=sculpt(lights,W,H,water,grid,scale,random);
    if(focus&&!paused)shapes.to(focus,time-2);
    draw();area.classList.add('ready');
  }
  function draw(){
    const t=time,data=frame.data,span=round(scale*99)+3;
    const map=paused?lights:shapes.frame(time);
    const level=paused?0:shapes.level();
    const stretch=max(1.52,shapes.reflection*2.32/depth);
    const sweep=(t-signal)*1.1;
    for(let y=min(shapes.top,max(0,water-span));y<water+depth;y++){
      const d=y-water,r=d/depth,attenuation=(1-r)**2;
      const row=y*W,shift=sin(d*.9+t*2.5)+sin(d*1.93-t*2);
      const wave=sin(y*.036+t*.52)*.15+.52+.37*sin(t*.54);
      for(let x=0;x<W;x++){
        const i=row+x;
        if(!falloff[x])continue;
        const a=random[i],u=x/W;
        let l=map[i];
        if(d>0){
          const srcX=min(W-1.01,max(0,x+(.55+3*r)*shift+sin(x*.14+d*.64-t*1.3)*(1+5*r)));
          const weight=level*(phone?unit(2-abs(x-W/2)/(water*.44)):unit((x-W/2)/6));
          const srcY=min(water,max(0,water-(d*(1.52+weight*(stretch-1.52))+shift+.8*sin(x*.11+t*1.8+y))));
          const flick=.5+.5*cos(x*.49+d*3.47+shift*1.4+t*2+a);
          const p=floor(srcY)*W+floor(srcX),fx=srcX%1,fy=srcY%1;
          const reflection=((1-fx)*map[p]+fx*map[p+1])*(1-fy)+fy*((1-fx)*map[p+W]+fx*map[p+W+1]);
          l=(min(1.35,reflection)*(.62+flick*1.29+weight*.6)+flick**6*.51)*attenuation*(.18+.95*a);
        }
        // Headlamps and their dimmer tail travel across the deck.
        if(abs(d+16*scale)<1.15&&x<167*scale){
          const q=x/scale;
          const lead=t%18/18*173,back=(1-((t+4)%18)/18)*173;
          const dist=min(abs(q-lead),abs(q-back),abs(q-lead+2.7));
          l+=1.38*unit(1-dist/2.5)*unit(1-abs(d+16*scale)/1.1);
        }
        // A low line of running lights with a wake, seen at a distance.
        if(d>0&&d<depth*.52){
          const q=(x/W-(1-((t+1)%36)/36)*1.16+.08)*W/scale;
          if(q>-3&&q<40){
            const dy=d-depth*.19;
            if(q<14)l+=unit(1-abs(dy)/1.24)*(.22+.89*(.5+.5*cos(q*2.3)))*unit(1+q);
            if(q>0)l+=unit(1-abs(dy-1-q*.14)/2)*unit(1-q/40)*(.09+.46*a);
          }
        }
        if(l<.015)continue;
        const phase=(a*37+t*(.21+.23*a))%1;
        const glint=unit(1-abs(phase-.5)*8);
        const sheen=unit(1-abs(u-wave)*3.2);
        const local=unit(1-hypot(x-pointX,y-pointY)/33);
        const echo=unit(1-abs(sweep-abs(u-.5)*2)*5);
        let bright=l*(.75+.28*a+.16*sheen+.35*local+echo*.54);
        if(a>.54)bright+=glint*glint*(.44+sheen+.65*local+echo)*min(1,l*2);
        // Give the transition from harbour to text an uneven, airy edge.
        const edge=falloff[x];
        const feather=edge*(1+(1-edge)*(.36*sin(.135*y+u*27)+.5*(a-.5)));
        const val=bright*feather*255,j=i*4;
        data[j]=val*(.78+a*.15);
        data[j+1]=val*(.88+a*.07);
        data[j+2]=val*1.06;
        data[j+3]=255;
      }
    }
    ctx.putImageData(frame,0,0);
    blur.clearRect(0,0,W,H);
    blur.drawImage(canvas,0,0);
  }
  function tick(now){
    if(now-last>(focus||time-signal<1.6?1000/60:1000/30)-1){
      time+=min(now-last,80)/1000;last=now;
      frame.data.fill(0);draw();
    }
    raf=requestAnimationFrame(tick);
  }
  function run(){
    if(paused||!visible||document.hidden){cancelAnimationFrame(raf);raf=0}
    else if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}
  }
  document.addEventListener('visibilitychange',run);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run()}).observe(area);
  new ResizeObserver(resize).observe(area);
  window.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||paused||!visible)return;
    pointX=e.clientX/grid;pointY=(e.clientY-(phone?area.getBoundingClientRect().top:0))/grid;
  },{passive:true});
  document.addEventListener('pointerleave',()=>{pointX=-500});
  resize();run();
  return {
    pause(v){
      if(paused!==v){
        paused=v;signal=-10;
        if(paused){frame.data.fill(0);draw()}
        else {shapes=sculpt(lights,W,H,water,grid,scale,random);shapes.to(focus,time)}
      }
      run();
    },
    show(key){
      if(key===focus)return;
      focus=key;
      if(!paused){shapes.to(key,time);signal=time}
    }
  };
}
