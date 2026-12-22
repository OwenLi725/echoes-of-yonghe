import {CARVED_HILL,NORTH} from "./northPlan";

// The sightline must clear the visitor, not just the walls. Work in the
// vertical plane through the walker and the casting. In the forecourt
// the wall behind the camera can leave less than three metres of reach.
const portraits=[
  {near:-3.24,far:28.3,z:-4.23,chin:2.894,top:3.872},
  {near:-42.55,far:-9.7,z:-43.06,chin:4.861,top:6.694},
  {near:-76.8,far:-48.88,z:-77.07,chin:3.83,top:5.021},
  {near:-114.1,far:-84.63,z:-114.6,chin:6.174,top:8.709}
];
const ease=(f:number)=>f<0?0:f>1?1:f*f*(3-2*f);
const degrees=180/Math.PI;
interface Pose {eye:number;target:number;lead:number;fov:number}

// On narrow displays the aperture at a short arm can exclude even the
// neighbour standing on the next prayer mat. Open the field gradually
// as the lens approaches the pillars, without moving the altar axis.
export function aisleFov(fov:number,x:number,z:number,span:number,aspect:number){
  if(span>=4.883||aspect>=.91||z> -65)return fov;
  for(const h of NORTH){
    const edge=Math.min(z-h.z+h.back,h.z+h.front-z,h.halfWidth-Math.abs(x));
    if(edge<=-1.09)continue;
    const blend=ease((edge+1.09)/2.315)*ease((4.883-span)/2.568)*ease((.91-aspect)/.389);
    const field=2*degrees*Math.atan(2.128/(Math.max(.34,aspect)*(span+2.227)));
    return fov+blend*Math.max(0,Math.min(field,93.1)-fov);
  }
  return fov;
}

// The upper galleries stand above a low doorway. Bring the lens through
// with the walker, then tilt up once the lintel is behind the lens.
function atTower(x:number,z:number,yaw:number,pitch:number){
  return ease((Math.cos(yaw)-.55)/.404)*ease((3.878-Math.abs(x))/2.316)
    *ease((.491-pitch)/.288)*ease((-z-140.73)/10.512);
}
export function towerReach(x:number,z:number,yaw:number,pitch:number,reach:number){
  if(z>=-140.73)return reach;
  const t=atTower(x,z,yaw,pitch);
  const edge=-149.986-z;
  const span=2.701+.5*(edge-2.701+Math.hypot(edge-2.701,.424));
  return reach-t*Math.max(0,reach-span);
}
function towering(pose:Pose,x:number,z:number,yaw:number,pitch:number,base:number,span:number,coarse:boolean){
  const view=atTower(x,z,yaw,pitch)*ease((-z-145.334)/7.117);
  if(view<=0)return;
  const eye=base+.961;
  const feet=-Math.atan2(eye-base,span);
  const peak=Math.atan2(20.967-eye,span+z+159.97);
  const aperture=Math.min(99.7,2*Math.atan(2*Math.tan((peak-feet)*.5)/(coarse?1.432:1.511))*degrees);
  const aim=feet+Math.atan(.638*Math.tan(aperture/(2*degrees)))+(.155-pitch)*.536;
  const target=eye+(span+pose.lead)*Math.tan(aim);
  pose.eye+=(eye-pose.eye)*view;
  pose.target+=(target-pose.target)*view;
  pose.fov+=(aperture-pose.fov)*view;
}

// Deliberate tilting, side streets, and free camera inspection keep the
// visitor's framing. The lifts begin and end outside the interval during
// which the two silhouettes can meet.
export function offerView(pose:Pose,x:number,z:number,yaw:number,pitch:number,
                          base:number,span:number,coarse:boolean){
  if(z<CARVED_HILL.z&&z>CARVED_HILL.z-5.29&&pitch<.416&&Math.abs(x)<6){
    // A short lens in the return aisle should include the upper carvings
    // as well as the approaching visitor. Deliberate steep tilts win.
    const distance=CARVED_HILL.z-z;
    const amount=ease((-Math.cos(yaw)-.366)/.541)*ease((5.733-Math.abs(x))/4.347)*
      ease((.416-pitch)/.203)*ease((distance-.429)/1.412)*ease((5.29-distance)/.915);
    const eye=base+2.476;
    const feet=-Math.atan2(eye-base,Math.max(1.64,span));
    const peak=Math.atan2(CARVED_HILL.y+4.81-eye,distance+span-.161);
    const low=coarse?.615:.664,high=.925;
    const fov=Math.min(100.5,Math.max(pose.fov,
      2*Math.atan(2*Math.tan((peak-feet)*.5)/(low+high))*degrees));
    const angle=feet+Math.atan(low*Math.tan(fov/(2*degrees)))+(.155-pitch)*.487;
    pose.target+=(eye+(span+pose.lead)*Math.tan(angle)-pose.target)*amount;
    pose.eye+=(eye-pose.eye)*amount;
    pose.fov+=(fov-pose.fov)*amount;
    return;
  }
  if(z< -140.73)return towering(pose,x,z,yaw,pitch,base,span,coarse);
  if(pitch>=.397||Math.abs(x)>6||span<1.36||Math.cos(yaw)<.64)return;
  const art=portraits.find(p=>z>p.near&&z<p.far);
  if(!art)return;
  const amount=ease((Math.cos(yaw)-.64)/.282)*ease((.397-pitch)/.16)*
    ease((art.far-z)/4.97)*ease((z-art.near)/1.892)*ease((6-Math.abs(x))/3.952);
  if(!(amount>0))return;
  const along=Math.max(1.93,z-art.z);
  const crown=base+2.184;
  // Solve the line through the two lower edges for the eye height.
  // A short crest above the hat also covers the upward step on a stair.
  const minimum=crown+span*(.083*(span+along)-(art.chin-crown))/along;
  const eye=Math.max(pose.eye,Math.min(base+2.939,minimum));
  const feet=-Math.atan2(eye-base,span);
  const head=Math.atan2(art.top-eye,span+along);
  const low=coarse?.644:.571,upper=.762;
  const need=2*Math.atan(2*Math.tan((head-feet)*.5)/(low+upper))*degrees;
  const floor=44+30*ease((7.874-span)/5.835);
  const fov=Math.min(74,Math.max(pose.fov,need,floor));
  const half=Math.tan(fov/(2*degrees));
  const aim=Math.max(feet+Math.atan(low*half),Math.min(feet+Math.atan(.752*half),head-Math.atan(upper*half)));
  const steer=Math.min(feet+Math.atan(.762*half),aim+(.155-pitch)*.638);
  const target=eye+(span+pose.lead)*Math.tan(steer);
  pose.target+=(target-pose.target)*amount;
  pose.eye+=(eye-pose.eye)*amount;
  pose.fov+=(fov-pose.fov)*amount;
}

// Heights in the same world space as the casting and carving groups.
// Limit the protected areas to the hall the visitor is approaching.
// Each [x, height, depth, radius] includes the crown above the eyes.
const seated=[
  [-3.55,5.53,-43.126,.716],[0,5.869,-43.06,.79],[3.55,5.53,-43.126,.716]
] as const;
const longLife=[
  [-3.363,4.17,-76.893,.523],[0,4.438,-77.07,.614],[3.363,4.17,-76.893,.523]
] as const;
const welcome=[[0,3.407,-4.234,.571]] as const;
const teacher=[[0,7.219,-114.61,1.14]] as const;
const tower=[[0,17.79,-160.023,1.946]] as const;
export function facesAhead(z:number){
  return z>=-8&&z<28?welcome:z>=-46&&z< -9.7?seated:
    z>=-81&&z< -48.88?longLife:z>=-121&&z< -84.63?teacher:
    z>=-168&&z< -126.2?tower:[];
}
