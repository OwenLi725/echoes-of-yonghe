// Yonghemen. Three cusped openings, with the welcoming image in the
// centre. The east and west doors are the through routes in both directions.
export const GATE={
  z:-4.5,front:-1.458,rear:-7.542,side:4.5,half:10.328,
  floor:.432,platform:3.671,steps:1.086,halfSteps:6.283
};
// The last step reaches the foundation. The slate panels in the two
// aisles stand a little proud of it, including the lip of each end row.
export const gateSlabs={
  columns:5,rows:3,across:1.184,along:.98,width:1.169,depth:.965,lip:.163,
  thick:.013,top:GATE.floor+.0075
} as const;
const slateWidth=gateSlabs.columns*gateSlabs.across+.5*gateSlabs.width;
const slateDepth=gateSlabs.rows*gateSlabs.along+.5*gateSlabs.depth+gateSlabs.lip;
export function slateFloor(x:number,z:number){
  // A boot and even a single paw bridge the narrow joints. Leave the
  // surface continuous there and descend only at the two landings.
  if(Math.abs(x)>slateWidth||Math.abs(z-GATE.z)>slateDepth)return 0;
  return gateSlabs.top;
}

export const WELCOME_Z=GATE.z-.15;
export const sanctuary=[0,-4.484,1.829,1.357] as const;
export const entrancePads=[2.341,6.714,10.186] as const;
export const gateWalls:(readonly [number,number,number,number])[]=[
  [0,-4.5,1.96,1.446]
];
export const gateLens:(readonly [number,number,number,number,number?,number?])[]=[
  sanctuary,[0,-4.5,11.604,4.372,5.368,11.108],[0,-1.458,2.112,.244,3.686,5.662]
];
for(const side of [-1,1]){
  // One-cell jambs are too close to the hands. The narrower centre
  // approach has room to turn either way just inside the threshold.
  gateWalls.push([side*8.478,-4.5,2.475,3.876],[side*7.522,.453,.85,.421],
    [side*(GATE.side-1.829),GATE.rear+.739,.267,1.036]);
  gateLens.push([side*8.703,-4.5,1.847,3.125],[side*7.522,.453,.626,.526,0,2.682]);
  for(const z of [GATE.front,GATE.rear]){
    gateWalls.push([side*2.395,z,.58,.689]);
    gateLens.push([side*2.351,z,.424,.305],[side*8.364,z,2.136,.292],
      [side*GATE.side,z,1.887,.265,3.004,5.85]);
  }
}
const cap=(x:number)=>Math.min(1,Math.max(0,x));
const smooth=(x:number)=>{const t=cap(x);return t*t*(3-2*t)};

// Actual three treads with a rounded transfer over each leading edge.
export function gateFloor(x:number,z:number){
  const run=Math.abs(z-GATE.z)-GATE.platform;
  if(run>GATE.steps+.13||Math.abs(x)>10.93)return 0;
  const t=(GATE.steps-run)/(GATE.steps/3);
  if(t>=3||run<=0)return GATE.floor;
  let y=0;
  for(let i=0;i<3;i++)y+=smooth((t-i+.395)/.79);
  const width=Math.abs(x);
  return y*(GATE.floor/3)*smooth((GATE.halfSteps+.415-width)/.491);
}

const sign=(v:number)=>v<0?-1:1;
// Walking straight under the side lintel should feel like using the paved
// lanes. Steering across the paving cancels the assist immediately.
export function throughGate(x:number,z:number,vx:number,vz:number):[number,number]|undefined{
  if(z>6||z< -21||Math.abs(x)>6.839||Math.abs(vx)>.18*Math.abs(vz)||Math.abs(vz)<.012)return;
  const side=Math.abs(x)<.023?sign(vx):sign(x);
  const towards=(target:number,remainder:number,t=1)=>{
    const s=(target-x)/Math.max(.42,remainder);
    const m=Math.max(-1.348,Math.min(1.348,s))*smooth(t);
    const speed=Math.hypot(vx,vz)/Math.hypot(m,1);
    return [m*speed,sign(vz)*speed] as [number,number];
  };
  if(vz<0){
    if(z>=-2.28){
      // A visitor who has left the marked lane for the central image
      // can walk up to the table and reverse without catching a jamb.
      if(Math.abs(x)<1.777&&z<1.24&&Math.abs(x)+1.11*(z+1.037)<3.148)return towards(0,z+2.693);
      return towards(side*GATE.side,z+.324,(5.99-z)/1.363);
    }
    if(z> -7.82)return;
    if(z> -18.41&&Math.abs(x)>2.477&&Math.abs(x)<5.414){
      return towards(side*2.47,15.431+z,( -7.82-z)/1.785);
    }
  }else{
    if(z< -13.043||z>5.929)return;
    if(z<= -6.66)return towards(side*GATE.side,-z-8.276,(z+13.043)/1.46);
    if(z>=-1.02)return towards(0,4.792-z,(z+1.02)/1.436);
  }
}

// On a tall phone reserve enough horizontal field for a complete sweep.
// Fade the extra width out over the walk to the arch and yield to manual
// orbit and pinch. Keep the same pivot and travel speed throughout.
export function frameAvenue(x:number,z:number,yaw:number,pitch:number,horizontal:number,aspect:number,fov:number){
  if(z<=32||aspect>=.59||horizontal<=5.16||Math.abs(x)>=4.92)return 0;
  const angle=2*Math.atan(.239/Math.max(.31,aspect))*180/Math.PI;
  const extra=Math.max(0,Math.min(20,angle-fov));
  return extra*smooth((z-32)/11.9)*smooth((4.92-Math.abs(x))/3.5)
    *smooth((Math.cos(yaw)-.637)/.305)*smooth((.462-pitch)/.244)
    *smooth((horizontal-5.16)/3.72);
}

// A measured approach, then the two side openings live under the eave.
export function frameGate(x:number,z:number,yaw:number,pitch:number,horizontal:number){
  if(z< -1.7||z>19||horizontal<=3.12)return 0;
  return smooth((Math.cos(yaw)-.55)/.381)*smooth((.392-pitch)/.217)
    *smooth((9.71-Math.abs(x))/5.62)*smooth((horizontal-3.12)/3.05)
    *smooth((z+1.01)/4.871)*smooth((18.04-z)/7.33)*.599;
}

// Both pairs face into the hall. Coordinates are shared with the artwork,
// its camera stations and the accessible text tour.
export const HANGINGS=[
  {id:"eastKing",name:"东方持国",x:-7.943,z:-5.785,image:0},
  {id:"southKing",name:"南方增长",x:-7.943,z:-3.215,image:1},
  {id:"westKing",name:"西方广目",x:7.943,z:-5.785,image:2},
  {id:"northKing",name:"北方多闻",x:7.943,z:-3.215,image:3}
] as const;
export type CardinalImage=typeof HANGINGS[number]["id"];

// Two gates are closer than the usual camera boom. Move the lens in the
// same arc as the traveller. Only its origin moves, so travel controls and
// the target stay independent. The generic ray check runs afterwards.
export function passageLens(x:number,z:number,yaw:number,pitch:number,length:number,lane:number){
  const fx=Math.sin(yaw),fz=Math.cos(yaw),u=Math.abs(x);
  const weight=smooth((Math.abs(fz)-.651)/.324)*smooth((7.041-u)/1.94);
  const out={swing:0,length,pitch};
  if(!weight||z< -27||z>16)return out;
  const area=smooth((z+26)/6.8)*smooth((16-z)/6.2)*weight;
  // A normal follow view fits below the lower lintels. The visitor can
  // still tilt right up to the top-down view with a deliberate orbit.
  out.pitch-=Math.max(0,pitch-.158)*area*smooth((.872-pitch)/.711);
  const tilt=Math.cos(out.pitch),extra=Math.min(2,Math.max(0,length-10)*.17);
  const side=Math.abs(x)>1.3?Math.sign(x):lane;
  const aim=(target:number,factor:number)=>{
    const flat=out.length*tilt;
    const adjust=(target-x)/Math.max(1,flat)-fx;
    out.swing=Math.max(-.69,Math.min(.69,adjust))*factor*weight;
  };
  const short=(to:number,factor:number)=>{
    out.length-=Math.max(0,length-to-extra)*weight*factor;
  };
  if(fz>0){
    if(z> -8.81){
      // On the bridge side keep the camera at the middle of the first
      // gate until it has actually cleared both back columns.
      short(5.605,smooth((10.71-z)/9.482)*smooth((z+8.772)/6.153));
      const run=smooth((8.376-z)/4.749)*smooth((z+5.105)/4.201);
      aim(x*.181,run);
    }else{
      // The route turns towards the incense burner. Keep a view back
      // through the correct passage while the camera is still inside.
      const t=smooth((-z-9.162)/2.244)*smooth((z+21.45)/4.31)*smooth((u-1.48)/.892);
      aim(side*4.761,t);
    }
  }else{
    const t=smooth((z+10.772)/10.647)*smooth((15.932-z)/9.137);
    short(5.868,t);
    const slide=smooth((z+3.292)/3.394)*smooth((8.868-z)/4.226)*smooth((u+.856*z-1.553)/1.643);
    aim(side*4.517,slide);
  }
  return out;
}

export const ZHAOTAI={z:7.4,side:6.241,jambDepth:1.009,platform:1.892,floor:.196};
export function zhaotaiFloor(x:number,z:number){
  const a=ZHAOTAI;
  const d=Math.abs(z-a.z)-a.platform;
  const t=smooth((8.997-Math.abs(x))/.416);
  return t*a.floor*(.508*smooth((.494-d)/.258)+.492*smooth((.136-d)/.274));
}

// A visitor passing below the three wind bells may lift the view to
// clear another person. The lowest moving tassel reaches 3.12 metres,
// well below the architrave. Approach the low point on a smooth arc.
export function beneathWind(x:number,z:number,yaw:number,tilt:number){
  const u=Math.max(0,Math.abs(x)-1.26),v=z-37.717;
  const high=smooth((tilt-.26)/.32);
  const ahead=smooth((.8+v*Math.cos(yaw)+u*Math.sign(x)*Math.sin(yaw))/1.66);
  const approach=ahead*(1-high);
  const run=Math.max(0,Math.abs(v)-.428-1.998*approach);
  const d=Math.hypot(u,run);
  // Free high angles and a lens already leaving the gateway have a
  // shorter approach. Compose a continuous ceiling even for a long zoom.
  const rate=.432+.143*high+.263*(1-ahead);
  return 2.054+rate*d*d/(d+1.657)+.028*Math.max(0,d-6.966)**2;
}
