import * as T from "three";
import type {Season} from "../../types/sanctuary";

export type Drop=Exclude<Season,"autumn">;
const colours={
  spring:["#f8a297","#fff9e7","#fff4db"],
  summer:["#466023","#a9bd3e","#91b243"],
  winter:["#91adc7","#f9fbff","#e5f3fa"]
};
export function tintDrop(season:Drop,i:number){
  const swatch=colours[season];
  return swatch[i%3]??swatch[0];
}

// A cupped tepal, a narrow willow blade, or a little clod of powder.
// All three rest on the same curved stone surface as the swept leaves.
export function windDrop(season:Drop,far:boolean){
  const points:number[]=[],colors:number[]=[],indices:number[]=[];
  const steps=far?3:6,segments=far?1:2;
  const base=new T.Color(),tip=new T.Color();
  base.set(season==="spring"?"#db796c":season==="summer"?"#657b34":"#a3b2c3");
  tip.set(season==="spring"?"#fff7e9":season==="summer"?"#f2fdbb":"#ffffff");
  const ink=new T.Color();
  for(let i=0;i<=steps;i++){
    const v=i/steps,f=Math.sin(Math.PI*v),width=.07+.93*Math.pow(f,.56);
    for(let j=0;j<=segments;j++){
      const u=2*j/segments-1;
      if(season==="spring"){
        points.push(.045*width*u*(.63+.58*v)+.014*v*v,.002+.012*f*u*u+.018*v*v*v-.005*f*u,.165*(v-.5));
      }else if(season==="summer"){
        points.push(.014*width*u+.017*v*v,.001+.009*f*(1-.75*u*u),.177*(v-.5));
      }else{
        points.push(.033*u*width,.001+.026*f*(1-.54*u*u),.076*(v-.5));
      }
      ink.copy(base).lerp(tip,Math.min(1,.12+v*1.52-.128*u*u));
      colors.push(ink.r,ink.g,ink.b);
      if(i<steps&&j<segments){
        const a=i*(segments+1)+j,b=a+segments+1;
        indices.push(a,b,b+1,a,b+1,a+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

/** Two deeply notched lobes share a short, slightly curved petiole. */
export function createGinkgoLeafGeometry(distant=false): T.BufferGeometry {
  const outline: [number, number][] = [
    [-0.002,0.078], [-0.012,0.065], [-0.001,0.027],
    [-0.071,-0.020],[-0.060,-0.035],[-0.048,-0.047],
    [-0.038,-0.049],[-0.032,-0.054],[-0.009,-0.059],[0,-0.039],
    [0.004,-0.056],[0.026,-0.055],[0.029,-0.050],
    [0.041,-0.050],[0.055,-0.037],[0.069,-0.021],
    [0.003,0.028],[-0.008,0.065],[0.002,0.078],
  ];
  const v=[0,0.002,0.022];
  const rgb=[0.58,0.30,0.04];
  const idx=[1,2,18,1,18,19,2,3,17,2,17,18];
  for (const [i,[x,z]] of outline.entries()) {
    const fold=i%2===0 ? 0.001:0.004;
    v.push(x,fold+0.005*Math.abs(x)/0.071,z);
    if (z>0) rgb.push(0.59,0.36,0.12);
    else if (i%3===1) rgb.push(0.94,0.68,0.44);
    else rgb.push(1.15,1.14,0.95);
    if (i>=2 && i<16) idx.push(0,i+2,i+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(v,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
  // Keep both lobes, their central notch and the folded spine at a
  // distance. The stem is under one pixel once it reaches this range.
  geo.setIndex(distant?[0,6,4,0,9,6,0,10,9,0,11,10,0,15,11,0,16,15]:idx);
  geo.computeVertexNormals();
  return geo;
}
