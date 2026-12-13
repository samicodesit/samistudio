// Match every silhouette to the densest drawing at build time. This gives
// each light a permanent slot, even while the slider changes direction.
// A negative index encodes an unlit twin at the nearest existing light.
export function pairings(icons){
  const base=icons.reduce((a,b)=>a.length>b.length?a:b);
  return icons.map(shape=>shape===base?null:match(shape,base));
}

function match(a,b){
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
    if(row>=0)return row;
    const p=a.reduce((best,p,h)=>cost[h][i]<cost[best][i]?h:best,0);
    return -p-1;
  });
}
