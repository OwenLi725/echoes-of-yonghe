import type {TeaService} from "../../rituals/teaService";
import {mix,smooth,type P} from "./carver";

export const pavilionX=31.5,pavilionZ=37,cupX=.123,cupZ=.82;
export const tabletop=1.023,trayHeight=tabletop+.008,bowlHeight=trayHeight+.012;
const station=[pavilionX+cupX,bowlHeight,pavilionZ+cupZ] as const;
const desktop={from:[30.998,1.754,40.27] as P,to:[31.437,1.352,37.7] as P,angle:46};
const upright={from:[31.25,1.776,40.54] as P,to:[31.477,1.121,37.7] as P,angle:54};

export function cupPosition(visit:TeaService,aspect:number):P{
  const up=visit.flight;
  const narrow=1-smooth(.5,1.28,aspect);
  return [station[0],station[1]+up*(.348-.026*narrow)+.043*visit.tip,
    station[2]+up*(.494-.046*narrow)+.054*visit.tip];
}

export function teaLens(visit:TeaService|null,aspect:number){
  const wide=aspect>=.87;
  const home=wide?desktop:upright;
  if(!visit)return home;
  const approach=visit.moveIn;
  const narrow=1-smooth(.55,1.367,aspect);
  const [x,y,z]=cupPosition(visit,aspect);
  const inspect=visit.finish;
  const lift=visit.flight;
  const d=1.021+.099*narrow-.631*inspect-.115*lift;
  const height=1.748+.073*narrow-.099*inspect+.027*lift;
  const close=station[2]+d;
  const wideEnd=(1-narrow)*inspect;
  const fov=47+16*narrow-17*inspect+2.68*wideEnd-3.7*lift;
  const target=.386-.056*narrow-.028*wideEnd;
  // Put the centre of the painted bowl just above the middle of the
  // available view as the guest leans over the tray and raises the cup.
  const downward=Math.atan2(height-y-.065,close-z)+Math.atan((1-2*target)*Math.tan(fov*Math.PI/360));
  const eye:P=[x,height,close],focus:P=[x,height-Math.sin(downward)*.951,close-Math.cos(downward)*.951];
  return {
    from:home.from.map((n,k)=>mix(n,eye[k],approach)) as P,
    to:home.to.map((n,k)=>mix(n,focus[k],approach)) as P,
    angle:mix(home.angle,fov,approach)
  };
}
