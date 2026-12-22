import {towerReach} from "./approachFraming";
import {deckLens} from "./overlookPlan";
import {belfries} from "./towerPlan";
import {BYPASS_X,BYPASS_HALF,northLens} from "./northPlan";
import {gateLens,passageLens} from "./gatePlan";
import {type Obstruction,glidingLens,highAltar,chamberView,portalClearance,shoulderAtDoor} from "./sightline";
import {COURTYARD_WALLS,HALL_COLUMNS,LOT_TABLES,GARDEN_ROCKS,WHEEL_ROOF} from "./worldLayout";

// Axis-aligned half extents at camera height, in scene coordinates.
export const OCCLUDERS = [
  ...portalClearance,...northLens,...gateLens,
  [34,-19.5,4.4,3.35], [40.2,-11.4,.79,.79], [38.6,-10.6,.96,.96,0,1.827],
  ...belfries.map(t=>t.lens),
  [0,-12.6,.826,.826],highAltar,
  [11.2,-21.2,5.807,.57,0,4.167],
  [-12.2,-37,.42,9.6], [12.2,-37,.42,9.6],
  [0,-46.8,12.45,.4],
  ...deckLens,
  ...GARDEN_ROCKS.map(([x,z,r])=>[x,z,r*.677,r*.709,0,r*2.234] as const),
] as const;
const perimeter:Obstruction[]=[];
for(const side of [-1,1]){
  const {northZ:n,southZ:s,eastX:x,eastGateMinZ:e0,eastGateMaxZ:e1,
    westMoonGateMinZ:w0,westMoonGateMaxZ:w1}=COURTYARD_WALLS;
  const start=side<0?w0:e0,end=side<0?w1:e1;
  const wall=.685;
  for(const z of [s,n,start,end])perimeter.push([side*x,z,.711,.693]);
  // The turn around an open door leaf is tighter than the crossing.
  perimeter.push([side*46.55,0,.93,59.3],[side*46.55,17,1.958,6.452],[side*27.16,58.42,19.367,.923],
    [side*2.67,-6.831,.248,.981],
    // The lotus finials stand well above the handrail. Follow the
    // flight in four steps. The extra height allows for the low eye
    // angle as the arm retracts, before the shoulder view takes over.
    [side*5.6,-27.556,.303,.621,0,3.151],
    [side*5.6,-26.42,.303,.661,0,2.934],
    [side*5.6,-25.377,.303,.614,0,2.605],
    [side*5.6,-24.423,.303,.461,0,2.295],
    [-30+side*1.625,21.65,.198,.456,0,2.924],
    [-34.5+side*2.892,-38.8,.178,2.889,0,1.859],
    [31.5+side*2.137,35.147,.486,.164,0,2.987],
    [side*13.99,-37.714,.279,9.862,0,2.36],
    [side*9.822,-28.227,4.273,.266,0,2.39]);
  for(const end of [-1,1]){
    perimeter.push([BYPASS_X*side+2.546*end,-50.8,.274,1.51],
      [31.5+2.718*side,37+1.861*end,.321,.328],
      [-34.5+2.917*side,-38.8+2.917*end,.332,.346]);
  }
  // Five runs follow each rising marble balustrade.
  for(const [dz,h] of [[0,2.931],[-2.82,2.78],[2.82,2.78],[-5.46,2.095],[5.46,2.095]]){
    perimeter.push([side*3.45,17+dz,.219,1.434,0,h]);
  }
  const rim=BYPASS_X+BYPASS_HALF-.21,outer=21.8;
  perimeter.push([side*x,(n+start)/2,wall,(start-n)/2],[side*x,(s+end)/2,wall,(s-end)/2],
    [side*(outer+rim)/2,n,(outer-rim)/2,wall],
    [side*(outer+7.448)/2,s,(outer-7.448)/2,wall],[side*3.602,s,1.432,wall]);
}
perimeter.push([0,COURTYARD_WALLS.northZ,BYPASS_X-BYPASS_HALF+.21,.395]);
// A lens must clear the tall keepsakes too. Two people can see across
// the open counter between the five narrow stands.
export const counterClearance=[34,-16.374,2.203,.183,0,2.063] as const;
export const LENS_BLOCKERS = [
  ...perimeter,...OCCLUDERS.filter(b=>b[0]!==38.6&&b[0]!==34),
  // The public counter is open at eye height between two folding doors.
  [34,-20.43,4.4,2.62],[30.71,-17.019,1.127,.886],[37.29,-17.019,1.127,.886],
  [34,-16.374,4.329,.477,3.242,7.324],
  counterClearance,
  // The southern eave extends above the people turning the drums.
  [WHEEL_ROOF.x,WHEEL_ROOF.z+WHEEL_ROOF.shift,WHEEL_ROOF.dx+.099,WHEEL_ROOF.dz+.106,2.526,4.776],
  [38.6,-10.6,1.04,1.04,0,1.793],
  [-34.5,-41.789,2.926,.133,0,2.079],
  [31.5,37.22,1.89,.695,0,1.929],
  ...[24.5,29.5,38.5,43.5].map(x=>[x,-.428,.211,.211,0,3.417] as const),
  ...[LOT_TABLES.love,LOT_TABLES.career].map(p=>[p.x,p.z,.435,.342,p.y,p.y+1.817] as const),
  ...HALL_COLUMNS.map(([x,z])=>[x,z,.375,.375] as const),
] as const;
export function cameraPath(x:number,y:number,z:number,yaw:number,tilt:number,reach:number,last:number){
  const lane=passageLens(x,z,yaw,tilt,towerReach(x,z,yaw,tilt,reach),last);
  const cp=Math.cos(lane.pitch);
  const rx=(Math.sin(yaw)+lane.swing)*cp,rz=Math.cos(yaw)*cp;
  const pitched=Math.min(1,Math.max(0,(lane.pitch-.155)/.265));
  const ry=Math.sin(lane.pitch)*pitched+.041*(1-pitched);
  const shift=shoulderAtDoor(x,z,yaw,tilt,lane.length);
  const length=glidingLens(LENS_BLOCKERS,lane.length,x+shift,y,z,rx,ry,rz);
  const aisle=z< -28.84&&z> -48.417?chamberView(x,z,yaw,lane.pitch,length,lane.length):null;
  return {aisle:aisle?.lead??0,length:aisle?.length??length,pitch:aisle?.pitch??lane.pitch,shift,swing:lane.swing};
}
