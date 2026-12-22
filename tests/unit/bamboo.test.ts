import {it,expect} from "vitest";
import {BambooPhrase,firstLine} from "../../src/rituals/bamboo";
import {Reply} from "../../src/rituals/northernArts";
import {HumanAvatarRig,outfitOf} from "../../src/scene/avatarRig";
import {residents} from "../../src/world/residents";
import {Box3,Matrix4,Vector3} from "three";
import {pivots} from "../../src/scene/atelier/figure";
import {firstFinger} from "../../src/scene/atelier/fingers";
import {flautistSpan,toneHoleX} from "../../src/scene/atelier/holding";

it("plays precisely the three notes that the same bells will accept, even after a dropped frame",()=>{
  for(const hz of [15,30,60,120])for(let variation=0;variation<3;variation++){
    const phrase=new BambooPhrase();
    const reply=new Reply(0,variation);
    reply.begin();reply.finish();
    phrase.start(variation);
    const heard:number[]=[];
    let ended=0;
    for(let frame=0;frame<4*hz;frame++)if(phrase.step(frame===hz?.72:1/hz,(n,k,d)=>{
      expect(phrase.lift).toBe(1);
      expect(phrase.pitch).toBe(n);
      expect(k).toBe(heard.length);
      expect(d).toBeGreaterThan(.36);
      expect(reply.play(n)).toBe(k<2?"step":"complete");
      heard.push(n);
    }))ended++;
    expect(heard).toEqual(firstLine(variation));
    expect(ended).toBe(1);
    expect(phrase.moving).toBe(false);
    expect(phrase.pitch).toBe(0);
  }
});

it("lets the last breath go on departure and leaves no delayed note in the next conversation",()=>{
  const phrase=new BambooPhrase();
  phrase.start(1);
  const tones:number[]=[];
  const tick=()=>phrase.step(1/60,n=>tones.push(n));
  for(let i=0;i<59;i++)tick();
  expect(tones).toHaveLength(1);
  phrase.stop();
  const h=phrase.lift;
  tick();
  expect(phrase.lift).toBeLessThan(h);
  expect(phrase.lift).toBeGreaterThan(.96);
  for(let i=0;i<260;i++)tick();
  expect(tones).toHaveLength(1);
  phrase.start(0);
  for(let i=0;i<180;i++)tick();
  expect(tones.slice(1)).toEqual(firstLine(0));
});

it("aligns the embouchure with the mouth and both hands with the flute in the portrait and the court",()=>{
  const {look,role}=outfitOf(residents.find(r=>r.role==="flute")!);
  for(const simple of [false,true]){
    const actor=new HumanAvatarRig(look,undefined,simple,role);
    const phrase=new BambooPhrase(),p=new Vector3();
    const b=actor.body.skeleton.bones;
    // Recover the actual centre of the aperture from its dark rim.
    // Interpolate at the inked midline of the mouth on the facial mesh.
    const {position,surface,skinIndex}=actor.body.geometry.attributes;
    const [,,x,y,z]=pivots[23],base=new Vector3(x,y,z);
    const aperture=new Box3(),edge:{i:number,v:number}[]=[];
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)===23&&surface.getZ(i)===0){
        p.fromBufferAttribute(position,i).sub(base);
        if(p.x>.102&&p.x<.18&&p.y>.023)aperture.expandByPoint(p);
      }
      if(skinIndex.getX(i)===3&&surface.getZ(i)>=10&&Math.abs(surface.getX(i))<.0001&&position.getZ(i)>.3){
        edge.push({i,v:surface.getY(i)});
      }
    }
    const hole=aperture.getCenter(new Vector3());
    expect(hole.x).toBeGreaterThan(.11);
    expect(aperture.getSize(p).x).toBeGreaterThan(.019);
    edge.sort((a,b)=>a.v-b.v);
    const k=edge.findIndex(a=>a.v>=.177),a=edge[k-1],c=edge[k];
    const face=new Matrix4(),lip=new Vector3();
    actor.address(!simple,"");
    phrase.start(1);
    let count=0;
    for(let i=0;i<176;i++){
      phrase.step(1/48,()=>count++);
      actor.glance(.61*Math.sin(i*.136));
      actor.flute(phrase.lift,phrase.pitch);
      actor.animate("still",0,i/48,false,1/48);
      if(phrase.lift===1){
        actor.group.updateMatrixWorld(true);
        face.copy(b[23].matrixWorld).invert().multiply(actor.body.matrixWorld);
        actor.body.getVertexPosition(a.i,lip).lerp(actor.body.getVertexPosition(c.i,p),(.177-a.v)/(c.v-a.v)).applyMatrix4(face);
        expect(Math.abs(lip.x-hole.x)).toBeLessThan(.001);
        expect(Math.abs(Math.hypot(lip.y,lip.z)-.028)).toBeLessThan(.001);
        expect(lip.z).toBeLessThan(hole.z);
        expect(lip.y).toBeLessThan(hole.y);
      }
      b[23].worldToLocal(b[24].localToWorld(p.set(0,0,0)));
      expect(p.distanceTo(new Vector3(-flautistSpan,0,0))).toBeLessThan(.001);
    }
    expect(count).toBe(3);
    actor.dispose();
  }
});

it("opens the six holes from the far end of the pipe in step with each pitch",()=>{
  const {look,role}=outfitOf(residents.find(r=>r.role==="flute")!);
  for(const simple of [false,true]){
    const actor=new HumanAvatarRig(look,undefined,simple,role);
    const {body}=actor,b=body.skeleton.bones;
    const {skinIndex,skinWeight,position,surface}=body.geometry.attributes;
    const pad=Array.from({length:b.length},()=>[] as number[]);
    for(let i=0;i<position.count;i++){
      if(surface.getZ(i)===4&&skinWeight.getY(i)>.992)pad[skinIndex.getY(i)].push(i);
    }
    const matrix=new Matrix4(),p=new Vector3(),hole=new Vector3();
    let time=0;
    for(const n of [0,1,3,2,4,0,6,5,0]){
      actor.flute(1,n);
      for(let f=0;f<12;f++)actor.animate("still",0,time+=1/60,false,1/60);
      actor.group.updateMatrixWorld(true);
      for(const side of [-1,1]){
        matrix.copy(b[side<0?24:23].matrixWorld).invert().multiply(body.matrixWorld);
        for(let i=0;i<3;i++){
          const points=pad[firstFinger(side)+3-i];
          expect(points.length).toBeGreaterThan(25);
          hole.set(toneHoleX[i],.0305,.009);
          let distance=Infinity;
          for(const id of points)distance=Math.min(distance,body.getVertexPosition(id,p).applyMatrix4(matrix).distanceTo(hole));
          if((side<0?2:5)-i<n)expect(distance).toBeGreaterThan(.032);
          else expect(distance).toBeLessThan(.006);
        }
      }
    }
    actor.dispose();
  }
});
