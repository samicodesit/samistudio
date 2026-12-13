// Shared silhouettes in units of sky radius. Small marks sample only the
// visible outlines. The sky adds depth, reflections and interior surfaces.
const {PI,cos,sin,hypot}=Math;
export const trace=[[-.978,.34],[-.626,.05],[-.414,.18],[.038,-.32],[.27,-.16],[.864,-.829]];
export const bars=[.24,.5,.386,.879,.671,1.213];
export const layer=(j,a,b)=>[(a-b)*.47,.43*j+(a+b)*.226];
export function ribbon(a,width){
  const dx=-.89*sin(a),dy=1.06*cos(2*a),d=hypot(dx,dy);
  const x=.89*cos(a)+width*dy/d,y=.53*sin(2*a)-width*dx/d;
  return [.947*x+.32*y,.947*y-.32*x,Math.abs(x)<.21&&Math.abs(y)<.24&&sin(a)<0];
}
export const cup=(s,u)=>[-.054+s*(.334+.33*cos(PI*u/2)),-.13+.752*sin(PI*u/2)];
export const bun=(a,v)=>[.804*cos(a),-.138-(.105+.58*v)*sin(a)];
export const dome=(a,v)=>[.835*cos(a),.353-.921*v*sin(a)];
export const rim=[0,.419,.992,.197],knob=[0,-.669,.117,.094];
export const rays=[.94,.83,.97,.92,.89,.97,.82,1,.81,.94,.86,.98,.89];
export const rayAngle=j=>j*2*PI/rays.length-PI/2+.065*sin(j*234.7);
