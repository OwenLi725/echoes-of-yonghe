import * as T from "three";
import {castingPanels} from "./bronzeSculpture";

// Use fewer columns and rows only while their intervals are below the
// projected size of a detail. A shared buffer preserves the hand-carved
// profiles, normals, embroidery coordinates and baked light on each vertex.
function grid(out:number[],base:number,nx:number,ny:number,across:number,down:number,
  side:"cast"|"ring"|"sphere"="cast"){
  const w=nx+1;
  let row=0;
  for(let j=1;j<=down;j++){
    const next=Math.round(j*ny/down);
    let col=0;
    for(let i=1;i<=across;i++){
      const right=Math.round(i*nx/across);
      const a=base+row*w+col,b=base+next*w+col,c=base+row*w+right,d=base+next*w+right;
      if(side==="cast")out.push(a,b,c,b,d,c);
      else if(side==="ring")out.push(b,a,d,a,c,d);
      else{
        if(row!==0)out.push(c,a,d);
        if(next!==ny)out.push(a,b,d);
      }
      col=right;
    }
    row=next;
  }
}

function shared(g:T.BufferGeometry,triangles:number[]){
  const version=new T.BufferGeometry();
  for(const key in g.attributes)version.setAttribute(key,g.attributes[key]);
  version.setIndex(triangles);
  version.boundingSphere=g.boundingSphere;
  return version;
}
export function galleryFigure(figure:T.BufferGeometry){
  const patches=castingPanels(figure);
  if(!patches)throw new Error("Missing bronze contour data");
  const out:number[]=[];
  for(const [base,nx,ny,profile] of patches){
    const cols=nx<8?nx:Math.max(5,Math.ceil(nx/2));
    const rows=profile||ny<6?ny:Math.ceil(ny/2);
    grid(out,base,nx,ny,cols,rows);
  }
  return shared(figure,out);
}

// Re-index the merged altar in source order. Never drop a strand, wick
// or petal. A turned vessel keeps every level of its elevated outline.
export function galleryTable(table:T.BufferGeometry,parts:T.BufferGeometry[]){
  const out:number[]=[];
  let base=0;
  for(const g of parts){
    if(g instanceof T.LatheGeometry){
      const {points,segments}=g.parameters;
      grid(out,base,points.length-1,segments,points.length-1,Math.max(6,Math.ceil(segments/2)));
    }else if(g instanceof T.TorusGeometry){
      const {tubularSegments:u,radialSegments:v}=g.parameters;
      grid(out,base,u,v,Math.ceil(u/2),Math.ceil(v/2),"ring");
    }else if(g instanceof T.SphereGeometry){
      const {widthSegments:u,heightSegments:v}=g.parameters;
      grid(out,base,u,v,Math.ceil(u*.6),Math.ceil(v*.6),"sphere");
    }else if(g instanceof T.TubeGeometry){
      const {radialSegments:u,tubularSegments:v}=g.parameters;
      grid(out,base,u,v,Math.min(4,u),Math.ceil(v/2));
    }else{
      const index=g.getIndex()!;
      for(let i=0;i<index.count;i++)out.push(base+index.getX(i));
    }
    base+=g.attributes.position.count;
  }
  return shared(table,out);
}

type Exhibit={mesh:T.Mesh,full:T.BufferGeometry,mid:T.BufferGeometry,
  x:number,z:number,base:number,top:number,span:number};
export class Gallery {
  private exhibits:Exhibit[]=[];
  add(mesh:T.Mesh,mid:T.BufferGeometry,x:number,z:number,base:number,top:number,span:number){
    this.exhibits.push({mesh,full:mesh.geometry,mid,x,z,base,top,span});
  }
  // height is the resolution of the HDR scene, not the final display.
  // Always use the original for inspection and the high quality tier.
  sample(camera:T.PerspectiveCamera,height:number){
    const focal=height*Math.abs(camera.projectionMatrix.elements[5])*.5;
    const eye=camera.position;
    for(const item of this.exhibits){
      const {mesh,full,mid,x,z,base,top,span}=item;
      if(height<=0){mesh.geometry=full;continue}
      const distance2=(eye.x-x)**2+(eye.z-z)**2+Math.max(0,base-eye.y,eye.y-top)**2;
      // Hysteresis avoids switching as the walking eye rises and falls.
      const pixels=mesh.geometry===mid?357:304;
      mesh.geometry=distance2>Math.max(4.5,focal*span/pixels)**2?mid:full;
    }
  }
  forPrint(){
    const restore:Exhibit[]=[];
    for(const item of this.exhibits){
      if(item.mesh.geometry===item.mid){
        restore.push(item);
        item.mesh.geometry=item.full;
      }
    }
    return ()=>{for(const item of restore)item.mesh.geometry=item.mid};
  }
}
