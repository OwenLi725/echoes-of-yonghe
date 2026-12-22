import type {BufferGeometry} from "three";
import {carveBronze} from "./bronzeSculpture";
import {carveIcon,ICONS} from "./northSculpture";
import {carveBudai} from "./gateSculpture";
import {standingBronze,STANDING,DISTANCES} from "./standingBronzes";
import {growMagnolias,growEvergreens,gardenBuffers} from "./atelier/groveOrder";
import {wrapCasting,type Figure} from "./carvingOrder";

function send(name:Figure,detail:number,geometry:BufferGeometry){
  const piece=wrapCasting(name,detail,geometry);
  const transfer=[piece.position,piece.normal,piece.patina,piece.uv,piece.index].map(a=>a.buffer as ArrayBuffer);
  self.postMessage(piece,{transfer});
}

// Work in walking order. Nothing in this thread touches the renderer,
// the DOM, a visiting player's appearance or the local journal.
for(const epoch of [-1,0,1] as const)
  for(const detail of [1,.34])send(epoch,detail,carveBronze(epoch,detail));
// The leaves take longer than a small distant figure. Schedule them
// between the first hall and the northern courts so that the last
// construction step can claim them without waiting for this worker.
const garden=growMagnolias();
self.postMessage(garden,{transfer:gardenBuffers(garden)});
for(const icon of ICONS)
  for(const detail of [1,.339])send(icon,detail,carveIcon(icon,detail));
for(const name of STANDING)
  for(const detail of DISTANCES)send(name,detail,standingBronze(name,detail));
for(const detail of [1,.39])send("gate",detail,carveBudai(detail));
const evergreens=growEvergreens();
self.postMessage(evergreens,{transfer:gardenBuffers(evergreens)});
self.postMessage(null);
