import {groupContacts} from "./atelier/visitorShade";
import {WillowStage,WillowVisit} from "./atelier/willowVisit";
import {EaveLens} from "./atelier/eaveLens";
import {EaveChorus} from "../rituals/eaveChorus";
import {CheekRub} from "./atelier/cheekRub";
import {KneelingView} from "./atelier/kneelingView";
import {bankEye} from "../world/portraitBearing";
import {CatVisit,meetingStones,watchingStone} from "../world/catVisit";
import {StandingBow,type PrayerPlace} from "../world/reverence";
import {CastingBench} from "./castingBench";
import {createGraphics,detachGraphics} from "./graphics";
import {pawRise} from "./atelier/pawSteps";
import {CatSign,Headroom,showName,type ScreenRect} from "./atelier/headroom";
import type {Passage} from "../data/oneDay";
import {incenseVeil} from "./atelier/tea";
import {DayVisit} from "./DayVisit";
import {OuStand,RainWindow,rainStation} from "./atelier/ouLens";
import type {Sound as RainNote} from "../rituals/waterMusic";
import * as THREE from "three";
import {SittingRoom,type PortraitPair} from "./atelier/sitting";
import {groupAspect,GroupPortrait,type GroupView} from "./atelier/groupPortrait";
import {company,type Party} from "../data/together";
import {PondStudy} from "./atelier/pondStudy";
import {LENS} from "../world/overlookPlan";
import {SkyWatch,type WindowBox} from "./skyWatch";
import {stories,type Scroll} from "../rituals/starPaths";
import {BambooPhrase,type Rehearse} from "../rituals/bamboo";
import type {NoteIndex} from "../rituals/northernArts";
import {FootTraffic,PassingLane} from "../world/passing";
import {FourGifts} from "./atelier/fourGifts";
import {portraitBearing} from "../world/portraitBearing";
import {CatchPose} from "./atelier/catchPose";
import {CourtyardAttention} from "../world/attention";
import {PassingLooks,Passer} from "../world/passingLooks";
import {GardenCat} from "../world/gardenCat";
import {walkSlices,WalkingGaze,WalkTurn,Stride,walkFrame,softenRoute,strideArc} from "../world/walk";
import { ArrivalPositions } from "../world/arrivalPositions";
import { createCourtyardBirds } from "./courtyardBirds";
import { axialHeading, GroveLine } from "../world/navGrid";
import {targetStroke} from "../rituals/towerMusic";
import {drumHeight,faceZ} from "../world/towerPlan";
import { EAST_BELL, WEST_DRUM } from "../world/towerPlan";
import {snowCover} from "../calendar/garden";
import {sunFootprint} from "./atelier/castDepth";
import {offersPaper} from "./atelier/rainWalk";
import { SKYLINE_SHADOW } from "./groveVisibility";
import {swipe} from "../rituals/water";
import {Course,sizeFor} from "../world/shoal";
import { PondMirror } from "./pondMirror";
import { BronzeView } from "./BronzeView";
import { AGES, ALTAR_FLOOR, ALTAR_Z, NICHE, castingHeight } from "./threeAges";
import type { Epoch } from "./bronzeSculpture";
import { createDefaultPublicLook, publicLooksEqual } from "../state/avatarStudio";
import {WalkBook} from "../world/walkSheet";
import {WalkingPair} from "./atelier/walkingPair";
import {PaperLens} from "./atelier/paperLens";
import {GreetingFrame,greetingView,type GuestMark} from "./atelier/greetingFrame";
import {stagger,type Courtesy} from "../world/courtesy";
import { MAX_RENDERED_PEERS, MAX_VISIBLE_TAGS, TAG_VISIBLE_RADIUS, returningGreeting, lookingAround } from "../state/coPresenceSim";
import {
  type AvatarAction,
  type AvatarPublicLook,
  type CoPresenceTraveler,
  type FootstepSurface, type Footstep,
  type KoiRecord,
  type QualitySetting,
  type QualityTier,
  type SanctuaryWishRecord,
  type TimeOfDay,
  type WeatherType,type OilPaper,type Season,
  type WorldCatPlacement,
  type WorldCoords,
  type WorldNpcPlacement,
  type WorldStationDef,
  type ZoneId,
} from "../types/sanctuary";
import {touchingDrum,onRail,WalkBy} from "../rituals/rolling";
import {frameDensity,travelDensity} from "./frameDensity";
import {checkLink,linkScene} from "./sceneLinks";
import {firstFrames,QualityRecovery,WalkingLoad} from "./firstFrames";
import {screenCourts} from "./courtScreens";
import {COUNTING_DESK,COURT_DING} from "../world/worldLayout";
import {nextBead} from "../rituals/thread";
import type {ThreadState} from "./atelier/countingDesk";
import type {LotCasting} from "../rituals/lotMotion";
import type {HallKey} from "../types/sanctuary";
import {RitualView,type SceneDetail} from "./ritualView";
import {isTablet,type PrintBook} from "../rituals/gardenPress";
import {CARVED_HILL,enclosedAt,northern,NORTH} from "../world/northPlan";
import {paving} from "../world/footing";
import {LUTE,span,pointOnWire,STRING_IDS,type StringIndex,type GateDetail} from "../rituals/lute";
import {onTray,placeOnTray} from "./atelier/east";
import {HANGINGS,frameGate,frameAvenue,beneathWind} from "../world/gatePlan";
import {OCCLUDERS,LENS_BLOCKERS,cameraPath} from "../world/cameraPaths";
import {JoinedHands} from "./atelier/joinedHands";
import {scenes as carvedScenes,HILL_SCALE,HILL_W,HILL_H} from "../rituals/lanternHill";
import {impressions} from "./dragonPlates";
import {CloudLens} from "./CloudLens";
import {lightCourt,LIGHT_HALL,towardLight} from "../world/lightHall";
import type {SunThread} from "../rituals/sunThread";
import {HillLens} from "./HillLens";
import {EyeLevel} from "./EyeLevel";
import {aisleFov,facesAhead,offerView} from "../world/approachFraming";
import {wallSection,lensLimit,aboveShoulder,behindPillar,frameCourts,foregroundLift,bridgeEye,visitorClearance,passingClearance,insideFace,guestInk,PassingView,WalkingHorizon} from "../world/sightline";
import {ResidentWalk} from "../world/procession";
import {gatherings,type Companions} from "../world/companions";
import {bridgeTouch,linkSleeves} from "./atelier/linkedSleeves";
import {type Stroll} from "../data/promenades";
import {CompanionView} from "./CompanionView";
import { isInsideMainHallCutaway, OpenWorldNavGrid, sampleGroundElevation, type WorldPoint } from "../world/navGrid";
import {
  LOT_TABLES,
  MAIN_HALL_TERRACE,
  WORLD_WOODFISH,
  resolveZoneAt,
  SCENIC_ZONES,
  WISHPOND_COVE, WILLOW_DECK,
  WORLD_BUTTER_LAMPS,
  WORLD_CATS,
  WORLD_MAIN_HALL_CENTER,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
  WORLD_NPCS,
  WORLD_PRAYER_WHEELS,
  WORLD_STATIONS,
} from "../world/worldLayout";
import {
  createPrayerWheelBank,
  spinPrayerWheel,
  countSpinningWheels,WHEEL_MAX_SPEED,
  stepPrayerWheelBank,
  type PrayerWheelBank,
} from "../rituals/tactileRituals";
import { buildSanctuaryArchitecture, type ArchitectureBuildResult } from "./architectureBuilder";
import {preparePaintings} from "./embeddedArt";
import {
  AvatarStudioPreview,
  HumanAvatarRig,
  KoiFishRig,
  outfitOf,
  TempleCatRig,
  WhiteCraneRig,
} from "./avatarRig";
import {
  createLightShaftMaterial,
  createSharedAtmosphereUniforms,
  resolveAtmospherePreset,
  type PainterlyAtmosphereUniforms,
} from "./celShaders";
import { buildFoliageAndProps, type FoliageAndPropsSystem } from "./foliageAndProps";
import {WalkSurface} from "./walkSurface";
import { createSanctuaryPostProcessing, type SanctuaryPostProcessing } from "./postProcessing";

export interface SanctuaryStageCallbacks {
  onZoneChange: (zone: ZoneId) => void;
  onObserve: (place:Epoch|"all") => void;
  onCloseupCard: (name:string) => void;
  onStationActivate: (station: WorldStationDef) => void;
  onNpcClick: (npc: WorldNpcPlacement) => void;
  onListen?:(id:Stroll)=>void;
  onBowChange?:(active:boolean)=>void;
  onShowpiece:(item:import("../rituals/keepsakeCatalog").KeepsakeItem)=>void;
  onCatPet: (cat: WorldCatPlacement) => void;
  onCatReply?:(cat:WorldCatPlacement)=>void;
  onCompanionView?:()=>void;
  onCatWait?:(cat:WorldCatPlacement)=>void;
  onPrayerWheelSpin: (index: number, justResonated: boolean, activeCount: number, power:number) => void;
  onButterLampClick: (index: number) => Promise<boolean>;
  onWoodfishCanvasClick: (instrument: "woodfish" | "bowl") => void;
  onLeafBurst: (count:number,playSound:boolean)=>void;
  onSweep: (strength:number,pan:number)=>void;
  onWings: (from:number,to:number,strength:number)=>void;
  onFlute:(note:NoteIndex|null,length:number,level:number,pan:number,lesson:boolean)=>void;
  onFootstep: (interior: boolean, surface: FootstepSurface, contact:Footstep) => void;
  onNearbyStationChange: (station: WorldStationDef | null) => void;
  onCameraDetachChange: (detached: boolean) => void;
  onOrbitChange?: (yaw: number, pitch: number, distance: number) => void;
  onPondCoinLand?: (hitBowl: boolean) => void;
  onPondSwipeToss?: (dx: number, power: number) => void;
  onPondLanternInspect?: (id:string) => void;
  onBlessingArrive?: (targetLabel: string) => void;
  onContextLostChange?: (lost: boolean) => void;
}

export interface SanctuaryStageMetrics {
  zone: ZoneId;
  inPondMode: boolean;
  playerWorldPos: WorldCoords;
  cameraState: { yaw: number; pitch: number; distance: number; detached: boolean };
  mainHallRoofOpacity: number;
  drawCalls: number;
  flatShadedMeshCount: number;
  fps: number;
  contextLost: boolean;
}

interface NpcRuntime extends ResidentWalk {
  rig: HumanAvatarRig;
  bubbleText: string;
  bubbleTimer: number;
  ambientCooldown: number;
  tagEl: HTMLButtonElement;
  bubbleEl: HTMLDivElement;
}

interface CatRuntime {
  walk?:GardenCat;
  leading:boolean;
  guideUntil:number;
  turn:WalkTurn;
  lane:PassingLane;
  planned:WorldPoint;
  speed:number;
  def: WorldCatPlacement;
  rig: TempleCatRig;
  x: number;
  z: number;
  yaw: number;
  route: WorldPoint[];
  guided: boolean;
  nextMove:number;
  purrTimer: number;
  tagEl: HTMLButtonElement;
}

interface KoiRuntime {
  record: KoiRecord;
  rig: KoiFishRig;
  course:Course;
}

interface PeerRigSlot {
  passer:Passer;
  lane:PassingLane;
  phase:number;
  turn: WalkTurn;
  activeAt: number;
  lastStepAt: number;
  inclination:number;
  rig: HumanAvatarRig;
  peerId: string;
  look: AvatarPublicLook;
  tagEl: HTMLDivElement;
  inUse: boolean;
}

interface FloatingDomGlyph {
  el: HTMLDivElement;
  wx: number;
  wy: number;
  wz: number;
  vy: number;
  age: number;
  life: number;
  isVerse: boolean;
}

const ACTION_COOLDOWN_MS = 1500;
// The counter is walk-blocking but sits below a shopkeeper's eyes.
const FIGURE_SCREEN=[...OCCLUDERS,
  [COUNTING_DESK.x,COUNTING_DESK.z,.622,.419,COUNTING_DESK.y,COUNTING_DESK.y+1.08] as const,...Object.values(LOT_TABLES).map(p=>
  [p.x,p.z,.549,.411,p.y,p.y+1.721] as const)];
const SIGHT_BLOCKERS=FIGURE_SCREEN.filter(b=>b[0]!==34||b[1]!==-19.5);
const POND_CLOSEUP_POS = { x: -20.5, y: 4.31, z: 8.66 } as const;
const POND_CLOSEUP_LOOK = { x: -20.5, y: 0.068, z: 15.041 } as const;
const POND_MOBILE_CLOSEUP_POS = { x: -20.5, y: 5.304, z: 8.482 } as const;
const POND_MOBILE_CLOSEUP_LOOK = { x: -20.5, y: 0.38, z: 15.39 } as const;

export class SanctuaryStage {
  readonly navGrid = new OpenWorldNavGrid();
  readonly wheelBank: PrayerWheelBank = createPrayerWheelBank();

  readonly nightView=new SkyWatch();
  // Only the observing eyepiece borrows a clear night. Leave the player's
  // clock, weather preference and their discoveries untouched.
  viewInstrument(){
    this.observation.close(true);
    this.nightView.close();
    this.arch.stars.show(147);
    this.arch.telescope.aim();
    this.detail.open("observatory",false,true);
  }
  exploreInstrument(dx:number,dy:number){
    if(!this.nightView.active&&this.detail.focus==="observatory"){
      this.arch.telescope.move(dx,dy);
      this.detail.adjust(-dx*.0023,dy*.0013);
    }
  }
  liftInstrument(i:Scroll,area:WindowBox){
    const s=stories[i];
    this.nightView.open(i,area);
    this.arch.telescope.aim(this.nightView.az,this.nightView.alt);
    this.arch.stars.show(s.sidereal,s.moon,i);
    this.syncAtmosphere("night","sunny",this.litLamps,this.reduceMotion,this.qualitySetting);
  }
  closeInstrument(day:TimeOfDay,weather:WeatherType,leave:boolean){
    if(leave){
      this.nightView.close();
      this.arch.stars.show(147);
      this.arch.telescope.aim();
      this.detail.open(null);
    }else this.viewInstrument();
    this.syncAtmosphere(day,weather,this.litLamps,this.reduceMotion,this.qualitySetting);
  }
  private readonly detail=new RitualView();
  mountLight(study:SunThread){
    this.observation.close(true);
    this.cancelWalk();
    const yaw=Math.atan2(this.playerX-LIGHT_HALL.face,this.playerZ-LIGHT_HALL.z);
    this.playerYaw=Math.PI+yaw;
    this.initialView(yaw,.139,6.47);
    const lens=new CloudLens(study,this.arch.cabinet,this.camera);
    this.detail.enterLight(lens);
    return lens;
  }
  dragonPlates(forms:import("../rituals/cloudScroll").Form[]){
    return impressions(this.renderer,this.arch.cabinet,forms);
  }
  releaseLight(){this.detail.leaveLight(this.camera)}
  mountHill(){
    this.observation.close(true);
    this.cancelWalk();
    const yaw=Math.atan2(this.playerX-CARVED_HILL.x,this.playerZ-CARVED_HILL.z);
    this.playerYaw=Math.PI+yaw;
    this.initialView(yaw,.155,9.4);
    const lens=new HillLens(this.arch.rosewood);
    this.detail.enterMountain(lens);
    return lens;
  }
  hillPrints(indices:number[]){return this.arch.rosewood.prints(this.renderer,indices)}
  releaseHill(){this.detail.leaveMountain(this.camera)}
  shineOnHill(x:number,y:number,coarse=false){
    return this.detail.hill?.at(this.camera,x,y,coarse)??-1;
  }
  hillFrames(){
    return carvedScenes.map(s=>{
      const sy=s.y-.409*s.h;
      return this.detail.hill?.project(this.camera,s.x,sy)??this.projectToScreen(
        CARVED_HILL.x+(.5*HILL_W-s.x)*HILL_SCALE,CARVED_HILL.y+(HILL_H-sy)*HILL_SCALE,
        CARVED_HILL.z-78*HILL_SCALE);
    });
  }
  hangSheets(next?:PrintBook){this.arch.press.hang(next)}
  framePress(zone:DOMRect|undefined){
    const w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight);
    if(zone)this.detail.frame(zone.top,h-zone.bottom,h,false,1-(zone.left+zone.right)/w,zone.width/w);
    else this.detail.frame(0,0,h);
  }
  viewDetail(which:SceneDetail|null,slow=false){
    if(which)this.observation.close(true);
    if(this.detail.focus==="tea"&&which!=="tea")this.teaSession(null);
    const jump=which==="printDesk"||which==="inkAlbum"||isTablet(which)||which==="beads"||which==="love"||which==="career"||which==="luck"||which==="wheels"||which==="inlay"||which==="chant"&&!isInsideMainHallCutaway(this.playerX,this.playerZ)||
      which==="incense"&&this.detail.focus!=="ding"&&this.detail.focus!=="turret"&&this.detail.focus!=="lions";
    this.detail.open(which,slow,jump);
  }
  castLot(hall:HallKey,cast?:LotCasting){
    this.arch.lots.pose(hall,cast);
    this.detail.slip=cast?.pick??0;
  }
  thread(state:ThreadState,close=false,jump=false){
    this.arch.beads.set(state);
    const [x,,z]=nextBead(state.active);
    this.detail.aimBead(x,z,close,jump);
  }
  beadFrame(){
    const p=COUNTING_DESK;
    return this.projectToScreen(p.x,p.y+p.top,p.z);
  }
  lotFrame(hall:HallKey){
    const p=LOT_TABLES[hall];
    return this.projectToScreen(p.x,p.y+1.257,p.z);
  }
  gateStudy(item:GateDetail){
    this.observation.close(true);
    this.detail.open(item,false,true);
  }
  pluckWire(index:StringIndex,power:number){
    this.arch.pluck(index,power,this.elapsed);
  }
  wirePoint(x:number,y:number){
    if(this.detail.focus!=="strings")return null;
    const b=this.canvas.getBoundingClientRect();
    this.ndc.set(2*(x-b.left)/b.width-1,1-2*(y-b.top)/b.height);
    this.pointRay();
    const ray=this.raycaster.ray;
    if(ray.direction.x>-.05)return null;
    const k=(LUTE.x+LUTE.face-ray.origin.x)/ray.direction.x;
    const h=ray.origin.y+k*ray.direction.y-LUTE.y;
    if(k<0||h<LUTE.bridge-.075||h>LUTE.nut)return null;
    return 1.5-(ray.origin.z+k*ray.direction.z-LUTE.z)/span(h);
  }
  wireFrames(){
    return STRING_IDS.map(i=>this.projectToScreen(...pointOnWire(i,.318)));
  }
  startOffering(){
    this.arch.offering.open(this.playerRig.getLook());
    this.viewDetail("incense");
    return this.arch.offering.session;
  }
  rememberIncense(timestamp:number){this.arch.offering.remember(timestamp)}
  endOffering(){
    this.arch.offering.close();
    this.viewDetail(null);
  }
  teaSession(visit:import("../rituals/teaService").TeaService|null){
    this.detail.tea=visit;
    this.arch.serveTea.watch(visit,this.playerRig.getLook());
  }
  frameDetail(top:number,bottom:number,height:number,ease=false){this.detail.frame(top,bottom,height,ease)}
  detailGesture(x:number,y:number,zoom=1){this.detail.adjust(x,y,zoom)}
  displayFlowers(d:import("../rituals/northernArts").Display,snap=false){this.arch.arrange(d,snap)}
  ringEave(i:import("../rituals/northernArts").NoteIndex){this.arch.eaves.note(i)}
  watchStars(dial:import("../rituals/sevenStars").StarDial|null,raised=false){
    if(dial)this.observation.close(true);
    this.arch.dial.setState(dial,raised);
    this.detail.open(!dial?null:raised?"sphere":"starWheel",false,true);
  }
  onDial(x:number,y:number){return this.arch.dial.over(this.wheelRay(x,y))}
  lightStar(i:number){this.arch.dial.light(i)}
  starPoint(i:number){
    const p=this.arch.dial.pin(i,this.echoPosition);
    const screen=this.projectToScreen(p.x,p.y,p.z);
    if(screen.visible&&this.arch.dial.hidden(this.camera.position,p))screen.visible=false;
    return screen;
  }
  presentSound(which:import("../rituals/fourSounds").EchoVoice|null){
    if(which===this.detail.focus)return;
    if(which)this.observation.close(true);
    this.detail.open(which,false,true);
    if(!which)this.pullBell(0);
  }
  soundTargets(key:"wind"|"drops"){
    const p=this.echoPosition;
    return [0,1,2].map(i=>{
      this.arch[key].center(i,p);
      return this.projectToScreen(p.x,p.y,p.z);
    });
  }
  private readonly echoPosition=new THREE.Vector3();
  strikeSound(voice:import("../rituals/fourSounds").EchoVoice,pitch:number){
    if(voice==="bell")return this.arch.towers.swing.strike([.415,.731,1][pitch],this.reduceMotion);
    if(voice==="wood"){this.arch.percussion.tap("woodfish");return this.reduceMotion?0:.031}
    this.arch[voice].strike(pitch);
    if(voice==="drops"){
      const at=this.arch.drops.center(pitch,this.echoPosition);
      this.foliage.spawnWaterRipple(at.x,at.z,.863);
      return this.reduceMotion?0:.098;
    }
    return 0;
  }
  playInstrument(instrument:"woodfish"|"bowl"){
    if(this.mainHallRoofOpacity<.5||this.detail.focus==="chant")this.arch.percussion.tap(instrument);
  }
  instrumentAt(x:number,y:number){
    const r=this.canvas.getBoundingClientRect();
    this.ndc.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height);
    this.pointRay();
    return this.arch.percussion.pick(this.raycaster);
  }
  onDrum(x:number,y:number){
    if(this.detail.focus!=="drum")return;
    const rect=this.canvas.getBoundingClientRect();
    const camera=this.camera;
    const ray=new THREE.Vector3(2*(x-rect.left)/rect.width-1,
      1-2*(y-rect.top)/rect.height,.5).unproject(camera).sub(camera.position);
    if(Math.abs(ray.x)<1e-6)return;
    const t=(WEST_DRUM.x+faceZ-camera.position.x)/ray.x;
    if(t<0)return;
    const dst=ray.multiplyScalar(t).add(camera.position);
    return targetStroke(WEST_DRUM.z-dst.z,dst.y-drumHeight);
  }
  nearestBell(x:number,y:number) {
    const r=this.canvas.getBoundingClientRect();
    const p=new THREE.Vector3();
    let best:import("../rituals/northernArts").NoteIndex|undefined,r2=1;
    for(const i of [0,1,2,3,4] as const){
      this.arch.eaves.center(i,p);
      const depth=-p.applyMatrix4(this.camera.matrixWorldInverse).z;
      if(depth<=0)continue;
      p.applyMatrix4(this.camera.projectionMatrix);
      const dx=x-r.left-.5*r.width*(1+p.x);
      const dy=y-r.top-.5*r.height*(1-p.y);
      const span=Math.max(22,r.height*.13*this.camera.projectionMatrix.elements[5]/depth);
      const distance=(dx*dx+.184*dy*dy)/(span*span);
      if(distance<r2){r2=distance;best=i}
    }
    return best;
  }
  private guideView: number | null = null;
  private readonly pondMirror=new PondMirror();
  private readonly canvas: HTMLCanvasElement;
  private readonly walkSurface: WalkSurface;
  private readonly labelLayer: HTMLElement;
  private readonly heard=document.createElement("button");
  private nearRain?:Stroll;
  private readonly callbacks: SanctuaryStageCallbacks;

  private renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly doves: ReturnType<typeof createCourtyardBirds>;
  private readonly camera: THREE.PerspectiveCamera;
  private postProcessing: SanctuaryPostProcessing;
  private readonly atmosphere: PainterlyAtmosphereUniforms;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly sunDir = new THREE.Vector3(0.42, 0.78, 0.46).normalize();
  private readonly lanternLights: THREE.PointLight[] = [];
  private readonly hallInteriorLights: THREE.PointLight[] = [];
  private readonly lightShaftGeo: THREE.PlaneGeometry;
  private readonly lightShaftMat: THREE.ShaderMaterial;
  private readonly lightShaftInst: THREE.InstancedMesh;

  private chartDensity=1;
  private readonly arch: ArchitectureBuildResult;
  private readonly foliage: FoliageAndPropsSystem;
  private readonly playerRig: HumanAvatarRig;
  private readonly palms:JoinedHands;
  private readonly previewRenderer: AvatarStudioPreview;
  private fishWindow?:PondStudy;
  private sitting?:SittingRoom;
  private party?:GroupPortrait;
  private talkingTo="";
  private conversationYaw?:number;
  private farewellView?:GuestMark;
  private readonly flautist=new BambooPhrase();
  private nextPhrase=0;
  private lesson?:Rehearse;
  private variations=0;
  private trail:CatRuntime|null=null;
  private meetingCat?:CatRuntime;
  private visitingCat:{heading:number;angle:number;x:number;z:number}|null=null;
  private readonly craneRig: WhiteCraneRig;

  private readonly npcs: NpcRuntime[] = [];
  private meetings!:ReturnType<typeof gatherings>;
  private cast=new Map<ResidentWalk,Companions>();
  private stroll?:CompanionView;
  private readonly cats: CatRuntime[] = [];
  private readonly pedestrians=new FootTraffic();
  private readonly koiList: KoiRuntime[] = [];
  private readonly peerSlots: PeerRigSlot[] = [];
  private readonly arrivals = new ArrivalPositions();
  private readonly domGlyphs: FloatingDomGlyph[] = [];
  private readonly stationBadges = new Map<string, { def: WorldStationDef; el: HTMLButtonElement }>();
  private readonly observation:BronzeView;

  private currentPeers: CoPresenceTraveler[] = [];
  private peerDataById = new Map<string, CoPresenceTraveler>();

  private viewW = 1440;
  private viewH = 900;
  private isMobile = false;
  private isCoarse = false;
  private contextLost = false;
  private elapsed = 0;
  private fps = 60;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private lowFpsAccum = 0;
  private readonly recovery=new QualityRecovery();
  private readonly load=new WalkingLoad();
  private autoTierOverride: QualityTier | null = null;
  private lastDrawCalls = 0;
  private readonly releaseContacts:()=>void;

  // Player state
  private playerX = 0;
  private playerZ = 47.5;
  private playerY = 0;
  private playerYaw = Math.PI; // Facing North (-Z) along South Ginkgo Avenue
  private playerWalkPhase = 0;
  private strideTime = 0;
  private playerSpeed = 0;
  private readonly turn=new WalkTurn();
  private readonly stride=new Stride();
  private readonly walkGaze=new WalkingGaze();
  private readonly groveLine=new GroveLine();
  private readonly greeting=new GreetingFrame();
  private readonly paperLens=new PaperLens();
  private readonly pairLens=new WalkingPair();
  private lowerRail=65;
  private readonly attention=new CourtyardAttention();
  private readonly passingLooks=new PassingLooks();
  private routeSpeed=0;
  private playerAction: AvatarAction = "still";
  private playerActionTimer = 0;
  private pathQueue: WorldPoint[] = [];
  private pendingStation: WorldStationDef | null = null;
  private nextResident: NpcRuntime | null = null;
  private guideStation: string|null=null;
  private keys = new Set<string>();
  private joystickVec = { x: 0, z: 0 };
  private currentZone: ZoneId = "south_ginkgo_avenue";
  private nearbyStationId: string | null = null;
  private readonly walkBy=new WalkBy();
  private readonly passWheel=(i:number)=>this.turnWheel(i,9.93);

  // Cooldowns (>= 1500ms)
  private lastGreetAtMs = -10_000;
  private lastBowAtMs = -10_000;
  private lastBlessingAtMs = -10_000;
  private lastLeafSfxMs = 0;
  private readonly lastBrush=new THREE.Vector3();
  private readonly bristles=new THREE.Vector3();
  private brushing=false;
  private lastSweep=-1;
  private swept=0;

  // 3rd-person orbit camera + Pond close-up camera
  private desiredYaw = 0;
  private readonly viewpoint=new EyeLevel();
  private desiredPitch = .155;
  private camYaw = 0;
  private camPitch = 0.155;
  private camDist = 7.6;
  private shoulder = 0;
  private boomSwing=0;
  private boomPitch=.155;
  private aisle=0;
  private lastPassage=1;
  private effectiveCamDist = 7.6;
  private targetCamDist = 7.6;
  private userZoomed = false;
  private camTargetX = 0;
  private camTargetY = 1.52;
  private camTargetZ = 47.5;
  private cameraDetached = false;
  private inPondMode = false;
  private pondCamBlend = 0;
  private cauldronFlash = 0;

  // Pointer interaction state
  private pointerDown = false;
  private pointerDragging = false;
  private beganTilting=false;
  private autoOnPress=false;
  private pointerButton = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activeTouches = new Map<number, { x: number; y: number }>();
  private pinchZoom=1;
  private pinchDist = 0;
  private pinchStartCamDist = 13.8;

  // Atmosphere & Ritual animations
  private timeOfDay: TimeOfDay = "noon";
  private weather: WeatherType = "sunny";
  private season: Season = "autumn";
  private litLamps: boolean[] = [true, false, false, true, false, false, false];
  private reduceMotion = false;
  private qualitySetting: QualitySetting = "auto";
  private sceneDensity=1;
  private activeTier: QualityTier = "high";
  private lastShade=-1;
  private mainHallRoofOpacity = 1.0;
  private chantBegan=-20;
  private lastBeatIdx = -1;

  private craneActive = false;
  private craneX = -52;
  private craneZ = -12;

  // Scratch objects
  private readonly tmpVec2 = new THREE.Vector2();
  private readonly tmpVec = new THREE.Vector3();
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly rayHit = new THREE.Vector3();

  // Bound event listeners
  private readonly boundResize: () => void;
  // Canvas gestures already commit on pointerup. A delayed touch click
  // may land on the dialog (or on a choice) that gesture just opened.
  // Scope this to the canvas so labels and native controls keep their clicks.
  private readonly finishTouch=(event:TouchEvent)=>{
    if(event.cancelable)event.preventDefault();
  };
  // The current native release must finish before showing a modal.
  // Waiting solely for the next 3D frame can add hundreds of milliseconds
  // on a busy display. Let the next task or frame take it exactly once.
  private readonly releases=new MessageChannel();
  private serial=0;
  private release?:string|{clientX:number,clientY:number};
  private cancelRelease(){this.release=undefined}
  private finishRelease(){
    const item=this.release;
    this.cancelRelease();
    if(!item||this.contextLost||document.hidden||this.isDialogOpen())return;
    if(typeof item==="string"){
      if(this.inPondMode)this.callbacks.onPondLanternInspect?.(item);
    }else if(!this.inPondMode)this.tapScene(item);
  }
  private afterRelease(item:string|{clientX:number,clientY:number}){
    this.release=item;
    this.releases.port2.postMessage(++this.serial);
  }
  private readonly clearInput=()=>{
    if(this.catVisit&&!this.catVisit.visit.turn)this.cancelWalk();
    else this.standUp();
    this.releaseBow();
    this.arch?.pool.cancel();
    this.cancelRelease();
    this.pointerDragging=false;this.canvas.style.cursor="default";
    this.conversationYaw=undefined;
    this.turn.clear();this.stride.clear();this.groveLine.clear();this.walkGaze.clear();this.keys.clear();
    this.joystickVec={x:0,z:0};this.activeTouches.clear();this.pointerDown=false;
  };
  private readonly boundKeyDown: (e: KeyboardEvent) => void;
  private readonly boundKeyUp: (e: KeyboardEvent) => void;
  private readonly boundPointerDown: (e: PointerEvent) => void;
  private readonly boundPointerMove: (e: PointerEvent) => void;
  private readonly boundPointerUp: (e: PointerEvent) => void;
  private readonly boundWheel: (e: WheelEvent) => void;
  private readonly boundContextMenu: (e: MouseEvent) => void;
  private readonly boundContextLost: (e: Event) => void;
  private readonly boundContextRestored: (e: Event) => void;

  static async create(
    canvas: HTMLCanvasElement,
    labelLayer: HTMLElement,
    step:import("../ui/arrival").ConstructionStep,
    callbacks: SanctuaryStageCallbacks,
  ){
    const renderer=createGraphics(canvas);
    const atmosphere=createSharedAtmosphereUniforms();
    const castings=new CastingBench();
    const patterns:(()=>void)[]=[];
    let foliage:FoliageAndPropsSystem|undefined,arch:ArchitectureBuildResult|undefined;
    try{
      foliage=buildFoliageAndProps(atmosphere);
      await step();
      arch=await buildSanctuaryArchitecture(atmosphere,foliage.sharedWaterRipples,step,castings);
      await step("visitors");
      // Make clothing in small batches, before exposing a partially
      // dressed resident to the camera. The finished rigs take their own
      // references during construction. No player or peer data is used.
      for(const def of WORLD_NPCS){
        const {look,role}=outfitOf(def);
        patterns.push(HumanAvatarRig.reserve(look,offersPaper(def.id),role));
        await step();
      }
      foliage.grow(castings.takeGarden(),castings.takeEvergreens());
      return new SanctuaryStage(canvas,labelLayer,callbacks,renderer,atmosphere,foliage,arch,step);
    }catch(error){
      arch?.dispose();
      foliage?.dispose();
      renderer.dispose();
      throw error;
    }finally{
      for(const release of patterns)release();
      castings.dispose();
    }
  }

  private constructor(
    canvas: HTMLCanvasElement,
    labelLayer: HTMLElement,
    callbacks: SanctuaryStageCallbacks,
    renderer: THREE.WebGLRenderer,
    atmosphere: PainterlyAtmosphereUniforms,
    foliage:FoliageAndPropsSystem,
    arch:ArchitectureBuildResult,
    private readonly prepareStep:import("../ui/arrival").ConstructionStep,
  ) {
    this.canvas=canvas;
    this.labelLayer=labelLayer;
    this.heard.type="button";
    this.heard.hidden=true;
    this.heard.className="ys-hear";
    this.heard.addEventListener("click",e=>{
      e.stopPropagation();
      if(this.nearRain&&!this.isDialogOpen())this.callbacks.onListen?.(this.nearRain);
    });
    labelLayer.append(this.heard);
    this.callbacks=callbacks;
    this.renderer=renderer;
    this.walkSurface=new WalkSurface(canvas);

    const initialCoarse =
      typeof window !== "undefined" &&
      (window.innerWidth <= 760 || Boolean(window.matchMedia?.("(pointer: coarse)").matches));
    this.isCoarse = initialCoarse;
    this.camDist = initialCoarse ? 10.6 : 9.4;
    this.targetCamDist = this.camDist;
    this.effectiveCamDist = this.camDist;

    this.scene = new THREE.Scene();
    this.doves = createCourtyardBirds(this.scene,(x,z,dx,dz,perch)=>{
      if(this.cameraDetached||this.isDialogOpen()&&!perch)return;
      const eye=this.camera.matrixWorld.elements;
      const pan=(x:number,z:number)=>
        .92*((x-this.playerX)*eye[0]+(z-this.playerZ)*eye[2])/
          Math.max(4,Math.hypot(x-this.playerX,z-this.playerZ));
      this.callbacks.onWings(pan(x,z),pan(x+dx*.728,z+dz*.728),perch?.58:.86);
    });
    this.camera = new THREE.PerspectiveCamera(initialCoarse ? 54 : 44, 16 / 9, 0.25, 260);
    this.postProcessing = createSanctuaryPostProcessing(this.renderer, this.scene, this.camera);

    this.atmosphere=atmosphere;

    this.hemiLight = new THREE.HemisphereLight("#d9eceb", "#91836d", 0.98);
    this.sunLight = new THREE.DirectionalLight("#fff5de", 1.72);
    this.sunLight.position.set(28, 52, 30);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.layers.enable(SKYLINE_SHADOW);
    this.sunLight.shadow.camera.left = -32;
    this.sunLight.shadow.camera.right = 32;
    this.sunLight.shadow.camera.top = 32;
    this.sunLight.shadow.camera.bottom = -32;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.bias = -0.0012;
    this.sunLight.shadow.normalBias = 0.05;
    this.scene.add(this.hemiLight, this.sunLight, this.sunLight.target);

    // 7 Diagonal God Rays / Light Shafts slanting past Paifang, Courtyard Ginkgos & Main Hall eaves (1 InstancedMesh draw call)
    this.lightShaftGeo = new THREE.PlaneGeometry(5.6, 22.0);
    this.lightShaftMat = createLightShaftMaterial();
    const shaftTransforms: Array<[number, number, number, number, number]> = [
      [-4.6, 8.6, 36.2, -0.34, 1.0],
      [4.2, 8.8, 38.2, -0.32, 0.95],
      [-8.5, 7.6, 46.2, -0.30, 0.9],
      [8.2, 7.8, 44.5, -0.35, 0.88],
      [-6.2, 8.0, -8.5, -0.32, 1.0],
      [6.4, 8.2, -11.5, -0.34, 0.95],
      [0.0, 9.8, -25.8, -0.30, 1.1],
    ];
    this.lightShaftInst = new THREE.InstancedMesh(
      this.lightShaftGeo,
      this.lightShaftMat,
      shaftTransforms.length,
    );
    this.lightShaftInst.renderOrder = 6;
    const shaftObj = new THREE.Object3D();
    shaftTransforms.forEach(([sx, sy, sz, rz, sc], idx) => {
      shaftObj.position.set(sx, sy, sz);
      shaftObj.rotation.set(-0.18, 0.16, rz);
      shaftObj.scale.set(sc, 1.0, 1.0);
      shaftObj.updateMatrix();
      this.lightShaftInst.setMatrixAt(idx, shaftObj.matrix);
    });
    this.lightShaftInst.instanceMatrix.needsUpdate = true;
    this.scene.add(this.lightShaftInst);

    // Warm golden temple lantern fill lights (zero shadows -> zero extra draw calls!)
    for (const [lx, ly, lz] of [
      [0, 4.267, 39.725],
      [0, 5.4, 8.8],
      [0, 5.2, -12.0],
      [-6.8, 5.6, -26.2],
      [6.8, 5.6, -26.2],
      [11.2, 4.2, -19.8],
    ]) {
      const pl = new THREE.PointLight("#ffa844", 0.22, 14, 1.45);
      pl.position.set(lx, ly, lz);
      pl.castShadow = false;
      this.scene.add(pl);
      this.lanternLights.push(pl);
    }

    // 2 warm golden Main Hall interior fill lights (castShadow: false -> 0 extra draw calls)
    for (const [lx, ly, lz] of [
      [-4.5, MAIN_HALL_TERRACE.elevation + 4.9, -37.5],
      [4.5, MAIN_HALL_TERRACE.elevation + 4.9, -37.5],
    ]) {
      const pl = new THREE.PointLight("#ffc474", 0.0, 26, 1.35);
      pl.position.set(lx, ly, lz);
      pl.castShadow = false;
      this.scene.add(pl);
      this.hallInteriorLights.push(pl);
    }

    this.foliage=foliage;
    this.arch=arch;
    this.arch.studio.shadows.attach(this.scene,this.sunLight);
    this.arch.painting.attach(this.scene);
    this.scene.add(this.arch.root, this.foliage.root);
    screenCourts(this.scene,this.camera,this.sunLight,this.arch,this.foliage.root);

    // Local Player Rig
    const defaultLook = createDefaultPublicLook("local");
    this.playerRig = new HumanAvatarRig(defaultLook, this.atmosphere, false,undefined,true);
    this.arch.shelter.register(this.playerRig);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.group);
    this.arch.studio.shadows.follow(this.playerRig);
    this.playerRig.useGroundContact();
    this.postProcessing.follow(this.playerRig);
    this.palms=new JoinedHands(defaultLook,this.atmosphere);
    this.scene.add(this.palms.body);

    this.previewRenderer = new AvatarStudioPreview(defaultLook);

    // Soaring White Crane
    this.craneRig = new WhiteCraneRig(this.atmosphere);
    this.craneRig.group.visible = false;
    this.scene.add(this.craneRig.group);

    this.observation=new BronzeView(callbacks.onObserve,callbacks.onCloseupCard,()=>this.litLamps,callbacks.onButterLampClick,
      this.arch.studio.workshop.inspection,this.arch.carvings);

    this.initNpcs();
    this.meetings=gatherings(this.npcs);
    for(const meet of this.meetings.values())for(const p of meet.actors)this.cast.set(p,meet);
    this.initCats();
    this.initStationBadges();
    this.initPeerPool();
    this.includeVisitors();
    this.releaseContacts=groupContacts(this.scene,[...this.npcs,...this.peerSlots].map(s=>s.rig));
    this.syncPondState(
      [
        {
          id: "koi-1",
          variety: "kohaku",
          name: "朱砂锦",
          size: 1.0,
          feedCount: 0,
          birthdayDateKey: "2026-12-07",
          createdAtMs: 0,
        },
        {
          id: "koi-2",
          variety: "ogon",
          name: "金鳞",
          size: 0.95,
          feedCount: 0,
          birthdayDateKey: "2026-12-07",
          createdAtMs: 0,
        },
        {
          id: "koi-3",
          variety: "sanke",
          name: "墨玉",
          size: 0.9,
          feedCount: 0,
          birthdayDateKey: "2026-12-07",
          createdAtMs: 0,
        },
      ],
      [],
    );

    this.boundResize = () => this.resize();
    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundPointerDown = (e) => this.handlePointerDown(e);
    this.boundPointerMove = (e) => this.handlePointerMove(e);
    this.boundPointerUp = (e) => this.handlePointerUp(e);
    this.releases.port1.onmessage=e=>{
      if(this.release!==undefined&&e.data===this.serial)this.finishRelease();
    };
    this.boundWheel = (e) => this.handleWheel(e);
    this.boundContextMenu = (e) => e.preventDefault();
    this.boundContextLost = (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.finishCatVisit();
      this.releaseBow();
      this.cancelRelease();
      this.recovery.reset();
      this.callbacks.onContextLostChange?.(true);
      detachGraphics(this.scene);
      this.previewRenderer.detachGraphics();
      this.fishWindow?.detachGraphics();
      this.sitting?.detachGraphics();
      this.party?.detachGraphics();
      this.postProcessing.dispose();
      this.renderer.dispose();
    };
    this.boundContextRestored = () => {
      this.renderer=createGraphics(this.canvas);
      this.postProcessing=createSanctuaryPostProcessing(this.renderer,this.scene,this.camera);
      this.postProcessing.follow(this.playerRig);
      this.includeVisitors();
      this.arch.studio.shadows.depth?.invalidate();
      this.contextLost = false;
      this.callbacks.onContextLostChange?.(false);
      this.setLight(this.timeOfDay,this.weather);
      this.resize(true);
    };

    window.addEventListener("resize", this.boundResize);
    window.addEventListener("blur",this.clearInput);
    window.addEventListener("keydown", this.boundKeyDown);
    window.addEventListener("keyup", this.boundKeyUp);
    this.canvas.addEventListener("pointerdown", this.boundPointerDown);
    this.canvas.addEventListener("touchend",this.finishTouch,{passive:false});
    window.addEventListener("pointermove", this.boundPointerMove);
    window.addEventListener("pointerup", this.boundPointerUp);
    window.addEventListener("pointercancel", this.clearInput);
    this.canvas.addEventListener("wheel", this.boundWheel, { passive: false });
    this.canvas.addEventListener("contextmenu", this.boundContextMenu);
    this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.addEventListener("webglcontextrestored", this.boundContextRestored);

    this.resize();
  }

  // ============================================================================
  // Initialization Helpers
  // ============================================================================

  private initNpcs(): void {
    for (const def of WORLD_NPCS) {
      const {look,role}=outfitOf(def);
      const shop=def.id==="keeper_shen";
      const rig = new HumanAvatarRig(look,this.atmosphere,false,role,offersPaper(def.id));
      if(role==="teaGuest"){
        // The tea surface in crafts.cup sits .149 above its base.
        // Keep the wisp with the grip and let it trail toward the garden.
        const steam=incenseVeil(this.arch.studio,this.atmosphere,
          [[-.041,0,.057,.34]],0xfff4d9);
        steam.position.set(-.111,.048+.149,0);
        steam.material.uniforms.draught.value=-.476;
        steam.onBeforeRender=()=>{steam.material.uniforms.density.value=.911*rig.body.material.opacity};
        rig.body.skeleton.bones[23].add(steam);
      }
      this.arch.shelter.register(rig,def.id);
      this.arch.studio.shadows.follow(rig);
      const elev = shop?.381:sampleGroundElevation(def.x, def.z);
      rig.group.position.set(def.x, elev, def.z);
      const walk=new ResidentWalk(def,this.navGrid,this.npcs.length);
      rig.group.rotation.y=walk.yaw;
      this.scene.add(rig.group);

      const tagEl = document.createElement("button");
      tagEl.type = "button";
      tagEl.className = "ys-world-label";
      tagEl.style.pointerEvents = "auto";
      tagEl.style.minBlockSize = "24px";
      tagEl.style.minInlineSize = "auto";
      tagEl.textContent = def.name;
      tagEl.dataset.resident=def.id;
      tagEl.hidden = true;
      tagEl.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onNpcClick(def);
      });

      const bubbleEl = document.createElement("div");
      bubbleEl.className = "ys-world-label";
      bubbleEl.hidden = true;
      this.labelLayer.append(tagEl, bubbleEl);

      this.npcs.push(Object.assign(walk,{
        rig,
        bubbleText: "",
        bubbleTimer: 0,
        ambientCooldown: 3.5 + Math.random() * 5,
        tagEl,
        bubbleEl,
      }));
    }
  }

  private initCats(): void {
    for (const def of WORLD_CATS) {
      const rig = new TempleCatRig(def.id, def.coatKind, this.atmosphere);
      const elev = sampleGroundElevation(def.x, def.z);
      rig.group.position.set(def.x, elev, def.z);
      this.scene.add(rig.group);

      const tagEl = document.createElement("button");
      tagEl.type = "button";
      tagEl.className = "ys-world-label";
      tagEl.style.pointerEvents = "auto";
      tagEl.style.minBlockSize = "24px";
      tagEl.style.minInlineSize = "auto";
      tagEl.textContent = `寺猫 · ${def.name}`;
      tagEl.dataset.resident=def.id;
      tagEl.hidden = true;
      tagEl.addEventListener("click", (e) => {
        e.stopPropagation();
        const found = this.cats.find((c) => c.def.id === def.id);
        if (found) this.petCat(found);
      });
      this.labelLayer.appendChild(tagEl);

      this.cats.push({
        leading:false,guideUntil:0,turn:new WalkTurn(),lane:new PassingLane(this.navGrid,true),
        planned:{x:def.x,z:def.z},speed:0,
        def,
        rig,
        x: def.x,
        z: def.z,
        yaw: def.id==="suyou"?-.513:.4,
        route:[],guided:false,nextMove:2.8+this.cats.length*.71,
        purrTimer: 0,
        tagEl,
      });
    }
  }

  private initStationBadges(): void {
    for (const st of WORLD_STATIONS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ys-world-label";
      btn.style.pointerEvents = "auto";
      btn.style.minBlockSize = "24px";
      btn.style.minInlineSize = "auto";
      btn.dataset.stationId = st.id;
      const dot = document.createElement("span");
      dot.className = "ys-world-plaque-dot";
      const txt = document.createElement("span");
      txt.textContent = st.label;
      btn.append(dot, txt);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const dist = Math.hypot(this.playerX - st.x, this.playerZ - st.z);
        if (dist <= st.radius * 1.45||st.kind==="cloud_light") {
          this.callbacks.onStationActivate(st);
        } else {
          if(this.walkPathTo(st.x, st.z)) this.pendingStation = st;
        }
      });
      this.labelLayer.appendChild(btn);
      this.stationBadges.set(st.id, { def: st, el: btn });
    }
  }

  private includeVisitors(){
    this.postProcessing.company([...this.npcs,...this.peerSlots].map(s=>s.rig));
  }

  private initPeerPool(): void {
    const fallbackLook = createDefaultPublicLook("peer");
    for (let i = 0; i < MAX_RENDERED_PEERS; i += 1) {
      const rig = new HumanAvatarRig(fallbackLook,this.atmosphere,false,undefined,true);
      this.arch.shelter.reserve(rig);
      this.arch.studio.shadows.follow(rig);
      rig.group.visible = false;
      this.scene.add(rig.group);

      const tagEl = document.createElement("div");
      tagEl.className = "ys-peer-tag";
      tagEl.hidden = true;
      this.labelLayer.appendChild(tagEl);

      this.peerSlots.push({
        rig,
        peerId: "",
        passer:new Passer(),lane:new PassingLane(this.navGrid),phase:i*1.31,turn:new WalkTurn(),activeAt:-Infinity,lastStepAt:-Infinity,inclination:0,
        look: fallbackLook,
        tagEl,
        inUse: false,
      });
    }
  }

  // ============================================================================
  // Public Contract Methods (SPEC.md §6.2.C)
  // ============================================================================

  teleportToZone(zone: ZoneId): boolean {
    if (!zone || !Object.hasOwn(SCENIC_ZONES, zone)) return false;
    const def = SCENIC_ZONES[zone];
    if (!def) return false;
    this.teleportTo(def.spawnX,def.spawnZ,true,zone);
    return true;
  }

  teleportTo(x: number, z: number, snapCamera = true, zone?:ZoneId): void {
    this.finishCatVisit();
    this.releaseBow();
    this.greeting.reset();
    this.observation.close(true);
    const safe = this.navGrid.isWalkable(x, z)
      ? { x, z }
      : (() => {
          const cell = this.navGrid.findNearestWalkable(x, z, 10);
          return cell ? this.navGrid.cellToWorld(cell.c, cell.r) : { x: 0, z: 47.5 };
        })();
    this.endPose();
    this.crossing.clear();this.horizon.clear();
    this.attention.clear();this.passingLooks.clear();
    this.conversationYaw=undefined;
    this.turnPitch=0;
    this.turn.clear();this.stride.clear();this.groveLine.clear();this.walkGaze.clear();this.routeSpeed=0;this.trail=null;this.visitingCat=null;this.meetingCat=undefined;
    this.walkBy.clear();
    this.playerWalkPhase=0;
    this.arch.tracks.relocate();
    this.recovery.relocate();
    this.playerX = safe.x;
    this.playerZ = safe.z;
    this.playerY = paving(safe.x, safe.z);
    if(this.viewpoint.active)this.viewpoint.relocate(this.playerX,this.playerY,this.playerZ,this.camYaw);
    this.pathQueue = [];
    this.pendingStation = this.nextResident = null;
    this.reattachCamera();

    const insideHall = isInsideMainHallCutaway(this.playerX, this.playerZ);
    this.mainHallRoofOpacity = insideHall ? 0.0 : 1.0;
    const view=!!this.cinema||this.detail.focus||this.arch.lights.composing;
    this.arch.studio.update(view?this.camera.position.x:this.playerX,
      view?this.camera.position.z:this.playerZ,this.elapsed,this.reduceMotion?0:1);
    this.arch.setMainHallCutaway(this.detail.interior?0:this.mainHallRoofOpacity);
    this.updateHallInteriorLights();

    if (snapCamera) {
      if (!this.inPondMode) this.pondCamBlend = 0;
      this.camTargetX = this.playerX;
      this.camTargetY = this.playerY + 1.52;
      this.camTargetZ = this.playerZ;
      if(zone){
        // Enter facing the landmark, independently of the previous orbit.
        const yaw=zone==="northwest_stele_bamboo"?.216:zone==="southeast_pine_tea"?-.003:
          zone==="east_tianji_garden"?-.099:zone==="main_hall_sutra"?.089:0;
        this.playerYaw=Math.PI+yaw;
        this.initialView(yaw,zone==="jade_river_bridge"?.216:.155,zone==="main_hall_sutra"?7.29:9.4);
      }else{
        this.effectiveCamDist = this.computeClearanceCamDist();
        this.updateCameraTransform();
      }
    }
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.book?.relocate();
    this.bringCompanion();
    this.checkZoneTransition();
  }

  inspectAltar(which:Epoch|"all"="all",snap=false,portrait=false,dragon=false) {
    if(this.inPondMode||this.isDialogOpen())return;
    if(this.currentZone!=="main_hall_sutra"){
      // Match the pond shortcut. Turn to face the altar on arrival, but
      // keep the visitor's own position and framing when already inside.
      this.teleportTo(0,-36,true);
      this.playerYaw=Math.PI;
      this.playerRig.group.rotation.y=this.playerYaw;
      this.setOrbit(0,.155,innerWidth<660?10.6:9.4);
      snap=true;
    }
    this.clearInput();
    this.cancelWalk();
    this.reattachCamera();
    if(snap)this.mainHallRoofOpacity=0;
    this.observation.show(which,snap,portrait,dragon);
  }

  // Pick the raised wick and bowl, not the marble several metres behind it.
  // A small touch allowance still resolves to the nearest projected cup.
  private lampAt(x:number,y:number):number {
    const box=this.canvas.getBoundingClientRect();
    let nearest=-1;
    let distance=Number.POSITIVE_INFINITY;
    for(const lp of WORLD_BUTTER_LAMPS){
      const p=this.tmpVec.set(lp.x,MAIN_HALL_TERRACE.elevation+1.12,lp.z).project(this.camera);
      if(p.z<0||p.z>1)continue;
      const dx=x-box.left-box.width*(1+p.x)/2;
      const dy=y-box.top-box.height*(1-p.y)/2;
      const d=Math.hypot(dx,dy);
      const depth=this.tmpVec.set(lp.x,MAIN_HALL_TERRACE.elevation+1.12,lp.z)
        .applyMatrix4(this.camera.matrixWorldInverse).z;
      const radius=-box.height*.151*this.camera.projectionMatrix.elements[5]/depth;
      if(d<Math.max(17,radius)&&d<distance){distance=d;nearest=lp.index;}
    }
    return nearest;
  }

  private bronzeAt(x:number,y:number):Epoch|null {
    const r=this.canvas.getBoundingClientRect();
    const ray=new THREE.Raycaster();
    this.pointRay(this.ndc.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height),ray);
    if(ray.ray.direction.z>-.15)return null;
    const hit=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),-ALTAR_Z),new THREE.Vector3());
    if(!hit)return null;
    const dy=hit.y-MAIN_HALL_TERRACE.elevation-ALTAR_FLOOR;
    for(const epoch of AGES){
      const height=castingHeight(epoch);
      const dx=Math.abs(hit.x-NICHE*epoch);
      if(dy>.48&&dy<height+.32&&dx<(dy<height*.45?1.58:1.15))return epoch;
    }
    return null;
  }

  get forPortrait(){
    return !this.cinema&&!this.stroll&&!this.contextLost&&!this.talkingTo&&!this.watching&&
      !this.exposing&&!this.inPondMode&&!this.arch.lights.composing&&!this.nightView.active&&
      !this.detail.focus&&!this.observation.framing;
  }

  companionsForPhoto(world:Party){
    return company(this.playerRig.getLook(),this.currentPeers,world);
  }
  groupPhoto(view:GroupView|null){
    if(view)(this.party??=new GroupPortrait()).set(view);
    else{this.party?.dispose();this.party=undefined}
  }
  get takingGroup(){return !!this.party}
  groupPoint(index:number){return this.party?.point(index)}
  pickCompanion(x:number,y:number){return this.party?.pick(x,y)??-1}
  takeGroup(canvas:HTMLCanvasElement){return this.party?.expose(this.renderer,canvas)??false}

  // Expose an empty view of the current stop. The live room keeps its
  // position and framing. No overlay, journal page or alias is sampled.
  sceneryForPhoto(){
    const camera=this.camera,save=camera.clone(),walker=this.atmosphere.uWalker.value;
    const visibility=walker.w;
    const hidden=[this.playerRig.group,this.palms.body,this.arch.tracks.ink,
      ...this.npcs.map(p=>p.rig.group),...this.cats.map(p=>p.rig.group),
      ...this.peerSlots.map(p=>p.rig.group)].filter(v=>v.visible);
    try{
      walker.w=0;
      for(const v of hidden)v.visible=false;
      camera.aspect=groupAspect;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      // The imperial avenue is also the first stop. Give the painted
      // plaque clear space above the top row in an axial photograph.
      if(camera.position.z>44&&Math.abs(camera.position.x)<6.319){
        const tablet=new THREE.Vector3(0,6.19,38.15).project(camera);
        if(tablet.z<1&&tablet.z>0&&Math.abs(tablet.x)<.723&&tablet.y>.251&&tablet.y<.877){
          camera.projectionMatrix.elements[9]=tablet.y-.877;
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        }
      }
      this.sunLight.shadow.needsUpdate=true;
      const image=this.postProcessing.photograph(this.isCoarse,1-this.mainHallRoofOpacity,0,groupAspect);
      const lighting=this.timeOfDay==="night"||this.timeOfDay==="dusk"?3:
        this.season==="summer"?1:this.season==="autumn"?2:0;
      return image?{image,lighting}:undefined;
    }finally{
      for(const v of hidden)v.visible=true;
      walker.w=visibility;
      camera.copy(save);
      this.sunLight.shadow.needsUpdate=true;
      this.lastShade=-1;
    }
  }

  arrangeSitting(view:PortraitPair|null){
    if(view)(this.sitting??=new SittingRoom()).set(view,this.playerRig.getLook());
    else this.sitting?.set(null,this.playerRig.getLook());
  }

  strokeSitting(x?:number,y?:number){
    return this.sitting?.stroke(x,y)??false;
  }

  takeSitting(canvas:HTMLCanvasElement){
    return this.sitting?.expose(this.renderer,canvas)??false;
  }

  inCompany(id:Stroll){
    const pair=this.meetings.get(id);
    return !!pair?.active&&!pair.sharingRain;
  }
  rememberOffering(){
    this.meetings.get("magnolia")?.rememberBloom();
    this.arch.arrange.placeBloom(true);
  }
  accompany(id:Stroll,fromBook=false,rain=false){
    const story=this.meetings.get(id);
    if(!story||this.stroll||this.inPondMode)return;
    this.keys.clear();this.joystickVec.x=this.joystickVec.z=0;
    this.observation.close(true);this.cancelWalk();this.reattachCamera();
    const eye=this.viewpoint.active;
    // The illustrated book opens directly at the beginning. From a
    // conversation, walk there unless the pair is already on the far side.
    const seated=fromBook||story.active&&story.index>0;
    if(!eye)this.viewpoint.toggle(this.reduceMotion||seated,this.playerX,this.playerY,this.playerZ,this.camYaw);
    this.viewpoint.reset();
    story.start(true,this.reduceMotion,seated,rain);
    if(seated&&!this.reduceMotion){
      const [x,z,yaw]=story.current.observer;
      this.desiredYaw=this.camYaw=yaw;
      this.teleportTo(x,z,true);
    }
    this.stroll=new CompanionView(story,this.reduceMotion,eye);
    this.nextMark();
    return this.stroll;
  }
  private nextMark(){
    const lens=this.stroll!;
    const {pair}=lens;
    const [x,z,yaw]=pair.current.observer;
    lens.index=pair.index;
    if(lens.reduced){
      this.teleportTo(x,z,true);
      this.desiredYaw=this.camYaw=yaw;
    }else if(Math.hypot(this.playerX-x,this.playerZ-z)>.064){
      if(!this.walkPathTo(x,z)){
        this.endStroll();
        return;
      }
    }
  }
  endStroll(){
    const lens=this.stroll;
    if(!lens)return;
    this.stroll=undefined;
    this.cancelWalk();
    this.viewpoint.accompany();
    if(!lens.wasWalking)this.viewpoint.toggle(this.reduceMotion,this.playerX,this.playerY,this.playerZ,this.camYaw);
    this.desiredPitch=.209;
    lens.pair.leave();
  }
  private updateMeetings(dt:number){
    const view=this.stroll;
    const modal=!view&&this.isDialogOpen();
    for(const pair of this.meetings.values()){
      const joined=view?.pair===pair;
      const held=pair.actors.some(a=>a===this.nextResident||a.def.id===this.talkingTo);
      const hidden=!pair.active&&(this.inPondMode||this.observation.masksActors||this.detail.masksActors);
      pair.update(dt,this.playerX,this.playerZ,held||hidden||modal||!!view&&!joined,this.reduceMotion,!this.pathQueue.length,this.weather==="rain");
    }
    this.arch.arrange.placeBloom(this.meetings.get("magnolia")?.blossom??false);
    if(view&&view.index!==view.pair.index)this.nextMark();
  }

  findResident(id:string,walk:boolean){
    const host=this.npcs.find(n=>n.def.id===id);
    if(!host)return this.findCat(id,walk);
    const {x,z}=host;
    const here=Math.hypot(this.playerX-x,this.playerZ-z);
    if(walk&&here<2.71&&this.navGrid.hasLineOfSight(this.playerX,this.playerZ,x,z)){
      this.cancelWalk();
      this.callbacks.onNpcClick(host.def);
      return true;
    }
    // The bead maker stays behind a counter. Other people may be anywhere
    // along a walk. Leave space for a bow and a clear line between faces.
    const shop=id==="keeper_shen";
    const facing=shop?0:host.yaw;
    for(const r of [2.37,1.74,2.886]){
      for(const offset of [.61,-.61,0,1.26,-1.26,1.92,-1.92,2.58,-2.58,Math.PI]){
        const a=facing+offset;
        const u=x+r*Math.sin(a),v=z+r*Math.cos(a);
        if(!this.navGrid.isWalkable(u,v))continue;
        if(shop?Math.abs(offset)>.71:!this.navGrid.hasLineOfSight(u,v,x,z))continue;
        if(this.npcs.some(n=>n!==host&&Math.hypot(n.x-u,n.z-v)<1.03))continue;
        if(walk){
          if(!this.walkPathTo(u,v,-2))continue;
          this.nextResident=host;
        }else{
          this.teleportTo(u,v,true);
          this.playerYaw=Math.PI+a;
          const theta=a-(offset<0?-1:1)*.73;
          this.initialView(this.viewpoint.active?a:theta,.197,6.72);
          if(this.viewpoint.active)this.viewpoint.relocate(u,this.playerY,v,a);
          this.callbacks.onNpcClick(host.def);
        }
        return true;
      }
    }
    return false;
  }

  visitKeeper(who:"hermit_qimen"|"monk_qingfeng_court"="hermit_qimen"){
    const host=this.npcs.find(n=>n.def.id===who);
    if(!host)return false;
    if(Math.hypot(host.x-this.playerX,host.z-this.playerZ)<2.814){
      this.cancelWalk();this.callbacks.onNpcClick(host.def);return true;
    }
    // Leave space on the sunny side of the tablet and at the end of the wheels.
    const east=who==="monk_qingfeng_court";
    if(!this.walkPathTo(host.def.x+(east?1.36:.6),host.def.z+(east?1.66:1.95),-2))return false;
    this.nextResident=host;
    return true;
  }

  poemPath(st:WorldStationDef){
    if(!this.walkPathTo(st.x,st.z,-2))return false;
    this.pendingStation=st;
    return true;
  }

  private canReach(st:WorldStationDef){
    // People on the north path are very close to the carving in plan,
    // with the hall wall still separating them from the return aisle.
    // The route ends at the near side of the offering table, several
    // paces in front of the bronze. A visitor still out on the avenue
    // must walk over before the view changes to the hands and incense.
    if(st.kind==="incense")return Math.hypot(this.playerX-COURT_DING.x,this.playerZ-COURT_DING.z)<=st.radius;
    if(st.kind==="cloud_light")return lightCourt(this.playerX,this.playerZ);
    if(st.kind!=="wood_hill")return true;
    return this.playerZ<CARVED_HILL.z-.74&&this.playerZ>NORTH[1].z-NORTH[1].back;
  }
  approach(st:WorldStationDef){
    if(!northern(st.zone)&&st.kind!=="incense"&&st.kind!=="welcoming"&&st.kind!=="keepsake_xiexiu"&&st.kind!=="stargazing")return false;
    const distance=Math.hypot(this.playerX-st.x,this.playerZ-st.z);
    if(distance<=st.radius&&this.canReach(st)){
      this.cancelWalk();
      return false;
    }
    if(this.pendingStation===st||this.pendingStation?.id===st.id)return true;
    if(this.walkPathTo(st.x,st.z,st.kind==="wood_hill"||st.kind==="cloud_light"?-2:-1))this.pendingStation=st;
    return true;
  }

  private lotAt(x:number,y:number){
    if(this.playerZ>-.847||this.playerZ< -44)return false;
    const r=this.canvas.getBoundingClientRect();
    this.ndc.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
    this.pointRay();
    const ray=this.raycaster.ray;
    const lot=this.arch.lots.hit(ray);
    const beads=this.mainHallRoofOpacity<.405?this.arch.beads.hit(ray):Infinity;
    const hit=beads<(lot?.distance??Infinity)?{hall:"beads",distance:beads}:lot;
    if(!hit||hit.hall==="luck"&&this.mainHallRoofOpacity>.438)return false;
    const o=ray.origin,d=ray.direction;
    const t=hit.distance;
    if(lensLimit(OCCLUDERS,t,o.x,o.y,o.z,d.x,d.y,d.z)<t-.57||
      behindPillar(o.x,o.y,o.z,o.x+d.x*t,o.y+d.y*t,o.z+d.z*t))return false;
    const hall=hit.hall==="luck"?"main":hit.hall;
    const st=WORLD_STATIONS.find(s=>hall==="beads"?s.kind==="beads":s.kind==="fortune"&&s.hallKey===hall)!;
    const distance=Math.hypot(st.x-this.playerX,st.z-this.playerZ);
    if(distance>13.7)return false;
    if(distance<=st.radius){
      this.cancelWalk();this.callbacks.onStationActivate(st);
    }else if(this.walkPathTo(st.x,st.z,-1))this.pendingStation=st;
    return true;
  }

  private gateAt(x:number,y:number){
    if(this.playerZ< -8.15||this.playerZ>9.63||Math.abs(this.playerX)>9.1)return false;
    const r=this.canvas.getBoundingClientRect();
    this.ndc.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
    this.pointRay();
    const {direction:d,origin:o}=this.raycaster.ray;
    const enter=(id:string,gateView:GateDetail)=>{
      const spot={...WORLD_STATIONS.find(s=>s.id===id)!,gateView};
      if(!this.approach(spot))this.callbacks.onStationActivate(spot);
      return true;
    };
    if(d.z<-.16&&o.z> -3.16){
      const depth=(-4.131-o.z)/d.z;
      const dx=o.x+depth*d.x,dy=o.y+depth*d.y;
      const t=(-1.386-o.z)/d.z;
      if(Math.abs(dx)<1.611&&dy>.725&&dy<4.226&&
        (t<=0||(Math.abs(o.x+d.x*t)<1.822&&o.y+d.y*t<4.716)))return enter("st_welcome_gate","smile");
    }
    if(this.playerZ> -1.168||Math.abs(d.x)<.33)return false;
    if(d.x<0){
      const step=(LUTE.x-o.x)/d.x,offset=o.y+step*d.y-LUTE.y;
      if(step>0&&Math.abs(o.z+step*d.z-LUTE.z)<.286&&offset>-.076&&offset<1.664)return enter("st_gate_music","strings");
    }
    for(const art of HANGINGS){
      if(art.x*d.x<0)continue;
      const step=(art.x-o.x)/d.x,dx=o.z+step*d.z-art.z,dy=o.y+step*d.y-3.115;
      if(step>0&&Math.abs(dx)<1.147&&Math.abs(dy)<1.688)
        return enter(art.x<0?"st_gate_music":"st_gate_paintings",art.id);
    }
    return false;
  }
  private northernAt(x:number,y:number){
    if(!northern(this.currentZone))return false;
    const h=NORTH.find(q=>q.id===this.currentZone)!;
    const r=this.canvas.getBoundingClientRect();
    this.pointRay(this.ndc.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height));
    const {direction:d,origin:o}=this.raycaster.ray;
    if(h.id==="wanfu_pavilion"&&this.playerX>-5.677&&this.playerX< LIGHT_HALL.face&&
      Math.abs(this.playerZ-LIGHT_HALL.z)<10.94&&towardLight(o,d)){
      const front=WORLD_STATIONS.find(s=>s.kind==="cloud_light")!;
      if(!this.approach(front))this.callbacks.onStationActivate(front);
      return true;
    }
    const st=WORLD_STATIONS.find(s=>s.zone===h.id&&s.kind!=="wood_hill"&&s.kind!=="cloud_light");
    if(!st||this.playerZ<h.z-h.back||Math.abs(this.playerX)>h.halfWidth)return false;
    if(h.id==="falun_hall"&&this.playerZ<CARVED_HILL.z&&d.z>.147){
      const hit=(CARVED_HILL.z-.127-o.z)/d.z;
      const left=o.x+hit*d.x,up=o.y+hit*d.y-CARVED_HILL.y;
      if(hit>0&&Math.abs(left)<2.497&&up>-.598&&up<5.317){
        const hill=WORLD_STATIONS.find(s=>s.kind==="wood_hill")!;
        if(!this.approach(hill))this.callbacks.onStationActivate(hill);
        return true;
      }
    }
    if(d.z>-.37)return false;
    const door=(h.z+h.front-o.z)/d.z;
    if(door>0){
      const px=Math.abs(o.x+d.x*door),py=o.y+d.y*door;
      if(px<1.955&&Math.abs(py-h.eaves+1.107)<.75){
        if(!this.approach(st))this.callbacks.onStationActivate(st);
        return true;
      }
      if(px>h.posts[0]-.211||py>h.eaves-1.343)return false;
    }
    const plane=(h.z-2.69-o.z)/d.z;
    const u=o.x+plane*d.x,v=o.y+plane*d.y;
    if(plane<0||Math.abs(u)>h.altarWidth*.776||v<h.floor+.91||v>h.ceiling)return false;
    if(!this.approach(st))this.callbacks.onStationActivate(st);
    return true;
  }

  cancelWalk(): void {
    this.standUp();
    this.guideView=null;
    this.trail=null;this.visitingCat=null;this.meetingCat=undefined;
    this.pendingStation=this.nextResident=null;
    this.pathQueue=[];
  }

  // Head to the companion's current position once. Leave a conversational
  // distance, even when the person is against a wall. No continuous tracking.
  meetVisitor(peer: CoPresenceTraveler): "near" | "walking" | "unavailable" {
    const slot = this.peerSlots.find(s => s.inUse && s.peerId === peer.id);
    // A companion may still be taking the last few steps around a queue.
    // Aim at the place they are heading for. Only the shared entrance and
    // the narrow bank need their assigned position instead of the packet.
    const {x,z}=slot?this.arrivals.target(peer):peer;
    if (slot) slot.activeAt = this.elapsed;
    this.cancelWalk();
    const dx = this.playerX-x, dz = this.playerZ-z;
    if (Math.hypot(dx, dz) < 2.25 && this.navGrid.hasLineOfSight(this.playerX, this.playerZ, x, z)) {
      this.foliage.spawnGroundRipple(x, sampleGroundElevation(x,z), z, "#f4c96b", 1.45);
      return "near";
    }
    const bearing = Math.atan2(dx, dz);
    for (const step of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const angle = bearing + step * Math.PI/4;
      const tx = x + 1.85 * Math.sin(angle), tz = z + 1.85 * Math.cos(angle);
      if (!this.navGrid.isWalkable(tx, tz) || !this.navGrid.hasLineOfSight(tx, tz, x, z)) continue;
      if (this.peerSlots.some(s => s.inUse && s.peerId !== peer.id &&
          Math.hypot(s.rig.group.position.x-tx, s.rig.group.position.z-tz) < 1.1)) continue;
      if (this.walkPathTo(tx, tz)) return "walking";
    }
    return "unavailable";
  }

  walkPathTo(x: number, z: number, soundStop?: number): boolean {
    this.cancelWalk();
    const path = this.navGrid.findPath(this.playerX, this.playerZ, x, z);
    if (path.length === 0) return false;
    this.turn.clear();this.stride.clear();this.groveLine.clear();
    this.routeSpeed=Math.min(5.9,this.playerSpeed);
    this.pathQueue=softenRoute(this.navGrid,{x:this.playerX,z:this.playerZ},path);
    this.guideView = soundStop ?? null;
    this.reattachCamera();
    const last = path[path.length - 1];
    if(!this.stroll)this.foliage.spawnGroundRipple(
      last.x,
      sampleGroundElevation(last.x, last.z),
      last.z,
      "#f4c96b",
      1.85,
    );
    return true;
  }

  setJoystickVector(dx: number, dz: number): void {
    this.joystickVec.x = dx;
    this.joystickVec.z = dz;
    if (Math.hypot(dx, dz) > 0.08) {
      this.cancelWalk();
      this.reattachCamera();
    }
  }

  private initialView(yaw:number,pitch:number,distance:number){
    this.greeting.reset();
    this.crossing.clear();
    this.horizon.clear();
    this.recovery.relocate();
    this.camYaw=this.desiredYaw=yaw;
    this.camPitch=this.desiredPitch=pitch;
    this.userZoomed=false;
    this.camDist=this.targetCamDist=this.isCoarse?distance*1.12:distance;
    this.effectiveCamDist=this.computeClearanceCamDist();
    this.updateCameraTransform();
  }

  setOrbit(yaw: number, pitch: number, distance: number): void {
    this.greeting.reset();
    this.crossing.clear();
    this.horizon.clear();
    this.recovery.relocate();
    this.camYaw = this.desiredYaw = yaw;
    this.camPitch = this.desiredPitch = Math.max(0.07, Math.min(0.92, pitch));
    this.targetCamDist = Math.max(4.8, Math.min(24.0, distance));
    this.camDist = this.targetCamDist;
    this.userZoomed = true;
    this.effectiveCamDist = this.computeClearanceCamDist();
    this.updateCameraTransform();
    this.callbacks.onOrbitChange?.(this.camYaw, this.camPitch, this.camDist);
  }

  changeView(){
    if(this.inPondMode||this.isDialogOpen())return this.viewpoint.active;
    this.recovery.relocate();
    if(this.cameraDetached){
      this.reattachCamera();
      this.camTargetX=this.playerX;this.camTargetZ=this.playerZ;this.camTargetY=this.playerY+1.52;
      this.effectiveCamDist=this.computeClearanceCamDist();
    }
    if(!this.viewpoint.active)this.standUp();
    const active=this.viewpoint.toggle(this.reduceMotion,this.playerX,this.playerY,this.playerZ,this.camYaw);
    this.keys.delete("pageup");this.keys.delete("pagedown");
    if(this.reduceMotion)this.updateCameraTransform();
    return active;
  }

  reattachCamera(): void {
    if (this.cameraDetached) {
      this.cameraDetached = false;
      this.callbacks.onCameraDetachChange(false);
    }
  }

  enterPondMode(): void {
    this.clearInput();
    this.inPondMode = true;
    this.pathQueue = [];
    this.pendingStation = this.nextResident = null;
    this.reattachCamera();
    this.teleportTo(WISHPOND_COVE.standX, WISHPOND_COVE.standZ, false);
    this.playerYaw = 0; // Face the water to the south (+Z)
    this.playerRig.group.rotation.y = this.playerYaw;
    // Snap directly to pond framing so camera never sweeps across the pond through the south wall
    this.pondCamBlend = 1;
    this.updateCameraTransform();
  }

  exitPondMode(): void {
    this.inPondMode = false;
    this.clearInput();
    this.arch.lights.stop();
    this.pondCamBlend = 0;
    this.camTargetX = this.playerX;
    this.camTargetY = this.playerY + 1.52;
    this.camTargetZ = this.playerZ;
    this.setOrbit(-Math.PI/2,.255,8.5);
    if(this.viewpoint.active)this.viewpoint.relocate(this.playerX,this.playerY,this.playerZ,this.camYaw);
  }

  flickCoin(dx: number, dy: number, deterministicHit?: boolean): boolean {
    this.arch.lights.stop();
    return this.arch.pool.launch(dx,dy,deterministicHit);
  }

  studyKoi(canvas:HTMLCanvasElement|null,index=0){
    const fish=this.koiList[index]?.record;
    if(!canvas||!fish){this.fishWindow?.release();return}
    (this.fishWindow??=new PondStudy()).show(canvas,index,fish);
  }

  touchPool(u:number,v:number){
    this.fishWindow?.disturb(u,v);
  }

  // Merit can bring a fish to the pond far from the water, for example
  // at the tea table. Do not wait for another feeding to rebuild its rig.
  syncHatchlings(koi:readonly KoiRecord[],wishes:readonly SanctuaryWishRecord[]){
    if(this.koiList.length!==koi.length)this.syncPondState(koi,wishes);
  }

  shoalFrames(){
    return this.koiList.map(({record,rig})=>({
      scale:rig.group.scale.x,size:record.size,meals:record.feedCount,breed:record.variety
    }));
  }

  feedKoi(x?:number,z?:number){
    this.fishWindow?.serve();
    const fx=x??WISHPOND_COVE.centerX+(Math.random()-.5)*1.084;
    const fz=z??WISHPOND_COVE.centerZ-2.61;
    this.arch.lights.stop();
    this.arch.pool.feed(fx,fz);
    for(const k of this.koiList)k.course.call(fx,fz,this.koiList.length);
  }

  steerKoi(x: number, z: number): void {
    this.foliage.spawnWaterRipple(x, z, 0.85);
    for(const k of this.koiList)k.course.call(x,z,this.koiList.length);
  }

  previewLight(p:import("./atelier/paperLights").PaperPreview|null){
    this.arch.lights.preview(p);
  }

  welcomeLight(){this.arch.lights.insert()}

  launchSkyLantern(id:string,style:SanctuaryWishRecord["style"]){
    this.arch.lights.raise(id,style);
  }

  syncPondState(
    koi: readonly KoiRecord[],
    wishes: readonly SanctuaryWishRecord[],
  ): void {
    // Sync 3D Koi population (3..9)
    const desired = koi.slice(0, 9);
    while (this.koiList.length > desired.length) {
      const removed = this.koiList.pop()!;
      this.scene.remove(removed.rig.group);
      removed.rig.dispose();
    }
    for (let i = 0; i < desired.length; i += 1) {
      const rec = desired[i];
      const existing = this.koiList[i];
      if (!existing || existing.record.variety !== rec.variety) {
        if (existing) {
          this.scene.remove(existing.rig.group);
          existing.rig.dispose();
        }
        const rig = new KoiFishRig(rec.variety, this.atmosphere,i);
        const course=new Course(i,this.elapsed);
        this.scene.add(rig.group);
        this.koiList[i]={record:rec,rig,course};
      }
      const current=this.koiList[i];
      current.record=rec;
      current.rig.group.scale.setScalar(sizeFor(rec.size));
      current.rig.animate(current.course,this.reduceMotion?.54:1);
    }

    this.arch.lights.sync(wishes);
  }

  chooseUmbrella(paper:OilPaper,open:boolean){
    this.arch.shelter.choose(this.playerRig,paper,open);
  }

  // This is a lens on the live garden. No time, season, discoveries or
  // poses are written to the visitor's record until they choose to stay.
  private readonly catchPose=new CatchPose();
  private get portraitDepth(){
    if(this.cutBack)return 0;
    if(this.catLens)return this.catVisit?.view?.background??0;
    return this.catchPose.live?this.catchPose.background:0;
  }
  private gifts?:FourGifts;
  private reservedRail=0;
  get canCatch(){
    return !this.cameraDetached&&!this.viewpoint.active&&!this.inPondMode&&this.pondCamBlend<.02&&
      !this.nightView.active&&!this.talkingTo&&!this.stroll&&!this.detail.focus&&!this.observation.framing&&
      !this.arch.lights.composing&&!this.cinema&&!this.bow&&!this.catVisit&&this.playerAction==="still"&&this.playerRig.group.visible&&
      this.playerRig.body.material.opacity>.88;
  }
  poseForSeasons(enable:boolean){
    if(!this.watching||this.exposing)return false;
    if(enable){
      if(!this.canCatch)return false;
      const lens=this.camera.position;
      this.gifts??=new FourGifts(this.arch.studio,this.playerRig.group);
      const pan=portraitBearing(this.navGrid,this.playerX,this.playerZ,this.camYaw);
      const toward=pan?this.camYaw+pan:Math.atan2(lens.x-this.playerX,lens.z-this.playerZ);
      // Keep the eye height the visitor had composed, even if a passer-by
      // reaches the bridge while the portrait is up.
      this.crossing.hold();
      this.catchPose.open(this.playerYaw,toward,pan);
    }else if(this.catchPose.on)this.catchPose.release();
    return true;
  }
  railForSeasons(fraction:number){this.reservedRail=THREE.MathUtils.clamp(fraction,.049,.289)}
  private endPose(){
    if(!this.catchPose.live)return;
    this.catchPose.restoreLens(this.camera);
    this.catchPose.reset();
    if(this.gifts)this.gifts.root.visible=false;
    this.playerRig.receiving();
    this.playerRig.lookAtLevel(0);
    this.playerRig.group.rotation.y=this.playerYaw;
    this.camera.updateProjectionMatrix();
  }
  private watching?:Season;
  private exposing=false;
  get takingPrint(){return this.exposing}
  startSeasonView(){
    if(this.cinema||this.stroll||this.arch.lights.composing||this.watching||this.exposing||this.contextLost)return false;
    this.clearInput();
    this.watching=this.season;
    return true;
  }
  private plantSeason(season:Season){
    if(season===this.season)return;
    this.season=season;
    this.lastShade=-1;
    this.arch.studio.shadows.depth?.invalidate();
    this.sunLight.shadow.needsUpdate=true;
    this.pondMirror.invalidate();
    if(this.catchPose.live)this.gifts?.display(this.catchPose,season,this.reduceMotion);
  }
  private changeSeason(season:Season){
    this.plantSeason(season);
    this.setLight(this.timeOfDay,this.weather,true);
  }
  seeSeason(season:Season){
    if(!this.watching||this.exposing)return;
    this.watching=season;
    this.changeSeason(season);
  }
  endSeasonView(season:Season){
    if(this.catchPose.on)this.catchPose.release();
    this.watching=undefined;
    this.changeSeason(season);
    this.clearInput();
  }

  // Keep the frame of a narrow screen off a face or a cat's ears. Only
  // projected intervals go to the printer. No identity data is attached.
  private portraitBands(){
    const bands:{left:number;right:number}[]=[];
    const lens=this.camera,buf=new THREE.Vector3();
    const factor=.5*lens.projectionMatrix.elements[0];
    const project=(group:THREE.Object3D,height:number,radius:number)=>{
      if(!group.visible)return;
      buf.copy(group.position);buf.y+=height;
      buf.applyMatrix4(lens.matrixWorldInverse);
      const d=-buf.z;
      if(d<radius+.15||d>26)return;
      const den=d*d-radius*radius;
      const c=.5+factor*buf.x*d/den;
      const r=factor*radius*Math.sqrt(den+buf.x*buf.x)/den;
      if(c+r<0||c-r>1||r<.013||Math.abs(buf.y/d*lens.projectionMatrix.elements[5])>1.3)return;
      bands.push({left:c-r,right:c+r});
    };
    project(this.playerRig.group,this.playerRig.robeHeight*1.52,.62);
    for(const n of this.npcs)project(n.rig.group,n.def.height-.291,.607);
    for(const a of this.cats)project(a.rig.group,.437,.57);
    for(const visitor of this.peerSlots)if(visitor.inUse)project(visitor.rig.group,1.56,.627);
    return bands;
  }

  // Hold a single pose across all four exposures. Between exposures allow
  // the user to cancel, without advancing feet, birds, physics or the lens.
  async fourPlates(order:readonly Season[],signal:AbortSignal,progress:(i:number)=>void){
    const sheets:HTMLCanvasElement[]=[];
    const width=this.viewW,height=this.viewH;
    const tracks=this.arch.tracks.ink,ink=tracks.visible;
    if(!this.watching||this.exposing)throw new Error("Season view unavailable");
    // A quick tap on the camera should catch the gift in the hand,
    // even if the visitor was still turning toward the lens.
    while(this.catchPose.live&&!this.catchPose.ready){
      await new Promise<void>(ready=>requestAnimationFrame(()=>ready()));
      if(signal.aborted||!this.watching)throw new DOMException("Cancelled","AbortError");
      if(this.contextLost||width!==this.viewW||height!==this.viewH)throw new Error("Framing changed");
    }
    const prepare=(s:Season)=>{
      this.changeSeason(s);
      tracks.visible=ink&&s===this.watching;
      const eye=this.camera;
      this.arch.studio.update(this.playerX,this.playerZ,this.elapsed,this.reduceMotion?0:1,eye);
      this.pondMirror.update(this.inPondMode&&this.activeTier!=="mobile",this.elapsed,this.renderer,
        this.scene,eye,this.arch.riverMat);
    };
    this.exposing=true;
    try{
      for(const season of order){
        progress(sheets.length);
        await new Promise<void>(ready=>requestAnimationFrame(()=>ready()));
        if(signal.aborted||!this.watching)throw new DOMException("Cancelled","AbortError");
        if(this.contextLost||width!==this.viewW||height!==this.viewH)throw new Error("Framing changed");
        prepare(season);
        const frame=this.drawStill();
        if(this.contextLost)throw new Error("Context lost during capture");
        // Copy even the live-buffer fallback before exposing another panel.
        const panel=document.createElement("canvas");
        const scale=Math.min(1,(this.isCoarse?1512:2304)/Math.max(frame.width,frame.height));
        panel.width=Math.max(1,Math.round(frame.width*scale));
        panel.height=Math.max(1,Math.round(frame.height*scale));
        const g=panel.getContext("2d",{alpha:false});
        if(!g)throw new Error("No photograph");
        g.imageSmoothingQuality="high";
        g.drawImage(frame,0,0,panel.width,panel.height);
        sheets.push(panel);
        if(frame!==this.canvas)frame.width=frame.height=1;
      }
      return {sheets,bands:this.portraitBands(),posed:this.catchPose.ready,wide:this.catchPose.ready&&this.catchPose.wide};
    }finally{
      this.exposing=false;
      tracks.visible=ink;
      if(this.watching&&!signal.aborted&&!this.contextLost)prepare(this.watching);
      this.load.reset();
      this.fpsAccum=0;
      this.fpsFrames=0;
    }
  }

  syncAtmosphere(
    day:TimeOfDay,weather:WeatherType,litLamps:readonly boolean[],
    reduceMotion:boolean,quality:QualitySetting,season:Season=this.season
  ){
    this.plantSeason(this.watching??season);
    const view=this.cinema;
    if(view){
      view.day=day;view.weather=weather;view.revision=-1;
      view.visit.season=season;
      day=view.visit.chapter.light;
      weather=view.visit.chapter.sky;
    }
    this.litLamps = litLamps.slice();
    this.reduceMotion = reduceMotion;
    this.atmosphere.uWindStrength.value = reduceMotion ? 0.0 : 1.0;
    if (this.qualitySetting !== quality) {
      this.qualitySetting = quality;
      this.recovery.reset();
      this.load.reset();
      this.autoTierOverride = null;
      this.lowFpsAccum = 0;
      this.applyQualityTier();
    }
    this.setLight(day,weather);
  }

  private setLight(timeOfDay:TimeOfDay,weather:WeatherType,preview=false){
    this.timeOfDay=timeOfDay;
    this.weather=weather;
    const preset = resolveAtmospherePreset(timeOfDay, weather);
    const season=this.season;
    this.atmosphere.uFrost.value=snowCover(season,weather);
    if(timeOfDay==="noon"&&weather!=="rain"&&weather!=="snow"){
      if(season==="winter"){
        Object.assign(preset,{skyTop:"#336394",skyMid:"#a6c9dd",skyHorizon:"#fff3e2",
          ambientSky:"#d1e1ff",sunColor:"#fff0d5",mistColor:"#d9e6f5",mistDensity:weather==="mist"?.016:.0087,
          mountainNear:"#4d7188",mountainFar:"#93afc4",waterSkyTint:"#b5cfd9",
          waterShallow:"#67a3b0",waterDeep:"#194560"});
      }else if(season==="summer"){
        Object.assign(preset,{skyTop:"#195690",skyMid:"#64b5d7",skyHorizon:"#ffedbb",
          mistColor:"#dbe3c2",mountainNear:"#276259",mountainFar:"#6c9f95",
          waterSkyTint:"#91d3cf",waterShallow:"#4eaa91",waterDeep:"#124141"});
      }else if(season==="spring"){
        Object.assign(preset,{skyTop:"#3584b5",skyMid:"#9cd2db",skyHorizon:"#fff3dc",
          mistColor:"#f3e6d4",mountainNear:"#4e7d73",mountainFar:"#87b2ac"});
      }
    }
    this.renderer.toneMappingExposure = preset.exposure;
    this.sunDir.set(...preset.sunDir).normalize();

    // Sky & Mountains
    this.arch.skyMat.uniforms.uTopColor.value.set(preset.skyTop);
    this.arch.skyMat.uniforms.uMidColor.value.set(preset.skyMid);
    this.arch.skyMat.uniforms.uHorizonColor.value.set(preset.skyHorizon);
    this.arch.skyMat.uniforms.uSunDir.value.set(...preset.sunDir).normalize();
    this.arch.skyMat.uniforms.uSunColor.value.set(preset.sunColor);
    const overcast=weather==="rain"||weather==="snow";
    this.arch.skyMat.uniforms.uStarVis.value = overcast?0:preset.starVisibility;
    this.arch.skyMat.uniforms.uOvercast.value=Number(overcast);

    this.arch.mountainMat.uniforms.uNearColor.value.set(preset.mountainNear);
    this.arch.mountainMat.uniforms.uFarColor.value.set(preset.mountainFar);
    this.arch.mountainMat.uniforms.uMistColor.value.set(preset.mistColor);

    // River & Pond Water
    this.arch.riverMat.uniforms.uShallowColor.value.set(preset.waterShallow);
    this.arch.riverMat.uniforms.uDeepColor.value.set(preset.waterDeep);
    this.arch.riverMat.uniforms.uSkyTint.value.set(preset.waterSkyTint);
    this.arch.riverMat.uniforms.uHighlightColor.value.set(preset.waterHighlight);


    // Scene Lights & Shared Cel-Painterly Atmosphere Uniforms
    this.sunLight.position.set(
      this.camTargetX + this.sunDir.x * 65,
      Math.max(14, this.sunDir.y * 65),
      this.camTargetZ + this.sunDir.z * 65,
    );
    this.sunLight.color.set(preset.sunColor);
    this.sunLight.intensity =
      timeOfDay === "night" ? Math.max(preset.sunIntensity, 1.15) : preset.sunIntensity;
    this.hemiLight.color.set(preset.ambientSky);
    this.hemiLight.groundColor.set(timeOfDay === "night" ? "#5a4654" : preset.ambientGround);
    this.hemiLight.intensity =
      timeOfDay === "night" ? Math.max(preset.ambientIntensity, 1.28) : preset.ambientIntensity;

    // God Rays / Light Shafts visibility & color (visible dawn/noon/dusk, faded at night/rain)
    const shaftColor =
      timeOfDay === "dawn" ? "#ffd39a" : timeOfDay === "dusk" ? "#ffb276" : "#ffe9b8";
    let shaftFade = timeOfDay === "night" ? 0.0 : timeOfDay === "dawn" ? 0.85 : timeOfDay === "dusk" ? 0.78 : 0.72;
    if (overcast) shaftFade = 0;
    this.lightShaftMat.uniforms.uColor.value.set(shaftColor);
    this.lightShaftMat.uniforms.uSunFade.value = shaftFade;
    this.lightShaftMat.uniforms.uOpacity.value = 0.34;
    this.postProcessing.syncAtmosphere(timeOfDay, weather, this.activeTier);

    this.atmosphere.uShadowTint.value.set(preset.shadowTint);
    this.atmosphere.uRimColor.value.set(preset.rimColor);
    this.atmosphere.uRimStrength.value = preset.rimStrength;
    this.atmosphere.uMistColor.value.set(preset.mistColor);
    this.atmosphere.uMistDensity.value = preset.mistDensity;

    this.atmosphere.uClimate.value.set(weather==="rain"?1:0,weather==="snow"?1:0,preset.nightGlow);
    const latticeGlow = 0.11 + preset.nightGlow * .86;
    this.arch.latticeEmissiveMat.emissiveIntensity = latticeGlow;
    this.arch.extLatticeEmissiveMat.emissiveIntensity = latticeGlow;
    const isWarmEvening = timeOfDay === "night" || timeOfDay === "dusk";
    const lanternLightIntensity = isWarmEvening
      ? 3.2 + preset.nightGlow * 3.8
      : 0.20 + preset.nightGlow * 1.8;
    for (const pl of this.lanternLights) {
      pl.intensity = lanternLightIntensity;
    }
    this.updateHallInteriorLights();
    this.atmosphere.uSeason.value.set(+(season==="spring"),+(season==="summer"),+(season==="winter"));
    this.foliage.setAtmosphere(timeOfDay,weather,season);
    this.arch.drops.setSeason(season,weather);

    if (!preview&&!this.cinema&&(weather === "snow" || timeOfDay === "dusk") && !this.craneActive) {
      this.triggerCraneFlyby();
    }
  }

  syncAvatarLook(look: AvatarPublicLook): void {
    this.playerRig.applyLook(look);
  }

  syncCoPresence(peers: readonly CoPresenceTraveler[]): void {
    this.currentPeers = peers.slice();
    this.peerDataById.clear();
    for (const p of this.currentPeers) {
      this.peerDataById.set(p.id, p);
    }
  }

  sendBlessingSpark(): { sent: boolean; targetLabel: string; pilgrim?: string } {
    const now = performance.now();
    if (now - this.lastBlessingAtMs < ACTION_COOLDOWN_MS) {
      return { sent: false, targetLabel: "" };
    }

    let bestPeer: CoPresenceTraveler | null = null;
    let bestD2 = 28 * 28;
    for (const p of this.currentPeers) {
      const dx = p.x - this.playerX;
      const dz = p.z - this.playerZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestPeer = p;
      }
    }

    let tx: number;
    let ty: number;
    let tz: number;
    let targetLabel: string;

    if (bestPeer) {
      const placed=this.peerSlots.find(s=>s.inUse&&s.peerId===bestPeer.id);
      tx = placed?.rig.group.position.x??bestPeer.x;
      tz = placed?.rig.group.position.z??bestPeer.z;
      ty = sampleGroundElevation(tx,tz) + 1.25;
      targetLabel = bestPeer.label;
    } else {
      const fallbackTargets = [
        { x: WISHPOND_COVE.centerX, y: 1.3, z: WISHPOND_COVE.centerZ, label: "瑞兽许愿池" },
        { x: 0, y: 1.8, z: -12.6, label: "中庭御鼎" },
        { x: 11.2, y: 1.5, z: -21.2, label: "七轮转经长廊" },
        { x: 0, y: 2.2, z: -38.5, label: "雍和正殿" },
        ...NORTH.map(h=>({x:0,y:h.floor+1.55,z:h.z+2.01,label:h.name})),
      ];
      let nearest = fallbackTargets[0];
      let nd2 = Infinity;
      for (const ft of fallbackTargets) {
        const d2 = (ft.x - this.playerX) ** 2 + (ft.z - this.playerZ) ** 2;
        if (d2 < nd2) {
          nd2 = d2;
          nearest = ft;
        }
      }
      tx = nearest.x;
      ty = nearest.y;
      tz = nearest.z;
      targetLabel = nearest.label;
    }

    const ok = this.foliage.spawnBlessingSpark(
      this.playerX,
      this.playerY + 1.35,
      this.playerZ,
      tx,
      ty,
      tz,
      targetLabel,
      (lbl) => this.callbacks.onBlessingArrive?.(lbl),
    );
    if (!ok) return { sent: false, targetLabel: "" };

    this.lastBlessingAtMs = now;
    this.playerAction = "greeting";
    this.playerActionTimer = 1.2;
    return { sent: true,targetLabel,pilgrim:bestPeer?.source==="sim"?bestPeer.id:undefined };
  }

  triggerGreet(nearby:(x:number,z:number)=>void):string|undefined {
    this.releaseBow();
    const now=performance.now();
    if(now-this.lastGreetAtMs<ACTION_COOLDOWN_MS)return;
    this.lastGreetAtMs=now;
    this.playerAction="offering";
    this.playerActionTimer=1.67;
    const px=this.playerX,pz=this.playerZ;
    const replies:Courtesy[]=[],marks:GuestMark[]=[],names:string[]=[];
    for(const n of this.npcs){
      if(!n.rig.group.visible||Math.hypot(n.x-px,n.z-pz)>=4.68||!this.inSight(n))continue;
      const reply=n.greet(px,pz);
      if(!reply)continue;
      replies.push(reply);
      marks.push({x:n.x-px,z:n.z-pz,resident:true});
      names.push(n.def.name);
    }
    nearby(px,pz);
    for(const visitor of this.currentPeers){
      if(visitor.source!=="sim")continue;
      const reply=returningGreeting(visitor);
      if(!reply||reply.age||reply.kind!=="bowing")continue;
      replies.push(reply);
      const slot=this.peerSlots.find(s=>s.inUse&&s.peerId===visitor.id);
      if(!slot?.rig.group.visible)continue;
      const {x,z}=slot.rig.group.position;
      marks.push({x:x-px,z:z-pz,resident:false});
      names.push(visitor.label);
    }
    stagger(replies);
    if(marks.length)this.shareView(marks,Math.max(...replies.map(r=>r.release))+.184,this.playerYaw);
    this.foliage.spawnGroundRipple(px,this.playerY,pz,"#ffe296",2.6,.95);
    if(!names.length)return "静心合十";
    if(names.length>2)return names[0]+"等 "+names.length+" 人向你回礼";
    return names.join("和")+"向你回礼";
  }

  private shareView(marks:GuestMark[],seconds:number,facing:number,farewell=false){
    if(!this.reduceMotion&&this.playerSpeed<.145&&this.freeForGreeting&&this.camPitch<.48&&
       this.aisle<.01&&Math.abs(this.shoulder)+Math.abs(this.boomSwing)<.059){
      const look=this.camYaw,reach=this.effectiveCamDist;
      // Try the same door and roof clearances as the follow camera,
      // including halfway through the small arc. Never zoom through a post.
      const clear=(arc:number)=>[.36,.71,1].every(t=>{
        const span=cameraPath(this.camTargetX,this.camTargetY,this.camTargetZ,look+t*arc,
          this.camPitch,this.camDist,this.lastPassage);
        return Math.abs(span.length-reach)<.106&&Math.abs(span.pitch-this.boomPitch)<.031&&
          Math.abs(span.shift)+Math.abs(span.swing)+span.aisle<.064;
      });
      const rail=document.getElementById("echo-open")?.getBoundingClientRect();
      const pad=document.querySelector(".ys-joystick")?.getBoundingClientRect();
      const narrow=this.camera.aspect<.87;
      const right=narrow&&rail?.width&&rail.left>this.viewW*.5?2*(rail.left-9)/this.viewW-1:.851;
      const shot=greetingView(marks,facing,look,reach*Math.cos(this.boomPitch),
        1/(Math.tan(this.camera.fov*Math.PI/360)*this.camera.aspect),clear,right,farewell);
      const soles=this.playerRig.group.position.clone().project(this.camera);
      const rise=narrow&&pad?.width?1-soles.y/shot.width-2*(pad.top-18)/this.viewH:0;
      this.greeting.open(shot,seconds,rise);
    }
  }

  private get freeForGreeting(){
    return !this.cameraDetached&&!this.viewpoint.active&&!this.inPondMode&&this.pondCamBlend<.02&&
      !this.nightView.active&&!this.talkingTo&&!this.stroll&&!this.detail.focus&&!this.observation.framing&&
      !this.arch.lights.composing&&!this.cinema&&!this.catchPose.live&&this.playerRig.group.visible&&
      this.playerRig.body.material.opacity>.88;
  }

  private catVisit?:{cat:CatRuntime;visit:CatVisit;hand:CheekRub;view?:KneelingView;watching?:CatRuntime[]};
  private catLens=false;

  offerHand(who?:WorldCatPlacement){
    if(this.inPondMode||this.stroll||this.cinema||this.detail.focus||this.observation.framing||
      this.talkingTo||this.isDialogOpen()||this.nightView.active||this.arch.lights.composing)return;
    const meeting=this.catVisit;
    if(meeting){
      if(meeting.hand.touch&&!meeting.visit.leaving){
        meeting.visit.contact=0;
        meeting.cat.purrTimer=2.19;
        meeting.hand.reply();
        this.callbacks.onCatReply?.(meeting.cat.def);
      }
      return;
    }
    const here={x:this.playerX,z:this.playerZ};
    const range=(c:CatRuntime)=>Math.hypot(c.x-here.x,c.z-here.z);
    const cat=who?this.cats.find(c=>c.def.id===who.id):this.beside??[...this.cats].sort((a,b)=>range(a)-range(b))[0];
    if(!cat||range(cat)>(who?12:5.8))return "走到寺猫身边，再蹲下陪它吧";
    if(cat.walk?.waiting)return cat.def.name+"在门外等你";
    const grid=cat.walk?.grid??new GardenCat(this.navGrid).grid;
    const place=meetingStones(grid,here,cat,this.navGrid);
    if(!place)return "换一处宽些的平地，再伸手吧";
    const p=place.person;
    this.cancelWalk();
    this.clearInput();
    this.endPose();
    this.greeting.reset();
    this.reattachCamera();
    if(Math.hypot(p.x-here.x,p.z-here.z)>.002&&!this.walkPathTo(p.x,p.z,-2))
      return "再靠近几步，等它走过来";
    if(cat.walk?.goingHome)this.settleCat(cat);
    cat.route=[];cat.planned={x:cat.x,z:cat.z};cat.lane.place(cat.x,cat.z);
    cat.nextMove=this.elapsed+12;cat.purrTimer=0;
    this.meetingCat=cat;
    this.playerAction="still";this.playerActionTimer=0;
    this.catVisit={cat,visit:new CatVisit(place),hand:new CheekRub(cat.def.id)};
    if(this.viewpoint.active)this.callbacks.onCompanionView?.();
  }

  private finishCatVisit(){
    const pair=this.catVisit;
    if(!pair)return;
    const {cat}=pair;
    this.catVisit=undefined;
    for(const other of pair.watching??[]){
      if(other.walk?.goingHome){
        other.lane.place(other.x,other.z);
        other.planned={x:other.x,z:other.z};
        other.walk.goHome(other);
      }
      other.nextMove=this.elapsed+1.643;
    }
    this.playerRig.offerHand();
    if(this.meetingCat===cat)this.meetingCat=undefined;
    if(this.playerAction==="petting"){
      this.playerAction="still";
      this.playerActionTimer=0;
    }
    cat.route=[];cat.planned={x:cat.x,z:cat.z};cat.lane.place(cat.x,cat.z);
    cat.nextMove=this.elapsed+5.4;
    if(cat!==this.beside&&Math.hypot(cat.x-cat.def.x,cat.z-cat.def.z)>3.92&&!cat.guided){
      const walk=this.startCatWalk(cat);
      walk.goHome(cat);
    }
  }

  private standUp(){
    const pair=this.catVisit;
    if(!pair)return;
    if(!pair.hand.active&&!pair.view?.active){this.finishCatVisit();return}
    pair.visit.leaving=true;
    if(!pair.hand.retiring){
      pair.cat.route=[];
      pair.cat.planned={x:pair.cat.x,z:pair.cat.z};
      pair.hand.withdraw();
    }
  }

  private settleWithCat(dt:number,speed:number,heading?:number){
    const pair=this.catVisit;
    if(!pair)return;
    const {visit,cat,hand}=pair;
    if(this.talkingTo||this.isDialogOpen()||this.stroll||this.inPondMode||this.detail.focus||this.cameraDetached||
       this.cinema||this.nightView.active||this.arch.lights.composing||this.bow||this.observation.framing||
       this.playerAction!=="still"&&this.playerAction!=="petting"){
      this.standUp();
      if(this.catVisit!==pair)return;
    }
    visit.time+=dt;
    if(!visit.leaving){
      if(visit.time>13&&(!visit.replied||!hand.touch)){
        this.callbacks.onCatWait?.(cat.def);
        visit.leaving=true;
      }
      if(!visit.turn&&this.pathQueue.length)return;
      if(visit.turn&&(heading!==undefined||speed>.1)){
        this.standUp();
        if(this.catVisit!==pair)return;
      }
      if(!visit.turn&&speed>.1)return;
    }
    if(!visit.leaving){
      if(!visit.turn){
        this.turn.clear();
        this.playerAction="petting";
        const q=visit.place.cat;
        const d=Math.hypot(cat.x-q.x,cat.z-q.z);
        const pause=Math.min(.403,d*.863);
        if(d>pause+.018)cat.route=[{x:q.x+(cat.x-q.x)*pause/d,z:q.z+(cat.z-q.z)*pause/d}];
        const others:WorldPoint[]=[],curious:WorldPoint[]=[];
        for(const actor of this.npcs)others.push(actor);
        for(const animal of this.cats)if(animal!==cat){
          curious.push(animal);
          const stone=animal.route.at(-1);
          if(stone&&Math.hypot(stone.x-animal.x,stone.z-animal.z)>.41)curious.push(stone);
        }
        for(const slot of this.peerSlots)if(slot.inUse)others.push(slot.rig.group.position);
        pair.view=new KneelingView(visit.place,this.navGrid,this.camYaw,others,curious);
        hand.side=pair.view.side;
        if(!this.reduceMotion){
          const reserved:WorldPoint[]=[];
          for(const guest of this.cats){
            if(guest===cat||guest===this.beside||guest.guided||guest===this.trail||
              guest.walk&&!guest.walk.goingHome||guest.purrTimer>0||guest.guideUntil>this.elapsed)continue;
            const stone=watchingStone(guest.walk?.grid??this.navGrid,visit.place,
              pair.view.bearing,guest,cat,reserved);
            if(!stone)continue;
            reserved.push(stone);
            (pair.watching??=[]).push(guest);
            guest.planned={x:guest.x,z:guest.z};
            guest.route=Math.hypot(stone.x-guest.x,stone.z-guest.z)>.013?[stone]:[];
            guest.lane.place(guest.x,guest.z);
          }
        }
      }
      this.playerYaw=visit.face(this.playerYaw,dt,this.reduceMotion,hand.side);
    }
    const reach=!visit.leaving&&!!visit.turn?.ready&&!this.playerRig.sheltering;
    if(reach&&hand.ready&&!visit.invited){
      visit.invited=true;
      cat.route=[visit.place.cat];
    }
    hand.advance(reach,visit.invited&&visit.settled(cat),dt,this.reduceMotion);
    this.playerRig.offerHand(hand.active?hand:undefined);
    if(visit.replied&&hand.touch){
      visit.contact+=dt;
      if(visit.contact>2.758)visit.leaving=true;
    }
    if(visit.leaving&&!hand.active&&!pair.view?.active)this.finishCatVisit();
  }

  private bow?:StandingBow;
  private releaseBow(){
    if(!this.bow)return;
    this.bow=undefined;
    this.callbacks.onBowChange?.(false);
    if(this.playerAction==="bowing"){
      this.playerAction="still";
      this.playerActionTimer=0;
    }
  }

  triggerBow(joined:(place?:PrayerPlace)=>void){
    const now=performance.now();
    if(this.bow||now-this.lastBowAtMs<ACTION_COOLDOWN_MS)return;
    if(this.talkingTo||this.inPondMode||this.stroll||this.isDialogOpen()||this.cinema||this.detail.focus)return;
    if(Math.hypot(this.joystickVec.x,this.joystickVec.z)>.05||
        ["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].some(k=>this.keys.has(k)))
      return "站稳后再礼拜吧";
    this.cancelWalk();
    this.endPose();
    this.conversationYaw=undefined;
    this.greeting.reset();
    this.turn.clear();
    this.playerAction="still";
    this.playerActionTimer=0;
    this.bow=new StandingBow(joined);
    this.callbacks.onBowChange?.(true);
  }

  private settleBow(dt:number,speed:number,heading?:number){
    const bow=this.bow;
    if(!bow)return;
    if(heading!==undefined||this.talkingTo||this.isDialogOpen()||this.stroll||
      this.playerAction!==(bow.started?"bowing":"still")){
      this.releaseBow();
      return;
    }
    // Finish standing before bringing the palms together.
    if(speed>.1||this.catVisit)return;
    const pose=bow.step(dt,this.playerX,this.playerZ,this.playerYaw,this.viewpoint.active,this.reduceMotion);
    this.playerYaw=pose.yaw;
    if(pose.start){
      this.playerAction="bowing";
      this.playerActionTimer=1.5;
    }
  }

  pullBell(amount:number){this.arch.towers.swing.draw(amount)}
  triggerBellRing(power = 0.8) {
    this.foliage.spawnGroundRipple(EAST_BELL.x, 0.05, EAST_BELL.z, "#ffe296", 10.5, 1.3);
    this.spawnDomGlyph("嗡 —— 晨钟悠远", EAST_BELL.x, 7.6, EAST_BELL.z, "#ffe7a8", true);
    return this.arch.towers.swing.strike(power,this.reduceMotion);
  }

  triggerDrumHit(hitRim = false,x=hitRim?.768:0,y=0) {
    this.foliage.spawnGroundRipple(WEST_DRUM.x, 0.05, WEST_DRUM.z, hitRim ? "#ffe296" : "#f5a57a", 6.5, 1.0);
    this.spawnDomGlyph(hitRim ? "咔" : "咚", WEST_DRUM.x, 7.2, WEST_DRUM.z, hitRim ? "#ffe5a3" : "#ffbc94");
    return this.arch.towers.drum.beat({x,y,rim:hitRim},this.reduceMotion);
  }

  private wheelRay(x:number,y:number){
    const rect=this.canvas.getBoundingClientRect();
    this.ndc.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height);
    this.pointRay();
    return this.raycaster.ray;
  }
  onWheelRail(x:number,y:number){return onRail(this.wheelRay(x,y))}
  studyWheel(i:number){
    this.detail.aimAtWheel(WORLD_PRAYER_WHEELS[i].x);
    this.viewDetail("inlay");
  }
  turnWheel(index:number,strength=9.74,extra=false){
    const w=WORLD_PRAYER_WHEELS[index];
    if(!w)return;
    const b=this.wheelBank;
    if(extra){
      const drum=b.wheels[index];
      drum.omega=Math.min(WHEEL_MAX_SPEED,drum.omega+strength);
      return;
    }
    const res=spinPrayerWheel(b,index,strength,performance.now());
    if(!res.chime&&!res.justResonated)return;
    if(res.justResonated&&!this.reduceMotion)this.scatterLeavesAround(11.2,-19.8,9,4.2);
    if(!this.detail.focus){
      if(res.justResonated)this.spawnDomGlyph("七轮齐转",11.2,4.35,-21.2,"#ffecad",true);
      else this.spawnDomGlyph(w.syllable,w.x,2.763,w.z,"#ffe494");
    }
    this.callbacks.onPrayerWheelSpin(index,res.justResonated,countSpinningWheels(b),strength);
  }

  spinAllPrayerWheels(): void {
    for(const w of WORLD_PRAYER_WHEELS)this.turnWheel(w.index);
  }

  private choirLight=0;
  private earnedLight=false;
  consecrateChant(){this.earnedLight=true}
  triggerChantingBeat(beatIndex: number): void {
    if (beatIndex === this.lastBeatIdx) return;
    this.lastBeatIdx = beatIndex;
    if(this.detail.focus!=="chant"&&this.detail.focus!=="wood"&&this.mainHallRoofOpacity<.4){
      this.arch.percussion.tap("woodfish");
      if(beatIndex%4===0)this.arch.percussion.tap("bowl");
    }
    this.chantBegan=this.elapsed;

    // The pulse and verse are already in the chanting strip. A second
    // floating syllable here would travel across the bronzes' faces.
  }

  triggerCraneFlyby(): void {
    this.craneActive = true;
    this.craneX = this.playerX - 24;
    this.craneZ = this.playerZ - 10;
    this.craneRig.group.visible = true;
  }

  scatterLeavesAround(x: number, z: number, radius = 3.5, impulse = 3.2): number {
    const hit = this.foliage.scatterLeavesAround(x, z, radius, impulse);
    if(hit>0){
      const now=performance.now(),audible=now-this.lastLeafSfxMs>330;
      if(audible)this.lastLeafSfxMs=now;
      this.callbacks.onLeafBurst(hit,audible);
    }
    return hit;
  }

  setAvatarPreviewTarget(
    canvas: HTMLCanvasElement | null,
    yawOffset = 0,
    previewLook?: AvatarPublicLook,
    pose?:import("../types/sanctuary").PortraitPose,
  ): void {
    this.previewRenderer.setTarget(canvas, yawOffset, previewLook,pose);
  }

  portrait(canvas:HTMLCanvasElement|null,who?:WorldNpcPlacement|WorldCatPlacement) {
    this.endLesson();
    this.talkingTo=who?.id??"";
    if(canvas){
      this.cancelWalk();
      const other=this.npcs.find(n=>n.def.id===this.talkingTo)??this.cats.find(n=>n.def.id===this.talkingTo);
      this.conversationYaw=other?Math.atan2(other.x-this.playerX,other.z-this.playerZ):undefined;
    }
    this.previewRenderer.portrait(canvas,who);
  }

  answer(text:string,beat?:import("../data/courtVoices").Beat){
    if(this.talkingTo&&!this.lesson)this.previewRenderer.answer(text,beat);
  }

  private endLesson(){
    const pause=this.lesson?3.49:.537;
    this.lesson=undefined;
    if(this.flautist.playing){
      this.flautist.stop();
      this.callbacks.onFlute(null,0,0,0,false);
    }
    this.nextPhrase=this.elapsed+pause;
  }

  rehearse(variation:number,cue:Rehearse){
    if(this.talkingTo!=="falun_musician")return;
    this.endLesson();
    this.lesson=cue;
    this.flautist.start(variation);
    this.previewRenderer.playPhrase(this.flautist.lift,this.flautist.pitch);
  }

  private playInCourt(npc:NpcRuntime,dt:number,speaking:boolean,dist:number){
    const phrase=this.flautist,lesson=this.lesson;
    const free=npc.rig.group.visible&&!this.reduceMotion&&!this.cameraDetached&&dist<14.415&&
      npc.action==="still"&&!speaking&&npc.bubbleTimer<=0&&!this.isDialogOpen();
    if(!lesson){
      if(!free){
        if(phrase.playing)this.endLesson();
        this.nextPhrase=Math.max(this.nextPhrase,this.elapsed+.392);
      }else if(!phrase.moving&&this.elapsed>=this.nextPhrase){
        phrase.start(this.variations++%3);
        this.nextPhrase=this.elapsed+8.618;
      }
    }
    const finished=phrase.step(dt,(note,i,length)=>{
      const level=lesson?.946:.677*(1-THREE.MathUtils.smoothstep(dist,1.85,14.415));
      const lateral=(npc.x-this.playerX)*Math.cos(this.camYaw)-(npc.z-this.playerZ)*Math.sin(this.camYaw);
      const pan=lesson?-.217:.871*lateral/Math.max(1.6,dist);
      this.callbacks.onFlute(note,length,level,pan,!!lesson);
      lesson?.(i,false);
    });
    const lift=this.reduceMotion?+(phrase.lift>.64):phrase.lift;
    npc.rig.flute(lift,phrase.pitch);
    if(lesson)this.previewRenderer.playPhrase(lift,phrase.pitch);
    if(lesson&&finished)lesson(3,true);
  }

  printAvatar(canvas:HTMLCanvasElement){
    this.previewRenderer.print(this.renderer,canvas);
  }

  noticeHand(x:number,y:number,near:boolean){
    this.previewRenderer.attend(x,y,near&&!this.lesson);
  }

  strokeCat(){
    this.previewRenderer.stroke();
    const cat=this.cats.find(c=>c.def.id===this.talkingTo);
    if(cat)cat.purrTimer=1.92;
  }

  part(who:WorldNpcPlacement){
    const npc=this.npcs.find(n=>n.def.id===who.id);
    if(!npc)return;
    this.conversationYaw=Math.atan2(npc.x-this.playerX,npc.z-this.playerZ);
    this.playerAction="bowing";this.playerActionTimer=1.52;
    npc.greet(this.playerX,this.playerZ,true);
    this.farewellView={x:npc.x-this.playerX,z:npc.z-this.playerZ,resident:true};
  }

  // A cat may already have led the visitor far from its original spot.
  // Approach its current destination from a clear side, leaving a little
  // space for the cat to turn. The visitor still chooses whether to pet it.
  findCat(id:string,walk:boolean){
    const cat=this.cats.find(c=>c.def.id===id);
    if(!cat)return false;
    if(cat.walk?.goingHome)this.settleCat(cat);
    if(!cat.guided)cat.route=[];
    const {x,z}=cat.route.at(-1)??cat.planned;
    // Reserve room between the visitor's sleeve and the cat's head
    // both for a glance at each other and for the touch target above it.
    const pivot=1.157;
    // Keep the walker on the opposite side from the nameplate. In eye
    // view use the same place on the ground and look down towards the cat.
    // The folded paper opens to the right of this view. In rain
    // approach with the cat on the opposite side of the lifting hand.
    const rain=this.weather==="rain";
    const side=rain||x<0?1:-1;
    for(const step of [1,-1,1.78,-1.78,2.72,-2.72,3.65,-3.65,0]){
      const angle=side*step*.791;
      const heading=angle-(rain?1:Math.sign(step||1)*side)*pivot;
      const u=x+1.941*Math.sin(angle),v=z+1.941*Math.cos(angle);
      if(!this.navGrid.isWalkable(u,v)||!this.navGrid.hasLineOfSight(u,v,x,z))continue;
      if(walk){
        if(!this.walkPathTo(u,v,-2))continue;
        this.visitingCat={heading,angle,x:u,z:v};
      }else{
        this.teleportTo(u,v,true);
        this.playerYaw=Math.PI+angle;
        this.pairLens.advance(cat,u,v,heading,0,true);
        this.initialView(this.viewpoint.active?angle:heading,.263,5.87);
        if(this.viewpoint.active){
          this.viewpoint.relocate(u,this.playerY,v,angle);
          this.viewpoint.watchPet(this.playerX,this.playerZ);
        }
      }
      this.meetingCat=cat;
      cat.nextMove=this.elapsed+(walk?Math.min(54,Math.hypot(this.playerX-x,this.playerZ-z)/4.25+9):9);
      return true;
    }
    return false;
  }

  private beside?:CatRuntime;
  private book?:WalkBook;
  get gardenSheet(){return this.book?.snapshot()}
  get companion(){return this.beside?.def}
  get waitingOutside(){return !!this.beside?.walk?.waiting}

  private startCatWalk(cat:CatRuntime){
    const walk=cat.walk=new GardenCat(this.navGrid);
    cat.lane=new PassingLane(walk.grid,true);
    cat.lane.place(cat.x,cat.z);
    cat.planned={x:cat.x,z:cat.z};cat.route=[];
    cat.guided=false;cat.guideUntil=0;
    cat.purrTimer=0;
    return walk;
  }

  private settleCat(cat:CatRuntime){
    cat.walk=undefined;
    cat.lane=new PassingLane(this.navGrid,true);
    cat.lane.place(cat.x,cat.z);
    cat.planned={x:cat.x,z:cat.z};cat.route=[];
    cat.nextMove=this.elapsed+4.4;
  }

  stopCatWalk(){
    const cat=this.beside;
    this.beside=undefined;
    this.book=undefined;
    if(!cat)return;
    const walk=this.startCatWalk(cat);
    walk.goHome(cat);
  }

  walkBeside(who:WorldCatPlacement){
    const cat=this.cats.find(c=>c.def.id===who.id);
    if(!cat||this.beside===cat)return;
    this.stopCatWalk();
    this.clearInput();
    this.meetingCat=undefined;
    this.beside=cat;
    const book=this.book=new WalkBook();
    const walk=this.startCatWalk(cat);
    // Step out from behind the guest as the portrait fades. Reserve
    // the visible side of the current view until the first stride.
    walk.greet(cat,{x:this.playerX,z:this.playerZ},this.camYaw+Math.PI);
    this.attention.notice(cat);
    book.add(this.playerX,this.playerZ,cat.x,cat.z,walk.waiting);
  }

  private bringCompanion(){
    const cat=this.beside;
    if(!cat?.walk)return;
    const self={x:this.playerX,z:this.playerZ};
    if(Math.hypot(cat.x-self.x,cat.z-self.z)<4.618)return;
    const p=cat.walk.arrive(cat,self,this.camYaw+Math.PI);
    cat.x=p.x;cat.z=p.z;
    cat.planned=p;cat.route=[];
    cat.turn.clear();cat.lane.place(p.x,p.z);
    cat.yaw=Math.atan2(self.x-p.x,self.z-p.z);
    cat.rig.group.position.set(p.x,paving(p.x,p.z),p.z);
    cat.rig.group.rotation.y=cat.yaw;
    cat.rig.seat.reset();
    cat.speed=0;
  }

  followCat(who:WorldCatPlacement){
    const cat=this.cats.find(c=>c.def.id===who.id);
    if(!cat)return;
    this.stopCatWalk();
    if(cat.walk)this.settleCat(cat);
    const x=who.guideX,z=who.guideZ;
    cat.purrTimer=0;
    const p=cat.planned;
    const route=this.navGrid.findPath(p.x,p.z,x,z);
    cat.route=softenRoute(this.navGrid,p,route);
    cat.guided=true;cat.guideUntil=cat.nextMove=this.elapsed+15;
    const angle=cat.route.length?Math.atan2(cat.route[0].x-cat.x,cat.route[0].z-cat.z):0;
    this.playerYaw=angle;
    const [tx,tz]=who.companionSpot;
    if(this.walkPathTo(tx,tz,-1))this.trail=cat;
  }

  private willowStage?:WillowStage;
  atWillow(){
    if(!this.freeLens)return;
    this.endLesson();
    this.willowStage??=new WillowStage(this.arch.studio,this.lanternLights.slice(0,2));
    const visit=new WillowVisit(this.willowStage,this.reduceMotion,this.season);
    if(this.enterDay(visit))return visit;
    this.willowStage.leave();
  }
  private readonly roofSong=new EaveChorus();
  findGuardians(){
    if(!this.freeLens)return;
    const lens=new EaveLens(this.arch.guardians,this.roofSong,this.reduceMotion,this.season);
    if(this.enterDay(lens))return lens;
  }
  private rainStand?:OuStand;
  private bySpout?:WorldStationDef;
  playTheRain(sound:RainNote,zone?:ZoneId){
    if(!this.freeLens)return;
    this.rainStand??=new OuStand(this.arch.studio,this.lanternLights.slice(0,2));
    const v=new RainWindow(this.rainStand,this.reduceMotion,this.season,sound,zone);
    if(this.enterDay(v))return v;
    this.rainStand.leave();
  }
  private get freeLens(){
    return !this.cinema&&!this.stroll&&!this.detail.focus&&!this.observation.framing&&!this.arch.lights.composing;
  }
  private cinema?:{
    visit:DayVisit|RainWindow|EaveLens|WillowVisit,revision:number,day:TimeOfDay,weather:WeatherType,
    camera:THREE.PerspectiveCamera,roof:number
  };
  enterDay(visit:DayVisit|RainWindow|EaveLens|WillowVisit){
    if(!this.freeLens)return false;
    this.clearInput();
    this.cinema={visit,camera:this.camera.clone(),roof:this.mainHallRoofOpacity,
      day:this.timeOfDay,weather:this.weather,revision:-1};
    this.brushing=false;
    return true;
  }
  stayAt(chapter:Passage){
    const [x,z,yaw]=chapter.landing;
    this.teleportTo(x,z,true,chapter.zone);
    this.playerYaw=Math.PI+yaw;
    this.playerRig.group.rotation.y=this.playerYaw;
    this.setOrbit(yaw,.169,chapter.distance??7.81);
    if(this.viewpoint.active)this.viewpoint.relocate(x,this.playerY,z,yaw);
  }
  leaveDay(){
    const r=this.cinema;
    if(!r)return;
    this.cinema=undefined;
    if(r.visit instanceof RainWindow||r.visit instanceof WillowVisit)r.visit.bench.leave();
    const aspect=this.camera.aspect;
    this.camera.copy(r.camera);this.camera.aspect=aspect;
    this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
    this.mainHallRoofOpacity=r.roof;
    this.arch.setMainHallCutaway(r.roof);
    this.lastShade=-1;
    this.brushing=false;
    this.syncAtmosphere(r.day,r.weather,this.litLamps,this.reduceMotion,this.qualitySetting);
    for(const n of this.npcs){
      n.rig.exchange();
      n.rig.lookAtLevel(0);
      if(n.def.role==="flute"){
        n.rig.flute(undefined);
        if(r.visit instanceof WillowVisit){n.rig.glance(0);n.rig.address(false)}
      }
    }
    this.clearInput();
  }

  // The camera leaves the walker where they stood. Paths, poses sent to
  // other browsers, the saved map and the clock of a ritual all stay put.
  private frameDay(visit:DayVisit|RainWindow|EaveLens|WillowVisit,cut:boolean,dt:number){
    visit.apply(this.camera);
    this.arch.studio.workshop.section.set(0,0,1,0);
    this.playerRig.group.visible=false;
    this.atmosphere.uWalker.value.w=0;
    this.palms.frame(this.camera,this.playerRig.getLook(),"still",0,true,false);
    for(const slot of this.peerSlots)slot.rig.group.visible=false;
    for(const cat of this.cats)cat.rig.group.visible=false;
    this.mainHallRoofOpacity=visit.inside?0:1;
    this.updateArchitectureAndRituals(dt);
    // Settle the hands before the first exposure on each cut or seek.
    if(cut&&(visit instanceof DayVisit||visit instanceof WillowVisit||visit instanceof EaveLens&&visit.view===6)){
      for(let i=0;i<14;i++)visit.pose(this.npcs,1/24,this.arch.studio.treads);
    }
    visit.pose(this.npcs,dt,this.arch.studio.treads);
    const brush=this.npcs.find(n=>n.def.id==="monk_mingchen")?.rig;
    if(visit.id==="sweep"&&brush?.group.visible&&!visit.quiet){
      const tip=brush.broomTip(this.bristles);
      if(this.brushing&&!cut)this.foliage.sweepLeavesAt(this.lastBrush,tip,dt);
      this.lastBrush.copy(tip);
      this.brushing=true;
    }else this.brushing=false;
    this.updateKoiAndCoins(dt);
  }
  private readonly ear={
    x:0,z:0,rightX:1,rightZ:0,sky:"sunny" as WeatherType,day:"noon" as TimeOfDay,
    season:"autumn" as Season,roof:0,still:true,drains:[] as readonly number[]
  };
  get listeningPoint(){
    const view=this.ear;
    const eye=this.cinema?this.camera.position:undefined;
    view.x=eye?.x??this.playerX;view.z=eye?.z??this.playerZ;
    const axes=this.camera.matrixWorld.elements;
    view.rightX=axes[0];view.rightZ=axes[2];
    view.sky=this.weather;view.day=this.timeOfDay;view.season=this.season;
    view.roof=this.arch.studio.floor.shelter(view.x,view.z);
    view.drains=this.arch.studio.rainSites;
    view.still=this.playerSpeed<.14;
    return view;
  }
  get paperOverhead(){return this.cinema?0:this.arch.shelter.paper}
  get rainCover(){
    if(this.weather!=="rain")return -1;
    const eye=this.cinema?this.camera.position:undefined;
    return this.arch.studio.floor.shelter(eye?.x??this.playerX,eye?.z??this.playerZ);
  }

  getChantingProximityGain(): number {
    if(this.cinema)return this.cinema.visit.inside?.931:.038;
    const d = Math.hypot(
      this.playerX - WORLD_MAIN_HALL_CENTER.x,
      this.playerZ - WORLD_MAIN_HALL_CENTER.z,
    );
    if (isInsideMainHallCutaway(this.playerX, this.playerZ)) return 0.96;
    return Math.max(0.08, Math.min(0.88, 1.0 - d / 72));
  }

  // Local QA only. These are the authored residents, never remote peers.
  cameraFrame(){
    const {x,y,z}=this.camera.position;
    const foot=new THREE.Vector3(this.playerX,this.playerY,this.playerZ);
    const crown=foot.clone();crown.y+=1.905;
    foot.project(this.camera);crown.project(this.camera);
    return {x,y,z,fov:this.camera.fov,d:this.effectiveCamDist,
      px:this.playerX,py:this.playerY,pz:this.playerZ,speed:this.playerSpeed,
      center:foot.x,bottom:foot.y,top:crown.y,heading:this.playerYaw,shift:this.shoulder,
      firstPerson:this.viewpoint?.active??false,viewWeight:this.viewpoint?.weight??0,
      palms:this.palms?.body.visible??false,aimY:-this.camera.matrixWorld.elements[9],
      present:this.playerRig.group.visible,opacity:this.playerRig.body.material.opacity};
  }

  wheelFrames(){
    return WORLD_PRAYER_WHEELS.map(w=>({
      ...this.projectToScreen(w.x,1.44,w.z),speed:this.wheelBank.wheels[w.index].omega
    }));
  }
  telescopeFrame(){
    return {center:this.projectToScreen(LENS.x,LENS.pivot,LENS.z),az:this.nightView.az,
      zoom:this.nightView.zoom,active:this.nightView.active,weather:this.weather,light:this.timeOfDay};
  }
  censerFrame(){return this.projectToScreen(COURT_DING.x,2.117,COURT_DING.z)}
  instrumentFrames(){
    const {x,z}=WORLD_WOODFISH;
    const y=MAIN_HALL_TERRACE.elevation;
    return {
      woodfish:this.projectToScreen(x-.407,y+.903,z+.304),
      bowl:this.projectToScreen(x+.526,y+.901,z+.307),
    };
  }
  residentFrames(){
    return [...this.npcs,...this.cats].map(person=>{
      const p=person.rig.group.position,cat="purrTimer" in person;
      const head=this.projectToScreen(p.x+(cat?.281*Math.sin(person.yaw):0),
        p.y+(cat?.484:person.def.height-.204),p.z+(cat?.281*Math.cos(person.yaw):0),true);
      return {
        id:person.def.id,x:person.x,z:person.z,heading:person.yaw,head,
        seen:person.rig.group.visible&&head.visible&&this.inSight(person),
        action:cat?(person.speed>.089?"walking":"still"):person.action,
        moving:person.speed>.1,following:this.trail===person,
        strolling:!cat&&person.visiting,
        sheltered:!cat&&person.underEaves,
        swept:person.def.id==="monk_mingchen"?this.swept:undefined,
        lift:person.def.id==="falun_musician"?this.flautist.lift:undefined
      };
    })
  }

  getMetrics(): SanctuaryStageMetrics {
    let flatShadedMeshCount = 0;
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if ((m as THREE.MeshStandardMaterial).flatShading === true) {
          flatShadedMeshCount += 1;
        }
      }
    });

    return {
      zone: this.currentZone,
      inPondMode: this.inPondMode,
      playerWorldPos: {
        x: Number(this.playerX.toFixed(3)),
        y: Number(this.playerY.toFixed(3)),
        z: Number(this.playerZ.toFixed(3)),
      },
      cameraState: {
        yaw: Number(this.camYaw.toFixed(3)),
        pitch: Number(this.camPitch.toFixed(3)),
        distance: Number(this.camDist.toFixed(3)),
        detached: this.cameraDetached,
      },
      mainHallRoofOpacity: Number(this.mainHallRoofOpacity.toFixed(3)),
      drawCalls: this.lastDrawCalls,
      flatShadedMeshCount,
      fps: this.fps,
      contextLost: this.contextLost,
    };
  }

  // ============================================================================
  // Frame Tick
  // ============================================================================

  tick(dtSec: number, _nowMs?: number, reading=false): void {
    if (this.contextLost||this.exposing) return;
    const presentation=this.cinema,day=presentation?.visit;
    let change=false;
    if(day&&presentation){
      if(!document.hidden&&!document.querySelector(".ys-postcard[open]"))day.advance(Math.min(.236,dtSec));
      change=day.revision!==presentation.revision;
      if(change){
        presentation.revision=day.revision;
        const {light,sky}=day.chapter;
        if(light!==this.timeOfDay||sky!==this.weather){
          this.setLight(light,sky);
        }
        this.lastShade=-1;
      }else if(day.quiet)return;
    }
    const dt = Math.min(0.08, Math.max(0.001, dtSec));
    if(this.release!==undefined)this.finishRelease();
    this.elapsed += dt;
    this.atmosphere.uTime.value = this.elapsed;
    if(!day)this.arch.tracks.frame(this.elapsed,this.atmosphere.uFrost.value>.5?"snow":this.weather,this.reduceMotion);
    this.lightShaftMat.uniforms.uTime.value = this.elapsed;

    this.fpsFrames += 1;
    this.fpsAccum += Math.max(.001,Math.min(dtSec,.1));
    if (this.fpsAccum >= 0.5) {
      this.fps = Math.max(1, Math.round(this.fpsFrames / this.fpsAccum));
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    let measure=false;
    // Use identical dynamic quality in tests and real sessions.
    if (this.qualitySetting === "auto" && !document.hidden && !reading) {
      const motion=this.playerSpeed>.12||this.pointerDragging||Math.cos(this.camYaw-this.desiredYaw)<.999987||
        Math.abs(this.camPitch-this.desiredPitch)>.006||Math.abs(this.camDist-this.targetCamDist)>.072;
      this.load.frame(dtSec,motion,this.activeTier);
      if(this.activeTier!=="mobile"&&this.load.urgent){
        this.lowFpsAccum=0;
        this.recovery.lowered();
        this.autoTierOverride="mobile";
        this.applyQualityTier();
      }else if (this.fps < (this.activeTier==="high"?54:49)) {
        this.lowFpsAccum += dt;
        if (this.lowFpsAccum > (this.activeTier==="high"?1.079:1.74)) {
          this.lowFpsAccum = 0;
          const cur = this.autoTierOverride ?? this.activeTier;
          if(cur!=="mobile")this.recovery.lowered();
          if (cur === "high") {
            this.autoTierOverride = "balanced";
            this.applyQualityTier();
          } else if (cur === "balanced") {
            this.autoTierOverride = "mobile";
            this.applyQualityTier();
          }
        }
      } else {
        this.lowFpsAccum = Math.max(0, this.lowFpsAccum - dt * 0.5);
      }
      const idle=this.activeTier!=="high"&&this.lowFpsAccum===0&&!this.inPondMode&&!this.cameraDetached&&
        !this.pointerDown&&!this.keys.size&&!this.activeTouches.size&&!this.pathQueue.length&&
        !this.stroll&&!this.talkingTo&&this.playerSpeed<.012&&this.playerAction==="still"&&
        Math.hypot(this.joystickVec.x,this.joystickVec.z)<.03&&
        Math.abs(this.camPitch-this.desiredPitch)<.002&&Math.cos(this.camYaw-this.desiredYaw)>.99999&&
        Math.abs(this.camDist-this.targetCamDist)<.016&&!this.isDialogOpen();
      const next=this.recovery.frame(dt,this.fps,this.activeTier,this.isMobile,idle);
      if(next){
        this.autoTierOverride=next==="high"?null:next;
        this.applyQualityTier();
      }
      measure=this.recovery.due;
    }else if(document.hidden){this.recovery.reset();this.load.reset()}
    else if(reading){this.recovery.reading();this.load.reset()}

    const measureStart=measure?performance.now():0;
    const duration=Math.max(.001,Math.min(.236,dtSec));
    if(day)this.frameDay(day,change,dt);
    else this.walkFrame(dt,duration);
    this.arch.shelter.frame(this.weather==="rain",this.reduceMotion,duration,this.playerRig,
      this.playerSpeed>.15?"walking":this.playerAction,this.npcs,!!day||!!this.stroll||this.arch.lights.composing);
    this.paperLens.advance(this.playerRig.sheltering,duration,this.reduceMotion);
    this.foliage.stir(dt,this.reduceMotion,day?undefined:this.playerRig,this.npcs,this.peerSlots,this.cats);
    this.foliage.tick(dt, this.elapsed, this.reduceMotion, this.camera);
    this.doves.update(this.elapsed,day?this.camera.position.x:this.playerX,
      day?this.camera.position.z:this.playerZ,this.reduceMotion);
    if(!day)this.updateDomOverlays(dt);

    // Update texel-snapped directional shadow frustum target around camera focus
    if (this.sunLight.castShadow) {
      const shadowRes = this.sunLight.shadow.mapSize.x;
      const interval=this.activeTier==="mobile"?.078:this.activeTier==="balanced"?.048:
        this.qualitySetting==="auto"?.031:0;
      if(!this.sunLight.shadow.map||this.elapsed-this.lastShade>=interval){
        this.sunLight.shadow.needsUpdate=true;
        this.lastShade=this.elapsed;
      }
      this.positionSun(day?.aim.x??this.camTargetX,day?.aim.z??this.camTargetZ);
    }

    this.lightShaftInst.visible =
      !this.inPondMode && (this.lightShaftMat.uniforms.uSunFade.value as number) > 0.02;

    // Optional live 3D avatar preview for Avatar Studio modal (before post-processing!)
    this.renderer.setRenderTarget(null);
    const sky=this.atmosphere.uClimate.value;
    this.previewRenderer.renderIfActive(this.renderer,this.elapsed,this.reduceMotion,sky.z,sky.x);
    this.fishWindow?.draw(this.renderer,this.elapsed,this.reduceMotion);
    this.sitting?.draw(this.renderer,this.elapsed,this.reduceMotion);
    this.party?.draw(this.renderer,this.elapsed,this.reduceMotion);
    this.renderer.setRenderTarget(null);

    this.pondMirror.update(!reading&&(this.inPondMode||this.arch.lights.composing) && this.activeTier !== "mobile",this.elapsed,this.renderer,
      this.scene,this.camera,this.arch.riverMat);
    const travel=this.load.travelling&&!this.detail.interior&&!this.observation.masksActors&&
      !this.detail.masksActors&&!this.inPondMode&&!this.nightView.active&&!this.isDialogOpen();
    const density=travel?travelDensity(this.viewW,this.viewH,this.sceneDensity):this.sceneDensity;
    const inspecting=!!day||this.detail.focus||this.detail.interior||this.observation.framing;
    this.arch.studio.gallery.sample(this.camera,inspecting||this.activeTier==="high"?0:this.viewH*density);
    const background=this.qualitySetting==="auto"&&this.activeTier!=="high"?this.talkingTo:"";
    this.postProcessing.render(dt,this.detail.interior?1:1-this.mainHallRoofOpacity,
      this.nightView.active?0:(this.cinema?.visit.focus||this.stroll?.fieldDepth||this.detail.fieldDepth||this.portraitDepth),travel,reading,background);
    this.walkSurface.keep(this.elapsed,this.inPondMode,this.activeTier==="mobile"||this.reduceMotion);
    this.lastDrawCalls = this.postProcessing.lastSceneDrawCalls;
    if(measure)void this.recovery.measure(this.renderer.getContext(),measureStart,this.activeTier);
  }

  private walkFrame(dt:number,duration:number){
    this.updateMeetings(dt);
    const long=duration>.047;
    const parts=long?Math.ceil(duration/.017):walkSlices(duration),step=duration/parts;
    for(let i=0;i<parts;i++){
      const last=i===parts-1;
      // A slow frame can span the whole contact window. Sample the
      // physical pose along the path and present only the last pose.
      this.updatePlayer(step,last?dt:0,long?step:0);
      this.updateCamera(step,last);
    }
    this.observation.apply(this.camera,dt,this.reduceMotion);
    if(this.detail.tea)this.arch.serveTea.resize(this.camera.aspect);
    this.detail.apply(this.camera,this.detail.cloud?duration:dt,this.reduceMotion);
    if(this.nightView.active){
      this.nightView.apply(this.camera,dt,this.reduceMotion);
      this.arch.telescope.aim(this.nightView.az,this.nightView.alt);
    }
    this.arch.lights.frame(dt,this.elapsed,this.reduceMotion);
    this.arch.lights.lens(this.camera,this.reduceMotion);
    if(this.arch.lights.composing)this.playerRig.group.visible=false;
    const material=this.playerRig.body.material;
    const dist2=this.camera.position.distanceToSquared(this.playerRig.group.position);
    const alpha=dist2>4.538?1:0;
    const tween=Math.min(1,dt*12.1);
    // Fade while crossing the shoulder. A binary switch here would
    // erase a fully visible visitor halfway through a change of view.
    material.opacity=this.viewpoint.weight>0?
      Math.min(1-THREE.MathUtils.smoothstep(this.viewpoint.weight,.049,.529),
        THREE.MathUtils.smoothstep(dist2,2.39,4.538)):
      this.reduceMotion||this.effectiveCamDist<1.59?alpha:
        material.opacity+THREE.MathUtils.clamp(alpha-material.opacity,-tween,tween);
    if(material.opacity===0||this.observation.masksActors||this.detail.masksActors)this.playerRig.group.visible=false;
    this.atmosphere.uWalker.value.set(this.playerX,this.playerY+1.17,this.playerZ,
      this.playerRig.group.visible && !this.cameraDetached && !this.inPondMode ? 1:0);
    this.palms.frame(this.camera,this.playerRig.getLook(),this.playerAction,this.playerActionTimer,this.reduceMotion,
      this.viewpoint.weight>.982&&this.playerSpeed<.15&&!this.inPondMode&&!this.observation.masksActors&&
      !this.detail.masksActors&&!this.nightView.active&&!this.arch.lights.composing);
    this.updateArchitectureAndRituals(dt);
    this.updateNpcsAndCats(dt);
    if(this.talkingTo){
      // The near face replaces the two foreground figures. Keep the
      // courtyard and all other visitors moving behind the conversation.
      this.playerRig.group.visible=false;
      this.atmosphere.uWalker.value.w=0;
      for(const n of this.npcs)if(n.def.id===this.talkingTo)n.rig.group.visible=false;
      for(const c of this.cats)if(c.def.id===this.talkingTo)c.rig.group.visible=false;
    }
    this.updateKoiAndCoins(dt);
    this.updateCoPresenceSlots(dt,duration);
  }

  get pondActive() { return this.inPondMode; }
  drawStill() {return this.exposeView(true)!}

  // The second impression is made at the very same instant, before the
  // next simulation tick or any input. Only the local, ambient walkers
  // step aside. Keep named hosts, animals and actual companions in place.
  drawQuietStreet(){
    if(!this.forPortrait)return;
    const walkers=this.peerSlots.filter(slot=>slot.inUse&&slot.rig.group.visible&&
      slot.rig.body.material.opacity>=.5&&
      this.currentPeers.some(peer=>peer.id===slot.peerId&&peer.source==="sim"));
    if(!walkers.length)return;
    const camera=this.camera;
    const projection=camera.projectionMatrix.clone();
    projection.elements[9]=0;
    const view=new THREE.Frustum().setFromProjectionMatrix(projection.multiply(camera.matrixWorldInverse));
    const bounds=new THREE.Sphere(new THREE.Vector3(),1.72);
    if(!walkers.some(({rig})=>{
      bounds.center.copy(rig.group.position);
      bounds.center.y+=1;
      return view.intersectsSphere(bounds);
    }))return;
    try{
      for(const {rig} of walkers)rig.group.visible=false;
      // Never show a second exposure on the live canvas, even when an
      // offscreen target could not be allocated on a small device.
      this.sunLight.shadow.needsUpdate=true;
      return this.exposeView(false);
    }finally{
      for(const {rig} of walkers)rig.group.visible=true;
      this.sunLight.shadow.needsUpdate=true;
      this.lastShade=-1;
    }
  }

  private exposeView(allowLive:boolean) {
    // Photo paper has no controls. Move the optical centre back to the
    // middle for the capture, without changing the framed live view.
    const m=this.camera.projectionMatrix,save=m.elements[9];
    if(save)m.elements[9]=0;
    const restore=[this.arch.studio.gallery.forPrint(),this.playerRig.openForPhoto()];
    if(this.arch.choir.visible)restore.push(this.arch.choir.forPrint());
    for(const n of this.npcs)if(n.rig.group.visible)restore.push(n.rig.openForPhoto());
    for(const c of this.cats)if(c.rig.group.visible)restore.push(c.rig.openForPhoto());
    for(const slot of this.peerSlots)if(slot.inUse&&slot.rig.group.visible)restore.push(slot.rig.openForPhoto());
    const interior=this.detail.interior?1:1-this.mainHallRoofOpacity;
    const focus=this.nightView.active?0:(this.cinema?.visit.focus||this.stroll?.fieldDepth||this.detail.fieldDepth||this.portraitDepth);
    try{
      const still=this.postProcessing.photograph(this.isCoarse,interior,focus);
      if(still||!allowLive)return still;
      this.postProcessing.render(0,interior,focus);
      return this.canvas;
    }finally{
      if(save)m.elements[9]=save;
      for(const close of restore)close();
    }
  }

  // Warm the same HDR render targets, skinned meshes, lamps and interior
  // materials used by the first walk. Never change position, journal or game state.
  private readonly costumes:(()=>void)[]=[];
  async prepareViews(localCast:readonly AvatarPublicLook[]=[]) {
    const debug = this.renderer.debug;
    const diagnostics = debug.checkShaderErrors;
    // On a busy GPU each shader info log can block for a full frame.
    // Keep full diagnostics in development. At production startup check
    // every link but request its diagnostic text only if it failed.
    try {
      if (import.meta.env.PROD) debug.checkShaderErrors = false;
      await this.prepareHall(localCast);
      await this.prepareStep();
      this.tick(.001, Date.now());
      const gl = this.renderer.getContext();
      for (const entry of this.renderer.info.programs ?? []) {
        const program = entry.program as WebGLProgram;
        checkLink(gl,program);
        // The driver links the program. Three still defers the binding
        // tables (and its diagnostic calls) to the first visible instance.
        // Prepare those too, while the arrival painting is on screen.
        entry.getUniforms();
        entry.getAttributes();
      }
      if(this.qualitySetting==="auto"){
        const start=this.activeTier;
        const preset=await firstFrames(gl,start,sun=>{
          this.sunLight.shadow.needsUpdate=sun;
          this.postProcessing.render(0,this.detail.interior?1:1-this.mainHallRoofOpacity,this.detail.fieldDepth);
        });
        if(!this.contextLost&&this.qualitySetting==="auto"&&this.activeTier===start&&preset!==start){
          this.autoTierOverride=preset;
          this.applyQualityTier();
          // Allocate the selected targets while the painting is up. Do
          // not charge that one-off allocation to the first walking frame.
          this.postProcessing.render(0,this.detail.interior?1:1-this.mainHallRoofOpacity,this.detail.fieldDepth);
        }
      }
    } finally {
      debug.checkShaderErrors = diagnostics;
    }
  }

  private positionSun(x:number,z:number){
    const {x:snapX,z:snapZ}=sunFootprint(this.sunLight.target.position,
      x,z,this.sunDir,this.sunLight.shadow.mapSize.x);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.position.set(
      snapX + this.sunDir.x * 65,
      Math.max(14, this.sunDir.y * 65),
      snapZ + this.sunDir.z * 65,
    );
  }

  private async prepareHall(localCast:readonly AvatarPublicLook[]) {
    const visible=this.arch.mainHallInteriorGroup.visible;
    const pos=this.camera.position.clone(), rot=this.camera.quaternion.clone();
    this.arch.mainHallInteriorGroup.visible=true;
    try {
      this.camera.position.set(0,3.1,-28.6);
      this.camera.lookAt(0,3,-44);
      this.camera.updateMatrixWorld();
      const target = new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});
      try {
        this.renderer.setRenderTarget(target);
        // Work while the GPU links the hall. Residents retain only
        // shared meshes. Actual visitors from another tab never enter
        // this cache. Release it with the stage, including failed starts.
        const finishLinking=linkScene(this.renderer,this.scene,this.camera);
        for(const look of localCast){
          this.costumes.push(HumanAvatarRig.reserve(look,true));
          await this.prepareStep();
        }
        await this.prepareStep("lights");
        await finishLinking();
        // Prepare the other facade pass too. The first step through the
        // door (and the first return from a visit inside) should not have
        // to link a new shader while the camera is moving.
        const roof=this.arch.mainHallExteriorMats[0].opacity;
        try {
          this.arch.setMainHallCutaway(roof<1?1:.5);
          await linkScene(this.renderer,this.arch.mainHallExteriorGroup,this.camera,this.scene)();
        } finally { this.arch.setMainHallCutaway(roof); }
        await preparePaintings(this.renderer,this.prepareStep);
        await this.previewRenderer.prepareGuests(this.renderer,WORLD_CATS,this.prepareStep);
        await this.prepareStep();
      } finally { this.renderer.setRenderTarget(null); target.dispose(); }
      // The camera is in the hall. Light the same ground for this warm
      // frame, including the first reverse view of the ginkgo and wheels.
      const sun=this.sunLight;
      const lightPosition=sun.position.clone(),aim=sun.target.position.clone();
      try{
        this.positionSun(0,-37.6);
        sun.shadow.needsUpdate=true;
        this.postProcessing.render(0);
      }finally{
        sun.position.copy(lightPosition);sun.target.position.copy(aim);sun.target.updateMatrixWorld();
        sun.shadow.needsUpdate=true;
        this.lastShade=-1;
      }
    } finally {
      this.arch.mainHallInteriorGroup.visible=visible;
      this.camera.position.copy(pos); this.camera.quaternion.copy(rot);
      this.camera.updateMatrixWorld();
    }
  }

  publicPose() {
    return {x:this.playerX, z:this.playerZ, face:this.playerYaw,
      action:this.cinema?"still" as const:this.playerSpeed>.15 ? "walking" as const : this.playerAction, stage:"empty" as const};
  }

  private updatePlayer(dt:number,poseTime:number,poseStep=0):void {
    this.strideTime+=dt;
    if (this.playerActionTimer > 0) {
      this.playerActionTimer = Math.max(0, this.playerActionTimer - dt);
      if (this.playerActionTimer === 0) {
        this.playerAction = "still";
      }
    }

    let vx = 0;
    let vz = 0;
    let routePoint:WorldPoint|undefined;
    let gaze=0,heading:number|undefined;
    let activate:WorldStationDef|null=null,meet:NpcRuntime|null=null;

    if (!this.inPondMode && (this.stroll?!this.stroll.pair.still:!this.isDialogOpen())) {
      let ix = this.joystickVec.x;
      let iz = this.joystickVec.z;
      if (this.keys.has("a") || (!this.viewpoint.active&&this.keys.has("arrowleft"))) ix -= 1;
      if (this.keys.has("d") || (!this.viewpoint.active&&this.keys.has("arrowright"))) ix += 1;
      if(this.viewpoint.active){
        const turn=+this.keys.has("arrowleft")-+this.keys.has("arrowright");
        const look=+this.keys.has("pageup")-+this.keys.has("pagedown");
        if(turn||look)this.guideView=null;
        this.desiredYaw+=dt*1.802*turn/this.viewpoint.zoom;
        if(look)this.viewpoint.look(dt*look*1.233/this.viewpoint.zoom);
      }
      if (this.keys.has("w") || this.keys.has("arrowup")) iz -= 1;
      if (this.keys.has("s") || this.keys.has("arrowdown")) iz += 1;

      const quick = this.keys.has("shift");
      const interior = isInsideMainHallCutaway(this.playerX, this.playerZ)||!!enclosedAt(this.playerX,this.playerZ)||
          lightCourt(this.playerX,this.playerZ);
      const company=this.beside&&!this.trail&&!this.stroll&&!this.waitingOutside?this.beside:undefined;
      const together=company?.walk?.stride(company,this.playerX,this.playerZ,dt);
      const maxSpeed = quick ? 6.32 : together??(interior?2.76:4.12);
      const mag = Math.hypot(ix, iz);
      if(mag<=.05){this.walkGaze.clear();this.groveLine.clear()}
      if (mag > 0.05) {
        const clamped = Math.min(1, mag);
        const nx = ix / mag;
        const nz = iz / mag;
        const forward=nz<-.963&&!this.keys.has("arrowleft")&&!this.keys.has("arrowright");
        const facing=this.walkGaze.course(this.camYaw,this.desiredYaw,this.pointerDown,forward);
        if(!this.reduceMotion&&forward)gaze=.81*Math.sin(this.camYaw-facing);
        const sinY = Math.sin(facing);
        const cosY = Math.cos(facing);
        const wx = nx * cosY + nz * sinY;
        const wz = -nx * sinY + nz * cosY;
        vx = wx * maxSpeed * clamped;
        vz = wz * maxSpeed * clamped;
        [vx,vz] = axialHeading(this.playerX,this.playerZ,vx,vz);
        [vx,vz] = this.navGrid.skirtTree(this.playerX,this.playerZ,vx,vz,this.groveLine);
        if(quick&&company?.walk){
          const room=company.walk.runningRoom(company,this.playerX,this.playerZ,vx,vz);
          vx*=room;vz*=room;
        }
      } else if (this.pathQueue.length > 0) {
        const goal=this.pathQueue.at(-1)!;
        const remain=Math.hypot(goal.x-this.playerX,goal.z-this.playerZ);
        const lead=this.trail;
        const space=lead?Math.hypot(lead.x-this.playerX,lead.z-this.playerZ):0;
        const speed=this.stroll?this.stroll.speed(remain):lead&&lead.route.length?THREE.MathUtils.clamp(2.48+(space-2.32)*1.48,.31,4.7)
          :lead?2.67:quick?6.32:together??(interior?3.35:5.14);
        const ahead=this.pathQueue[0];
        const room=quick&&company?.walk?company.walk.runningRoom(company,this.playerX,this.playerZ,
          ahead.x-this.playerX,ahead.z-this.playerZ):1;
        const pace=Math.min(speed*room,Math.max(.69,Math.sqrt(2*13*remain)));
        this.routeSpeed=Math.min(pace,this.routeSpeed+dt*37);
        routePoint=walkFrame(this.playerX,this.playerZ,this.pathQueue,this.routeSpeed*dt);
        if(!this.navGrid.isWalkable(routePoint.x,routePoint.z)){
          this.pathQueue=this.navGrid.findPath(this.playerX,this.playerZ,goal.x,goal.z);
          routePoint=undefined;
        }else{
          vx=(routePoint.x-this.playerX)/dt;vz=(routePoint.z-this.playerZ)/dt;
          if(!this.pathQueue.length){
            activate=this.pendingStation;this.pendingStation=null;this.trail=null;
            meet=this.nextResident;this.nextResident=null;
          }
        }
      }
      if(Math.hypot(vx,vz)>.1)heading=Math.atan2(vx,vz);
      // On leaving a photograph, start the next walk from the visible
      // heading, even when the wrist and the lens are still returning.
      if(heading!==undefined&&this.catchPose.live&&!this.catchPose.on)this.playerYaw+=this.catchPose.walkAway();
      if(!routePoint){
        const power=heading===undefined||this.reduceMotion?1:this.turn.pressure(heading-this.playerYaw);
        const launch=power*(this.catVisit?.hand.departure??1);
        [vx,vz]=this.stride.step(vx*launch,vz*launch,dt,this.reduceMotion);
      }
    }else {
      if(!this.talkingTo)this.turn.clear();
      this.stride.clear();this.groveLine.clear();this.walkGaze.clear();
    }

    // Turn when the two people start speaking. Continue any remaining
    // part of the arc as the portrait closes, until the first walking key.
    if(this.conversationYaw!==undefined){
      if(heading!==undefined||(!this.talkingTo&&this.playerAction!=="bowing"&&this.playerAction!=="petting"))
        this.conversationYaw=undefined;
      else heading=this.conversationYaw;
    }
    if(this.playerAction!=="still"&&heading===undefined)this.turn.clear();
    const wasFacing=this.playerYaw;
    const pivotTime=dt*(this.catVisit?.hand.turn??1);
    this.playerYaw=this.turn.step(this.playerYaw,heading,pivotTime,this.reduceMotion);
    const pivot=this.reduceMotion?0:Math.abs(this.playerYaw-wasFacing)*1.565;
    const spdNow = Math.hypot(vx, vz);
    if(this.bow)this.settleBow(dt,spdNow,heading);
    if(this.catVisit)this.settleWithCat(dt,spdNow,heading);
    this.playerSpeed = spdNow;
    if (spdNow > 0.1) {
      const next = routePoint??this.navGrid.moveWithSlide(this.playerX, this.playerZ, vx * dt, vz * dt);
      const moved = Math.hypot(next.x - this.playerX, next.z - this.playerZ);
      this.playerSpeed = moved / dt;
      this.playerX = next.x;
      this.playerZ = next.z;
      this.playerY = paving(this.playerX, this.playerZ);
      const arc=strideArc(moved,dt);
      this.playerWalkPhase+=Math.max(arc,pivot);

      if(!this.reduceMotion&&moved>.0001){
        const lead=.223;
        this.scatterLeavesAround(this.playerX+Math.sin(this.playerYaw)*lead,
          this.playerZ+Math.cos(this.playerYaw)*lead,.771,1.977+.158*this.playerSpeed);
      }

      this.walkBy.move(this.playerX,this.playerZ,this.passWheel);
      this.checkZoneTransition();
    } else {
      this.playerWalkPhase+=pivot;
      this.playerY = paving(this.playerX, this.playerZ);
    }

    // Intermediate shoe contacts must not open a second station.
    if(!poseTime&&!activate&&!meet){
      if(poseStep)this.posePlayer(poseStep,gaze);
      return;
    }
    // Nearby interactive station check
    let nearest: WorldStationDef | null = null;
    let bestD = Infinity;
    for (const st of WORLD_STATIONS) {
      const d = Math.hypot(this.playerX - st.x, this.playerZ - st.z);
      if (d <= st.radius && d < bestD&&this.canReach(st)) {
        bestD = d;
        nearest = st;
      }
    }
    this.bySpout=undefined;
    if(!nearest&&!this.pendingStation&&!this.cameraDetached&&!this.inPondMode){
      const spout=rainStation(this.arch.studio.rainSites,this.playerX,this.playerZ,this.weather==="rain",
        undefined,this.viewpoint.active?this.camera:undefined);
      if(spout)nearest=this.bySpout=spout;
    }
    let guide:string|null=null;
    if(!nearest&&this.currentZone==="wanfu_pavilion"&&(
        lightCourt(this.playerX,this.playerZ)||
        this.playerX>-.647&&this.playerX<LIGHT_HALL.stand&&Math.abs(this.playerZ-LIGHT_HALL.z)<5.142&&
        Math.sin(this.camYaw)<-.744)){
      nearest=WORLD_STATIONS.find(s=>s.kind==="cloud_light")!;
      guide=nearest.id;
    }
    if(!nearest&&northern(this.currentZone)&&Math.abs(this.playerX)<7.27&&Math.cos(this.camYaw)>.563){
      const st=WORLD_STATIONS.find(s=>s.zone===this.currentZone&&s.kind!=="wood_hill"&&s.kind!=="cloud_light");
      if(st&&this.playerZ>st.z&&this.playerZ-st.z<21.76){
        guide=st.id;
        nearest=st;
      }
    }
    if(!nearest&&this.currentZone==="falun_hall"&&Math.abs(this.playerX)<8.55){
      const hill=WORLD_STATIONS.find(s=>s.kind==="wood_hill")!;
      if(this.canReach(hill)){guide=hill.id;nearest=hill}
    }
    if(this.pendingStation&&(northern(this.pendingStation.zone)||this.pendingStation.kind==="welcoming")){guide=null;nearest=null}
    const nextId = nearest?.id ?? null;
    if (nextId !== this.nearbyStationId||guide!==this.guideStation) {
      this.nearbyStationId = nextId;
      this.guideStation=guide;
      this.callbacks.onNearbyStationChange(nearest&&guide?{...nearest,label:"走近"+nearest.label.split(" · ")[0]}:nearest);
    }

    this.posePlayer(poseStep||poseTime||dt,gaze);
    if(activate)this.callbacks.onStationActivate(activate);
    if(meet&&Math.hypot(this.playerX-meet.x,this.playerZ-meet.z)<4.15)this.callbacks.onNpcClick(meet.def);
  }

  private turnPitch=0;
  private posePlayer(dt:number,gaze:number){
    const action: AvatarAction =
      this.playerSpeed > 0.15 ? "walking" : this.playerAction;
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    const catchPose=this.catchPose;
    if(catchPose.live){
      if(action!=="still"&&action!=="walking"||this.cameraDetached||this.stroll||this.talkingTo||this.inPondMode||
        this.viewpoint.active||this.arch.lights.composing||this.detail.focus)this.endPose();
      else {
        catchPose.advance(dt,this.reduceMotion,action==="walking");
        catchPose.cover(this.paperOverhead,dt,this.reduceMotion);
      }
    }
    const pose=catchPose.live?catchPose:undefined;
    this.playerRig.group.rotation.y=this.playerYaw+(pose?.travel??0);
    this.playerRig.onPaving(this.arch.studio.treads);
    const chat=this.attention;
    const focus=this.bow?.aligning??this.catVisit?.visit.aligning;
    const free=!pose&&!this.bow&&!this.reduceMotion&&!this.cameraDetached&&!this.viewpoint.active&&!this.inPondMode&&
      !this.talkingTo&&!this.stroll&&!this.detail.focus&&!this.arch.lights.composing&&!this.observation.framing&&
      (action==="walking"||action==="still")&&!this.isDialogOpen()&&Math.abs(gaze)<.23;
    const passer=this.passingLooks.player;
    const available=free&&!this.catVisit&&!this.greeting.active;
    const exchange=available&&passer.engaged;
    const eye=this.playerY+this.playerRig.standingEyes;
    if(this.reduceMotion)chat.clear();
    else chat.step(dt,this.playerX,this.playerZ,this.playerYaw,this.playerSpeed,
      eye,this.navGrid,this.npcs,this.cats,free&&!exchange,this.beside);
    passer.place(this.playerX,this.playerZ,eye,this.playerYaw,this.playerSpeed,
      available&&!chat.following&&chat.listening<.087);
    const attention=exchange?passer:chat;
    this.paperLens.track(dt,this.reduceMotion,this.playerSpeed>.15||Math.abs(this.turn.lead)>.03,this.playerYaw);
    this.playerRig.stepSideways(.227*this.turn.lead);
    this.playerRig.turning(Math.abs(this.turn.lead));
    this.playerRig.meetInPassing(attention);
    this.playerRig.receiving(pose);
    this.playerRig.responding(undefined,focus);
    this.playerRig.glance(focus?.glance??(pose?pose.glance():(gaze+.277*this.turn.lead)*(1-.79*attention.listening)+this.greeting.glance));
    // The last planted foot ends the turn. Keep the line of sight while
    // the upper back begins the bow or settles over a bent knee.
    this.turnPitch=focus?.pitch??(this.reduceMotion||pose?0:this.turnPitch*Math.exp(-dt*11.764));
    if(Math.abs(this.turnPitch)<.00014)this.turnPitch=0;
    this.playerRig.lookAtLevel(pose?.pitch()??this.turnPitch);
    this.playerRig.animate(this.catVisit&&action==="petting"?"still":action, this.playerWalkPhase, this.elapsed, this.reduceMotion, dt,this.playerSpeed);
    if(this.bow&&action==="bowing"&&this.playerRig.bowedWithBothHands&&this.bow.witness()){
      this.lastBowAtMs=performance.now();
      this.foliage.spawnGroundRipple(this.playerX,this.playerY,this.playerZ,"#f4c96b",3.2,1.05);
    }
    this.gifts?.display(catchPose,this.season,this.reduceMotion);
    // The light and weather clock deliberately slows during a long
    // frame. Pace the shoes and foley by the actual foreground walk.
    const step=this.arch.tracks.strike(this.playerRig,this.playerSpeed,this.strideTime);
    if(step){this.soundStep(step);this.book?.contact()}
  }

  private soundStep({x,z,side}:{x:number;z:number;side:number}){
    const boards=!!enclosedAt(x,z),d=WILLOW_DECK;
    const interior=boards||isInsideMainHallCutaway(x,z);
    const dry=interior||this.arch.studio.floor.shelter(x,z)>.379;
    // The tea deck and the landing are wooden. The adjacent stone
    // paths keep their sound even when the district label changes.
    const wood=boards||Math.abs(x-31.5)<3.158&&Math.abs(z-37)<2.184||
      Math.abs(x-d.x)<d.halfWidth&&z>d.z+d.back&&z<d.z+d.front;
    const brush=this.foliage.brush(x,z);
    const surface:FootstepSurface=!dry&&this.atmosphere.uFrost.value>.5?"snow":
      !dry&&this.weather==="rain"?"wet":wood?"wood":brush>.217?"grass":"stone";
    const pan=((x-this.playerX)*Math.cos(this.camYaw)-(z-this.playerZ)*Math.sin(this.camYaw))*1.576;
    this.callbacks.onFootstep(interior,surface,{side,speed:this.playerSpeed,brush,pan:Math.max(-.516,Math.min(.516,pan))});
  }

  private computeClearanceCamDist(): number {
    this.aisle=this.shoulder=this.boomSwing=0;
    this.boomPitch=this.catchPose.lowPitch(this.camPitch);
    if(this.cameraDetached||this.inPondMode)return this.camDist;
    if(Math.abs(this.camTargetX)>1.281)this.lastPassage=Math.sign(this.camTargetX);
    const span=cameraPath(this.camTargetX,this.camTargetY,this.camTargetZ,this.camYaw+this.catchPose.orbit+this.greeting.orbit,
      this.boomPitch,this.camDist,this.lastPassage);
    this.aisle=span.aisle;
    this.boomPitch=span.pitch;
    this.boomSwing=span.swing;
    this.shoulder=span.shift;
    return span.length;
  }

  // A single-frame response is too late at walking speed: the player can
  // move past the corner of a door in one stride. Estimate the near stretch
  // of the same path and start retracting before the pillar fills the lens.
  private anticipateLens(want:number,vx:number,vy:number,vz:number,turn:number,pitch:number){
    if(this.reduceMotion||this.cameraDetached||this.inPondMode)return want;
    const rate=Math.max(1,Math.abs(turn)/1.63,Math.abs(pitch)/1.09,Math.hypot(vx,vz)/6.31);
    let next=want;
    const stance=this.catchPose;
    if(stance.live){
      // A low portrait can go below a lintel even when neither the
      // walker nor the controls move. Anticipate both halves of the
      // turn while letting the original controls keep their position.
      const tilt=this.camPitch-stance.lowPitch(this.camPitch,1);
      if(tilt||stance.sidestep){
        const interval=.032;
        for(let i=1;i<=19;i++){
          const t=interval*i;
          const weight=stance.future(t);
          if(weight===stance.focus)continue;
          const future=cameraPath(this.camTargetX+vx*t,this.camTargetY+vy*t,this.camTargetZ+vz*t,
            this.camYaw+turn*t+stance.sidestep*weight,Math.min(.92,Math.max(.07,this.camPitch+pitch*t-tilt*weight)),
            this.camDist,this.lastPassage);
          next=Math.min(next,future.length+t*(2.834+8.137*t));
        }
      }
    }
    const walking=!stance.live&&!this.pointerDragging&&!this.greeting.active&&!this.viewpoint?.active&&this.playerSpeed>.27;
    // A held direction can reverse in a single stride. Keep the longer
    // horizon for a known path and for purposeful orbit gestures.
    const free=walking&&!this.pathQueue.length&&Math.abs(turn)<.427&&Math.abs(pitch)<.359;
    const search=walking?[.048,.106,.166,.231,.303,.384,.473,.571,.678,.802,.961]:[.052,.117,.19,.265,.36];
    for(const phase of search){
      if(free&&phase>.58)break;
      const t=phase/rate;
      const future=cameraPath(this.camTargetX+vx*t,this.camTargetY+vy*t,this.camTargetZ+vz*t,
        this.camYaw+this.catchPose.orbit+this.greeting.orbit+turn*t,Math.min(.92,Math.max(.07,this.catchPose.lowPitch(this.camPitch)+pitch*t)),
        this.camDist,this.lastPassage);
      const margin=walking?phase*(1.906+4.447*phase):phase*(3.62+13.26*phase);
      next=Math.min(next,future.length+margin);
    }
    return next;
  }

  private readonly crossing=new PassingView();
  private readonly horizon=new WalkingHorizon();
  private updateCamera(dt:number,project:boolean):void {
    // The sound walk faces the bell after clearing the gate. On independent
    // journeys, look ahead along the current section of the path.
    if (this.pathQueue.length === 0) this.guideView = null;
    if (this.guideView !== null) {
      const east = this.guideView === 2 && this.playerZ < 6.4;
      let heading=east?EAST_BELL.angle:0;
      if(this.trail||this.guideView===-2){
        // Look down the next stretch of paving. Never spin to face a cat
        // which has stopped beside its destination.
        const point=this.pathQueue.find(p=>Math.hypot(p.x-this.playerX,p.z-this.playerZ)>2.04)??this.pathQueue.at(-1);
        if(point){
          const dx=this.playerX-point.x,dz=this.playerZ-point.z;
          const bias=this.trail?(this.trail.def.id==="yinxing"?-.605:-.466):0;
          heading=Math.hypot(dx,dz)<1.87?this.desiredYaw:Math.atan2(dx,dz)+bias;
          // Stay on the water side of the eaves. Centre on the arch
          // as the last three strides take us past the stone lions.
          if(this.trail?.def.id==="yinxing")heading=THREE.MathUtils.clamp(heading,.61,1.095);
          if(this.trail?.def.id==="suyou"&&this.playerZ<38)heading=-.091;
        }
      }
      const kitten=this.visitingCat;
      const pausing=kitten&&Math.hypot(this.playerX-kitten.x,this.playerZ-kitten.z)<4.87;
      if(kitten&&pausing)heading=this.viewpoint.active?kitten.angle:kitten.heading;
      const delta = heading - this.desiredYaw;
      const alpha = this.reduceMotion ? 1 : -Math.expm1(-3.5*dt);
      // A bend in the path can lie behind us, even a few steps away.
      // Limit an automatic pan without damping the player's own orbit.
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta))*alpha;
      const limit=this.guideView===-2&&!this.reduceMotion?1.67*dt:Math.PI;
      this.desiredYaw+=THREE.MathUtils.clamp(turn,-limit,limit);
      this.desiredPitch += ((pausing?.263:this.trail?.478:east?.082:.155)-this.desiredPitch)*alpha;
    }
    if(this.visitingCat&&this.pathQueue.length===0){
      const {angle,heading}=this.visitingCat;
      this.visitingCat=null;
      this.playerYaw=Math.PI+angle;
      const delta=(this.viewpoint.active?angle:heading)-this.desiredYaw;
      this.desiredYaw+=Math.atan2(Math.sin(delta),Math.cos(delta));
      this.desiredPitch=.263;
      this.targetCamDist=5.87;
      if(this.viewpoint.active)this.viewpoint.watchPet(this.playerX,this.playerZ);
    }
    if(this.stroll){
      const aim=this.stroll.aim(this.playerX,this.playerY,this.playerZ,this.desiredYaw,this.camera.aspect,dt,this.pathQueue,this.viewH);
      this.desiredYaw=aim.yaw;
      this.viewpoint.accompany(aim);
      if(this.playerSpeed<.143){
        const delta=aim.yaw+Math.PI-this.playerYaw;
        this.playerYaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(this.reduceMotion?1:-Math.expm1(-dt*5.83));
      }
    }
    const tx=this.camTargetX,ty=this.camTargetY,tz=this.camTargetZ,yaw=this.camYaw,pitch=this.camPitch;
    const orbit = this.reduceMotion ? 1 : -Math.expm1(-26*dt);
    this.camYaw += (this.desiredYaw - this.camYaw)*orbit;
    this.camPitch += (this.desiredPitch - this.camPitch)*orbit;
    const pondWant = this.inPondMode ? 1 : 0;
    const blendRate = this.reduceMotion ? 1 : 1 - Math.exp(-(this.inPondMode ? 5.8 : 9.5) * dt);
    this.pondCamBlend += (pondWant - this.pondCamBlend) * blendRate;

    if (Math.abs(this.targetCamDist - this.camDist) > 0.01) {
      this.camDist += (this.targetCamDist - this.camDist) * (this.reduceMotion ? 1 : 1 - Math.exp(-9 * dt));
    } else this.camDist = this.targetCamDist;

    if (!this.cameraDetached && !this.inPondMode) {
      const follow = this.reduceMotion ? 1 : 1 - Math.exp(-7.5 * dt);
      this.camTargetX += (this.playerX - this.camTargetX) * follow;
      this.camTargetY += (this.playerY + 1.52 - this.camTargetY) * follow;
      this.camTargetZ += (this.playerZ - this.camTargetZ) * follow;
    }

    this.viewpoint?.step(dt,this.reduceMotion,this.playerX,this.playerY,this.playerZ,this.camYaw,
      this.playerAction==="bowing"&&this.playerSpeed<=.15?this.playerActionTimer:0);
    if(this.farewellView){
      const guest=this.farewellView;
      if(this.playerAction!=="bowing"||this.playerActionTimer<1.17||this.conversationYaw===undefined)this.farewellView=undefined;
      // The final portrait frame hides both actors. Wait for them to
      // return to the court before measuring their screen positions.
      else if(!this.isDialogOpen()&&this.freeForGreeting){
        this.shareView([guest],1.921,this.conversationYaw,true);
        this.farewellView=undefined;
      }
    }
    if(this.greeting.active){
      if(this.reduceMotion||!this.freeForGreeting)this.greeting.reset();
      else this.greeting.advance(dt,this.pointerDragging||this.playerSpeed>.15||this.playerAction==="bowing"&&this.conversationYaw===undefined||
        Math.abs(this.targetCamDist-this.camDist)>.017||this.isDialogOpen());
    }
    const wantEffectiveDist = this.computeClearanceCamDist();
    const hz=1/Math.max(.007,dt);
    const target=this.anticipateLens(wantEffectiveDist,(this.camTargetX-tx)*hz,(this.camTargetY-ty)*hz,
      (this.camTargetZ-tz)*hz,(this.camYaw-yaw)*hz,(this.camPitch-pitch)*hz);
    const distRate=this.reduceMotion?1:-Math.expm1(-(target<this.effectiveCamDist?17.8:6.2)*dt);
    // When the turn clears the jamb, let go of the short boom gradually.
    // Avoid a sudden wide-angle pull as the projected face gets smaller.
    const delta=(target-this.effectiveCamDist)*distRate;
    const paced=!this.reduceMotion&&!this.cameraDetached&&!this.inPondMode&&
      (this.playerSpeed>.27||this.effectiveCamDist<this.camDist-.243);
    // A distant post on an extrapolated path must not pull the camera
    // all the way to the shoulders during a quick change of heading.
    // The true clearance on this frame remains an absolute limit below.
    const approach=paced&&!this.pointerDragging&&!this.pathQueue.length&&this.freeForGreeting&&
      !this.greeting.active&&Math.abs(this.targetCamDist-this.camDist)<.028&&
      Math.abs(this.camYaw-yaw)*hz<.427&&Math.abs(this.camPitch-pitch)*hz<.359;
    const retreat=dt*(1.61+.814*this.effectiveCamDist);
    const grow=this.catchPose.live&&!this.reduceMotion?
      Math.min(delta,dt*(5.73+.637*this.effectiveCamDist)):
      // A bend on the way to a cat can put a post on the predicted
      // ray for a single frame. Ease that prediction, still enforcing
      // the actual clearance before rendering the next frame.
      paced&&this.catVisit&&!this.catVisit.view?THREE.MathUtils.clamp(delta,-retreat,dt*(1.526+1.236*this.effectiveCamDist)):
      approach?THREE.MathUtils.clamp(delta,-retreat,.85*retreat):
      paced?Math.min(delta,dt*(1.526+1.236*this.effectiveCamDist)):delta;
    this.effectiveCamDist=Math.min(wantEffectiveDist+.264,this.effectiveCamDist+grow);

    const other=this.stroll||this.talkingTo||this.inPondMode||this.cameraDetached?undefined:
      this.meetingCat??(this.waitingOutside?undefined:this.beside);
    this.pairLens.advance(other,this.playerX,this.playerZ,this.camYaw,dt,this.reduceMotion);
    const visit=this.catVisit;
    visit?.view?.advance(dt,this.reduceMotion,visit.visit.leaving,
      visit.hand.retiring||this.pointerDragging||this.viewpoint.active||this.playerSpeed>.15||Math.abs(this.targetCamDist-this.camDist)>.75,this.viewpoint.weight);
    const lift=this.crossing;
    if(this.reduceMotion||this.cameraDetached||this.inPondMode)lift.clear();
    else{
      const fx=Math.sin(this.camYaw)+this.boomSwing,fz=Math.cos(this.camYaw);
      const span=Math.max(.31,Math.hypot(fx,fz)),ax=fx/span,az=fz/span;
      const vx=(this.camTargetX-tx)*hz,vz=(this.camTargetZ-tz)*hz;
      const approaching=vx*ax+vz*az+Math.max(0,grow*hz)*.682;
      lift.begin(this.camTargetX+this.shoulder,this.camTargetZ,ax,az,
        Math.cos(this.boomPitch)*this.effectiveCamDist*span,approaching,vx*az-vz*ax);
      if(this.freeForGreeting&&!this.greeting.active&&this.aisle<.18){
        for(const n of this.npcs)lift.include(n.x,n.z);
        for(const v of this.peerSlots)if(v.inUse){
          const point=v.rig.group.position;
          lift.include(point.x,point.z);
        }
      }
      const directing=this.pointerDragging||this.viewpoint.active||this.greeting.active||
        !this.catchPose.live&&!this.freeForGreeting||Math.abs(this.camYaw-yaw)*hz>.036||
        Math.abs(this.camPitch-pitch)*hz>.036||Math.abs(this.targetCamDist-this.camDist)>.047;
      lift.step(dt,this.playerSpeed,directing);
    }
    if(this.crossing.framed)this.horizon.clear(true);
    else if(this.reduceMotion||!this.freeForGreeting||this.pointerDragging||this.greeting.active)this.horizon.clear();
    else this.horizon.advance(dt);
    if(project)this.updateCameraTransform();
  }

  // Keep the lens behind the head even with the player's back to a wall.
  // Here a conventional near plane cuts the brim and leaves a slice of
  // wall at the feet. Lean it nearly upright, anchored to the paving.
  // Only the depth row changes. The same x/y projection and inverse
  // are used for picking, the nameplates and the reflected view.
  private cutBack=false;
  private shoulderPlane(weight:number,low=false){
    if(this.cutBack){
      if(!this.catchPose.focus)this.camera.updateProjectionMatrix();
      this.arch?.studio.workshop.section.set(0,0,1,0);
    }
    this.cutBack=weight>.0001;
    if(!this.cutBack)return;
    const {projectionMatrix:projection,projectionMatrixInverse:inverse,position:eye,
      matrixWorld:pose,far,near}=this.camera;
    const m=pose.elements,p=projection.elements;
    const sin=m[9],cos=Math.max(.001,Math.hypot(m[8],m[10]));
    const back=((eye.x-this.playerX)*m[8]+(eye.z-this.playerZ)*m[10])/cos;
    const lean=low?.04:.134;
    const normal=weight*(sin-lean*cos);
    const ahead=1+weight*(cos+lean*sin-1);
    const section=this.arch?.studio.workshop.section;
    if(section)wallSection(section,this.playerX,this.playerZ,-m[8]/cos,-m[10]/cos,weight);
    const offset=near+(back-(low?.487:.83)+lean*(eye.y-this.playerY)-near)*weight;
    if(offset<=near)return;
    const scale=2/(ahead+Math.abs(normal)/p[5]-offset/far);
    p[6]=normal*scale;
    p[10]=1-ahead*scale;
    p[14]=-offset*scale;
    inverse.copy(projection).invert();
  }

  private updateCameraTransform(): void {
    if(this.catLens){this.camera.updateProjectionMatrix();this.catLens=false}
    this.pairLens.restore(this.camera);
    this.paperLens.restore(this.camera);
    this.greeting.restore(this.camera);
    const free=Math.cos(this.boomPitch)*this.effectiveCamDist;
    const range=this.cameraDetached||this.inPondMode?0:1-this.aisle;
    const cut=range*(1-THREE.MathUtils.smoothstep(free,1.737,3.274));
    const horiz=free+range*Math.max(0,free<1.46?2.146-free:(Math.max(0,2.832-free)**2)/2.744);
    const vert = Math.sin(this.boomPitch) * this.effectiveCamDist;
    const framedX=this.camTargetX+this.shoulder*Math.min(1,Math.max(0,(horiz-2.76)/1.679));
    // The clearance calculation uses the full lateral movement. Only
    // recenter the aim at short reach. Moving the lens back as well
    // can bring a door leaf between the lens and the visitor.
    const yaw=this.camYaw+this.catchPose.orbit+this.greeting.orbit;
    const orbitPosX = this.camTargetX + this.shoulder + (Math.sin(yaw)+this.boomSwing) * horiz;
    const orbitPosZ = this.camTargetZ + Math.cos(yaw) * horiz;

    // Low-pitch heroic framing keeps ground <30% on desktop & mobile while framing full roofs + uncropped chibi
    const angle=this.aisle>0?this.catchPose.lowPitch(this.camPitch):this.boomPitch;
    const heroBlend = Math.max(0, Math.min(1, (0.42 - angle) / 0.265));
    const baseGroundY = this.camTargetY - 1.52;
    const normalCamY = this.camTargetY + (this.aisle>0?
      Math.min(3.287,horiz*Math.tan(angle)):vert);
    const heroCamY = baseGroundY + Math.min(1.84, horiz * .204);
    const close = Math.max(0, Math.min(1,(4.5-this.effectiveCamDist)/2.5))*(1-this.aisle);
    const naturalY=normalCamY+(heroCamY-normalCamY)*heroBlend;
    const bridgeWeight = Math.max(0, Math.min(1, (4.3-Math.abs(orbitPosX))/1.0));
    const floor = orbitPosZ>9.8 && orbitPosZ<24.2 ?
      Math.sin((orbitPosZ-9.8)*Math.PI/14.4)*1.65*bridgeWeight : 0;
    const lift=this.cameraDetached?0:foregroundLift(framedX,this.camTargetZ,orbitPosX,orbitPosZ,angle);
    const crest=this.cameraDetached?0:Math.max(
      bridgeEye(framedX,this.camTargetZ,orbitPosX,orbitPosZ,this.boomPitch),
      bankEye(framedX,this.camTargetZ,orbitPosX,orbitPosZ)
    );
    const baseY = Math.max((naturalY+lift)*(1-this.aisle)+(this.camTargetY+3.104)*this.aisle,
      floor + 1.38,crest);
    // A passing visitor raises the eye. Allow time to descend before
    // the camera reaches the beam, including the lag of WalkingHorizon.
    // The limit joins the flat underside with a horizontal tangent.
    const follow=!this.reduceMotion&&this.freeForGreeting&&!this.greeting.active&&!this.pointerDragging;
    let ceiling=baseGroundY+26;
    if(this.crossing.level>0||follow){
      for(const [x,z,rx,rz,bottom] of LENS_BLOCKERS){
        if(!bottom||bottom<=baseGroundY+2.06)continue;
        const gap=Math.max(0,Math.abs(orbitPosX-x)-rx-.29,Math.abs(orbitPosZ-z)-rz-.29);
        ceiling=Math.min(ceiling,bottom-.37+.48*gap*gap/(gap+.46));
      }
    }
    const wind=this.cameraDetached||this.inPondMode ? Infinity : beneathWind(orbitPosX,orbitPosZ,yaw,angle);
    ceiling=Math.min(wind,ceiling);
    let nominalY=baseY;
    if(this.crossing.level>0){
      const terrain=Math.max(baseGroundY,floor,paving(orbitPosX,orbitPosZ));
      const cap=Math.min(baseGroundY+1.79,terrain)+3.754;
      nominalY+=Math.max(0,Math.min(cap,ceiling)-baseY)*this.crossing.level;
    }
    const north=this.cameraDetached?0:frameGate(this.camTargetX,this.camTargetZ,yaw,this.boomPitch,horiz)+frameCourts(this.camTargetX,this.camTargetZ,yaw,this.camPitch,horiz);
    const heroLookY = heroCamY + Math.tan((this.isMobile ? .078 : .054)+north*(this.isCoarse?.152:.187)) * horiz;
    const baseAim= -.063*lift+this.camTargetY + (heroLookY - this.camTargetY)*heroBlend;
    const choice=aboveShoulder(LENS_BLOCKERS,orbitPosX,orbitPosZ,baseGroundY,this.effectiveCamDist,
      Math.hypot(framedX-orbitPosX,this.camTargetZ-orbitPosZ),nominalY,
      baseAim*(1-this.aisle)+(this.camTargetY-.093)*this.aisle,
      (this.isCoarse?54:44)+(this.isCoarse?15.713:21.82)*north+close*close*10.6+this.aisle*5.533,
      this.cameraDetached?1:this.aisle);
    if(!this.cameraDetached&&!this.inPondMode){
      choice.fov+=frameAvenue(this.camTargetX,this.camTargetZ,yaw,this.boomPitch,horiz,this.camera.aspect,choice.fov);
      offerView(choice,this.camTargetX,this.camTargetZ,yaw,this.camPitch,baseGroundY,
        Math.hypot(framedX-orbitPosX,this.camTargetZ-orbitPosZ),this.isCoarse);
    }
    // Never pull a crossing through the chimes. Constrain the height
    // before applying the ordinary horizon smoothing and shoe clearance.
    if(choice.eye>wind){
      const amount=choice.eye-wind;
      choice.eye=wind;
      choice.target-=Math.min(amount*.262,Math.max(0,choice.target-baseGroundY-1.422));
    }
    const advance=this.aisle*.369+choice.lead;
    if(this.crossing.framed){
      const width=Math.hypot(orbitPosX-framedX+Math.sin(yaw)*advance,orbitPosZ-this.camTargetZ+Math.cos(yaw)*advance);
      this.horizon.compose(choice,Math.max(.15,width),this.catchPose.focus);
    }else if(follow){
      const lookX=framedX-Math.sin(yaw)*advance,lookZ=this.camTargetZ-Math.cos(yaw)*advance;
      const ux=orbitPosX-lookX,uz=orbitPosZ-lookZ,span=Math.max(.15,Math.hypot(ux,uz));
      const depth=Math.max(.15,((orbitPosX-this.playerX)*ux+(orbitPosZ-this.playerZ)*uz)/span);
      this.horizon.frame(choice,span,depth,this.playerY,Math.max(floor+1.38,crest),ceiling,this.playerSpeed<.31,
        this.viewH<=510&&this.viewW>=this.viewH);
    }
    const {target:lookTargetY,eye:orbitPosY}=choice;
    const baseFov=this.cameraDetached?choice.fov:aisleFov(choice.fov,this.camTargetX,this.camTargetZ,
      horiz,this.camera.aspect);
    const isNarrowPond = this.viewW / Math.max(1, this.viewH) < .923;
    this.playerRig.group.visible = this.pondCamBlend < 0.35;
    if (this.pondCamBlend > 0.005) {
      const t = this.pondCamBlend;
      const pondPos = isNarrowPond ? POND_MOBILE_CLOSEUP_POS : POND_CLOSEUP_POS;
      const pondLook = isNarrowPond ? POND_MOBILE_CLOSEUP_LOOK : POND_CLOSEUP_LOOK;
      const pondFov = isNarrowPond ? Math.min(61,Math.max(46,2*Math.atan(.246/this.camera.aspect)*180/Math.PI)) : 41.74;
      const nextFov = baseFov + (pondFov - baseFov) * t;
      if (Math.abs(this.camera.fov - nextFov) > .00001) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
      const px = orbitPosX + (pondPos.x - orbitPosX) * t;
      const py = orbitPosY + (pondPos.y - orbitPosY) * t;
      const pz = orbitPosZ + (pondPos.z - orbitPosZ) * t;
      const lx = this.camTargetX + (pondLook.x - this.camTargetX) * t;
      const ly = lookTargetY + (pondLook.y - lookTargetY) * t;
      const lz = this.camTargetZ + (pondLook.z - this.camTargetZ) * t;
      this.camera.position.set(px, py, pz);
      this.camera.lookAt(lx, ly, lz);
    } else {
      // A portrait borrows the lens for its last easing frame as well.
      // Keep that fractional angle out of the next walk and print.
      if (Math.abs(this.camera.fov - baseFov) > .00001) {
        this.camera.fov = baseFov;
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.set(orbitPosX, orbitPosY, orbitPosZ);
      this.camera.lookAt(framedX-Math.sin(yaw)*advance,lookTargetY,
        this.camTargetZ-Math.cos(yaw)*advance);
    }
    const view=this.inPondMode?0:this.viewpoint?.weight??0;
    if(view>0){
      this.viewpoint.apply(this.camera,this.playerX,this.playerZ,this.camYaw);
      if(view>=.529)this.playerRig.group.visible=false;
    }
    if(this.catchPose.focus)this.catchPose.compose(this.camera,this.playerRig,this.reservedRail);
    else this.catchPose.restoreLens(this.camera);
    this.camera.updateMatrixWorld();
    const pair=this.catVisit;
    const composing=pair?.view?.active&&view<1;
    this.shoulderPlane(composing?0:cut*(1-view));
    if(!this.cameraDetached&&!this.cinema){
      const cover=(1-view)*(1-this.pondCamBlend)*(1-this.greeting.focus)*(1-this.catchPose.focus);
      this.paperLens.compose(this.camera,this.playerRig.group.position,this.playerYaw,
        this.playerRig.mantleWidth,this.playerRig.robeHeight,cover,this.camTargetX,this.camTargetZ);
      this.pairLens.compose(this.camera,this.camTargetX,this.camTargetY,this.camTargetZ,cover*(1-cut),this.viewH);
      this.pairLens.centre(this.camera,this.playerX-this.camTargetX,this.playerZ-this.camTargetZ,
        this.playerX,this.playerY+1.53,this.playerZ,cover);
    }
    if(this.greeting.active&&!this.cutBack)this.greeting.frame(this.camera);
    if(!this.cameraDetached&&!this.cinema&&this.viewH<=510){
      const cover=(1-view)*(1-this.pondCamBlend)*(1-this.catchPose.focus)*(1-(pair?.view?.weight??0));
      this.pairLens.aboveDock(this.camera,this.camTargetX,baseGroundY,this.camTargetZ,
        this.viewH,this.lowerRail,cover);
    }
    if(composing&&pair?.view){
      pair.view.compose(this.camera,pair.hand.dip,this.playerRig.robeHeight,this.camera.aspect,this.viewH);
      const inset=cut*(1-THREE.MathUtils.smoothstep(pair.view.weight,.868,.987));
      this.shoulderPlane(Math.max(inset,pair.view.obstruction)*(1-view),true);
      this.catLens=true;
    }
  }

  private updateArchitectureAndRituals(dt: number): void {
    this.arch.stars.frame(this.reduceMotion,this.chartDensity);
    this.arch.skyMat.uniforms.uTime.value = this.reduceMotion?0:this.elapsed;
    this.arch.mountainMat.uniforms.uTime.value = this.elapsed;
    this.arch.riverMat.uniforms.uTime.value = this.elapsed;

    // Live Cutaway of 雍和正殿 Roof & Warm Interior Fill Lights
    const insideHall = isInsideMainHallCutaway(this.playerX, this.playerZ);
    const wantRoof = this.cinema?this.mainHallRoofOpacity:insideHall || this.observation.framing ? 0.0 : 1.0;
    const step = this.reduceMotion ? 1 : 1 - Math.exp(-6.5 * dt);
    this.mainHallRoofOpacity += (wantRoof - this.mainHallRoofOpacity) * step;
    const view=!!this.cinema||this.detail.focus||this.arch.lights.composing;
    this.arch.studio.update(view?this.camera.position.x:this.playerX,
      view?this.camera.position.z:this.playerZ,this.elapsed,this.reduceMotion?0:1,this.camera);
    this.arch.setMainHallCutaway(this.detail.interior?0:this.mainHallRoofOpacity);
    this.updateHallInteriorLights();

    // Butter lamps & Buddha halo
    const targetLight=this.earnedLight?(this.detail.focus==="radiance"?.784:.323):0;
    this.choirLight+=(targetLight-this.choirLight)*(this.reduceMotion?1:-Math.expm1(-3.07*dt));
    this.arch.setLitLamps(this.litLamps,this.elapsed,this.timeOfDay==="night"||this.timeOfDay==="dusk",this.reduceMotion,this.choirLight);

    // 7 Prayer Wheels
    if(!this.cinema)stepPrayerWheelBank(this.wheelBank, dt);
    this.arch.wheels.update(this.cinema?.visit.wheels??this.wheelBank,this.reduceMotion&&!this.cinema);

    if(this.arch.towers.swing.update(dt,this.reduceMotion)&&!this.reduceMotion)this.doves.ring();
    this.arch.towers.drum.step(dt,this.reduceMotion);

    this.arch.percussion.step(dt,this.reduceMotion);
    this.arch.offering.update(dt,this.reduceMotion);
    this.arch.choir.frame(this.elapsed,this.reduceMotion,this.elapsed-this.chantBegan,dt,
      this.camera,this.renderer.domElement.height);

    // Cauldron hit glow decay
    if (this.cauldronFlash > 0) {
      this.cauldronFlash = Math.max(0, this.cauldronFlash - dt * 2.5);
      const gm = this.arch.cauldronHitGlow.material as THREE.ShaderMaterial;
      gm.uniforms.uIntensity.value = this.cauldronFlash * 0.603;
    }

    // Soaring White Crane
    if (this.craneActive && !this.reduceMotion) {
      this.craneX += 5.4 * dt;
      this.craneZ -= 1.6 * dt;
      this.craneRig.group.position.set(
        this.craneX,
        11.5 + Math.sin(this.elapsed * 1.3) * 1.1,
        this.craneZ,
      );
      this.craneRig.group.rotation.y = Math.atan2(5.4, -1.6);
      this.craneRig.animate(this.elapsed);
      if (this.craneX > WORLD_MAX_X + 12) {
        this.craneActive = false;
        this.craneRig.group.visible = false;
      }
    }
  }

  // Keep the narrow space between the lens and the player readable,
  // especially when paths converge at the crest of the bridge.
  private occluded = new WeakSet<HumanAvatarRig>();
  private frameVisitor(rig:HumanAvatarRig,x:number,z:number,dt:number,ground:number,reset=false,cast?:ResidentWalk){
    const eye=this.camera.position;
    const shoulder=1.033+ground;
    const near=Math.hypot(x-eye.x,z-eye.z,Math.max(0,Math.abs(eye.y-shoulder)-.918));
    const smooth=THREE.MathUtils.smoothstep;
    let cover=0;
    const walking=this.freeForGreeting;
    const bow=walking&&(this.greeting.active||this.farewellView!==undefined||
      this.playerAction==="bowing"&&this.conversationYaw!==undefined);
    if((!walking||bow)&&!this.cameraDetached&&this.playerRig.group.visible){
      const dx=eye.x-this.playerX,dz=eye.z-this.playerZ;
      const length=Math.max(.01,Math.hypot(dx,dz));
      const depth=((x-this.playerX)*dx+(z-this.playerZ)*dz)/length;
      const lateral=Math.abs((x-this.playerX)*dz-(z-this.playerZ)*dx)/length;
      if(depth>0&&depth<length+.841&&lateral<2.051){
        const rayY=this.playerY+1.287+(eye.y-this.playerY-1.287)*depth/length;
        const high=Math.max(0,rayY-shoulder-.885);
        // An adult head subtends more of the image here than the old
        // centreline test allowed. Include the projected width of the
        // walker and the visible face, easing out on a moving pass.
        const face=.063+.171*(1-smooth(this.playerSpeed,.147,1.724));
        const clearance=.203+face+.091*(1-smooth(near,2.33,4.789));
        cover=(1-smooth(Math.hypot(lateral,high),clearance,clearance+.352))*smooth(depth,.147,.609);
      }
    }
    const m=this.camera.matrixWorldInverse.elements,h=shoulder+.445;
    const depth=-(m[2]*x+m[6]*h+m[10]*z+m[14]);
    const up=m[1]*x+m[5]*h+m[9]*z+m[13];
    const side=m[0]*x+m[4]*h+m[8]*z+m[12];
    const pixels=.958*rig.robeHeight*this.renderer.domElement.height*this.camera.projectionMatrix.elements[5];
    rig.frameHeight(pixels/Math.max(.35,depth));
    const was=!reset&&this.occluded.has(rig);
    const out=this.stroll&&(!cast||!this.stroll.pair.contains(cast))&&
      this.stroll.interrupts(this.playerX,this.playerZ,x,z);
    // A close sitter cannot share the same focal plane as another
    // elbow or scalp. Clear only the central column while the special
    // portrait lens is engaged. Leave the more distant garden in motion.
    const extra=this.stroll&&(!cast||!this.stroll.pair.contains(cast))&&
      this.stroll.behindPair(this.playerX,this.playerZ,x,z,was)||this.catchPose.blocks(depth,side,was)||this.catVisit?.view?.blocks(x,z,this.camera.position,was);
    const head=1.566*rig.robeHeight-1.478;
    const tooClose=walking&&insideFace(depth-m[6]*head,up+m[5]*head,side+m[4]*head,
      1/this.camera.projectionMatrix.elements[5],this.camera.aspect,rig.robeHeight,was);
    const state=out||tooClose?-1:extra||bow&&cover>(was?.251:.486)?0:this.viewpoint?.weight>.532?
      this.viewpoint.clearance(near,depth,was):
      walking?passingClearance(depth,up,side,1/this.camera.projectionMatrix.elements[5],was):
      visitorClearance(depth,up,side,1/this.camera.projectionMatrix.elements[5],
        this.camera.aspect,Math.max(2.73,this.effectiveCamDist),cover,was,this.playerSpeed>.457);
    if(state<=0&&!was)this.occluded.add(rig);
    else if(state>0&&(was||reset))this.occluded.delete(rig);
    const mat=rig.body.material;
    mat.opacity=guestInk(mat.opacity,state,dt,this.reduceMotion||reset||walking&&!bow);
    return mat.opacity>.002;
  }

  private updateNpcsAndCats(dt: number): void {
    const traffic=this.pedestrians;
    traffic.begin(this.playerX,this.playerZ,dt,this.pathQueue);
    // A guide has an agreed destination. Give residents the cat's next
    // step along with the player's, so each makes way for the pair
    // instead of repeatedly pushing the leader back into its follower.
    // Reserve the hand first, even if another temple cat has just led
    // the visitor to this stone. Everyone else can see both footprints.
    const expected=this.catVisit&&!this.catVisit.hand.retiring?this.catVisit.cat:undefined;
    if(expected){
      expected.leading=true;
      this.advanceCat(expected,traffic,dt);
      traffic.guide=expected;
    }
    for(const cat of this.cats){
      if(cat===expected)continue;
      cat.leading=cat===this.beside||this.trail===cat||this.elapsed<cat.guideUntil;
      if(cat.leading){
        this.advanceCat(cat,traffic,dt);
        if(!traffic.guide||!expected&&cat===this.beside)traffic.guide=cat;
      }
    }
    for (const npc of this.npcs) {
      const x=npc.x,z=npc.z;
      const speaking=this.talkingTo===npc.def.id;
      const meet=this.cast.get(npc);
      npc.weather(this.weather==="rain",dt,speaking||this.nextResident===npc||this.reduceMotion||
        !!meet?.resting||npc.def.role==="flute"&&this.flautist.moving);
      if(meet?.active){
        npc.bubbleText=meet.words(npc);
        npc.bubbleTimer=npc.bubbleText&&!meet.observer?dt+.093:0;
        npc.ambientCooldown=5.294;
      }
      if(meet?.posing&&meet.playing)meet.poseForPhoto(npc,dt);
      else if(!meet?.resting)npc.step(dt,this.elapsed,this.playerX,this.playerZ,speaking||this.nextResident===npc,this.reduceMotion,traffic);
      traffic.add(npc.x,npc.z,x,z,dt);
      const distCam=Math.hypot(this.camTargetX-npc.x,this.camTargetZ-npc.z);
      const rig=npc.rig;
      const elev=npc.def.id==="keeper_shen"?.381:paving(npc.x,npc.z);
      rig.group.visible=!this.inPondMode&&distCam<=34&&!this.observation.masksActors&&
        !this.detail.masksActors&&this.frameVisitor(rig,npc.x,npc.z,dt,elev,false,npc);
      const distP=Math.hypot(this.playerX-npc.x,this.playerZ-npc.z);
      if(npc.def.role==="flute")this.playInCourt(npc,dt,speaking,distP);
      if(rig.group.visible){
        rig.group.position.set(npc.x,elev,npc.z);
        rig.group.rotation.y=npc.yaw;
        rig.onPaving(this.arch.studio.treads);
        rig.glance(npc.gaze);
        rig.responding(npc.reply);
        const here=!!meet?.playing&&(meet.passage==="listening"||!!meet.line);
        rig.address(speaking||here,speaking?this.lesson?"":npc.def.greeting:
          here?meet!.words(npc):npc.bubbleTimer>0?npc.bubbleText:"");
        rig.stepSideways(npc.lateral);
        const sheltered=meet?.sharingRain&&meet.passage==="listening"&&!speaking;
        rig.exchange(sheltered?meet.story.key:undefined,meet?.cueTime,meet?.actors[1]===npc);
        if(meet?.story.key==="magnolia"){
          const giving=meet.giving;
          const qiao=meet.actors[0]===npc;
          const ease=THREE.MathUtils.smoothstep;
          if(qiao)rig.offerMagnolia(giving);
          const bend=qiao?.347*ease(giving,.323,1.586)*(1-ease(giving,2.883,4.027)):
            .368*ease(giving,.934,2.653)*(1-ease(giving,4.472,6.11));
          rig.lookAtLevel(bend);
        }
        if(!meet?.still){
          rig.animate(npc.action,npc.phase,meet?meet.performanceTime(this.elapsed):this.elapsed,this.reduceMotion,dt,npc.speed);
          this.arch.tracks.touch(rig,npc.speed);
        }
      }
      if(npc.def.id==="monk_mingchen"){
        const down=rig.group.visible&&!speaking&&!this.reduceMotion&&npc.action==="still";
        if(down){
          const tip=rig.broomTip(this.bristles);
          if(this.brushing){
            const hits=this.foliage.sweepLeavesAt(this.lastBrush,tip,dt);
            this.swept+=hits;
            // A sweep is local ambience. Never credit it to a visitor.
            if(hits&&distP<8.1&&this.elapsed-this.lastSweep>.329&&!this.isDialogOpen()&&!this.cameraDetached){
              const pan=this.projectToScreen(tip.x,tip.y,tip.z);
              this.lastSweep=this.elapsed;
              const at=1-THREE.MathUtils.smoothstep(distP,1.1,8.1);
              this.callbacks.onSweep(at*Math.min(1,.534+.151*hits),pan.visible?
                THREE.MathUtils.clamp(1.73*pan.x/Math.max(1,this.canvas.clientWidth)-.865,-1,1):0);
            }
          }
          this.lastBrush.copy(tip);
        }
        this.brushing=down;
      }
      if (npc.bubbleTimer > 0) {
        npc.bubbleTimer -= dt;
      } else {
        npc.ambientCooldown -= dt;
        if (!meet?.active&&!speaking && (npc.def.role!=="flute"||!this.flautist.moving) && npc.ambientCooldown <= 0 && distP < 5.316 && npc.def.ambientLines.length > 0) {
          npc.bubbleText = (this.weather==="rain"?npc.weatherLine():undefined)??
            npc.def.ambientLines[Math.floor(Math.random() * npc.def.ambientLines.length)];
          npc.bubbleTimer = 3.8;
          npc.ambientCooldown = 12 + Math.random() * 8;
        }
      }
    }

    const couple=this.meetings.get("home");
    if(couple?.current.armInArm&&!couple.still){
      const a=couple.actors[0] as NpcRuntime,b=couple.actors[1] as NpcRuntime;
      if(a.rig.group.visible&&b.rig.group.visible&&!a.rig.sheltering&&
         this.talkingTo!==a.def.id&&this.talkingTo!==b.def.id){
        linkSleeves(a.rig,b.rig,bridgeTouch(couple));
      }
    }
    for(const cat of this.cats)if(!cat.leading)this.advanceCat(cat,traffic,dt);
  }

  private advanceCat(cat:CatRuntime,traffic:FootTraffic,dt:number){
    if (cat.purrTimer > 0) cat.purrTimer = Math.max(0, cat.purrTimer - dt);
    let moving = false;
    const distance=Math.hypot(this.playerX-cat.x,this.playerZ-cat.z);
    const held=this.talkingTo===cat.def.id;
    const company=cat===this.beside;
    const walk=cat.walk;
    const visitor=this.catVisit?.cat===cat?this.catVisit:undefined;
    const watching=this.catVisit?.watching?.includes(cat);
    if(!held&&walk&&!watching&&(!visitor||visitor.hand.retiring)){
      if(company){
        walk.follow(cat,{x:this.playerX,z:this.playerZ},this.playerYaw,this.playerSpeed,dt);
      }else if(!cat.route.length&&!cat.lane.shifted)this.settleCat(cat);
    }
    if(!visitor&&!watching&&!walk&&!cat.route.length&&!cat.lane.shifted&&!this.reduceMotion&&this.elapsed>cat.nextMove&&distance<19){
      const x=cat.guided?cat.def.guideX:cat.def.x,z=cat.guided?cat.def.guideZ:cat.def.z;
      const wait=distance<3.85;
      // A second cat watches the offered hand from its own stone.
      // Save its approach until the first cat has had a turn.
      const approach=wait&&distance>1.42&&!this.catVisit;
      const a=this.elapsed*.83+cat.def.x;
      // Leave space for the end of a sash and the lifted tip of the
      // tail as the cat turns in a small circle under the visitor.
      const target=approach?{
        x:this.playerX+(cat.x-this.playerX)*1.298/distance,
        z:this.playerZ+(cat.z-this.playerZ)*1.298/distance
      }:{x:x+Math.sin(a)*1.54,z:z+.88*Math.cos(a)};
      if((!wait||approach)&&Math.hypot(x-target.x,z-target.z)<3.42&&
        this.navGrid.hasLineOfSight(cat.planned.x,cat.planned.z,target.x,target.z))cat.route=[target];
      cat.nextMove=this.elapsed+(wait?2.3:4.8+1.5*Math.cos(a));
    }
    const x0=cat.x,z0=cat.z;
    const leading=cat.leading&&(!company||!!visitor&&!visitor.hand.retiring);
    const rise=pawRise(this.arch.studio.treads.at(cat.x,cat.z),cat.x,cat.z);
    const pace=2.48-1.305*rise;
    // A seated cat can follow a short arc with its eyes. Let the
    // haunches clear the pavement before either pair begins to turn.
    const start=1-THREE.MathUtils.smoothstep(cat.rig.seat.amount,.145,.617);
    if(cat.route.length&&cat.purrTimer<1.16&&!held){
      const aim=cat.route[0];
      const diff=Math.atan2(aim.x-cat.planned.x,aim.z-cat.planned.z)-cat.yaw;
      const last=cat.route[cat.route.length-1];
      const slow=Math.max(.417,Math.sqrt(12.77*Math.hypot(last.x-cat.planned.x,last.z-cat.planned.z)));
      const speed=Math.min(visitor?1.427:watching?1.639:cat.guided||walk?pace:1.23,slow)*(this.reduceMotion&&!walk?1:cat.turn.pressure(diff));
      cat.planned=walkFrame(cat.planned.x,cat.planned.z,cat.route,dt*speed*start);
    }
    // Even at rest the cat must yield when someone approaches its
    // stone. Quiet mode suppresses roaming and never suppresses contact.
    const giveWay=this.reduceMotion&&(distance<2.87||cat.lane.shifted||
      !!this.beside&&Math.hypot(cat.x-this.beside.x,cat.z-this.beside.z)<2.57);
    if(!held&&(visitor||!this.reduceMotion||cat.route.length||cat.guided||walk||giveWay)){
      const q=cat.lane.step(cat.planned,traffic,dt,false,false,{yaw:cat.yaw,leading,pace,beside:company,welcome:!!visitor&&!visitor.hand.retiring,detour:!!walk?.goingHome&&!watching});
      cat.x=q.x;cat.z=q.z;
    }
    if(company&&!this.cinema)this.book?.add(this.playerX,this.playerZ,cat.x,cat.z,this.waitingOutside);
    const dx=cat.x-x0,dz=cat.z-z0;
    cat.speed=Math.hypot(dx,dz)/Math.max(dt,.0001);
    traffic.add(cat.x,cat.z,x0,z0,dt,.402);
    moving=cat.speed>.089;
    const watchingPlayer=distance<5.46&&!this.reduceMotion;
    if(moving||visitor||watchingPlayer){
      let angle=moving?Math.atan2(dx,dz):Math.atan2(this.playerX-cat.x,this.playerZ-cat.z);
      if(!leading&&!company&&moving&&distance<1.977&&Math.cos(angle-cat.yaw)<-.523)angle+=Math.PI;
      cat.yaw=cat.turn.step(cat.yaw,angle,dt*start*(leading?.425:company&&moving?.6:moving?.82:.423),this.reduceMotion&&!walk&&!giveWay);
    }
    const distCam = Math.hypot(this.camTargetX - cat.x, this.camTargetZ - cat.z);
    const visible = !this.inPondMode && distCam <= 24 && !this.observation.masksActors && !this.detail.masksActors;
    cat.rig.group.visible = visible;
    if(!visible)cat.rig.seat.reset();
    if (visible) {
      const elev = paving(cat.x, cat.z);
      cat.rig.group.position.set(cat.x, elev, cat.z);
      cat.rig.group.rotation.y = cat.yaw;
      cat.rig.onPaving(this.arch.studio.treads);
      const turn=Math.atan2(this.playerX-cat.x,this.playerZ-cat.z)-cat.yaw;
      const near=THREE.MathUtils.clamp(1-distance/5,0,1);
      cat.rig.animate(this.elapsed,cat.purrTimer,moving,dt,this.reduceMotion,
        THREE.MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.77,.77)*near,near,
        this.attention.following===cat?this.attention.catReply:0,
        !visitor&&!watching&&!held&&!this.cinema&&!cat.route.length&&!cat.lane.shifted&&!this.reduceMotion&&
          (!watchingPlayer||Math.cos(turn)>.731)&&
          !cat.purrTimer&&(!walk||company&&(walk.waiting||this.playerSpeed<.032)));
      if(visitor?.hand.active){
        const {hand,visit}=visitor;
        const missed=hand.stroke(this.playerRig,cat.rig);
        if(!visit.replied&&hand.touch&&!visit.leaving&&missed<.002&&visit.settled(cat)){
          visit.replied=true;
          cat.purrTimer=3.12;
          this.callbacks.onCatReply?.(cat.def);
        }
      }
      if(!this.cinema&&!this.reduceMotion)cat.rig.prints(this.arch.tracks.paw);
    }
  }

  private updateKoiAndCoins(dt: number): void {
    const focusX = this.cinema?.visit.aim.x??(this.inPondMode ? WISHPOND_COVE.centerX : this.camTargetX);
    const focusZ = this.cinema?.visit.aim.z??(this.inPondMode ? WISHPOND_COVE.centerZ : this.camTargetZ);
    for (const k of this.koiList) {
      const c=k.course;
      c.tick(dt,this.elapsed,this.koiList);
      const visible = Math.hypot(focusX-c.x,focusZ-c.z)<26;
      k.rig.group.visible=visible;
      if(visible)k.rig.animate(c,this.reduceMotion?.54:1);
    }

    this.arch.pool.step(dt,this.reduceMotion,coin=>{
      this.foliage.spawnWaterRipple(coin.x,coin.z,coin.hit?1.421:.919);
      if(coin.hit)this.cauldronFlash=1;
      this.callbacks.onPondCoinLand?.(coin.hit);
    },this.foliage.spawnWaterRipple);
  }

  private updateCoPresenceSlots(dt: number, duration=dt): void {
    // Keep up to MAX_RENDERED_PEERS nearest peers within 34m of camera target
    const candidates = this.currentPeers
      .map((p,order) => ({
        peer: p,order,
        d2: (p.x - this.camTargetX) ** 2 + (p.z - this.camTargetZ) ** 2,
      }))
      .filter((entry) => entry.d2 <= (entry.peer.source==="broadcast" ? 34*34 : 24*24))
      .sort((a, b) => Number(b.peer.source==="broadcast") - Number(a.peer.source==="broadcast") || a.d2 - b.d2)
      .slice(0, MAX_RENDERED_PEERS)
      // Select by distance, then use a steady right of way. Two companions
      // exchanging places should not exchange priority every other frame.
      .sort((a,b)=>a.order-b.order);

    const assigned = new Map<string, PeerRigSlot>();
    for (const slot of this.peerSlots) {
      const found = slot.inUse&&candidates.find((c) => c.peer.id === slot.peerId);
      slot.inUse=false;
      if (found) {
        slot.inUse = true;
        assigned.set(found.peer.id, slot);
      }
    }

    const spots=this.arrivals.update(candidates,this.playerX,this.playerZ,
      id=>assigned.get(id)?.rig.group.position);
    if(spots.size){
      const rank=(p:CoPresenceTraveler)=>{
        const order=this.arrivals.rank(p);
        if(order!==1)return order;
        const placed=assigned.get(p.id);
        return placed&&this.elapsed-placed.activeAt<2.6?.5:1;
      };
      candidates.sort((a,b)=>rank(a.peer)-rank(b.peer));
    }
    if(spots.size)for(let i=0;i<candidates.length;i++){
      const peer=candidates[i].peer;
      const p=assigned.get(peer.id)?.rig.group.position??this.arrivals.target(peer);
      this.pedestrians.arrange(i,p.x,p.z);
    }
    for (const { peer } of candidates) {
      let slot = assigned.get(peer.id);
      const newArrival = !slot;
      if (!slot) {
        slot = this.peerSlots.find((s) => !s.inUse);
        if (!slot) continue;
        slot.inUse = true;
        slot.peerId = peer.id;
        slot.activeAt=-Infinity;
        assigned.set(peer.id, slot);
      }
      if (!publicLooksEqual(slot.look, peer.look)) {
        slot.look = peer.look;
        slot.rig.applyLook(peer.look);
      }
      if(peer.source==="broadcast"&&peer.action!=="still")slot.activeAt=this.elapsed;
      const shared=peer.source==="broadcast";
      const home=this.arrivals.target(peer);
      const frame=shared?duration:dt;
      const {x,z}=shared?slot.lane.follow(home,this.pedestrians,frame,newArrival):
        this.reduceMotion?home:slot.lane.step(home,this.pedestrians,dt,newArrival,false,undefined,
          this.freeForGreeting?this.camera.position:undefined);
      const reset=newArrival||shared&&slot.lane.arrived;
      if(reset){
        this.passingLooks.forget(slot.passer);
        slot.rig.newTraveler();slot.lastStepAt=-Infinity;
      }
      const was=slot.rig.group.position;
      this.pedestrians.add(x,z,was.x,was.z,frame);
      const elev = paving(x, z);
      slot.rig.group.visible = !this.observation.masksActors&&!this.detail.masksActors&&!this.inPondMode&&this.frameVisitor(slot.rig,x,z,dt,elev,newArrival);
      const g=slot.rig.group;
      const distance=Math.hypot(g.position.x-x,g.position.z-z);
      const speed=reset?0:Math.min(6.4,distance/Math.max(.0001,frame));
      const courtesy=shared?undefined:returningGreeting(peer);
      const pause=shared||courtesy?undefined:lookingAround(peer);
      const planting=pause&&pause.duration&&!pause.ready?pause:undefined;
      const start=g.rotation.y;
      if(shared){
        // Follow a real step around a shoulder or into a reserved place.
        // Settle back to the received gaze only once the foot comes down.
        const going=speed>1.17&&(peer.action!=="walking"||slot.lane.shifted);
        const facing=going?Math.atan2(slot.lane.dx,slot.lane.dz):peer.yaw;
        g.rotation.y=slot.turn.step(start,facing,dt,reset||this.reduceMotion);
        slot.rig.turning(Math.abs(slot.turn.lead));
      }else{
        // A lane can move the shoes a pace away from the planned stop.
        // Look back at the physical object from the new standing stone.
        const delta=(pause?.ready?pause.bearing(x,z):peer.yaw)-start;
        const yawDelta=Math.atan2(Math.sin(delta),Math.cos(delta));
        const next=yawDelta*(courtesy||planting?1:-Math.expm1(-12*dt));
        const limit=dt*5.36;
        g.rotation.y+=newArrival||this.reduceMotion?yawDelta:Math.max(-limit,Math.min(limit,next));
        const lead=reset||courtesy||planting||this.reduceMotion?0:Math.abs(g.rotation.y-start)/Math.max(.001,dt*6.96);
        slot.rig.turning(lead);
      }
      if(!reset){
        const pivot=!courtesy&&!planting&&!this.reduceMotion?Math.abs(g.rotation.y-start)*1.565:0;
        slot.phase+=Math.max(strideArc(Math.min(distance,frame*6.4),frame),pivot);
      }
      g.position.set(x,elev,z);
      const pitch=pause&&peer.action!=="bowing"?pause.pitch:0;
      slot.inclination+=((this.reduceMotion||reset)?1:-Math.expm1(-7.93*dt))*(pitch-slot.inclination);
      slot.rig.lookAtLevel(slot.inclination);
      slot.rig.glance(this.reduceMotion?0:courtesy?.glance??pause?.glance??0);
      slot.rig.responding(courtesy,planting);
      slot.rig.onPaving(this.arch.studio.treads);
      const step=(shared||slot.lane.shifted)&&speed>.15;
      const direction=step?Math.atan2(slot.lane.dx,slot.lane.dz)-g.rotation.y:0;
      slot.rig.stepSideways(direction);
      // Allow one irregular packet interval without breaking stride.
      // During a longer yield put both feet down, even if the latest
      // remote pose still says walking.
      if(step)slot.lastStepAt=this.elapsed;
      const paused=shared&&peer.action==="walking"&&this.elapsed-slot.lastStepAt>.118;
      const aligning=pause&&Math.cos(pause.bearing(x,z)-g.rotation.y)<.989;
      const action=step?"walking":paused||aligning?"still":peer.action;
      // Only a local walker on a free stretch of path can answer.
      // Keep every received gesture, scenic pose and courtesy intact.
      const strolling=!shared&&!reset&&!this.reduceMotion&&!pause&&!courtesy&&
        action==="walking"&&peer.action==="walking"&&speed>.413&&Math.cos(direction)>.673&&
        g.visible&&slot.rig.body.material.opacity>.49;
      slot.passer.place(x,z,elev+slot.rig.standingEyes,g.rotation.y,speed,strolling);
      slot.rig.meetInPassing(strolling&&slot.passer.engaged?slot.passer:undefined);
      slot.rig.animate(action,slot.phase,this.elapsed,this.reduceMotion,dt,speed);
      this.arch.shelter.passing(slot.rig,newArrival,peer.source==="sim"?action:undefined);
      if(!newArrival)this.arch.tracks.touch(slot.rig,speed);
    }

    for (const slot of this.peerSlots) {
      if (!slot.inUse) {
        slot.rig.group.visible = false;
        slot.tagEl.hidden = true;
        this.passingLooks.forget(slot.passer);
      }
    }
    this.passingLooks.step(dt,this.navGrid,this.peerSlots,!this.reduceMotion&&this.freeForGreeting&&
      !this.isDialogOpen()&&!this.greeting.active&&!this.catVisit&&!this.bow);
  }

  private readonly headroom=new Headroom();
  private readonly sideName=new CatSign();
  private readonly visibleSigns=new Set<HTMLElement>();
  private updateDomOverlays(dt: number): void {
    const narrow = this.viewW < 640;
    const maxWorldLabels = narrow ? 2 : 4;
    const stationNpcRadius = narrow ? 6.2 : 7.5;
    const peerRadius = Math.min(TAG_VISIBLE_RADIUS, narrow ? 3.6 : 4.6);

    const names=this.headroom;
    names.begin(this.camera,this.viewW,this.viewH);
    if(this.playerRig.group.visible)names.mark(this.playerRig.body,false,this.playerRig.canopy);
    const active=this.visibleSigns;
    active.clear();
    // Bound a pill before modifying the DOM. Reading offsetWidth between
    // hide/show operations previously forced several layouts per frame.
    const estimateLabelSize = (_el:HTMLElement,text:string,h=28)=>{
      let w=26;
      for(const ch of text)w+=ch.charCodeAt(0)>127?13.5:9.75;
      return {w:Math.min(this.viewW-32,Math.max(58,w)),h};
    };
    const rectsOverlap = (a: ScreenRect, b: ScreenRect, pad = 6): boolean =>
      a.x0 < b.x1 + pad && a.x1 + pad > b.x0 && a.y0 < b.y1 + pad && a.y1 + pad > b.y0;
    const makeClampedBox = (rawX: number, rawY: number, w: number, h: number): { cx: number; cy: number; rect: ScreenRect } => {
      const halfW = w * 0.5;
      const cx = Math.max(16 + halfW, Math.min(this.viewW - 16 - halfW, rawX));
      const cy = Math.max(76 + h, Math.min(this.viewH - 86, rawY));
      return { cx, cy, rect: { x0: cx - halfW, y0: cy - h, x1: cx + halfW, y1: cy } };
    };

    // Protected screen-space bounding box around protagonist avatar's head & face
    let protagonistRect: ScreenRect | null = null;
    if(this.palms.body.visible){
      const w=Math.min(this.viewW*.427,this.viewH*.193);
      protagonistRect={x0:this.viewW*.5-w,x1:this.viewW*.5+w,y0:this.viewH*.473,y1:this.viewH};
    }else if (!this.inPondMode&&this.playerRig.group.visible) {
      const peak=names.bounds(this.playerRig.body);
      const feet=this.projectToScreen(this.playerX,this.playerY+.08,this.playerZ);
      if(peak&&peak.x1>peak.x0){
        const cx=(peak.x0+peak.x1)*.5;
        const lower=feet.visible?feet.y+8:this.viewH;
        const half=Math.min(this.viewW*.32,Math.max(28,(peak.x1-peak.x0)*.538));
        protagonistRect={x0:cx-half,x1:cx+half,y0:peak.y0,y1:Math.max(peak.y1,lower)};
      }
    }

    interface LabelCandidate {
      kind: "station" | "npc" | "cat" | "peer";
      dist: number;
      sx: number;
      sy: number;
      el: HTMLElement;
      text: string;
      reach?: number;
      focus?: boolean;
      cheek?: ScreenRect;
      bubbleEl?: HTMLDivElement;
      bubbleText?: string;
      applyVisible: (cx: number, cy: number) => void;
    }
    const candidates: LabelCandidate[] = [];

    // 1. Station plaques (hide by default, collect within radius)
    for (const { def, el } of this.stationBadges.values()) {
      if (this.inPondMode || (def.kind==="butter_lamp" && this.mainHallRoofOpacity<.8)) continue;
      const dist = Math.hypot(this.playerX - def.x, this.playerZ - def.z);
      if (dist > stationNpcRadius||northern(def.zone)) continue;
      const yOff = (def.yOffset ?? sampleGroundElevation(def.x, def.z)) + (def.labelYOffset ?? 3.2);
      if (dist <= def.radius) continue;
      const proj = this.projectToScreen(def.x, yOff, def.z);
      if (!proj.visible) continue;
      candidates.push({
        kind: "station",
        dist,
        sx: proj.x,
        sy: proj.y,
        el,
        text: def.label,
        applyVisible: (cx, cy) => {
          el.hidden = false;
          el.classList.toggle("is-near", dist <= def.radius);
          el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        },
      });
    }

    // A single stable listening spot for a nearby conversation. A
    // narrow screen may show one face while the other person speaks.
    let hearing:Companions|undefined;
    if(this.weather==="rain"&&!this.isDialogOpen()&&!this.inPondMode&&!this.cameraDetached&&this.callbacks.onListen){
      for(const pair of this.meetings.values()){
        if(!pair.sharingRain||pair.observer||pair.passage!=="listening")continue;
        if(pair.actors.some(person=>{
          const n=person as NpcRuntime;
          if(Math.hypot(this.playerX-n.x,this.playerZ-n.z)>5.86||!n.rig.group.visible||!this.inSight(n))return false;
          return this.projectToScreen(n.x,n.rig.group.position.y+1.54,n.z,true).visible;
        })){hearing=pair;break}
      }
    }
    this.nearRain=hearing?.story.key;
    if(hearing){
      const line=hearing.line;
      const who=line?hearing.actors[line[1]].def.name:"檐下";
      const text=line?.[2]??"听他们聊一会儿";
      if(this.heard.textContent!==text||this.heard.dataset.who!==who){
        this.heard.textContent=text;
        this.heard.dataset.who=who;
        this.heard.setAttribute("aria-label",who+"，"+text+" 走近听完整段");
      }
    }
    if(this.heard.hidden===!!hearing)this.heard.hidden=!hearing;
    // 2. NPC tags & ambient bubbles
    for (const npc of this.npcs) {
      if(!npc.rig.group.visible)continue;
      const proj=names.mark(npc.rig.body,false,npc.rig.canopy);
      if(hearing?.contains(npc)||!this.inSight(npc))continue;
      const dist = Math.hypot(this.playerX - npc.x, this.playerZ - npc.z);
      if (dist > 4.7) continue;
      if (!proj.visible) continue;
      candidates.push({
        kind: "npc",
        dist,
        sx: proj.x,
        sy: proj.y,
        el: npc.tagEl,
        text: npc.def.name,
        bubbleEl: npc.bubbleTimer > 0 ? npc.bubbleEl : undefined,
        bubbleText: npc.bubbleTimer > 0 ? npc.bubbleText : undefined,
        applyVisible: (cx, cy) => {
          npc.tagEl.hidden = false;
          npc.tagEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        },
      });
    }

    // 3. Cat tags
    for (const cat of this.cats) {
      // Keep the end of the walk legible even as the companion turns
      // away or passes behind the gate. Shorten free-roaming names only.
      const full=(cat===this.beside?cat.walk?.waiting?"候在门外 · ":"同行 · ":"寺猫 · ")+cat.def.name;
      const label=!cat.walk&&(this.viewW<=660||this.viewH<=510)?cat.def.name:full;
      if(cat.tagEl.textContent!==label)cat.tagEl.textContent=label;
      if(cat.tagEl.getAttribute("aria-label")!==full)cat.tagEl.setAttribute("aria-label",full);
      if(!cat.rig.group.visible)continue;
      const proj=names.mark(cat.rig.body,true);
      if(this.trail===cat||!this.inSight(cat))continue;
      const dist = Math.hypot(this.playerX - cat.x, this.playerZ - cat.z);
      if (dist > stationNpcRadius) continue;
      if (!proj.visible) continue;
      const visit=cat===this.meetingCat;
      const head=names.bounds(cat.rig.body);
      candidates.push({
        kind: "cat",
        focus:visit||dist<2.86,
        cheek:visit&&dist<3.36?head:undefined,
        reach:head?Math.min(17,(head.x1-head.x0)*.318):0,
        // A requested meeting should keep the touch target while the
        // sweeper crosses the next stone, even on the shortest screen.
        dist:visit?dist-9:dist,
        sx: proj.x,
        sy: proj.y,
        el: cat.tagEl,
        text: label,
        applyVisible: (cx, cy) => {
          cat.tagEl.hidden = false;
          cat.tagEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        },
      });
    }

    // 4. Co-Presence Poetic Tags (<= MAX_VISIBLE_TAGS and capped by total budget)
    const r2 = peerRadius * peerRadius;
    const taggedIds = new Set(
      this.currentPeers
        .map((p) => ({
          id: p.id,
          d2: (p.x - this.playerX) ** 2 + (p.z - this.playerZ) ** 2,
          real: p.source==="broadcast",
        }))
        .filter((e) => e.d2 <= r2)
        .sort((a,b)=>Number(b.real)-Number(a.real)||a.d2-b.d2)
        .slice(0, MAX_VISIBLE_TAGS)
        .map((e) => e.id),
    );

    for (const slot of this.peerSlots) {
      if(!slot.inUse||!slot.rig.group.visible)continue;
      const proj=names.mark(slot.rig.body,false,slot.rig.canopy);
      if(!taggedIds.has(slot.peerId)||slot.rig.body.material.opacity<.523)continue;
      const peer = this.peerDataById.get(slot.peerId);
      if (!peer) continue;
      const dist = Math.hypot(peer.x - this.playerX, peer.z - this.playerZ);
      if (!proj.visible) continue;
      const labelTxt = peer.source === "broadcast" ? `同行 · ${peer.label}` : peer.label;
      const head=names.bounds(slot.rig.body);
      candidates.push({
        kind: "peer",
        reach:head?Math.min(24,(head.x1-head.x0)*.289):0,
        focus:peer.source==="broadcast"&&this.elapsed-slot.activeAt<2.6,
        // Give a visitor who just moved or bowed a readable turn even
        // when six other arrivals share distance zero at the entrance.
        dist: peer.source === "broadcast" ? dist-10-12*Math.max(0,2.6+slot.activeAt-this.elapsed) : dist+1.5,
        sx: proj.x,
        sy: proj.y,
        el: slot.tagEl,
        text: labelTxt,
        applyVisible: (cx, cy) => {
          slot.tagEl.hidden = false;
          if(slot.tagEl.textContent!==labelTxt)slot.tagEl.textContent=labelTxt;
          slot.tagEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        },
      });
    }

    candidates.sort((a, b) => a.dist - b.dist);
    const placedRects=names.reserved;
    if(protagonistRect)placedRects.push(protagonistRect);
    if(this.viewW<661){
      placedRects.push({x0:0,y0:0,x1:105,y1:111},{x0:this.viewW-65,y0:0,x1:this.viewW,y1:this.viewH>510?225:111});
    }
    // A bubble over a visitor can cover a different, much more distant
    // subject. Reserve the projected faces regardless of angle and zoom.
    if(candidates.length&&!this.inPondMode&&!this.cameraDetached){
      const lens=this.camera;
      const pixels=.5*this.viewH*lens.projectionMatrix.elements[5];
      for(const [x,y,z,radius] of facesAhead(this.playerZ)){
        const p=this.projectToScreen(x,y,z);
        if(!p.visible)continue;
        const range=-this.tmpVec.set(x,y,z).applyMatrix4(lens.matrixWorldInverse).z;
        const r=Math.max(14,radius*pixels/Math.max(.3,range));
        placedRects.push({x0:p.x-r,y0:p.y-r*1.23,x1:p.x+r,y1:p.y+r});
      }
    }
    let shownCount = 0;
    let bubbleShown = false;

    for (const c of candidates) {
      if (shownCount >= maxWorldLabels) break;
      const { w, h } = estimateLabelSize(c.el, c.text, 28);
      const chosen=(c.cheek&&this.sideName.place(c.cheek,c.text,this.viewW,this.viewH,placedRects,rectsOverlap))
        ??showName(c,w,h,placedRects,makeClampedBox,rectsOverlap);
      if (!chosen) continue;
      if(chosen.flank){
        const {line,side,length,w}=chosen.flank;
        const at=side<0?"left":"right";
        if(c.el.dataset.flank!==at)c.el.dataset.flank=at;
        c.el.style.setProperty("--sign-width",w+"px");
        c.el.style.setProperty("--whisker",length.toFixed(1)+"px");
        placedRects.push(line);
      }else if(c.kind!=="station"){
        if(c.el.dataset.flank)delete c.el.dataset.flank;
        const {x,cx,cy,drop}=chosen;
        c.el.style.setProperty("--owner-x",(x-cx).toFixed(1)+"px");
        c.el.style.setProperty("--owner-gap",drop.toFixed(1)+"px");
        if(c.kind==="peer"){
          c.el.classList.toggle("is-calling",!!c.focus);
          c.el.classList.toggle("is-grouped",chosen.short);
        }
        placedRects.push({x0:x-3,x1:x+3,y0:cy-1,y1:cy+drop+2});
      }

      active.add(c.el);
      c.applyVisible(chosen.cx, chosen.cy);
      placedRects.push(chosen.rect);
      shownCount += 1;

      // Limit max visible speech bubbles to 1 at a time & verify clean screen-space clearance
      if (!bubbleShown && c.bubbleEl && c.bubbleText) {
        const bSize = estimateLabelSize(c.bubbleEl, c.bubbleText, 30);
        const bBox = makeClampedBox(chosen.cx, chosen.rect.y0 - 6, bSize.w, bSize.h);
        const collidesProtagonist =
          protagonistRect !== null && rectsOverlap(bBox.rect, protagonistRect, 6);
        const collidesExisting = placedRects.some((r) => rectsOverlap(bBox.rect, r, 4));
        if (!collidesProtagonist && !collidesExisting) {
          active.add(c.bubbleEl);
          c.bubbleEl.hidden = false;
          if(c.bubbleEl.textContent!==c.bubbleText)c.bubbleEl.textContent=c.bubbleText;
          c.bubbleEl.style.transform = `translate3d(${bBox.cx.toFixed(1)}px, ${bBox.cy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          placedRects.push(bBox.rect);
          bubbleShown = true;
        }
      }
    }

    const retire=(el:HTMLElement)=>{if(!el.hidden&&!active.has(el))el.hidden=true};
    for(const {el} of this.stationBadges.values())retire(el);
    for(const n of this.npcs){retire(n.tagEl);retire(n.bubbleEl)}
    for(const cat of this.cats)retire(cat.tagEl);
    for(const slot of this.peerSlots)retire(slot.tagEl);

    // Chanting already has its own HUD. Keep the sightline above the statues clear.
    // 6. Floating DOM glyphs (clamped + de-conflicted against labels & protagonist head)
    for (let i = this.domGlyphs.length - 1; i >= 0; i -= 1) {
      const g = this.domGlyphs[i];
      g.age += dt;
      g.wy += g.vy * dt;
      if (g.age >= g.life) {
        g.el.remove();
        this.domGlyphs.splice(i, 1);
        continue;
      }
      const proj = this.projectToScreen(g.wx, g.wy, g.wz);
      if (!proj.visible) {
        g.el.hidden = true;
        continue;
      }
      const gSize = estimateLabelSize(g.el, g.el.textContent ?? "", 28);
      let gChosen: { cx: number; cy: number; rect: ScreenRect } | null = null;
      for (const dy of [0, -36, -72]) {
        const gBox = makeClampedBox(proj.x, proj.y + dy, gSize.w, gSize.h);
        if (protagonistRect && rectsOverlap(gBox.rect, protagonistRect, 6)) continue;
        if (placedRects.some((r) => rectsOverlap(gBox.rect, r, 8))) continue;
        gChosen = gBox;
        break;
      }
      if (!gChosen) {
        g.el.hidden = true;
        continue;
      }
      g.el.hidden = false;
      placedRects.push(gChosen.rect);
      const alpha = 1 - Math.pow(g.age / g.life, 1.6);
      g.el.style.opacity = alpha.toFixed(2);
      g.el.style.transform = `translate3d(${gChosen.cx.toFixed(1)}px, ${gChosen.cy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  // ============================================================================
  // Input & Event Handlers
  // ============================================================================

  private isDialogOpen(): boolean {
    return Boolean(document.querySelector("dialog[open]"));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (
      this.isDialogOpen() ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }
    const k = e.key.toLowerCase();
    if(this.viewpoint?.active&&!this.inPondMode&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
      if(k==="home"){e.preventDefault();this.viewpoint.reset();return}
      if(k==="pageup"||k==="pagedown"){e.preventDefault();this.keys.add(k);return}
    }
    if(k==="v"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){this.inspectAltar();return;}
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
      if (k.startsWith("arrow")) e.preventDefault();
      this.keys.add(k);
      if (k !== "shift" && !this.inPondMode) {
        this.cancelWalk();
        this.reattachCamera();
      }
    } else if (k === "e" && !this.inPondMode) {
      if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.repeat)return;
      const st=this.bySpout??WORLD_STATIONS.find(s=>s.id===this.nearbyStationId);
      if(st){
        // Consume the shortcut before a desktop letter can take focus.
        e.preventDefault();
        this.callbacks.onStationActivate(st);
      }else{
        // A visible resident or cat can be closer than the next station.
        // Match a tap on the same actor without reaching through a wall.
        let near:NpcRuntime|CatRuntime|undefined,reach=2.65;
        for(const actor of [...this.cats,...this.npcs]){
          if(!actor.rig.group.visible)continue;
          const distance=Math.hypot(actor.x-this.playerX,actor.z-this.playerZ);
          if(distance>=reach||!this.inSight(actor)||
            !this.navGrid.hasLineOfSight(this.playerX,this.playerZ,actor.x,actor.z))continue;
          near=actor;reach=distance;
        }
        if(!near)return;
        e.preventDefault();
        if("purrTimer" in near)this.petCat(near);
        else this.callbacks.onNpcClick(near.def);
      }
    } else if (k === " ") {
      e.preventDefault();
      if (this.currentZone === "main_hall_sutra") {
        this.callbacks.onWoodfishCanvasClick("woodfish");
      } else {
        this.reattachCamera();
      }
    } else if (k === "j" && this.currentZone === "main_hall_sutra") {
      this.callbacks.onWoodfishCanvasClick("bowl");
    } else if (k === "=" || k === "+") {
      if (!e.ctrlKey && !e.metaKey) this.adjustZoom(-1.5);
    } else if (k === "-" || k === "_") {
      if (!e.ctrlKey && !e.metaKey) this.adjustZoom(+1.5);
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.key.toLowerCase());
  }

  private adjustZoom(delta: number): void {
    if (!Number.isFinite(delta) || !delta || this.inPondMode) return;
    if(this.viewpoint?.active){
      this.viewpoint.focus(this.viewpoint.zoom*Math.exp(-delta*.141));
      return;
    }
    const next = Math.max(4.8, Math.min(24, this.targetCamDist + delta));
    if (next === this.targetCamDist) return;
    this.userZoomed = true;
    this.targetCamDist = next;
    this.callbacks.onOrbitChange?.(this.desiredYaw, this.desiredPitch, next);
  }

  private handleWheel(e: WheelEvent): void {
    if (this.isDialogOpen() || this.inPondMode) return;
    e.preventDefault();
    // A trackpad may send dozens of tiny inertial deltas for one stroke.
    const unit = e.deltaMode === 1 ? 31 : e.deltaMode === 2 ? 100 : e.ctrlKey ? 3.8 : 1;
    const pixels = e.deltaY * unit;
    if (Number.isFinite(pixels)) this.adjustZoom(Math.max(-2.42, Math.min(2.42, pixels * .0115)));
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.isDialogOpen()) return;
    this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activeTouches.size === 2 && !this.inPondMode) {
      const [a, b] = Array.from(this.activeTouches.values());
      this.pinchDist = Math.hypot(b.x - a.x, b.y - a.y);
      this.pinchStartCamDist = this.targetCamDist;
      this.pinchZoom=this.viewpoint.zoom;
      this.pointerDragging = true;
      return;
    }
    this.pointerDown = true;
    this.pointerDragging = false;
    this.beganTilting=false;
    const forward=this.keys.has("w")||this.keys.has("arrowup")||this.joystickVec.z<-.095;
    this.walkGaze.begin(this.camYaw,forward&&e.button===0&&!this.inPondMode);
    this.autoOnPress=this.viewpoint.active&&this.viewpoint.automatic;
    this.pointerButton = e.button;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.activeTouches.has(e.pointerId)) {
      this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeTouches.size === 2 && this.pinchDist > 10 && !this.inPondMode) {
        const [a, b] = Array.from(this.activeTouches.values());
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if(this.viewpoint.active){
          this.viewpoint.focus(this.pinchZoom*d/this.pinchDist);
          return;
        }
        this.userZoomed = true;
        this.targetCamDist = Math.max(
          4.8,
          Math.min(24.0, this.pinchStartCamDist * (this.pinchDist / Math.max(1, d))),
        );
        return;
      }
    }

    if (!this.pointerDown) return;
    const totalMove = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
    if (this.pointerDragging || totalMove > 7) {
      this.pointerDragging = true;
      this.guideView = null;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;

      if(this.inPondMode){
        this.arch.lights.stop();
        const rise=e.clientY-this.pointerDownY;
        const a=swipe(e.clientX-this.pointerDownX,rise,this.viewW,this.viewH);
        if(rise< -36&&totalMove>42)this.arch.pool.aim(a.dx,a.power);
        else this.arch.pool.cancel();
      }else{
        if(this.viewpoint.active){
          const scale=this.viewpoint.sensitivity*(this.isCoarse?1.174:1);
          this.desiredYaw-=dx*scale;
          // Apply a dead zone once at the start. Count the return
          // portion too, so a round trip cannot accumulate pitch.
          const delta=e.clientY-this.pointerDownY;
          if(this.beganTilting||Math.abs(delta)>4){
            this.viewpoint.look(-(this.beganTilting?dy:delta)*scale);
            this.beganTilting=true;
          }
        }else if (this.pointerButton === 2 || e.shiftKey) {
          // Detached pan
          const panScale = this.camDist * 0.0022;
          const sinY = Math.sin(this.camYaw);
          const cosY = Math.cos(this.camYaw);
          this.camTargetX = Math.max(
            WORLD_MIN_X,
            Math.min(WORLD_MAX_X, this.camTargetX - (dx * cosY + dy * sinY) * panScale),
          );
          this.camTargetZ = Math.max(
            WORLD_MIN_Z,
            Math.min(WORLD_MAX_Z, this.camTargetZ - (-dx * sinY + dy * cosY) * panScale),
          );
          if (!this.cameraDetached) {
            this.cameraDetached = true;
            this.callbacks.onCameraDetachChange(true);
          }
        } else {
          // Smooth 3rd-person orbit
          this.desiredYaw -= dx * .0051;
          this.desiredPitch = Math.max(.07, Math.min(.92, this.desiredPitch + dy * .0036));
          this.callbacks.onOrbitChange?.(this.camYaw, this.camPitch, this.camDist);
        }
        this.canvas.style.cursor = "grabbing";
      }
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    this.arch.pool.cancel();
    this.activeTouches.delete(e.pointerId);
    if (!this.pointerDown) return;
    const wasDrag = this.pointerDragging;
    const dx = e.clientX - this.pointerDownX;
    const dy = e.clientY - this.pointerDownY;
    if(this.beganTilting&&this.autoOnPress&&Math.abs(dy)<=4)this.viewpoint.guide();
    this.pointerDown = false;
    this.pointerDragging = false;
    this.canvas.style.cursor = "default";
    if (this.isDialogOpen()) return;

    if (this.inPondMode) {
      if (wasDrag && dy < -36 && Math.hypot(dx, dy) > 42) {
        const {dx:swipeDx,power:swipePower}=swipe(dx,dy,this.viewW,this.viewH);
        if (this.callbacks.onPondSwipeToss) {
          this.callbacks.onPondSwipeToss(swipeDx, swipePower);
        } else {
          this.flickCoin(swipeDx, swipePower);
        }
        return;
      }
      if (!wasDrag) {
        const pt = this.screenToGround(e.clientX, e.clientY);
        if (pt) {
          const id=this.arch.lights.pick(this.ndc,this.camera);
          if(id){
            this.afterRelease(id);
            return;
          }
          this.arch.lights.stop();
          if(pt.z<11.5||pt.z>22.5)return;
          this.steerKoi(pt.x, pt.z);
        }
      }
      return;
    }

    if(!wasDrag&&e.button===0&&e.target===this.canvas){
      this.afterRelease({clientX:e.clientX,clientY:e.clientY});
    }
  }

  trayCenters(){
    return [0,1,2,3,4].map(i=>this.projectToScreen(...placeOnTray(i)));
  }

  private tapScene(e:{clientX:number,clientY:number}){
    if(this.playerZ> -16.2&&Math.hypot(this.playerX-34,this.playerZ+14.8)<5.8){
      const piece=onTray(this.wheelRay(e.clientX,e.clientY));
      if(piece){this.cancelWalk();this.callbacks.onShowpiece(piece);return}
    }
    if(this.actorAt(e.clientX,e.clientY))return;
    if(this.currentZone==="northwest_stele_bamboo"&&this.arch.telescope.hit(this.wheelRay(e.clientX,e.clientY))){
      const spot=WORLD_STATIONS.find(s=>s.kind==="stargazing")!;
      if(!this.approach(spot))this.callbacks.onStationActivate(spot);
      return;
    }
    if(this.currentZone==="east_tianji_garden"&&this.arch.dial.hit(this.wheelRay(e.clientX,e.clientY))){
      const spot=WORLD_STATIONS.find(s=>s.kind==="keepsake_xiexiu")!;
      if(!this.approach(spot))this.callbacks.onStationActivate(spot);
      return;
    }
    if(this.gateAt(e.clientX,e.clientY))return;
    if(this.playerZ< -20&&!this.cameraDetached){
      const spout=rainStation(this.arch.studio.rainSites,this.playerX,this.playerZ,this.weather==="rain",
        this.wheelRay(e.clientX,e.clientY));
      if(spout){this.callbacks.onStationActivate(spout);return}
    }
    if(this.northernAt(e.clientX,e.clientY))return;
    if(this.lotAt(e.clientX,e.clientY))return;
    if(this.currentZone==="courtyard_cloister"&&this.playerZ<-1.3&&this.arch.censer.visible){
      const rc=this.canvas.getBoundingClientRect();
      this.ndc.set(2*(e.clientX-rc.left)/rc.width-1,1-2*(e.clientY-rc.top)/rc.height);
      this.pointRay();
      if(this.arch.offering.hit(this.raycaster)||this.raycaster.intersectObject(this.arch.censer,false).length){
        const spot=WORLD_STATIONS.find(s=>s.kind==="incense")!;
        if(!this.approach(spot))this.callbacks.onStationActivate(spot);
        return;
      }
    }
    if (this.mainHallRoofOpacity<.45) {
      const instrument=this.instrumentAt(e.clientX,e.clientY);
      if(instrument){this.callbacks.onWoodfishCanvasClick(instrument);return}
      const lamp=this.lampAt(e.clientX,e.clientY);
      if(lamp>=0){this.callbacks.onButterLampClick(lamp);return;}
      const hit=this.bronzeAt(e.clientX,e.clientY);
      if(hit!==null){this.inspectAltar(hit);return;}
    }
    if(this.currentZone==="courtyard_cloister"&&Math.abs(this.playerZ+21.2)<16&&this.playerX>-5){
      const hit=touchingDrum(this.wheelRay(e.clientX,e.clientY));
      if(hit>=0){this.turnWheel(hit);return}
    }
    const pt = this.screenToGround(e.clientX, e.clientY);
    if (!pt) return;

    // Clear paving is a walk target, including alongside a person.
    this.pendingStation = null;
    this.walkPathTo(pt.x, pt.z);
    this.scatterLeavesAround(pt.x,pt.z,1.57,2.124);
  }

  // ============================================================================
  // Helpers & Cleanup
  // ============================================================================

  private updateHallInteriorLights(): void {
    const interiorBlend=this.detail.interior?1:1-this.mainHallRoofOpacity;
    const distHall = Math.hypot(
      this.playerX - WORLD_MAIN_HALL_CENTER.x,
      this.playerZ - WORLD_MAIN_HALL_CENTER.z,
    );
    const nearHall = Math.max(0, Math.min(1, 1 - (distHall - 10) / 14));
    const blend = Math.max(interiorBlend, nearHall * 0.45);
    const eveningBoost =
      this.timeOfDay === "night" || this.timeOfDay === "dusk" ? 1.25 : 1.0;
    const intensity = blend * 3.35 * eveningBoost;
    for (const pl of this.hallInteriorLights) {
      pl.intensity = intensity;
    }
  }

  private get foldingDoor(){
    const p=this.camera.projectionMatrix.elements;
    return this.cutBack&&(Math.abs(p[6])>.00001||p[14]<-.502);
  }
  private inSight(person:NpcRuntime|CatRuntime){
    if(person.rig.body.material.opacity<.523)return false;
    const pos=person.rig.group.position,face=pos.y+("purrTimer" in person?.443:1.55);
    let eye=this.camera.position;
    if(this.cutBack){
      const screen=this.tmpVec.set(pos.x,face,pos.z).applyMatrix4(this.camera.matrixWorldInverse);
      if(screen.z>=-.2)return false;
      screen.applyMatrix4(this.camera.projectionMatrix);
      if(screen.z>1)return false;
      // A face drawn in front of the cut cannot have any surviving
      // masonry between it and the eye. Do not let a removed column
      // swallow a tap. The nearest visible actor still takes the ray.
      if(screen.z< -1)return this.foldingDoor;
      screen.z=-1;
      eye=screen.unproject(this.camera);
    }
    const dx=pos.x-eye.x,dy=face-eye.y,dz=pos.z-eye.z;
    const dist=Math.hypot(dx,dy,dz);
    if(dist<.2)return this.foldingDoor;
    if(behindPillar(eye.x,eye.y,eye.z,pos.x,eye.y+dy,pos.z))return false;
    const boxes=person.def.id==="keeper_shen"?SIGHT_BLOCKERS:FIGURE_SCREEN;
    return lensLimit(boxes,dist,eye.x,eye.y,eye.z,dx/dist,dy/dist,dz/dist)>dist-.591;
  }

  // Test a vertical capsule around the live figure, not the ground behind
  // its face. With a low orbit the head can be entirely above the horizon.
  private actorAt(x:number,y:number){
    const r=this.canvas.getBoundingClientRect();
    this.ndc.set((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height);
    this.pointRay();
    const ray=this.raycaster.ray,near=new THREE.Vector3(),far=new THREE.Vector3();
    if(this.foldingDoor)ray.origin.copy(this.camera.position);
    let best=Infinity,choice:NpcRuntime|CatRuntime|undefined;
    for(const a of [...this.cats,...this.npcs]){
      if(!a.rig.group.visible||Math.hypot(a.x-this.playerX,a.z-this.playerZ)>11.4)continue;
      const p=a.rig.group.position,cat="purrTimer" in a;
      far.set(a.x,p.y+(cat?.469:a.def.height-.055),a.z);
      if(cat){far.x+=Math.sin(a.yaw)*.327;far.z+=Math.cos(a.yaw)*.327}
      near.set(a.x,p.y+(cat?.265:.314),a.z);
      const width=(cat?.361:.411)+(this.isCoarse?.124:0);
      if(ray.distanceSqToSegment(near,far,this.rayHit)>width*width)continue;
      const d=this.rayHit.distanceToSquared(ray.origin);
      if(d<best&&this.inSight(a)){best=d;choice=a}
    }
    if(!choice)return false;
    if("purrTimer" in choice)this.petCat(choice);
    else this.callbacks.onNpcClick(choice.def);
    return true;
  }

  private petCat(cat: CatRuntime): void {
    this.finishCatVisit();
    if(cat.walk?.goingHome)this.settleCat(cat);
    cat.purrTimer = 2.6;
    cat.route=[];cat.nextMove=this.elapsed+7;
    if(Math.hypot(cat.x-this.playerX,cat.z-this.playerZ)<2.25){
      this.playerAction="petting";this.playerActionTimer=1.31;
      this.conversationYaw=Math.atan2(cat.x-this.playerX,cat.z-this.playerZ);
    }
    this.spawnDomGlyph(
      "呼噜 ～ ♥",
      cat.x,
      sampleGroundElevation(cat.x, cat.z) + 1.4,
      cat.z,
      "#ffd9a4",
    );
    this.callbacks.onCatPet(cat.def);
  }

  private checkZoneTransition(): void {
    const nextZone = resolveZoneAt(this.playerX, this.playerZ);
    if (nextZone !== this.currentZone) {
      this.currentZone = nextZone;
      this.callbacks.onZoneChange(nextZone);
    }
  }

  // The midpoint of the usual clip volume can be beyond infinity in
  // the lower corners of an oblique frustum. Cast through its near face
  // and exclude the part of a fitting the camera no longer shows.
  private pointRay(ndc=this.ndc,caster=this.raycaster){
    const lens=this.camera;
    if(!this.cutBack||lens.projectionMatrix.elements[6]===0){
      caster.setFromCamera(ndc,lens);
      return;
    }
    caster.camera=lens;
    const {origin,direction}=caster.ray;
    origin.set(ndc.x,ndc.y,-1).unproject(lens);
    direction.subVectors(origin,lens.position).normalize();
  }

  private screenToGround(clientX: number, clientY: number): WorldPoint | null {
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.pointRay();
    const planeY = enclosedAt(this.playerX,this.playerZ)?.floor ?? (isInsideMainHallCutaway(this.playerX, this.playerZ)
      ? MAIN_HALL_TERRACE.elevation
      : 0);
    this.groundPlane.constant = -planeY;
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this.rayHit);
    if (!hit) return null;
    return { x: hit.x, z: hit.z };
  }

  private projectToScreen(
    wx: number,
    wy: number,
    wz: number,
    figure=false,
  ): { x: number; y: number; visible: boolean } {
    // Reject anything behind or too close to camera lens BEFORE perspective projection
    this.tmpVec.set(wx, wy, wz).applyMatrix4(this.camera.matrixWorldInverse);
    if (this.tmpVec.z >= -0.4) {
      return { x: 0, y: 0, visible: false };
    }
    this.tmpVec.set(wx, wy, wz).project(this.camera);
    if ((this.tmpVec.z < -1 && !(figure&&this.foldingDoor)) || this.tmpVec.z > 1) {
      return { x: 0, y: 0, visible: false };
    }
    const x = (this.tmpVec.x * 0.5 + 0.5) * this.viewW;
    const y = (-this.tmpVec.y * 0.5 + 0.5) * this.viewH;
    const visible =
      x > 24 && x < this.viewW - 24 && y > 40 && y < this.viewH - 40;
    return { x, y, visible };
  }

  private spawnDomGlyph(
    text: string,
    wx: number,
    wy: number,
    wz: number,
    color: string,
    isVerse = false,
  ): void {
    let adjustedY = wy;
    for (const existing of this.domGlyphs) {
      if (
        Math.hypot(existing.wx - wx, existing.wz - wz) < 3.5 &&
        Math.abs(existing.wy - adjustedY) < 0.75
      ) {
        adjustedY = existing.wy + 0.78;
      }
    }
    const el = document.createElement("div");
    el.className = "ys-spark-float";
    el.textContent = text;
    el.style.color = color;
    this.labelLayer.appendChild(el);
    this.domGlyphs.push({
      el,
      wx,
      wy: adjustedY,
      wz,
      vy: isVerse ? 0.42 : 1.05,
      age: 0,
      life: isVerse ? 2.6 : 1.9,
      isVerse,
    });
    if (this.domGlyphs.length > 20) {
      const old = this.domGlyphs.shift()!;
      old.el.remove();
    }
  }

  private applyQualityTier(skipShadowDispose = false): void {
    if (this.qualitySetting === "auto") {
      this.activeTier = this.autoTierOverride ?? (this.isMobile ? "balanced" : "high");
    } else {
      this.activeTier = this.qualitySetting;
    }
    const dpr=frameDensity(this.viewW,this.viewH,window.devicePixelRatio,this.activeTier,this.qualitySetting==="auto");
    this.sceneDensity=dpr;
    const logical=this.renderer.getSize(this.tmpVec2);
    // The compositor must have a picture even between two GPU submissions.
    // Scale the offscreen scene, never the visible canvas, on an automatic
    // quality change. A fresh canvas allocation can expose the page beneath.
    const display=frameDensity(this.viewW,this.viewH,window.devicePixelRatio,
      this.qualitySetting==="auto"?"balanced":this.activeTier,this.qualitySetting==="auto");
    if(skipShadowDispose||logical.x!==this.viewW||logical.y!==this.viewH||this.renderer.getPixelRatio()!==display){
      this.renderer.setDrawingBufferSize(this.viewW,this.viewH,display);
      this.canvas.style.width=this.viewW+"px";
      this.canvas.style.height=this.viewH+"px";
    }

    // Preserve the same material programs across all tiers. Moving from an
    // HDR target with sunlight to direct output without shadows required a
    // complete second set of shaders right when the player needed relief.
    const mapSize = this.activeTier === "high" ? 2048 : this.activeTier==="balanced"?1024:512;
    this.arch.studio.shadows.resize(mapSize);
    this.sunLight.shadow.autoUpdate=false;
    this.sunLight.shadow.needsUpdate=true;
    this.lastShade=-1;
    if (this.sunLight.shadow.mapSize.x !== mapSize || this.sunLight.shadow.mapSize.y !== mapSize) {
      this.sunLight.shadow.mapSize.set(mapSize, mapSize);
      if (!skipShadowDispose) {
        this.sunLight.shadow.map?.dispose();
      }
      this.sunLight.shadow.map = null;
    }

    this.postProcessing.syncAtmosphere(this.timeOfDay, this.weather, this.activeTier);
    this.chartDensity=dpr;
    this.postProcessing.setSize(this.viewW, this.viewH, dpr);
  }

  resize(skipShadowDispose = false): void {
    if(this.contextLost)return;
    if(this.cinema)this.cinema.revision=-1;
    this.recovery.reset();
    this.load.reset();
    this.viewW = Math.max(320, window.innerWidth);
    this.viewH = Math.max(240, window.innerHeight);
    const dock=this.viewH<=510?document.getElementById("ys-dock")?.getBoundingClientRect():null;
    this.lowerRail=dock?.height?Math.max(65,Math.min(106,this.viewH-dock.top)):65;
    this.isMobile = this.viewW <= 760;
    this.isCoarse =
      this.isMobile || Boolean(window.matchMedia?.("(pointer: coarse)").matches);
    this.camera.fov = this.isCoarse ? 54 : 44;
    this.camera.aspect = this.viewW / Math.max(1, this.viewH);
    this.camera.updateProjectionMatrix();
    if (!this.userZoomed) {
      const defDist = this.isCoarse ? 10.6 : 9.4;
      this.camDist = defDist;
      this.targetCamDist = defDist;
      this.effectiveCamDist = this.computeClearanceCamDist();
    }
    this.applyQualityTier(skipShadowDispose);
    this.updateCameraTransform();
  }

  dispose(): void {
    this.cancelRelease();
    this.releases.port1.close();this.releases.port2.close();
    this.recovery.reset();
    window.removeEventListener("resize", this.boundResize);
    window.removeEventListener("blur",this.clearInput);
    window.removeEventListener("keydown", this.boundKeyDown);
    window.removeEventListener("keyup", this.boundKeyUp);
    this.canvas.removeEventListener("pointerdown", this.boundPointerDown);
    this.canvas.removeEventListener("touchend",this.finishTouch);
    window.removeEventListener("pointermove", this.boundPointerMove);
    window.removeEventListener("pointerup", this.boundPointerUp);
    window.removeEventListener("pointercancel", this.clearInput);
    this.canvas.removeEventListener("wheel", this.boundWheel);
    this.canvas.removeEventListener("contextmenu", this.boundContextMenu);
    this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.boundContextRestored);

    this.releaseContacts();
    for (const g of this.domGlyphs) g.el.remove();
    for (const st of this.stationBadges.values()) st.el.remove();
    for (const n of this.npcs) {
      n.tagEl.remove();
      n.bubbleEl.remove();
      n.rig.dispose();
    }
    for (const c of this.cats) {
      c.tagEl.remove();
      c.rig.dispose();
    }
    for (const k of this.koiList) k.rig.dispose();
    for (const s of this.peerSlots) {
      s.tagEl.remove();
      s.rig.dispose();
    }
    for(const release of this.costumes.splice(0))release();
    this.observation.dispose();

    this.palms.dispose();
    this.playerRig.dispose();
    this.sitting?.dispose();
    this.party?.dispose();
    this.fishWindow?.dispose();
    this.previewRenderer.dispose();
    this.craneRig.dispose();
    this.lightShaftGeo.dispose();
    this.lightShaftMat.dispose();
    this.pondMirror.dispose();
    this.doves.dispose();
    this.heard.remove();
    this.walkSurface.dispose();
    this.postProcessing.dispose();
    this.arch.dispose();
    this.foliage.dispose();
    if(!this.contextLost)this.renderer.dispose();
  }
}
