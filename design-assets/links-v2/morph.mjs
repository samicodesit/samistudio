import {model} from './sculptures.mjs';
const {floor,round,abs,sin,cos,min,max,PI}=Math;
const clamp=v=>min(1,max(0,v)), TAU=2*PI;
const smooth=v=>v*v*(3-2*v);
const models=new Map();
// Recursively bisect both drawings along alternating axes. Corresponding
// leaves stay close and windows travel in small coherent groups.
function arrange(a,axis=0){
  if(a.length<4)return a;
  a.sort((p,q)=>p[axis]-q[axis]);
  const m=a.length>>1;
  return arrange(a.slice(0,m),1-axis).concat(arrange(a.slice(m),1-axis));
}
function shape(key,count){
  const id=key+'-'+count;
  if(!models.has(id)){
    const raw=model(key);
    const sampled=Array.from({length:count},(_,i)=>raw[floor(i*raw.length/count)]);
    models.set(id,arrange(sampled));
  }
  return models.get(id);
}

export function sculpt(city,W,H,water,grid,scale,random){
  const mobile=grid===2,side=(W-500/grid)/2;
  const R=mobile?min(water*.452,W*.238):min(side*.37,water*.407,66);
  const cx=mobile?W*.5:W-side*.476,cy=mobile?water*.527:water-1.22*R-5;
  const count=R<23?1040:R<40?1810:2720;
  const live=city.slice(),fade=new Float32Array(W*H);
  const windows=[];
  const low=mobile?0:floor(W-side),top=max(0,floor(min(cy-1.3*R,water-100*scale))-2);
  for(let y=top;y<water;y++)for(let x=low;x<W;x++){
    const i=y*W+x;
    const skyline=smooth(clamp((water-y-1)/(scale*13)));
    const proximity=mobile?clamp(1.08-(abs(x-cx)/(W*.46))**2):1;
    fade[i]=skyline*(mobile?.34+.66*proximity:1);
    if(city[i]>.14&&random[i]<city[i]*1.45&&fade[i]>.33)
      windows.push([(x-cx)/R,(y-cy)/R,city[i]]);
  }
  if(!windows.length)windows.push([0,.7,.2]);
  const home=arrange(Array.from({length:count},(_,i)=>windows[floor(i*windows.length/count)]));
  let id='',dest=home,t0=0,duration=0,amount=0,initial=0,started=false;
  const from=new Float32Array(count*3),dots=from.slice();
  home.forEach((v,i)=>dots.set(v,i*3));
  // Keep the instantaneous tangent when the user changes direction mid-flight.
  const velocity=new Float32Array(count*2),carry=velocity.slice();
  let previous=0, direction=1, tipChange=false;
  function to(key,time){
    if(key===id)return;
    const switching=key&&id;
    dest=key?shape(key,count):home;
    tipChange=!!switching&&id.startsWith('coffee')&&key.startsWith('coffee');
    duration=tipChange?.56:switching?.64:key?.81:.72;
    direction=tipChange?(key>id?1:-1):key?1:-1;
    carry.set(velocity);
    from.set(dots);initial=amount;t0=time;id=key;started=true;
  }
  function expose(x,y,l){
    if(x<low||x>=W-1||y<top||y>=water-1)return;
    const col=floor(x),row=floor(y),fx=x-col,fy=y-row,k=col+row*W;
    live[k]+=l*(1-fx)*(1-fy);
    live[k+1]+=l*fx*(1-fy);
    live[k+W]+=l*(1-fx)*fy;
    live[k+W+1]+=l*fx*fy;
  }
  function frame(t){
    if(!started)return city;
    const dt=max(.008,t-previous);previous=t;
    const u=clamp((t-t0)/duration);
    amount=initial+((id?1:0)-initial)*smooth(u);
    if(!id&&u>=1){started=false;amount=0;velocity.fill(0);dots.forEach((_,i)=>dots[i]=home[floor(i/3)][i%3]);return city}
    for(let y=top;y<water;y++)for(let x=low;x<W;x++){
      const i=y*W+x;
      live[i]=city[i]*(1-amount*fade[i]);
    }
    const age=t-t0;
    const drift=.016*sin(age*1.9);
    const yaw=.22*sin(age*1.28),Yc=cos(yaw),Ys=sin(yaw);

    const radius=R*(1+.012*sin(age*1.63));
    const strength=min(2.18,max(.31,((R/34)**1.44)*2190/count));
    for(let i=0;i<count;i++){
      const q=dest[i],j=i*3;
      let x=q[0],y=q[1],l=q[2];
      const a=q[4],b=q[5];
      switch(q[3]){
        case 1:{
          // A band of light catches the lettering without moving its edges.
          const sweep=cos(TAU*((a+1.4)/4.3-age/4.2));
          l*=.81+.88*max(0,sweep)**32+.18*sin(5*x-4*y+age*1.6);
          break;
        }
        case 3:l+=.49*max(0,cos(TAU*a-age*2.4+.84*b))**28;break;
        case 4:{
          const z=(q[5]+q[6])*.47;
          y+=.48*(x*Ys+z*(Yc-1))+a*.049*sin(age*1.6);
          x=x*Yc-z*Ys;break;
        }
        case 5:l*=.87+.42*max(0,cos(a*2-age*2.6+b*.23))**8;break;
        case 7:x+=.083*sin(a*6.8-age*2.56+b*1.7)+.056*a*sin(age*1.57);y+=.033*sin(age*2.1+b);break;
        case 8:{
          const c=.088*sin(age*1.25);
          y=x*sin(c)+y*cos(c);x=x*cos(c)-q[1]*sin(c);
          l*=.7+.56*max(0,sin(a*2-age*2.86));break;
        }
      }
      // Send a curved front across the contours. A point close to its
      // destination barely moves, so shared edges hold their shape.
      const seed=random[i],sx=from[j],sy=from[j+1],k=2*i;
      const dx=x-sx,dy=y+(id?drift:0)-sy;
      const wave=clamp(.5+.32*direction*(sx+x)*.5+.15*sin(3*sy+sx)+.12*(seed-.5));
      const f=clamp((u-.29*wave)/.71),v=smooth(f),bend=16*v*v*(1-v)*(1-v);
      const arc=direction*(.21+.095*sin(sx*3+sy*1.6));
      const lift=min(.19,.13*(abs(dx)+abs(dy)));
      const residual=age*max(0,1-age/.22)**3;
      const X=sx+dx*v-bend*dy*arc+carry[k]*residual;
      const baseY=sy+dy*v;
      const bank=dx*arc-lift;
      const room=bank<0?max(0,baseY+(cy-top-2)/R):max(0,(water-cy-2)/R-baseY);
      const Y=baseY+bend*bank*min(1,room/(.05+abs(bank)))+carry[k+1]*residual;
      velocity[k]=max(-3,min(3,(X-dots[j])/dt));
      velocity[k+1]=max(-3,min(3,(Y-dots[j+1])/dt));
      const L=from[j+2]+(l-from[j+2])*v;
      const px=cx+X*radius,py=cy+Y*radius;
      const light=amount*strength*L*(.72+.65*seed);
      if(bend>.01){
        const dx=(dots[j]-X)*radius,dy=(dots[j+1]-Y)*radius;
        const trail=seed>.88?.68:.22;
        const accent=seed>.88?1.55:.82;
        for(let k=1;k<=4;k++)expose(px+dx*k*.165,py+dy*k*.165,light*trail*(5-k)*.08*bend);
        expose(px,py,light*(1+(accent-1)*bend));
      }else{
        const hit=clamp(1-abs(age-duration-.04-.14*direction*x)*5);
        expose(px,py,light*(1+hit*hit*.34));
      }
      dots[j]=X;dots[j+1]=Y;dots[j+2]=L;
    }
    return live;
  }
  return {to,frame,top,level:()=>amount,reflection:water-cy};
}
