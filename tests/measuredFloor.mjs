// The game exposes no geometry to its clients. Keep the high-detail stone
// faces in this Playwright page just long enough for an independent ray test.
export async function collectStone(p,url){
  await p.route("**/src/scene/atelier/treads.ts*",async route=>{
    const response=await route.fetch();
    const body=await response.text()+`
const keep=Treads.prototype.collect;
Treads.prototype.collect=function(...args){
  (window.builtStairs??=[]).push([args[0].geometry,...args]);
  window.stones=this;
  return keep.apply(this,args);
};
`;
    await route.fulfill({response,body});
  });
  await p.goto(url.href);
  await p.waitForFunction(()=>window.stones);
  await p.locator("#arrival").waitFor({state:"detached"});
}

// Loaded by the test tab through Vite. Do not query the height grid used
// by the ankle solver. Intersect the actual steps in the finished models.
export async function measuredFloor(rig){
  const {northPaths,NORTH_PAVING_HEIGHT}=await import("/src/world/northPlan.ts");
  const out=[],temp=rig.group.position.clone();
  for(const [geo,m,x,z,w,d,top] of window.builtStairs){
    m.updateWorldMatrix(true,false);
    const points=geo.attributes.position,index=geo.index;
    const coords=[];
    for(let j=0;j<points.count;j++){
      coords.push(temp.fromBufferAttribute(points,j).applyMatrix4(m.matrixWorld).toArray());
    }
    const tris=[];
    for(let k=0;k<(index?.count||points.count);k+=3){
      const a=coords[index?index.getX(k):k],b=coords[index?index.getX(k+1):k+1],c=coords[index?index.getX(k+2):k+2];
      if(Math.max(a[1],b[1],c[1])>top+.001||Math.max(a[1],b[1],c[1])<=0)continue;
      if(Math.max(a[0],b[0],c[0])<x-w*.5||Math.min(a[0],b[0],c[0])>x+w*.5||
         Math.max(a[2],b[2],c[2])<z-d*.5||Math.min(a[2],b[2],c[2])>z+d*.5)continue;
      const det=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
      if(Math.abs(det)<.00000001)continue;
      tris.push([...a,...b,...c]);
    }
    out.push({name:m.name,x,z,w,d,top,tris});
  }
  function triangles(rows){
    const grid=new Map();
    const cell=.25;
    const key=(i,j)=>i*2048+j;
    const bin=v=>Math.floor(v/cell);
    for(const row of rows){
      for(const [x,y,z,ux,uy,uz,vx,vy,vz] of row.tris){
        const det=(ux-x)*(vz-z)-(uz-z)*(vx-x);
        const q=[x,y,z,uy-y,vy-y,(vz-z)/det,-(vx-x)/det,-(uz-z)/det,(ux-x)/det];
        const i1=bin(Math.max(x,ux,vx)),j1=bin(Math.max(z,uz,vz));
        for(let j=bin(Math.min(z,uz,vz));j<=j1;j++)for(let i=bin(Math.min(x,ux,vx));i<=i1;i++){
          const id=key(i,j);
          if(!grid.has(id))grid.set(id,[]);
          grid.get(id).push(q);
        }
      }
    }
    return (x,z)=>{
      const list=grid.get(key(bin(x),bin(z)));
      let height=0;
      for(let i=0;i<(list?.length||0);i++){
        const q=list[i],dx=x-q[0],dz=z-q[2];
        const w=dx*q[5]+dz*q[6],v=dx*q[7]+dz*q[8];
        if(w>=-.000001&&v>=-.000001&&w+v<=1.000001)height=Math.max(height,q[1]+w*q[3]+v*q[4]);
      }
      return height;
    };
  }

  const geo=triangles(out);
  const exact=(x,z)=>{
    const w=Math.abs(x);
    let y=geo(x,z);
    if(w>=3.38&&w<=3.66&&z>=23.8&&z<=57.2||w>=3.58&&w<=3.86&&z>=-25.2&&z<=7.6)y=Math.max(y,.12);
    if(Math.abs(x-21.5)<=5.5&&Math.abs(z+20.8)<=1.7||Math.abs(x+21.5)<=5.5&&Math.abs(z+27.5)<=1.7)y=Math.max(y,.045);
    if(w<=3.6&&z>=-25.3&&z<=7.7||w<=3.4&&z>=23.75&&z<=57.25)y=Math.max(y,.055);
    if(w<=3.6&&z>=9.8&&z<=24.2){
      const t=(z-9.8)*24/14.4,j=Math.floor(t);
      y=Math.max(y,.043+1.65*(Math.sin(Math.PI*j/24)*(1+j-t)+Math.sin(Math.PI*(j+1)/24)*(t-j)));
    }
    if(z<-46&&y<NORTH_PAVING_HEIGHT)for(const path of northPaths){
      if(Math.abs(x-path.x)<=path.w/2&&Math.abs(z-path.z)<=path.d/2)y=NORTH_PAVING_HEIGHT;
    }
    if(z<=-28&&z>=-48.2&&w<=14.2)y=Math.max(y,1.15);
    return y;
  };
  // At a near-vertical riser verify the lip to within nine millimetres
  // horizontally. A point on a vertical wall can be on either tread.
  const exactGap=(x,y,z)=>{
    const d=y-exact(x,z);
    if(d>=-.004&&d<=.011)return d;
    const r=.009;
    const samples=[exact(x-r,z),exact(x+r,z),exact(x,z-r),exact(x,z+r),exact(x,z)];
    return d<0?Math.min(0,y-Math.min(...samples)):Math.max(0,y-Math.max(...samples));
  };

  const {position,skinIndex}=rig.body.geometry.attributes;
  const {bones,boneInverses}=rig.body.skeleton;
  const mat=rig.body.matrixWorld.clone(),v=temp.clone();
  const soles=[13,16].map(k=>Array.from({length:position.count},(_,i)=>i)
    .filter(i=>skinIndex.getX(i)===k&&position.getY(i)<.058));
  const get=k=>{
    let gap=Infinity;
    mat.multiplyMatrices(bones[k].matrixWorld,boneInverses[k]);
    for(const i of soles[+(k===16)]){
      v.fromBufferAttribute(position,i).applyMatrix4(mat);
      gap=Math.min(gap,exactGap(v.x,v.y,v.z));
    }
    return gap*1000;
  };
  return {out,exact,get,bones,position,skinIndex,boneInverses};
}
