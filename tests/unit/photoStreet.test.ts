import {describe,expect,it,vi} from "vitest";
import {Group,PerspectiveCamera} from "three";
import {SanctuaryStage} from "../../src/scene/SanctuaryStage";

function studio(){
  const guest=(peerId:string,x:number,visible=true,opacity=1)=>{
    const group=new Group();
    group.position.set(x,0,-8);
    group.visible=visible;
    return {peerId,inUse:true,rig:{group,body:{material:{opacity}}}};
  };
  const cast=[guest("local",0),guest("remote",-.6),guest("departed",.41),
    guest("resting",-.1,false),guest("incoming",.2,true,.32)];
  const camera=new PerspectiveCamera(46,1.3,.1,95);
  camera.position.set(0,1.4,0);camera.updateMatrixWorld(true);
  camera.projectionMatrix.elements[9]=.047;
  const scene=Object.assign(Object.create(SanctuaryStage.prototype),{
    camera,peerSlots:cast,arch:{lights:{}},nightView:{},observation:{},detail:{},
    sunLight:{shadow:{needsUpdate:false}},lastShade:5,
    currentPeers:[
      {source:"sim",id:"local"},{source:"broadcast",id:"remote"},
      {source:"sim",id:"resting"},{source:"sim",id:"incoming"},
    ]
  });
  const visibility=()=>cast.map(v=>v.rig.group.visible);
  const take=vi.fn((onScreen:boolean)=>({onScreen,flags:visibility(),sun:scene.sunLight.shadow.needsUpdate}));
  scene.exposeView=take;
  return {scene,take,cast,visibility,camera};
}

describe("second impression of a street photograph",()=>{
  it("only lets the simulated visitors step aside for the offscreen exposure",()=>{
    const {scene,visibility,camera}=studio();
    const before=visibility(),projection=camera.projectionMatrix.clone();
    expect(scene.drawQuietStreet()).toEqual({onScreen:false,flags:[false,true,true,false,true],sun:true});
    expect(visibility()).toEqual(before);
    expect(scene.lastShade).toBe(-1);
    expect(scene.sunLight.shadow.needsUpdate).toBe(true);
    expect(camera.projectionMatrix.equals(projection)).toBe(true);
  });

  it("restores visibility and sunlight even when the offscreen target fails",()=>{
    const {scene,take,visibility}=studio(),original=visibility();
    take.mockImplementationOnce(()=>{scene.sunLight.shadow.needsUpdate=false;throw new Error("context lost")});
    expect(()=>scene.drawQuietStreet()).toThrow("context lost");
    expect(visibility()).toEqual(original);
    expect(scene.sunLight.shadow.needsUpdate).toBe(true);
  });

  it("skips a second shot for absent guests, offscreen walkers and dedicated views",()=>{
    const {scene,take,cast}=studio();
    cast[0].rig.group.position.x=-33;
    expect(scene.drawQuietStreet()).toBeUndefined();
    cast[0].rig.group.position.set(0,0,3);
    expect(scene.drawQuietStreet()).toBeUndefined();
    cast[0].rig.group.position.z=-8;
    cast[0].inUse=false;
    expect(scene.drawQuietStreet()).toBeUndefined();
    cast[0].inUse=true;
    for(const mode of ["cinema","stroll","talkingTo","inPondMode","contextLost"]){
      scene[mode]=true;
      expect(scene.drawQuietStreet()).toBeUndefined();
      scene[mode]=undefined;
    }
    expect(take).not.toHaveBeenCalled();
  });

  it("keeps a failed second read off the visible canvas and releases the print poses",()=>{
    const {scene,camera,cast,visibility}=studio();
    delete scene.exposeView;
    const before=visibility(),m=camera.projectionMatrix.clone(),release=vi.fn(),live=vi.fn();
    const prepare=()=>release;
    Object.assign(scene,{
      isCoarse:false,mainHallRoofOpacity:1,npcs:[],cats:[{rig:{group:{visible:true},openForPhoto:prepare}}],playerRig:{openForPhoto:prepare},
      catchPose:{live:false},postProcessing:{photograph:()=>undefined,render:live}
    });
    scene.arch.studio={gallery:{forPrint:prepare}};
    scene.arch.choir={visible:false};
    for(const ref of cast)Object.assign(ref.rig,{openForPhoto:prepare});
    expect(scene.drawQuietStreet()).toBeUndefined();
    expect(live).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledTimes(6);
    expect(camera.projectionMatrix.equals(m)).toBe(true);
    expect(visibility()).toEqual(before);
  });
});
