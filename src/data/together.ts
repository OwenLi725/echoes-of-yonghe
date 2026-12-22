import type {AvatarPublicLook,CoPresenceTraveler,SanctuaryWorldState} from "../types/sanctuary";
import {sanitizePublicLook} from "../state/avatarStudio";
import {guests,known,type Resident} from "./reunions";

export type Company={kind:"self"|"sim"|"broadcast";label:string;look:AvatarPublicLook}|
  {kind:"resident";label:string;subject:Resident};
export type Party=Pick<SanctuaryWorldState,"talkedNpcs"|"pettedCats">;
export const groupLimit=8;
export const groupPoses=["看这里","招手","相望","合十"] as const;
export type Pose=0|1|2|3;
export const groupScenes=["春桥","夏竹","秋钟","冬灯","此处"] as const;

export function isCat(person:Company){
  return person.kind==="resident"&&"coatKind" in person.subject;
}

// Only the public costume and the temporary alias enter the sitting.
// Don't retain handles into a live room or move the real walkers.
export function company(look:AvatarPublicLook,visitors:readonly CoPresenceTraveler[],world:Party){
  const self:Company={kind:"self",label:"我",look:sanitizePublicLook(look)};
  const people:Company[]=[self];
  for(const kind of ["broadcast","sim"] as const){
    const unique=new Set<string>();
    for(const p of visitors){
      if(p.source!==kind||unique.has(p.id))continue;
      unique.add(p.id);
      people.push({kind,label:p.label,look:sanitizePublicLook(p.look,"peer")});
    }
  }
  for(const {subject} of guests)if(known(world,subject)){
    people.push({kind:"resident",label:subject.name,subject});
  }
  return people;
}

export function invite(roster:readonly Company[],from?:string){
  const chosen=roster.filter(p=>p.kind==="self");
  const add=(p:Company)=>{if(chosen.length<groupLimit&&!chosen.includes(p))chosen.push(p)};
  for(const p of roster)if(p.kind==="resident"&&p.subject.id===from)add(p);
  for(const p of roster)if(p.kind==="broadcast")add(p);
  if(!chosen.some(p=>p.kind==="broadcast")){
    for(const p of roster)if(p.kind==="resident")add(p);
    // On the first visit there may be no acquaintances yet. Choose from
    // the actual virtual passers-by in the court. Favour different robes.
    if(chosen.length===1){
      const unlike=(a:AvatarPublicLook,b:AvatarPublicLook)=>
        (a.outfitColor!==b.outfitColor?9:0)+(a.outfit!==b.outfit?5:0)+
        (a.hairStyle!==b.hairStyle?4:0)+(a.body!==b.body?2:0)+
        (a.expression!==b.expression?1:0)+(a.hairColor!==b.hairColor?2:0);
      while(chosen.length<6){
        let best:Company|undefined,score=-1;
        for(const candidate of roster){
          if(candidate.kind!=="sim"||chosen.includes(candidate))continue;
          let total=0,least=99;
          for(const prior of chosen)if(prior.kind!=="resident"){
            const delta=unlike(candidate.look,prior.look);
            least=Math.min(least,delta);total+=delta;
          }
          if(least*10+total>score){best=candidate;score=least*10+total}
        }
        if(!best)break;
        add(best);
      }
    }
  }
  return chosen;
}

export interface Mark{
  place:number;
  x:number;
  row:number;
  wave:-1|1;
  companion:number;
}

export function arrange(people:readonly Company[],assignment?:readonly number[]){
  const n=people.length;
  if(!n||n>groupLimit||people[0].kind!=="self")throw Error("Invalid sitting");
  const front=n<5?n:Math.floor(n/2);
  const marks:Mark[]=new Array(n);
  let filled=0;
  // A low stool gets a front place, as does the person holding the
  // camera. Within a row, fill the two centre places first.
  const order=[0];
  for(let i=1;i<n;i++)if(isCat(people[i]))order.push(i);
  for(let i=1;i<n;i++)if(!isCat(people[i]))order.push(i);
  for(const size of [front,n-front]){
    if(!size)break;
    const row=filled?1:0;
    const seats=Array.from({length:size},(_,i)=>i-(size-1)/2);
    const sorted=seats.slice().sort((x,y)=>Math.abs(x)-Math.abs(y)||y-x);
    const step=n<=4?(n===2?1.237:1.283):row?1.497:1.251;
    // In a two-row portrait the upper ankles must fall in the spaces
    // between lower heads, even for an even-sized party.
    const inset=n>4&&n%2===0?(row?-.25:.25):0;
    for(let i=0;i<size;i++){
      const place=order[filled++],a=sorted[i],ix=seats.indexOf(a);
      const partner=ix===size-1?ix-1:ix===0?1:ix%2?ix-1:ix+1;
      const companion=size>1?order[row*front+sorted.indexOf(seats[partner])]:place;
      marks[place]={place,x:(a+inset)*step,row,wave:a+inset<0?-1:1,companion};
    }
  }
  if(!assignment)return marks;
  if(assignment.length!==n||new Set(assignment).size!==n||
    assignment.some(i=>!Number.isInteger(i)||i<0||i>=n))throw Error("Invalid exchange");
  return assignment.map((seat,place)=>{
    const point=marks[seat];
    return {...point,place,companion:assignment.indexOf(point.companion)};
  });
}
