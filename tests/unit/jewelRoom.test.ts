import {describe,expect,it} from "vitest";
import {Vector3} from "three";
import {
  KEEPSAKE_ITEMS,createBespokeKeepsake,BESPOKE_MATERIALS,BESPOKE_SPACERS,BESPOKE_THEMES,
  keepDesign,claimAndEquipKeepsake,pairedPiece,putAway,
} from "../../src/rituals/keepsakeCatalog";
import {
  createInitialStudioState,isValidPublicLook,sanitizeStudioState,privateDesignLimit,
  EXPRESSION_OPTIONS,OUTFIT_STYLE_OPTIONS,
} from "../../src/state/avatarStudio";
import {HumanAvatarRig} from "../../src/scene/atelier/walker";
import {makeWalker} from "../../src/scene/atelier/figure";
import {Carver} from "../../src/scene/atelier/carver";
import {sachet,tablet,platePanel,pouchPanel} from "../../src/scene/atelier/ornament";
import {jewelTone,sequence,around} from "../../src/scene/atelier/bracelet";
import {BROCADE,ENAMEL} from "../../src/scene/atelier/wardrobe";

const free=()=>({...createInitialStudioState(),hiddenUnlocked:true,xiexiuUnlocked:true});

describe("the six drawers",()=>{
  it("leaves locked or tried pieces untouched, and mounts every physical keepsake on the right anchor",()=>{
    expect(KEEPSAKE_ITEMS).toHaveLength(20);
    const dormant=createInitialStudioState(),studio=free();
    for(const item of KEEPSAKE_ITEMS){
      const locked=item.category==="hidden"||item.category==="xiexiu";
      const trial=pairedPiece(dormant,item.id);
      expect(trial.locked).toBe(locked);
      if(locked)expect(trial.preview).toBe(dormant);
      const result=pairedPiece(studio,item.id);
      expect(result.on||result.locked).toBe(false);
      expect(studio.claimedIds).toEqual([]);
      const saved=sanitizeStudioState(result.preview);
      expect(isValidPublicLook(saved.look)).toBe(true);
      if(item.slot!=="aura")expect(saved.look[`${item.slot}Color`].toUpperCase()).toBe(item.primaryHex);
      if(item.auraId)expect(saved.look.aura).toBe(item.auraId);
      expect(pairedPiece(saved,item.id).on).toBe(true);
      const off=putAway(saved,item.slot);
      expect(off.equipped).toEqual(studio.equipped);
      expect(off.look).toEqual(studio.look);
      expect(off.claimedIds).toContain(item.id);
    }
    const both=claimAndEquipKeepsake(pairedPiece(studio,"hd-dragon").preview,"hd-cats").state;
    expect(putAway(both,"talisman").equipped.aura).toBe("hidden-cat");
    expect(putAway(both,"aura").equipped.pouch).toBe("hd-cats");
  });

  it("retains custom details locally, and sends the same public look for any four-letter engraving",()=>{
    for(const material of BESPOKE_MATERIALS)for(const clasp of BESPOKE_SPACERS){
      const create=(engraving:string,year=2001)=>createBespokeKeepsake({materialId:material.id,spacerId:clasp.id,
        themeId:BESPOKE_THEMES[0].id,year,month:2,shichenIndex:4,engraving});
      const a=keepDesign(free(),create("清风明月")),b=keepDesign(free(),create("归来",2019));
      const restored=sanitizeStudioState(a);
      expect(restored.bespokeItems[0].engraving).toBe("清风明月");
      expect(restored.look).toEqual(b.look);
      expect(restored.look.braceletColor).toBe(material.hex);
      expect(isValidPublicLook(restored.look)).toBe(true);
      const tone=jewelTone(material.hex,clasp.hex);
      expect(tone.spacer).toBe(BESPOKE_SPACERS.indexOf(clasp));
      const stones=Array.from({length:around-1},(_,i)=>sequence(tone.tone,i+1));
      for(const bead of stones)expect(bead.tint).toMatch(/^#[a-f\d]{6}$/i);
    }
  });

  it("does not silently lose an early inscription when the collection is full",()=>{
    let studio=free();
    for(let i=0;i<privateDesignLimit+1;i++){
      const item=createBespokeKeepsake({materialId:"mat-fire",spacerId:"sp-lotus",themeId:"love",
        year:1991,month:1,shichenIndex:1,engraving:"第"+i});
      studio=keepDesign(studio,{...item,id:"bespoke-"+i});
    }
    expect(studio.bespokeItems.length).toBe(privateDesignLimit);
    expect(sanitizeStudioState(studio).bespokeItems.at(-1)?.engraving).toBe("第0");
  });
});

describe("the little objects in motion",()=>{
  it("uses the same six distinct silks and six reliefs on the model and in the cabinet",()=>{
    for(const [slot,shape,motif,base] of [
      ["pouch",sachet,pouchPanel,BROCADE],["talisman",tablet,platePanel,ENAMEL],
    ] as const){
      const stock=KEEPSAKE_ITEMS.filter(x=>x.slot===slot);
      expect(stock.map(x=>motif(x.primaryHex))).toEqual([0,1,2,3,4,5]);
      for(const i of stock.keys()){
        const g=new Carver();
        shape(g,i);
        expect(g.positions.every(Number.isFinite)).toBe(true);
        expect(g.surface.filter((_,k)=>k%3===2)).toContain(base+i);
        const geometry=g.geometry();
        expect(geometry.boundingSphere!.radius).toBeLessThan(2.1);
        geometry.dispose();
      }
    }
    const studio=pairedPiece(pairedPiece(free(),"hd-cats").preview,"hd-dragon").preview;
    const look=pairedPiece(studio,"br-metal").preview.look;
    for(const outfit of OUTFIT_STYLE_OPTIONS){
      const shape=makeWalker({...look,outfit:outfit.id},false);
      const a=shape.getAttribute("surface"),skin=shape.getAttribute("skinIndex"),weight=shape.getAttribute("skinWeight");
      const at=shape.getAttribute("position");
      const pouch=[],pendant=[];
      for(let i=0;i<a.count;i++){
        const k=Math.floor(a.getZ(i));
        if(k===BROCADE+4)pouch.push(i);
        if(k===ENAMEL+4)pendant.push(i);
      }
      expect(pouch.length).toBeGreaterThan(40);expect(pendant.length).toBeGreaterThan(10);
      expect(pouch.every(i=>skin.getX(i)===0&&weight.getX(i)===1)).toBe(true);
      expect(pendant.every(i=>skin.getY(i)===2&&weight.getY(i)>.24&&at.getZ(i)>.224)).toBe(true);
      shape.dispose();
    }
  });

  it("returns from bow, prayer and petting for 64 different breathing phases",()=>{
    const rig=new HumanAvatarRig(free().look);
    const head=rig.group.getObjectByName("head")!;
    const hand=rig.group.getObjectByName("palmL")!;
    const p=new Vector3();
    let max=0;
    for(const option of EXPRESSION_OPTIONS){
      rig.applyLook({...rig.getLook(),expression:option.id});
      for(let test=0;test<64;test++){
        let t=test*.293;
        for(const act of ["chanting","bowing","petting"] as const){
          for(let i=0;i<28;i++){
            t+=.032;rig.animate(act,0,t,false,.032);
          }
          rig.animate("still",0,t+.016,false,.016);
          max=Math.max(max,Math.abs(head.rotation.x));
          hand.getWorldPosition(p);
          expect(Number.isFinite(p.length())).toBe(true);
        }
      }
    }
    expect(max).toBeLessThan(.15);
    rig.dispose();
  });
});
