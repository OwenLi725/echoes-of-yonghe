import {Object3D} from "three";
import {stream} from "./pineTree";

// Garden roots lie on the walk grid. On each constrained site train
// the trunk towards open sky, keeping its feet fixed. Coordinates are
// metres, rounded to the nearest centimetre. The three angles are in
// radians, then crown width and height relative to the original.
// The same frame is used for green sprays, winter twigs and shadows.
type Crown=readonly [x:number,z:number,heading:number,pitch:number,roll:number,spread:number,height:number];
const training:readonly Crown[]=[
  [11.8,51,2.947,0,0,1,1],
  [39.5,47.5,2.133,0,0,1,1],
  [41.5,36,-1.785,0,0,1,1.08],
  [-41,35.5,-3.476,0,-0.046,1,1],
  [-41.8,8.8,-1.548,0,0,0.749,1],
  [-9.855,5.242,1.365,-0.061,0,0.934,1.627],
  [9.855,5.242,2.276,-0.061,0,1,1.529],
  [26.2,-2,0.922,0,0,1,1],
  [43.2,-2.2,3.794,0,0.134,1,1.08],
  [43.4,-16.8,0.052,0,0.046,1,1.184],
  [-19.36,-42.35,-0.083,0,0,0.878,1.287],
  [19.36,-42.35,2.959,0,0.046,0.878,1.184],
  [41.2,-45.2,-2.113,0,0.046,1,1],
  [-25.8,-48.5,-2.402,0,0,1,1.184],
  [-9.5,-53.14,-3.001,-0.118,0,0.942,1.124],
  [9.5,-53.14,-3.744,-0.046,0,1,1.287],
  [-40.8,-53.2,-1.207,0,0,1,1.184],
  [23.82,-54.84,2.365,-0.087,0,1,1],
  [-22.62,-56.28,0.545,-0.046,0,1,1],
  [-38.35,-68.3,0.82,0,0,1,1],
  [38.99,-68.99,3.882,0,0.087,1,1],
  [38.05,-79.57,0.421,0,0,1,1],
  [13.13,-85.86,-1.7,0,0,1,1],
  [40.594,-109.425,-1.216,0,0.181,0.942,1.188],
  [-39.45,-110.85,0.396,0,-0.134,0.878,1.287],
  [37.91,-119.13,0.699,0,-0.046,1,1.287],
  [-39.07,-120.06,-3.087,0,0,1,1],
  [-21.98,-123.86,-0.274,-0.046,0,1,1.08],
  [22.88,-124.33,0.327,0.046,0,0.934,1],
  [38.41,-127.96,-2.008,0,0.046,1,1],
  [-36.46,-134.82,1.746,0,0,1,1],
  [38.93,-135.56,-2.528,0,0.046,1,1.08],
  [36.7,-145.45,-2.792,0,0,1,1],
  [-39.7,-153.38,0.575,0,0,1,1.184],
  [39.72,-154.43,2.832,0,0,1,1.184],
  [36.08,-164.13,0.553,0,-0.087,1,1],
  [-36.67,-164.44,-0.459,0,0,1,1],
  [15.78,-170.7,-0.714,0,0,1,1.184],
  [-16.97,-171.79,-0.595,0.046,0,1,1.287],
  [-2.63,-171.93,-1.843,0.046,0,0.934,1],
  [3.71,-172.19,-1.649,0.046,0,1,1.08],
  [-9.135,-128.466,2.298,0,0,1,1.267],
  [8.951,-129.434,2.809,0,0,1,1.188],
];

export function trainTree(tree:Object3D,x:number,z:number,heading:number,w:number,h:number){
  const cut=training.find(([u,v])=>Math.abs(u-x)<.011&&Math.abs(v-z)<.011);
  tree.position.set(x,0,z);
  if(cut){
    const [,,yaw,pitch,roll,spread,height]=cut;
    tree.rotation.set(pitch,yaw,roll,"ZXY");
    w*=spread;h*=height;
  }else tree.rotation.set(0,heading,0,"XYZ");
  tree.scale.set(w,h,w);
  tree.updateMatrix();
}

// Map trees precede the distant skyline. Use their exact frames both
// to plant the grove and to check clearance around a walker's shoulders.
// The ground cover shares the original heading sequence. Its placement
// does not depend on how many shoots the new canopy carries.
export function pineRow(trees:readonly {x:number,z:number,height:number}[],
  hedge?:(x:number,z:number,w:number,d:number)=>void,
  grass?:(x:number,z:number,height:number,angle:number)=>void){
  const rand=stream(1283896782),scatter=stream(3401),transform=new Object3D();
  const poses=trees.map(({x,z,height})=>{
    const h=height/10,w=h*(.87+rand()*.2);
    trainTree(transform,x,z,rand()*Math.PI*2,w,h);
    if(Math.abs(x)<=44&&z<=56&&z>=-173){
      hedge?.(x,z,5.9,5.9);
      for(let j=0;j<34;j++){
        const a=j*2.4,r=.49+scatter()*1.48;
        const size=.30+scatter()*.49,heading=rand()*Math.PI*2;
        grass?.(x+r*Math.cos(a),z+r*Math.sin(a),size,heading);
      }
    }
    return transform.matrix.clone();
  });
  return {poses,rand};
}
