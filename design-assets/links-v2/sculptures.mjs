import {sign} from './marks.mjs';
// Coordinates are in units of the sculpture radius. Lines are sampled on a
// continuous surface first, then projected onto the same lattice as the city.
const {PI,sin,cos,sqrt,abs,pow,max,min}=Math,T=2*PI;
export function model(key){
  const paths=[];
  function path(count,fn){
    for(let i=0;i<count;i++)paths.push(fn(i/count,i));
  }
  function ring(x,y,r,tilt,light=1,n=130){
    path(n,u=>[x+r*cos(T*u),y+tilt*sin(T*u),light*(.74+.26*sin(T*u))]);
  }
  function segment(x,y,a,b,p=1){
    path(Math.ceil(Math.hypot(a-x,b-y)*33),u=>[x+(a-x)*u,y+(b-y)*u,p]);
  }
  function glint(x,y,r,p){
    segment(x-r,y,x+r,y,p*.63);segment(x,y-r*1.35,x,y+r*1.35,p);
    paths.push([x,y,p*1.5]);
  }
  if(key==='search'||key==='stream')return sign(key==='search');
  if(key==='growth'){
    // A rising trace over recessed columns. Each change of direction is
    // intentional and the tip of the arrow sits on the end of the line.
    const trace=[[-.978,.34],[-.626,.05],[-.414,.18],[.038,-.32],[.27,-.16],[.864,-.829]];
    for(let i=1;i<trace.length;i++){
      const [x,y]=trace[i-1],[a,b]=trace[i];
      for(let j=0;j<3;j++)segment(x,y+.017*j,a,b+.017*j,1.3);
    }
    segment(.556,-.81,.864,-.829,1.46);segment(.864,-.829,.876,-.501,1.46);
    for(const [x,y] of trace.slice(0,-1))glint(x,y,.031,1.38);
    for(let j=0;j<6;j++){
      const left=-.962+.329*j,high=[.24,.5,.386,.879,.671,1.213][j];
      const width=.203;
      for(let k=0;k<8;k++)path(52,u=>{
        const shade=k===0||k===7?.86:.22+.18*(1-k/7);
        return [left+width*k/7,.798-u*high,shade,3,u,j];
      });
      for(let k=0;k<7;k++)segment(left+.011*k,.798-high-.008*k,left+width+.011*k,.798-high-.008*k,.55);
    }
    segment(-1,.855,.976,.855,.55);
  }else if(key==='build'){
    // Three exploded isometric layers, with an inset wire grid.
    for(let j=-1;j<=1;j++){
      const h=.43*j;
      const iso=(a,b,y,p)=>[(a-b)*.47,h+(a+b)*.226+y,p,4,j,a,b];
      for(const side of [-1,1]){
        for(let k=0;k<=8;k++){
          const a=k/4-1;
          path(55,u=>side<0?iso(a,u*2-1,0,k%8===0?1.12:.23):iso(u*2-1,a,0,k%8===0?1.12:.23));
        }
        path(60,u=>side<0?iso(1,u*2-1,.084,.79):iso(u*2-1,1,.084,.79));
        for(let k=0;k<23;k++){
          const a=k/11-1;
          path(4,u=>side<0?iso(1,a,.084*u,.4):iso(a,1,.084*u,.4));
        }
      }
    }
  }else if(key==='collabs'){
    // A twisted figure eight with the back of the crossing occluded.
    for(let j=0;j<16;j++)path(186,u=>{
      const a=u*T,b=T*j/16;
      const x=.89*cos(a),y=.53*sin(2*a),z=sin(a);
      const dx=-.89*sin(a),dy=1.06*cos(2*a),d=Math.hypot(dx,dy);
      const width=.135*cos(b);
      const xx=x+width*dy/d,yy=y-width*dx/d;
      const rear=abs(xx)<.21&&abs(yy)<.24&&z<0;
      const p=rear?.055:.19+.84*pow(abs(cos(b+a*2.5)),5);
      return [.947*xx+.32*yy,.947*yy-.32*xx,p,5,a,b];
    });
  }else if(key==='coffee0'){
    // Porcelain demitasse. The rear arc of the saucer is occluded.
    for(let j=0;j<3;j++)path(146,u=>{
      const a=u*T;
      return [-.045+(.917-j*.047)*cos(a),.62+(.213-j*.029)*sin(a)+j*.034,
        sin(a)<0&&abs(cos(a))<.55?.05:j===0?1.09:.59];
    });
    for(let j=0;j<16;j++)path(72,u=>{
      const v=j/15,a=u*PI,r=.334+.33*sqrt(1-v**2);
      return [-.054+r*cos(a),-.13+.752*v+(.18-.096*v)*sin(a),(.25+.38*abs(cos(a))**4)*(j===15?2:1)];
    });
    for(let s of [-1,1])path(78,u=>[-.054+s*(.334+.33*cos(PI*u/2)),-.13+.752*sin(PI*u/2),1.1]);
    ring(-.054,-.13,.669,.18,1.19);ring(-.054,-.13,.58,.128,.81);
    for(let j=0;j<3;j++)path(69,u=>{
      const a=(u-.5)*3.69;
      return [.583+(.309-j*.043)*cos(a),.141+(.233-.035*j)*sin(a)-.11*cos(a),j===1?.37:.97];
    });
    for(let j=-1;j<=1;j++)for(let k=0;k<4;k++)path(57,u=>[j*.202+k*.018,-.376-u*(j?.47:.664),(.95-.62*u)*(k?.49:1),7,u,j]);
  }else if(key==='coffee1'){
    // Brioche, sesame, lettuce and griddle lines.
    for(let j=0;j<13;j++)path(88,u=>{
      const a=PI*u,v=j/12;
      return [.804*cos(a),-.138-(.105+.58*v)*sin(a),j%12===0?1.28:.34];
    });
    for(let j=0;j<10;j++){
      const x=(j%5-2)*.24+.09*Math.floor(j/5);
      const y=-.388-.161*Math.floor(j/5)+x*x*.41;
      segment(x,y,x+.047,y-.033,1.29);
    }
    for(let j=0;j<4;j++)path(113,u=>[(u-.5)*1.69,-.042+.044*sin(7*T*u+j*.41)+.018*j,j===0?.98:.45]);
    for(let j=0;j<10;j++)path(95,u=>[(u-.5)*(1.55+.103*sin(PI*j/9)),.098+.027*j+.041*sin(u*PI),j%9===0?.96:.34+.16*sin(47*u+j)]);
    for(let j=0;j<8;j++)path(108,u=>[(u-.5)*(1.58-.18*(j/7)**3),.433+.033*j+.051*sin(u*PI),j%7===0?1.1:.38]);
    segment(-.797,.42,-.706,.666);segment(.797,.42,.706,.666);
  }else if(key==='coffee2'){
    // A silver serving dome with a fluted edge and a loop handle.
    ring(0,.419,.992,.197,1.15,190);ring(0,.492,.948,.213,.8,170);
    ring(0,.415,.84,.127,.71);
    for(let j=0;j<21;j++)path(72,u=>{
      const a=PI*u,v=j/20;
      return [.835*cos(a),.353-(.921*v)*sin(a),j===20?1.17:.155+.19*abs(cos(a))];
    });
    for(let j=-6;j<=6;j++)path(54,u=>{
      const a=u*PI/2,b=j*PI/14;
      return [.83*sin(a)*sin(b),.35-.91*cos(a)+.11*sin(a)*cos(b),j===-4?.98:.35];
    });
    ring(0,-.669,.117,.094,1.1,43);glint(.659,-.293,.085,1.35);
  }else if(key==='coffee3'){
    const rays=[.94,.83,.97,.92,.89,.97,.82,1,.81,.94,.86,.98,.89];
    rays.forEach((r,j)=>{
      const a=j*T/13-PI/2+.065*sin(j*234.7);
      for(let k=0;k<8;k++)path(31,u=>{
        const w=((k/7)-.5)*(.16-.077*u),len=.024+(r-.024)*u;
        return [len*cos(a)-w*sin(a),len*sin(a)+w*cos(a),.41+.34*(k%7===0),8,a,u];
      });
    });
  }
  return paths;
}
