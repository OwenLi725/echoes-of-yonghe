import type {PerspectiveCamera} from "three";
import type {Resident} from "../../data/reunions";
import {mix} from "./carver";

export function frameSitting(camera:PerspectiveCamera,subject:Resident,paired:boolean,
  height:number,lens:number,side:number,wave:number,lean:number){
  const cat="coatKind" in subject;
  const broom=subject.id==="monk_mingchen";
  const writing=!cat&&["bridgeArtist","scribe","server"].includes(subject.role??"");
  // A lowered brush reaches further than a sleeve. The sweep of the
  // bristles also needs room at the bottom of a full-length portrait.
  const scale=height-1;
  let far=4.614*(1+.559*scale)+(broom?.577+.129*side:0);
  let wide=.989*height;
  let near=4.068+.291*wave+.214*side;
  let high=1.303*height;
  let drift=writing?.112-.061*lens:broom?.08-.04*lens:-.014*lens;
  if(cat&&paired){
    // The cushion stays fixed while the visitor leans in. Allow room
    // above the nearer bun and behind the moving ends of the braids.
    far+=lean*(.117+.99*scale);
    wide+=lean*Math.max(0,.019+.267*scale);
    near=4.022+.903*scale+.168*side+.243*wave+.186*lean;
    high=1.248+1.955*scale+.057*lean;
    drift=.064-.044*lean-.116*wave;
  }else if(!paired){
    far=cat?3.792:far;
    wide=cat?.731:wide;
    near=cat?2.822:2.686;
    high=cat?.721:1.466*height;
    drift=(cat?.072:drift)*.31;
  }
  const center=mix(wide,high,lens);
  const x=-drift*(1-.617*side)*(1-.24*wave);
  camera.position.set(x,center+.665-.231*lens,mix(far,near,lens));
  camera.lookAt(x,center,.044);
}
