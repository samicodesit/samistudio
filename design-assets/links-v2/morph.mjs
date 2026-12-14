import {model} from './sculptures.mjs';
const {floor,round,abs,sin,cos,min,max,PI}=Math;
const clamp=v=>min(1,max(0,v)), TAU=2*PI;
const smooth=v=>v*v*(3-2*v);
const models=new Map();
// Match nearby points between sculptures, including the four tip amounts.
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
  // The waterfront has two separated banks. Spatial sorting here would cut
  // every sculpture at the median x. Mix the return addresses once, without
  // losing any windows or changing the pairing between sculptures.
  const home=Array.from({length:count},(_,i)=>windows[floor(i*windows.length/count)]);
  for(let i=count-1;i>0;i--){
    const j=min(i,floor(random[(3*count+i)%random.length]*(i+1)));
    const tmp=home[i];home[i]=home[j];home[j]=tmp;
  }
  let id='',dest=home,t0=0,duration=0,amount=0,initial=0,started=false;
  const from=new Float32Array(count*3),dots=from.slice();
  home.forEach((v,i)=>dots.set(v,i*3));
  // Keep the instantaneous tangent when the user changes direction mid-flight.
  const velocity=new Float32Array(count*2),carry=velocity.slice();
  // Phase varies along the destination contour. Cache it at the handoff so
  // a rotating surface or a rising wisp can't advance its own arrival clock.
  const arrival=new Float32Array(count),travel=new Float32Array(count);
  let previous=0, direction=1, arriving=false;
  function prepare(key){
    for(let i=0;i<count;i++){
      const [x,y,,kind,a]=dest[i];
      const seed=random[i],grit=random[(count+i)%random.length];
      let phase=.5+.3*x-.16*y;
      if(key.startsWith('coffee')){
        // Start on porcelain, finish in the steam. Slightly different
        // travel times keep a handful of loose glints behind the main line.
        phase=kind===7?.74+.23*a:.43-.39*y+.085*x;
        if(kind===8)phase=.12+.76*Math.hypot(x,y);
      }else if(key==='search')phase=.48-.23*y+.24*x;
      else if(key==='growth')phase=.49+.32*x-.21*y;
      else if(key==='build')phase=.49-.36*a+.1*x;
      else if(key==='collabs')phase=.5-.39*cos(a+.46);
      const ripple=sin(5*x+3*y)+.48*sin(10*y-4*x);
      const band=clamp(phase+.092*ripple+.09*(seed-.5));
      // Neighbours arc together. A few leading points separate early
      // and the sparse tail stays in flight after the outline is legible.
      const lead=seed**6;
      arrival[i]=(.18*band+.018*grit)*(1-.94*lead);
      travel[i]=.536+.224*band+.041*seed+.305*grit**8-.125*lead;
    }
  }
  function to(key,time){
    if(key===id)return;
    const switching=key&&id;
    dest=key?shape(key,count):home;
    const tipChange=!!switching&&id.startsWith('coffee')&&key.startsWith('coffee');
    arriving=!!key;
    if(arriving)prepare(key);
    else {
      // Start from the whole silhouette. Local ripples break the outlines up
      // while independent flight times keep the center filled between banks.
      for(let i=0;i<count;i++){
        const x=dots[3*i],y=dots[3*i+1];
        const grain=random[(i+count)%random.length];
        const ripple=.5+.24*sin(4*y+2*x)+.18*cos(6*x-3*y);
        arrival[i]=.21*grain+.095*ripple;
        travel[i]=(.63+.37*random[(i+2*count)%random.length])*(1-arrival[i]);
      }
    }
    duration=tipChange?.705:switching?.94:key?1.21:.72;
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
    // The global fade ends at one. Some particles are still moving then.
    const progress=(t-t0)/duration,u=clamp(progress);
    // Lift light off the skyline early, while the contours are still loose.
    const liftTime=clamp(u/.81);
    const blend=arriving?1-(1-liftTime)**3*(1+1.86*liftTime):smooth(u);
    amount=initial+((id?1:0)-initial)*blend;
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
      let v,arc,lift,glimmer=0;
      const settled=arriving&&progress>=arrival[i]+travel[i];
      if(settled){
        v=1;arc=0;lift=0;
      }else if(arriving){
        const f=clamp((progress-arrival[i])/travel[i]);
        // A short acceleration with a long, continuous deceleration.
        v=1-(1-f)**3*(1+2.55*f);
        glimmer=clamp(1-abs(f-.76)/.24);
        const flow=sin(3*x+1.6*y);
        arc=direction*(.16+.11*flow+.075*(seed-.5));
        lift=min(.16,.12*(abs(dx)+abs(dy)))*(.8+.34*flow);
      }else{
        v=smooth(clamp((u-arrival[i])/travel[i]));
        arc=-.11-.11*sin(sx*3+sy*1.6)+.19*(seed-.5);
        lift=min(.23,.14*(abs(dx)+abs(dy)))*(.55+.9*seed);
      }
      const bend=16*v*v*(1-v)*(1-v);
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
      if(settled)expose(px,py,light);
      else if(arriving){
        // Ease the trails away per point, with no global flash on completion.
        const tail=bend*(seed>.89?.21:.056);
        if(tail>.001){
          const tx=(dots[j]-X)*radius,ty=(dots[j+1]-Y)*radius;
          for(let n=1;n<=3;n++)expose(px+tx*n*.22,py+ty*n*.22,light*tail*(4-n)*.34);
        }
        expose(px,py,light*(1-.38*bend+.84*bend*seed**6+.34*glimmer*glimmer*seed**3));
      }else if(bend>.01){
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
