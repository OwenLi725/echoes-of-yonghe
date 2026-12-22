import {it,expect} from "vitest";
import {arrange,company,groupLimit,invite,isCat,type Company} from "../../src/data/together";
import {guests} from "../../src/data/reunions";
import {createDefaultPublicLook} from "../../src/state/avatarStudio";
import type {CoPresenceTraveler} from "../../src/types/sanctuary";

const fresh={talkedNpcs:[],pettedCats:[]};
const visits={
  talkedNpcs:guests.filter(g=>!("coatKind" in g.subject)).map(g=>g.subject.id),
  pettedCats:guests.filter(g=>"coatKind" in g.subject).map(g=>g.subject.id)
};
function peer(i:number,source:CoPresenceTraveler["source"]="broadcast"):CoPresenceTraveler{
  return {id:"private-id-"+i,label:"来客"+i,statusTag:"not part of a sitting",look:createDefaultPublicLook("peer"),
    source,x:33,z:82,yaw:.33,action:"walking",lastBlessingAtMs:48127};
}

it("retains a detached copy of the public appearance and temporary alias only",()=>{
  const self={...createDefaultPublicLook(),extra:"private"};
  const guest=peer(3);
  guest.look={...self};
  const party=company(self,[guest,guest,{...guest,label:"重复"}],fresh);
  expect(party).toEqual([{kind:"self",label:"我",look:createDefaultPublicLook()},
    {kind:"broadcast",label:guest.label,look:createDefaultPublicLook()}]);
  self.hairStyle="braids";
  guest.label="已更名";
  guest.look.outfit="zenRobe";
  expect(party[1].label).toBe("来客3");
  expect(JSON.stringify(party)).not.toMatch(/private|48127|not part/);
  expect(party[0].kind!=="resident"&&party[0].look).toEqual(createDefaultPublicLook());
  expect(party[1].kind!=="resident"&&party[1].look).toEqual(createDefaultPublicLook());
});

it("respects solitude, actual invitations, known names and the eight seats",()=>{
  const self=createDefaultPublicLook();
  const solo=company(self,[],fresh);
  expect(invite(solo,"suyou")).toEqual(solo);
  const passing=Array.from({length:12},(_,i)=>peer(i,"sim"));
  const virtual=invite(company(self,passing,fresh));
  expect(virtual.length).toBe(6);
  expect(virtual.slice(1).every(p=>p.kind==="sim")).toBe(true);
  const few=company(self,[...passing,peer(2),peer(5)],visits);
  expect(invite(few).map(p=>p.kind)).toEqual(["self","broadcast","broadcast"]);
  const all=company(self,[...passing,...Array.from({length:8},(_,i)=>peer(i))],visits);
  expect(all.filter(p=>p.kind==="resident")).toHaveLength(23);
  expect(invite(all)).toHaveLength(groupLimit);
  expect(invite(all).slice(1).every(p=>p.kind==="broadcast")).toBe(true);
  const selected=invite(all,visits.pettedCats.at(-1));
  expect(isCat(selected[1])).toBe(true);
  expect(selected.slice(2).every(p=>p.kind==="broadcast")).toBe(true);
  const known=invite(company(self,passing,{...fresh,pettedCats:visits.pettedCats}));
  expect(known.slice(1).every(isCat)).toBe(true);
  expect(known.length).toBe(4);
});

it("keeps all exchanges one-to-one and points at a real neighbour in the same row",()=>{
  const people=company(createDefaultPublicLook(),Array.from({length:7},(_,i)=>peer(i)),visits);
  const cat=people.find(isCat)!;
  let tested=0;
  for(let n=1;n<=8;n++){
    const subjects=people.slice(0,n);
    if(n>1)subjects[n-1]=cat;
    const marks=arrange(subjects);
    expect(marks[0].row).toBe(0);
    if(n>1)expect(marks[n-1].row).toBe(0);
    const used=new Set(marks.map(m=>m.row+"/"+m.x));
    expect(used.size).toBe(n);
    const order=Array.from({length:n},(_,i)=>i);
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      [order[i],order[j]]=[order[j],order[i]];
      const changed=arrange(subjects,order);
      for(const [k,m] of changed.entries()){
        const next=changed[m.companion],prior=marks[order[k]];
        expect([m.place,m.x,m.row,m.wave]).toEqual([k,prior.x,prior.row,prior.wave]);
        expect(m.row).toBe(next.row);
        expect(order[m.companion]).toBe(prior.companion);
        if(n>1)expect(Math.abs(m.x-next.x)).toBeGreaterThan(1.2);
        tested++;
      }
    }
  }
  expect(tested).toBe(1296);
  const three=people.slice(0,3);
  for(const order of [[0,0,1],[0,2],[0,-1,2],[0,1,1.3],[0,1,3]])expect(()=>arrange(three,order)).toThrow();
  for(const bad of [[],three.slice(1),people] as Company[][])expect(()=>arrange(bad)).toThrow();
});
