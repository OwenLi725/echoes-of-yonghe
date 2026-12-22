import {willowDuet} from "./ui/willowDuet";
import {eaveGallery} from "./ui/eaveGallery";
import {collected,filePrint} from "./rituals/gardenPress";
import {visitBeads} from "./ui/beadRoom";
import {visitLots} from "./ui/lotRoom";
import "./ui/styles.css";
import "./ui/lacquer.css";
import {arrival} from "./ui/arrival";
import "./ui/walkControls.css";
import "./ui/parlor.css";
import {visitGallery} from "./ui/wheelRoom";
import {visitCenser} from "./ui/offerRoom";
import {gateRoom} from "./ui/gateRoom";
import {playInstruments} from "./ui/instrumentRoom";
import {visitTower} from "./ui/towerRoom";
import {StarDial} from "./rituals/sevenStars";
import {skyVisit} from "./ui/skyVisit";
import {markOf} from "./rituals/starPaths";
import {starRoom} from "./ui/starRoom";
import { journeys } from "./data/album";
import { EchoJourney } from "./ui/echoJourney";
import { postcard } from "./ui/postcard";
import {seekClouds} from "./ui/cloudStudy";
import {borrowLight} from "./ui/lanternStudy";
import {visitCourt} from "./ui/northernRoom";

import { SanctuaryAudioEngine } from "./audio/SanctuaryAudio";
import {adjustGarden,gardenLight} from "./calendar/garden";
import {openFourSeasons} from "./ui/fourSeasons";
import { DISCOVERY_BY_ID, type DiscoveryId } from "./data/discoveries";
import {
  createChantingRuntime,
  getChantingSnapshot,
  leaveChantingSession,
  startChantingSession,
  tapChantingInstrument,
} from "./rituals/chantingRitual";
import {
  advancePrayerBead,
  createPrayerBeadsRuntime,
  type PrayerBeadsRuntime,
} from "./rituals/prayerBeads";
import { lightButterLampAt } from "./rituals/tactileRituals";
import { gardenTicket } from "./ui/gardenTicket";
import { outings, tickets } from "./rituals/nineLanterns";
import { SanctuaryStage } from "./scene/SanctuaryStage";
import { createCoPresenceSim } from "./state/coPresenceSim";
import { roomOptions } from "./state/lanRoom";
import { firstRoomLook, visitorNames } from "./state/guestBook";
import { createDefaultPublicLook, publicLooksEqual } from "./state/avatarStudio";
import { DayVisit } from "./scene/DayVisit";
import { daylight } from "./ui/daylight";
import { porcelainRain } from "./ui/porcelainRain";
import { bowlSound } from "./audio/china";
import { createPresenceSync } from "./state/presenceSync";
import {
  TempleSanctuaryStore,
  WISH_FLOAT_MS,
  addWorldMerit,
  applyCoinRegen,
  countDiscoveries,
  collectKeepsakes,
  createPrivateWish,
  sanitizeWishText,
  scatterFeed,
  unlockDiscovery,
} from "./state/sanctuaryStore";
import type {
  CoPresenceMode,
  CoPresenceTraveler,
  FocusDurationMin,
  FocusState,
  FootstepSurface,
  HallKey,
  JournalTab,
  KeepsakeCategory,
  SanctuarySnapshot,
  SanctuaryWishRecord,
  SanctuaryWorldState,
  StationActionKind,
  TimeOfDay,
  WeatherType,
  WorldCatPlacement,
  WorldNpcPlacement,
  WorldStationDef,
  ZoneId,
} from "./types/sanctuary";
import { HudController } from "./ui/hudController";
import {openReunions} from "./ui/reunions";
import {openTogether} from "./ui/together";
import {guests as courtyardGuests} from "./data/reunions";
import {walkTogether} from "./ui/stroll";
import {conversation,promenades,strollFor,type Stroll} from "./data/promenades";
import {openPairBook} from "./ui/pairBook";
import {openStrollBook} from "./ui/strollBook";
import { JournalDialogs } from "./ui/journalDialogs";
import { RitualDialogs } from "./ui/ritualDialogs";
import {walkTime} from "./world/walk";
import { OpenWorldNavGrid } from "./world/navGrid";
import { SCENIC_ZONES, WISHPOND_COVE, WORLD_STATIONS } from "./world/worldLayout";

declare global {
  interface Window {
    __yongheSanctuary?: YongheE2EBridge;
  }
}

export interface YongheE2EBridge {
  snapshot(): SanctuarySnapshot;
  beadFrame():ReturnType<SanctuaryStage["beadFrame"]>;
  lotFrame(hall:HallKey):ReturnType<SanctuaryStage["lotFrame"]>;
  residentFrames():ReturnType<SanctuaryStage["residentFrames"]>;
  wireFrames():ReturnType<SanctuaryStage["wireFrames"]>;
  cameraFrame():ReturnType<SanctuaryStage["cameraFrame"]>;
  hillFrames():ReturnType<SanctuaryStage["hillFrames"]>;
  trayCenters():ReturnType<SanctuaryStage["trayCenters"]>;
  wheelFrames():ReturnType<SanctuaryStage["wheelFrames"]>;
  shoalFrames():ReturnType<SanctuaryStage["shoalFrames"]>;
  censerFrame():ReturnType<SanctuaryStage["censerFrame"]>;
  telescopeFrame():ReturnType<SanctuaryStage["telescopeFrame"]>;
  instrumentFrames():ReturnType<SanctuaryStage["instrumentFrames"]>;
  teleportTo(x: number, z: number): void;
  teleportZone(zone: ZoneId): void;
  walkPathTo(x: number, z: number): boolean;
  setOrbit(yaw: number, pitch: number, dist: number): void;
  reattachCamera(): void;
  openPond(): void;
  closePond(): void;
  throwPondCoin(hit?: boolean): boolean;
  feedPondKoi(): void;
  spinAllPrayerWheels(): void;
  lightAllButterLamps(): void;
  strikeWoodfishOnBeat(): void;
  countPrayerBeads(n?: number): void;
  sendBlessingSpark(): { sent: boolean; targetLabel: string };
  setCoPresenceMode(mode: CoPresenceMode): void;
  openStationDialog(kind: StationActionKind): void;
  openJournalTab(tab: JournalTab, cat?: KeepsakeCategory): void;
  openMap(): void;
  setAtmosphere(time: TimeOfDay, weather: WeatherType): void;
  advanceFocusMs(ms: number): void;
  flush(): Promise<void>;
}

function getEffectiveAtmosphere(world:SanctuaryWorldState){
  return gardenLight(world.settings);
}

function computeFocusState(world: SanctuaryWorldState, nowMs: number): FocusState {
  if (!world.focus) {
    return {
      active: false,
      durationMin: 25,
      startedAtMs: 0,
      endAtMs: 0,
      remainingMs: 0,
      progress: 0,
      kind: "incense",
      label: "一炷香静坐",
    };
  }
  const total = Math.max(1, world.focus.endsAtMs - world.focus.startedAtMs);
  const remainingMs = Math.max(0, world.focus.endsAtMs - nowMs);
  const progress = Math.max(0, Math.min(1, 1 - remainingMs / total));
  return {
    active: remainingMs > 0,
    durationMin: world.focus.durationMin,
    startedAtMs: world.focus.startedAtMs,
    endAtMs: world.focus.endsAtMs,
    remainingMs,
    progress,
    kind: world.focus.kind,
    label: world.focus.label,
  };
}

async function bootstrapSanctuary(): Promise<void> {
  const appRoot = document.getElementById("app");
  if (!appRoot) return;

  appRoot.innerHTML = "";
  const shell = document.createElement("div");
  shell.className = "ys-shell";

  const canvas = document.createElement("canvas");
  canvas.id = "ys-canvas";
  canvas.setAttribute("aria-label", "雍和拾音三维庭院");

  const labelLayer = document.createElement("div");
  labelLayer.id = "ys-label-layer";

  shell.append(canvas, labelLayer);
  appRoot.appendChild(shell);

  const store = new TempleSanctuaryStore();
  const loaded = await store.load();
  const world: SanctuaryWorldState = loaded.world;
  let wishes: SanctuaryWishRecord[] = loaded.wishes;

  const step=arrival();
  await step("gardens");
  const navGrid = new OpenWorldNavGrid();
  const coPresenceSim = createCoPresenceSim(navGrid, world.coPresenceMode);
  let beadsRuntime: PrayerBeadsRuntime = createPrayerBeadsRuntime(
    world.beadCount,
    world.beadRounds,
    world.beadMaterial,
  );
  let chantingRuntime = createChantingRuntime();
  let nearbyStation: WorldStationDef | null = null;
  let realCount = 0;
  let lastMergedPeers: CoPresenceTraveler[] = [];
  let stage: SanctuaryStage;
  let hud: HudController;
  let ritualDialogs: RitualDialogs;
  let journalDialogs: JournalDialogs;

  const audio = new SanctuaryAudioEngine(world.settings.audio, (beatIndex) => {
    stage?.triggerChantingBeat(beatIndex);
  });

  audio.prepare();
  const unlockAudio = (): void => {
    if(audio.ready)return;
    audio.unlock();
    // Align an already open hall (a keyboard first visit, for example)
    // with the actual source of its beat.
    const anchor=audio.getChantingAnchorMs();
    if(chantingRuntime.startedAtMs>0&&chantingRuntime.startedAtMs!==anchor){
      chantingRuntime={...chantingRuntime,startedAtMs:anchor,lastTappedBeatIndex:-1,lastAnsweredBeat:-1,resonanceStreak:0};
    }
  };
  window.addEventListener("pointerdown", unlockAudio);
  window.addEventListener("keydown", unlockAudio, true);

  const saveAll = (): void => {
    stage?.syncHatchlings(world.koi,wishes);
    store.scheduleSave(world, wishes);
  };

  const feedPond = () => {
    const arrived=scatterFeed(world);
    stage.syncPondState(world.koi,wishes);
    stage.feedKoi();
    saveAll();
    syncHud();
    return arrived;
  };

  const awardDiscovery = (id: DiscoveryId): void => {
    const res = unlockDiscovery(world, id, Date.now());
    if (res.unlocked) {
      if(id!=="seven_wheels"&&id!=="four_strings"&&id!=="dipper"&&!id.startsWith("sky_"))audio.playDiscoveryChime();
      const def = DISCOVERY_BY_ID[id];
      hud?.showDiscovery(res.title, res.reward, def.sealText, def.unlockNote);
      if(outings.some(([key])=>key===id)&&tickets(world.discoveries,0).lines)hud?.markTicket(true);
      saveAll();
    }
  };

  const syncHud = (): void => {
    const metrics = stage.getMetrics();
    const { timeOfDay, weather } = getEffectiveAtmosphere(world);
    hud.update({
      zone: world.currentZone,
      coPresenceMode: world.coPresenceMode,
      peerCount: lastMergedPeers.length,
      realCount, score: world.echoScore?.length ?? 0,
      merit: world.merit,
      discoveryCount: countDiscoveries(world),
      timeOfDay,
      weather,
      muted: world.settings.audio.muted,
      coins: world.coins,
    });
    hud.setPondMode(metrics.inPondMode, world.coins);
    const focusState = computeFocusState(world, Date.now());
    hud.setFocusState(focusState);
    audio.setFocusSoftened(focusState.active);
  };

  const rememberCat = (cat:WorldCatPlacement):void => {
    if (!world.pettedCats.includes(cat.id)) {
      world.pettedCats.push(cat.id);
    }
    if (!world.studio.pettedCats.includes(cat.id)) {
      world.studio.pettedCats.push(cat.id);
    }
    if (world.studio.pettedCats.length >= 3) {
      world.studio.hiddenUnlocked = true;
      world.studio.hiddenUnlockReason = "已集齐三只灵猫祝福";
    }
    awardDiscovery(cat.discoveryId);
    addWorldMerit(world, 2);
    saveAll();
    syncHud();
  };

  let lastLight=getEffectiveAtmosphere(world);
  let checkedMinute=-1;
  const applyAtmosphereToStage = (): void => {
    lastLight=getEffectiveAtmosphere(world);
    const {timeOfDay,weather,season}=lastLight;
    document.documentElement.dataset.reduceMotion = String(world.settings.reduceMotion);
    stage.chooseUmbrella(world.settings.paper,world.settings.umbrella);
    stage.syncAtmosphere(
      timeOfDay,
      weather,
      world.litLamps,
      world.settings.reduceMotion,
      world.settings.quality,
      season,
    );
    if (timeOfDay === "dusk" || timeOfDay === "night") {
      awardDiscovery("dusk_lanterns");
    }
    if (weather === "snow") {
      stage.triggerCraneFlyby();
      awardDiscovery("first_snow_crane");
    }
    syncHud();
  };

  // A projected lamp, a keyboard action and the station share one award.
  const igniteLamp=async (index:number):Promise<boolean> => {
    const res=lightButterLampAt(world.litLamps,index);
    if(!res.justLit)return store.persistent;
    world.litLamps=res.next;
    audio.playLampIgnite();
    addWorldMerit(world,3);
    applyAtmosphereToStage();
    if(res.allLit) {
      world.studio.hiddenUnlocked=true;
      world.studio.hiddenUnlockReason ||= "正殿七星长明灯圆满";
      awardDiscovery("seven_lamps");
    }
    saveAll();
    // Commit the new state at the gesture boundary, as in EchoJourney.
    // A rapid reload must not land inside the generic save debounce.
    const saved=store.flush();
    syncHud();
    const ok=await saved;
    if(!document.querySelector("#bronze-view[open]"))
      hud.showToast(ok?`点亮第 ${index+1} 盏酥油灯 · +3 福慧`:"灯火只在这一页保留，尚未保存。");
    return ok;
  };

  const openBeads=(stone=false)=>visitBeads({
    stage,quiet:world.settings.reduceMotion,
    dark:["dusk","night"].includes(getEffectiveAtmosphere(world).timeOfDay),
    initial:beadsRuntime,sampleStone:stone,
    unlocked:world.studio.xiexiuUnlocked,
    seek(){
      if(!stage.visitKeeper())hud.showToast("暂时走不通，可以从地图去御碑亭。");
      else if(!document.querySelector('dialog[open][data-mode="npc"]'))hud.showToast("去御碑亭找奇门居士");
    },
    capture:name=>postcard(canvas,name,()=>stage.drawStill()),
    hear:(m,n,quarter)=>audio.playBeadClick(m,n,quarter),
    save(next,merit,steps=0){
      beadsRuntime=next;
      world.beadMaterial=next.material;
      world.beadCount=next.count;
      world.beadRounds=next.rounds;
      if(next.rounds>0)collectKeepsakes(world);
      world.stats.beadsTotal+=steps;
      if(merit)addWorldMerit(world,merit);
      saveAll();syncHud();
    },
    flush:()=>store.flush(),
    leave(next,failed){
      beadsRuntime.breathEnabled=next.breathEnabled;
      if(failed)hud.showToast("念珠进度尚未保存，暂时留在这一页。");
    },
  });

  const openLots=(hall:HallKey)=>visitLots({
    stage,world,
    rattle:(energy,pan)=>audio.playBambooRattle(energy,pan),
    capture:name=>postcard(canvas,name,()=>stage.drawStill()),
    keepsakes:id=>journalDialogs.openJournal("keepsakes",world,wishes,"bracelet",id),
    walk(id,title){
      const stop=WORLD_STATIONS.find(st=>st.id===id);
      if(!stop||!stage.poemPath(stop)){
        hud.showToast("这里暂时走不通，可以从地图上另选一条路。");
        return;
      }
      hud.showToast("循诗而行 · "+title);
    },
    record(ticket,at){
      const hallKey=ticket.hallKey;
      const rec = {
        id: `${hallKey}-${at}`,
        hallKey,
        lotId: ticket.verse.id,
        lotNumber: ticket.verse.number,
        grade: ticket.verse.grade,
        title: ticket.verse.name,
        hexagramNumber: ticket.verse.hexagram.number,
        drawnAtMs: at,
      };
      world.todayFortunes[hallKey] = rec;
      world.fortuneHistory = [rec, ...world.fortuneHistory].slice(0, 60);
      addWorldMerit(world, 4);
      awardDiscovery("fortune_drawn");
      if (ticket.verse.grade === "上上签") {
        world.studio.hiddenUnlocked = true;
        world.studio.hiddenUnlockReason = `抽中${ticket.verse.number}（上上签）`;
      } else if (ticket.verse.grade === "下签") {
        world.studio.xiexiuUnlocked = true;
        world.studio.xiexiuUnlockReason = `抽中${ticket.verse.number}（下签）`;
      }
      saveAll();
      const stored=store.flush();
      syncHud();
      return stored;
    }
  },hall);

  const dial=new StarDial(!!world.discoveries.dipper);
  const handleStationActivate = (station: WorldStationDef): void => {
    if(station.kind==="rain_music"){
      stage.cancelWalk();
      rainConcert(station.zone);
      return;
    }
    if(stage.approach(station))return;
    if (station.discoveryId) {
      awardDiscovery(station.discoveryId);
    }
    switch (station.kind) {
      case "cloud_light":
        seekClouds({
          stage,seen:world.cloudLight??0,quiet:world.settings.reduceMotion,
          temporary:!store.persistent,
          play:(form,step,pan)=>audio.playCloud(form,step,pan),
          music:()=>audio.playScroll(),
          muted:()=>world.settings.audio.muted||world.settings.audio.sfx===0,
          save(mask){
            world.cloudLight=(world.cloudLight??0)|mask;
            saveAll();syncHud();return store.flush();
          }
        });
        break;
      case "wood_hill":
        borrowLight({
          stage,seen:world.hillLights??0,temporary:!store.persistent,
          play:i=>audio.playMountain(i),
          music:()=>audio.playOnMountain(),
          muted:()=>world.settings.audio.muted||world.settings.audio.sfx===0,
          save(mask){
            world.hillLights=(world.hillLights??0)|mask;
            saveAll();syncHud();return store.flush();
          }
        });
        break;
      case "plaque":
        ritualDialogs.openPlaqueDialog(station);
        break;
      case "welcoming":
        gateRoom({
          stage,
          photo:name=>postcard(canvas,name,()=>stage.drawStill()),
          pluck(i,power){stage.pluckWire(i,power);audio.playWire(i,power)},
          muted:()=>world.settings.audio.muted||world.settings.audio.sfx===0,
          earned:()=>!!world.discoveries.four_strings,
          award(){
            awardDiscovery("four_strings");
            saveAll();syncHud();
            return store.flush();
          }
        },station.gateView??"smile");
        break;
      case "flower_offering":
      case "roof_bells":
      case "great_image":
        visitCourt({
          stage,
          play(i){stage.ringEave(i);audio.playEaveTone(i)},
          phrase:station.phrase,
          mountain:()=>handleStationActivate(WORLD_STATIONS.find(s=>s.kind==="wood_hill")!),
          async complete(id,display){
            if(display)world.vase=display;
            awardDiscovery(id);
            saveAll();
            syncHud();
            return store.flush();
          },
          postcard:name=>postcard(canvas,name,()=>stage.drawStill()),
          muted:()=>world.settings.audio.muted||world.settings.audio.sfx===0,
          saved:()=>world.vase,
          earned:id=>!!world.discoveries[id]
        },station.kind,station.view);
        break;
      case "tea_ritual":
        ritualDialogs.openTeaRitualDialog(world);
        break;
      case "wish_lantern":
        ritualDialogs.openWishComposer(station.id==="st_willow_jetty");
        break;
      case "enter_pond":
        stage.enterPondMode();
        awardDiscovery("pond_visit");
        syncHud();
        break;
      case "incense":
        offerIncense();
        break;
      case "bell":
      case "drum":
        visitTower({
          stage,
          muted:()=>world.settings.audio.muted||world.settings.audio.sfx===0,
          photo:name=>postcard(canvas,name,()=>stage.drawStill()),
          bell(power){
            world.bellRings++;
            const delay=stage.triggerBellRing(power);
            audio.playBellStrike(power,delay);
            addWorldMerit(world,3);
            awardDiscovery("morning_bell");
            saveAll();syncHud();
          },
          drum({x,y,rim}){
            world.drumBeats++;
            const delay=stage.triggerDrumHit(rim,x,y);
            audio.playDrumStrike(rim,x,delay);
            addWorldMerit(world,3);
            awardDiscovery("evening_drum");
            saveAll();syncHud();
          }
        },station.kind);
        break;
      case "fortune": {
        const hk: HallKey = station.hallKey === "career" || station.hallKey === "love" ? station.hallKey : "luck";
        openLots(hk);
        break;
      }
      case "beads":
        openBeads();
        break;
      case "prayer_wheel":
        visitGallery({
          stage,
          blessed:!!world.discoveries.seven_wheels,
          meet(){
            if(!stage.visitKeeper("monk_qingfeng_court"))hud.showToast("清风法师就在东廊西头，沿着经筒走过去吧。");
          },
          capture:name=>postcard(canvas,name,()=>stage.drawStill()),
          flush:()=>store.flush(),
          silent:()=>world.settings.audio.muted||world.settings.audio.sfx===0
        });
        break;
      case "keepsake":
        journalDialogs.openJournal("keepsakes", world, wishes, "bracelet");
        break;
      case "stargazing":
        skyVisit({
          stage,quiet:world.settings.reduceMotion,
          done:i=>Boolean(world.discoveries[markOf[i]]),
          sound:i=>audio.singStar(i),
          restore:()=>getEffectiveAtmosphere(world),
          complete(i){
            awardDiscovery(markOf[i]);
            saveAll();syncHud();return store.flush();
          },
          photo:name=>postcard(canvas,name,()=>stage.drawStill()),
        });
        break;
      case "keepsake_xiexiu":
        starRoom({
          stage,dial,quiet:world.settings.reduceMotion,
          sound:i=>audio.singStar(i),
          turn:b=>audio.playBeadClick("jade",b*17+3,false),
          complete(){
            if(!world.studio.xiexiuUnlocked){
              world.studio.xiexiuUnlocked=true;
              world.studio.xiexiuUnlockReason="在天机阁拼出北斗七星";
            }
            awardDiscovery("dipper");
            saveAll();syncHud();return store.flush();
          },
          photo:name=>postcard(canvas,name,()=>stage.drawStill()),
          vault:()=>journalDialogs.openJournal("keepsakes",world,wishes,"xiexiu","xx-poju"),
        });
        break;
      case "butter_lamp": {
        const nextUnlit = world.litLamps.findIndex((lit) => !lit);
        if (nextUnlit === -1) {
          hud.showToast("七盏酥油灯都已点亮。");
          return;
        }
        igniteLamp(nextUnlit);
        break;
      }
      case "stele":
        ritualDialogs.openSteleRubbingDialog(world);
        break;
      case "focus":
        journalDialogs.openFocusDialog("incense", computeFocusState(world, Date.now()));
        break;
    }
  };

  const handleNpcAction = (npc: WorldNpcPlacement,phrase?:number): void => {
    if(npc.destination){
      const [x,z]=npc.destination;
      if(!stage.walkPathTo(x,z,-2))hud.showToast("这条小路暂时走不通，换个位置试试。");
      return;
    }
    switch (npc.actionKind) {
      case "flower_offering":
      case "roof_bells":
      case "great_image":{
        const site=WORLD_STATIONS.find(s=>s.kind===npc.actionKind);
        if(site)handleStationActivate({...site,view:npc.view,phrase});
        break;
      }
      case "tea":
        ritualDialogs.openTeaRitualDialog(world);
        break;
      case "pond":
        ritualDialogs.openWishComposer();
        break;
      case "incense":
        offerIncense();
        break;
      case "fortune":
        openLots("luck");
        break;
      case "keepsake":
        journalDialogs.openJournal("keepsakes", world, wishes, "bracelet");
        break;
      case "stele":
        ritualDialogs.openSteleRubbingDialog(world);
        break;
      case "focus":
        journalDialogs.openFocusDialog("incense", computeFocusState(world, Date.now()));
        break;
      case "chant":
        openInstruments();
        break;
    }
  };

  const handleWoodfishTap = (instrument: "woodfish" | "bowl") => {
    const insideHall = world.currentZone === "main_hall_sutra";
    stage.playInstrument(instrument);
    const res = tapChantingInstrument(chantingRuntime, instrument, Date.now());
    chantingRuntime = res.runtime;

    if (instrument === "bowl") {
      audio.playSingingBowl();
      world.stats.bowlHits += 1;
    } else {
      audio.playWoodenFish(res.beatInfo.onBeat);
    }

    if (insideHall && res.beatInfo.onBeat && res.fresh) {
      world.chantOnBeatTotal += 1;
      world.chantBestStreak = Math.max(world.chantBestStreak, res.beatInfo.streak);
      if (res.beatInfo.streak >= 5) {
        stage.consecrateChant();
        awardDiscovery("sutra_harmony");
      }
    }
    addWorldMerit(world, res.beatInfo.meritEarned);
    saveAll();
    syncHud();
    const snap = getChantingSnapshot(chantingRuntime, Date.now());
    hud.setChantingState(snap, insideHall);
    return res.beatInfo;
  };

  const offerIncense=()=>visitCenser({
    stage,quiet:world.settings.reduceMotion,
    capture:title=>postcard(canvas,title,()=>stage.drawStill()),
    sound(cue){
      if(cue==="lift")audio.playBambooRattle();
      if(cue==="fire")audio.playLampIgnite();
      if(cue==="waft")audio.playLeafRustle();
      if(cue==="prayer")audio.playSingingBowl();
    },
    offered(){
      world.incenseLitCount++;
      world.incenseActiveUntilMs=Date.now()+180_000;
      stage.rememberIncense(world.incenseActiveUntilMs);
      addWorldMerit(world,6);
      awardDiscovery("three_incense");
      audio.playDiscoveryChime();
      saveAll();syncHud();
      return store.flush();
    },
  });
  const openInstruments=()=>{
    if(!chantingRuntime.startedAtMs)chantingRuntime.startedAtMs=audio.getChantingAnchorMs();
    playInstruments({
      stage, hall:world.currentZone==="main_hall_sutra",lit:!!world.discoveries.sutra_harmony,
      muted:world.settings.audio.muted||!world.settings.audio.sfx,
      motion:!world.settings.reduceMotion,
      read:()=>getChantingSnapshot(chantingRuntime,Date.now()),
      tap:handleWoodfishTap,
      picture:name=>postcard(canvas,name,()=>stage.drawStill()),
    });
  };

  function meetFriends(ids:readonly string[]){
    for(const id of ids){
      if(world.talkedNpcs.includes(id))continue;
      world.talkedNpcs.push(id);
      addWorldMerit(world,2);
    }
    if(world.talkedNpcs.length>=3)awardDiscovery("pilgrim_bond");
  }

  await step();
  stage = await SanctuaryStage.create(canvas,labelLayer,step,{
    onObserve: (place) => audio.playAltarChime(place),
    onCloseupCard: name => postcard(canvas,name,()=>stage.drawStill()),
    onZoneChange(zone: ZoneId) {
      hud?.clearDiscovery();
      world.currentZone = zone;
      if (!world.visitedZones.includes(zone)) {
        world.visitedZones.push(zone);
      }
      const zDef = SCENIC_ZONES[zone];
      if (zDef?.discoveryId) {
        awardDiscovery(zDef.discoveryId);
      }
      if (zone === "main_hall_sutra") {
        chantingRuntime = startChantingSession(chantingRuntime, audio.getChantingAnchorMs(), 0);
      } else if (chantingRuntime.joined) {
        chantingRuntime = leaveChantingSession(chantingRuntime);
      }
      hud.setChantingState(
        getChantingSnapshot(chantingRuntime, Date.now()),
        zone === "main_hall_sutra",
      );
      saveAll();
      syncHud();
    },

    onStationActivate(station: WorldStationDef) {
      handleStationActivate(station);
    },

    onShowpiece(item){
      journalDialogs.openJournal("keepsakes",world,wishes,item.category,item.id);
    },
    onListen:key=>stroll(key,false,true),
    onBowChange(active){
      const control=shell.querySelector('[data-testid="dock-bow-btn"]');
      if(active)control?.setAttribute("aria-busy","true");
      else control?.removeAttribute("aria-busy");
    },
    onNpcClick(npc: WorldNpcPlacement) {
      meetFriends([npc.id]);
      const stroll=strollFor(npc.id);
      if(stroll){
        const visited=world.sharedWalks?.includes(stroll.key)??false;
        npc=conversation(npc,visited,!visited&&stage.inCompany(stroll.key));
      }
      const { timeOfDay } = getEffectiveAtmosphere(world);
      const evening= npc.id==="hermit_qimen"&&(timeOfDay==="dusk"||timeOfDay==="night");
      const firstStone=evening&&!world.studio.xiexiuUnlocked;
      if(firstStone){
        world.studio.xiexiuUnlocked = true;
        world.studio.xiexiuUnlockReason = "暮夜拜访奇门居士";
        audio.playDiscoveryChime();
      }
      saveAll();
      syncHud();
      if(firstStone)void store.flush();
      if(npc.id==="monk_qingfeng_court"&&world.discoveries.seven_wheels){
        audio.playBlessingChime();
        ritualDialogs.openNpcDialog({...npc,
          greeting:"还记得七只经筒一起响的那一刻吗？",
          loreLines:["头一只快停了，末一只正转得欢。七个声音，刚刚好凑到一起。"],
          rumorLine:"愿你牵挂的人，远行时有人相送，归来时有人留灯。",
          actionLabel:"再去转一回",
        },false,true);
      }else ritualDialogs.openNpcDialog(npc,evening);
    },

    onCatReply(cat){
      audio.playCatPurr(cat.id);
      if(!world.pettedCats.includes(cat.id)||!world.studio.pettedCats.includes(cat.id))rememberCat(cat);
    },
    onCatWait(cat){hud.showToast(cat.name+"停下来看了看，等它走近再试试")},
    onCompanionView(){shell.querySelector<HTMLButtonElement>('#ys-view[aria-pressed="true"]')?.click()},
    onCatPet(cat: WorldCatPlacement) {
      audio.playCatPurr(cat.id);
      rememberCat(cat);
      ritualDialogs.openCatDialog(cat);
    },

    onPrayerWheelSpin(index, justResonated, _count, power) {
      audio.playPrayerWheelChime(index, justResonated,power);
      if (justResonated) {
        world.sevenWheelsCount += 1;
        world.studio.wheelSpins += 1;
        addWorldMerit(world, 6);
        awardDiscovery("seven_wheels");
        saveAll();
        syncHud();
      }
    },

    onButterLampClick: igniteLamp,

    onWoodfishCanvasClick(instrument: "woodfish" | "bowl") {
      handleWoodfishTap(instrument);
    },

    onFlute(note,length,level,pan,lesson){audio.flute(note,length,level,pan,lesson)},
    onWings(from,to,power){audio.playWings(from,to,power)},
    onSweep(strength,pan){
      audio.playLeafRustle(.622*strength,pan,true);
    },

    onLeafBurst(count,playSound) {
      world.leavesScattered += count;
      if(playSound)audio.playLeafRustle();
      if (world.leavesScattered >= 15) {
        awardDiscovery("leaf_whirl");
      }
      saveAll();
    },

    onFootstep(interior: boolean, surface: FootstepSurface, contact) {
      audio.playFootstep(interior, surface, contact);
    },

    onNearbyStationChange(station: WorldStationDef | null) {
      nearbyStation = station;
      hud.setNearbyStation(station);
    },

    onCameraDetachChange(detached: boolean) {
      hud.setCameraDetached(detached);
    },

    onPondCoinLand(hitBowl: boolean) {
      world.stats.coinsThrown += 1;
      if (hitBowl) {
        world.combo += 1;
        world.bestCombo = Math.max(world.bestCombo, world.combo);
        world.stats.bowlHits += 1;
        const gain = 3 + Math.min(4, world.combo);
        addWorldMerit(world, gain);
        awardDiscovery("pond_bowl_hit");
        hud.showToast(`铜钱入盏 · 连中 ${world.combo} · +${gain} 福慧`);
      } else {
        world.combo = 0;
        addWorldMerit(world, 1);
        hud.showToast("铜钱落水，下次试着让光点落在盏里 · +1 福慧");
      }
      audio.playCoinSplash(hitBowl, world.combo);
      saveAll();
      syncHud();
    },

    onPondLanternInspect(id) {
      const record=wishes.find(w=>w.id===id);
      if(record)ritualDialogs.openLetter(record);
    },

    onPondSwipeToss(dx: number, power: number) {
      if (world.coins <= 0) {
        hud.showToast("铜钱用完了，每 45 秒会添一枚。");
        return;
      }
      if (stage.flickCoin(dx, power)) {
        world.coins -= 1;
        saveAll();
        syncHud();
      }
    },

    onBlessingArrive() {
      audio.playBlessingChime();
    },

    onContextLostChange(lost: boolean) {
      if (lost) {
        hud.showToast("画面暂时中断，正在恢复…");
      } else {
        hud.showToast("画面已恢复。");
      }
    },
  }).catch(error=>{
    window.removeEventListener("pointerdown",unlockAudio);
    window.removeEventListener("keydown",unlockAudio,true);
    audio.dispose();
    store.close();
    throw error;
  });

  if(world.discoveries.sutra_harmony)stage.consecrateChant();

  const leaveWaterForRoute = () => {
    if (!stage.pondActive) return;
    stage.exitPondMode();
    stage.setOrbit(0, .155, 9.4);
    syncHud();
  };

  const echo = new EchoJourney({
    stage,season:()=>lastLight.season,
    scoreBus:()=>audio.openScore(),
    listen:active=>audio.listenToScore(active),
    walk: (x,z,stop)=>{ leaveWaterForRoute(); return stage.walkPathTo(x,z,stop); },
    cancel: ()=>stage.cancelWalk(),
    load: ()=>world.echoScore ?? [],
    save: score=>{world.echoScore=[...score]; collectKeepsakes(world); saveAll(); void store.flush(); syncHud();},
    audio: ()=>world.settings.audio
  });

  function groupPicture(here=false,from?:string){
    if(!stage.forPortrait){
      hud.showToast("回到院里就能合影。");return;
    }
    openTogether(stage,{
      roster:()=>stage.companionsForPhoto(world),
      place:SCENIC_ZONES[world.currentZone].shortName,from,
      season:here?4:["spring","summer","autumn","winter"].indexOf(lastLight.season),
      purr:cat=>audio.playCatPurr(cat),
      visit:()=>sitTogether(from)
    });
  }
  const openPicture = () => postcard(canvas,SCENIC_ZONES[world.currentZone].shortName,()=>stage.drawStill(),
    stage.forPortrait?()=>groupPicture(true):undefined,
    stage.forPortrait?()=>stage.drawQuietStreet():undefined);
  const openSeasons=(portrait=false)=>openFourSeasons({
    portrait,
    stage,name:SCENIC_ZONES[world.currentZone].shortName,selected:lastLight.season,
    end(keep){
      stage.endSeasonView(keep??lastLight.season);
      if(!keep)return;
      world.settings=adjustGarden(world.settings,{season:keep});
      applyAtmosphereToStage();
      saveAll();
      void store.flush();
    }
  });

  let needsOutfit = loaded.firstVisit;
  const room = roomOptions(peers => {
    if (!needsOutfit) return;
    needsOutfit = false;
    if (world.studio.studioCompleted || !publicLooksEqual(world.studio.look, createDefaultPublicLook())) return;
    world.studio.look = firstRoomLook(peers);
    stage.syncAvatarLook(world.studio.look);
    saveAll();
    void store.flush();
  });
  let aliases = new Map<string, string>();
  const startPresence = () => createPresenceSync({
    ...room,
    now: () => Date.now(),
    onPeersChange(peers) {
      if (!presenceSync) return;
      const me = presenceSync.presenceId;
      aliases = visitorNames([me, ...peers.map(p => p.presenceId)]);
      hud.guestAlias = peers.length ? aliases.get(me) ?? "" : "";
      hud.showTravelers(world.coPresenceMode, peers.length);
    },
    onPeerSnapshot: () => world.coPresenceMode==="solo" ? null : {...stage.publicPose(),look:world.studio.look},
  });
  let presenceSync = world.coPresenceMode === "solo" ? null : startPresence();
  presenceSync?.requestPoses();

  const sendCatHome=(who:WorldCatPlacement)=>{
    if(stage.companion?.id!==who.id)return;
    stage.stopCatWalk();
    hud.showToast(who.name+"回去了，下次见");
  };
  const showCatBook=()=>{
    if(!stage.companion||document.querySelector("dialog[open]"))return;
    const season=["spring","summer","autumn","winter"].indexOf(lastLight.season);
    openPairBook(stage,Math.max(0,season),sendCatHome,id=>audio.playCatPurr(id));
  };
  const toggleMute=()=>{
    world.settings.audio.muted=!world.settings.audio.muted;
    audio.applySettings(world.settings.audio);
    saveAll();
    syncHud();
  };
  hud = new HudController(shell, {
    onJourney: () => echo.open(),
    onTicket: () => showTicket(),
    onInspect: () => stage.inspectAltar(),
    onPicture: openPicture,
    onPairBook: showCatBook,
    onSeasons:()=>openSeasons(),
    onView: () => stage.changeView(),
    onVisitPond() {
      stage.enterPondMode(); awardDiscovery("pond_visit"); syncHud();
    },
    onOpenMap() {
      const m = stage.getMetrics();
      journalDialogs.openMapDialog(world, {
        playerX: m.playerWorldPos.x,
        playerZ: m.playerWorldPos.z,
        peers: lastMergedPeers,
        alias: hud.guestAlias,
        pathTo: (x, z) => navGrid.findPath(m.playerWorldPos.x, m.playerWorldPos.z, x, z),
        meet(id) {
          const companion = lastMergedPeers.find(peer => peer.id === id && peer.source === "broadcast");
          if (!companion || world.coPresenceMode === "solo") {
            hud.showToast("对方已离开庭院。");
            return;
          }
          leaveWaterForRoute();
          const result = stage.meetVisitor(companion);
          hud.showToast(result === "near" ? companion.label + "就在身边。" :
            result === "walking" ? "正走向" + companion.label + "所在的位置。移动可停下。" : "暂时找不到路，试着换个位置。");
        },
      });
    },
    onOpenJournal(tab = "discoveries") {
      journalDialogs.openJournal(tab, world, wishes);
    },
    onOpenSettings() {
      journalDialogs.openSettingsDialog(world);
    },
    onOpenFocus() {
      journalDialogs.openFocusDialog("incense", computeFocusState(world, Date.now()));
    },
    onCycleCoPresence() {
      const order: readonly CoPresenceMode[] = ["sparse", "festive", "solo"];
      const next = order[(order.indexOf(world.coPresenceMode) + 1) % order.length];
      world.coPresenceMode = next;
      coPresenceSim.setMode(next);
      const label = next === "sparse" ? "闲游 (12)" : next === "festive" ? "灯会 (24)" : "独行 (0)";
      hud.showToast(`虚拟访客 · ${label}`);
      saveAll();
      syncHud();
    },
    onGreet() {
      const response=stage.triggerGreet((x,z)=>{coPresenceSim.triggerReciprocalBow(x,z,8)});
      if(response){
        world.stats.greetingsSent += 1;
        addWorldMerit(world, 1);
        audio.playBlessingChime();
        hud.showToast(response);
        saveAll();
        syncHud();
      }
    },
    onBow() {
      const notice=stage.triggerBow(place=>{
        const m=stage.getMetrics().playerWorldPos;
        const bowed=coPresenceSim.triggerReciprocalBow(m.x,m.z,9,place);
        world.stats.bowsSent+=1;
        addWorldMerit(world,1);
        const title=place?.tag??"虔诚礼拜";
        hud.showToast(bowed?title+"，"+bowed+" 位香客随喜合十":title);
        saveAll();
        syncHud();
      });
      if(notice)hud.showToast(notice);
    },
    onOpenWoodfish() {
      openInstruments();
    },
    onOpenBeads() {
      openBeads();
    },
    onSendBlessing() {
      const res = stage.sendBlessingSpark();
      if (res.sent) {
        if(res.pilgrim){
          const pose=stage.publicPose();
          coPresenceSim.receiveBlessingTarget(pose.x,pose.z,res.pilgrim);
        }
        world.blessingsSent += 1;
        addWorldMerit(world, 1);
        audio.playBlessingChime();
        const label = res.targetLabel;
        hud.showToast(`微光飞向${label} · 随喜 +1`);
        saveAll();
        syncHud();
      } else {
        hud.showToast("请稍候，再送出下一份祝福。");
      }
    },
    onActivateNearbyStation() {
      if (nearbyStation) {
        handleStationActivate(nearbyStation);
      }
    },
    onRecenterCamera() {
      stage.reattachCamera();
    },
    onExitPond() {
      stage.exitPondMode();
      syncHud();
    },
    onPondToss() {
      if (world.coins <= 0) {
        hud.showToast("铜钱用完了，每 45 秒会添一枚。");
        return;
      }
      if (stage.flickCoin(0, 1)) {
        world.coins -= 1;
        saveAll();
        syncHud();
      }
    },
    onPondFeed() {
      const more=feedPond();
      hud.showToast(more?"池里多了一尾锦鲤，去游记里认识它吧。":"鱼食洒下了，看看谁游得最快 · +1 福慧");
    },
    onPondWish() {
      ritualDialogs.openWishComposer();
    },
    onCancelFocus() {
      world.focus = null;
      saveAll();
      syncHud();
      hud.showToast("已结束专注。");
    },
    onToggleMute:toggleMute,
    onJoystickMove(dx, dz) {
      stage.setJoystickVector(dx, dz);
    },
  });

  stage.rememberIncense(world.incenseActiveUntilMs);
  stage.hangSheets(world.printBook);
  stage.thread({active:world.beadCount,material:world.beadMaterial,breath:-1,touched:0,partial:0,quarter:0,engaged:false});
  const unfoldWalk=(initial:Stroll|undefined,leave:()=>void)=>{
    openStrollBook(world.sharedWalks??[],initial,{
      temporary:!store.persistent,
      journey:id=>{leave();stroll(id,true)},
      sound:pan=>audio.playLeafRustle(.51,pan),
    });
  };
  const sitTogether=(id?:string)=>openReunions(stage,world,id,{
    group:who=>groupPicture(false,who),
    purr:cat=>audio.playCatPurr(cat),
    notes:(who,leave)=>unfoldWalk(strollFor(who)?.key,leave),
    album:()=>journalDialogs.openJournal("discoveries",world,wishes),
    go:(who,walk)=>{
      leaveWaterForRoute();
      const here=stage.findResident(who.id,walk);
      if(!here)hud.showToast("这里暂时走不通，换个位置再试试。");
      else if(walk&&!document.querySelector("dialog[open]"))hud.showToast("去找"+who.name);
      else if(!walk&&"coatKind" in who)hud.showToast("轻点"+who.name+"，摸摸它的头。");
      syncHud();
    }
  });

  function stroll(id:Stroll,fromBook=false,rain=false){
    leaveWaterForRoute();
    const guided=stage.accompany(id,fromBook,rain);
    if(!guided){hud.showToast("这会儿走不开，等一下再来吧。");return}
    walkTogether(guided,{
      onFinish(item){
        const seen=world.sharedWalks??=[];
        if(!seen.includes(item.key)){
          seen.push(item.key);
          meetFriends(item.cast);
          audio.playDiscoveryChime();saveAll();syncHud();void store.flush();
        }
      },
      onPhoto:item=>postcard(canvas,item.title,()=>stage.drawStill()),
      onNotes:(item,end)=>unfoldWalk(item.key,end),
      onExit(){stage.endStroll();syncHud()},
    });
  };

  ritualDialogs = new RitualDialogs(shell, {
    onStroll:stroll,
    underEaves:()=>getEffectiveAtmosphere(world).weather==="rain",
    onListen:key=>stroll(key,true,true),
    onReunion:sitTogether,
    onBlackStone(){openBeads(true)},
    onSteleZone(zone){stage.framePress(zone)},
    onSteleGesture(x,y,z){stage.detailGesture(x,y,z)},
    onSteleProgress(book,reason) {
      if(reason==="finish"||reason==="dab"||reason==="chop")audio.playInkDab();
      const fresh=filePrint(world,book,reason);
      if(reason!=="dab")stage.hangSheets(world.printBook);
      if(fresh){
        addWorldMerit(world, 8);
        awardDiscovery("stele_rubbing");
        if(collected(book)===4)awardDiscovery("garden_blocks");
        syncHud();
      }
      saveAll();
    },
    onDetail(subject){ stage.viewDetail(subject) },
    onPortrait(canvas,who){stage.portrait(canvas,who)},
    onAnswer(line,beat,sound){
      stage.answer(line,beat);
      switch(sound){
        case "sweep":audio.playLeafRustle(.69,-.3,true);break;
        case "breeze":audio.playLeafRustle(.42,.55);break;
        case "sip":audio.playTea("sip",.702);break;
        case "pour":audio.playTea("water",.513);break;
        case "ring":audio.playEaveTone(2);break;
        case "click":audio.playBeadClick("sandalwood",7,false);break;
        case "knock":audio.playWoodenFish(false);break;
        case "ripple":audio.playCoinSplash(false,0);break;
        case "purr":audio.playCatPurr("suyou");break;
        case "paws":audio.playCatPurr("xuanmo");break;
        case "ink":audio.playInkDab();break;
        case "lamp":audio.playLampIgnite();break;
        case "turn":audio.playPrayerWheelChime(4,false,5);break;
      }
    },
    onStroke(cat){stage.strokeCat();audio.playCatPurr(cat.id)},
    onOffer(cat){
      const hint=stage.offerHand(cat);
      if(hint)hud.showToast(hint);
    },
    onNotice(x,y,near){stage.noticeHand(x,y,near)},
    onTrail(who){stage.followCat(who)},
    walkingWith:who=>stage.companion?.id===who.id,
    onCompany(who){
      if(stage.companion?.id===who.id){
        sendCatHome(who);
      }else{
        stage.walkBeside(who);
        hud.showToast(who.name+"跟上来了，点爪印看足迹，按 K 陪它玩");
      }
    },
    onPart(who){stage.part(who)},
    onDuet(){joinXiaoman()},
    onPhrase(variation,cue){stage.rehearse(variation,cue)},
    onTeaSession(visit){stage.teaSession(visit)},
    onTeaSound(tone,strength){audio.playTea(tone,strength)},
    onTeaComplete(blend) {
      world.teaBrewCount += 1;
      const leaves=world.teaLeaves??=[0,0,0];
      leaves[blend]||=Date.now();
      collectKeepsakes(world);
      addWorldMerit(world, 5);
      hud.showToast("茶笺已收进游记 · +5 福慧");
      saveAll();
      syncHud();
      return leaves[blend];
    },
    onReadBook(){journalDialogs.openJournal("wishes",world,wishes)},
    onLetterPreview(view){stage.previewLight(view)},
    async onSubmitWish(text, style) {
      const nowMs = Date.now();
      const clean = sanitizeWishText(text) || "岁岁平安，心灯常明";
      const rec = createPrivateWish(clean, style, world.currentZone, nowMs);
      rec.expiresAtMs = nowMs + WISH_FLOAT_MS;
      wishes = [rec, ...wishes];
      world.stats.wishesMade += 1;
      addWorldMerit(world, 5);
      if (!stage.pondActive) stage.enterPondMode();
      awardDiscovery("pond_lantern");
      stage.syncPondState(world.koi, wishes);
      stage.welcomeLight();
      audio.playBlessingChime();
      saveAll();
      const saved = await store.flush();
      hud.showToast(saved ? "莲灯入水 · 三天后仍可在游记里读到心愿" : "心愿暂存于本页，请勿关闭");
      syncHud();
    },
    onNpcAction(npc,phrase) {
      handleNpcAction(npc,phrase);
    },
    onOpenFocusFromTea() {
      journalDialogs.openFocusDialog("tea", computeFocusState(world, Date.now()));
    },
  });

  const seeTheDay=()=>{
    if(document.querySelector("dialog[open]"))return;
    const view=new DayVisit(world.settings.reduceMotion,lastLight.season);
    if(!stage.enterDay(view))return;
    daylight(view,{
      audio,
      photo:place=>postcard(canvas,place,()=>stage.drawStill()),
      leave:journey=>{
        stage.leaveDay();
        if(journey){
          leaveWaterForRoute();
          stage.stayAt(journey);
        }
        syncHud();
      }
    });
  };
  const joinXiaoman=()=>{
    if(document.querySelector("dialog[open]"))return;
    const view=stage.atWillow();
    if(!view)return;
    willowDuet(view,{
      audio,unlockAudio,toggleMute,
      photo:label=>postcard(canvas,label,()=>stage.drawStill()),
      leave:()=>{stage.leaveDay();syncHud()}
    });
  };
  const highWalk=()=>{
    if(document.querySelector("dialog[open]"))return;
    const visit=stage.findGuardians();
    if(!visit)return;
    eaveGallery(visit,{
      audio,unlockAudio,toggleMute,
      photo:label=>postcard(canvas,label,()=>stage.drawStill()),
      leave:()=>{stage.leaveDay();syncHud()}
    });
  };
  const rainConcert=(zone?:ZoneId)=>{
    if(document.querySelector("dialog[open]"))return;
    const view=stage.playTheRain((...voice)=>{
      const out=audio.instrumentOutput();
      if(out&&!world.settings.audio.muted&&world.settings.audio.sfx>0)
        bowlSound(out,out.context.currentTime,...voice);
    },zone);
    if(!view)return;
    porcelainRain(view,{
      audio,unlockAudio,toggleMute,
      photo:label=>postcard(canvas,label,()=>stage.drawStill()),
      leave:()=>{stage.leaveDay();syncHud()}
    });
  };
  function followClue(id:DiscoveryId,walk:boolean){
    const spot=journeys[id];
    if(!walk&&spot.open==="weather"){
      journalDialogs.openSettingsDialog(world);return;
    }
    if(!walk&&spot.open==="echo"){
      echo.open();return;
    }
    leaveWaterForRoute();
    if(spot.cat){
      if(stage.findCat(spot.cat,walk)){
        if(walk)hud.showToast("一起去"+spot.label);
        return;
      }
    }
    if(walk){
      const path=stage.walkPathTo(spot.x,spot.z,-2);
      hud.showToast(path?"正走向"+spot.label:"暂时走不通，试试从游记直接前往。");
      return;
    }
    stage.teleportTo(spot.x,spot.z,true,spot.zone);
    syncHud();
    if(spot.open==="chant")return openInstruments();
    const station=WORLD_STATIONS.find(s=>s.id===spot.station);
    // Lighting a lamp always takes a separate, intentional gesture.
    if(station&&station.kind!=="butter_lamp")handleStationActivate(station);
  }
  const showTicket=(page:"stamps"|"lights"|"prints"="stamps")=>{
    if(document.querySelector("dialog[open]"))return;
    stage.cancelWalk();
    leaveWaterForRoute();
    hud.markTicket(false);
    gardenTicket(world,{
      visit(id,walk){
        if(id==="duet")joinXiaoman();
        else if(id==="rain")rainConcert();
        else if(id==="beasts")highWalk();
        else followClue(id,walk);
      },
      tone:i=>audio.playEaveTone(i),
      won:()=>{audio.playDiscoveryChime();void store.flush()},
      save:game=>{world.lanternGame=game;saveAll()},
    },page);
  };
  journalDialogs = new JournalDialogs(shell, {
    onDayVisit: seeTheDay,
    onDuet:joinXiaoman,
    onRainMusic: rainConcert,
    onRidge: highWalk,
    onSeasons:()=>openSeasons(),
    onReunions:()=>sitTogether(),
    onGroup:()=>groupPicture(),
    onLight(walk){
      const st=WORLD_STATIONS.find(s=>s.kind==="cloud_light")!;
      leaveWaterForRoute();
      if(walk)hud.showToast("万福阁前往东，走上四级石阶。");
      else{stage.teleportTo(st.x,st.z,true,st.zone);syncHud()}
      handleStationActivate(st);
    },
    onMountain(walk){
      const st=WORLD_STATIONS.find(s=>s.kind==="wood_hill")!;
      leaveWaterForRoute();
      if(walk)hud.showToast("沿着法轮殿一侧，绕到大师像后。");
      else{stage.teleportTo(st.x,st.z,true,st.zone);syncHud()}
      handleStationActivate(st);
    },
    onFollowClue:followClue,
    onWalkToZone(zone) {
      leaveWaterForRoute();
      const z = SCENIC_ZONES[zone];
      if (z) {
        const started = stage.walkPathTo(z.spawnX, z.spawnZ);
        hud.showToast(started ? `正漫步前往「${z.shortName}」` : "暂时过不去，换个位置再试。");
      }
    },
    onTeleportToZone(zone) {
      leaveWaterForRoute();
      stage.teleportToZone(zone);
      syncHud();
    },
    onKeepObject(studio){
      world.studio=studio;
      stage.syncAvatarLook(studio.look);
      saveAll();
      const writing=store.flush();
      syncHud();
      return writing;
    },
    onStudioChange(studio) {
      world.studio = studio;
      stage.syncAvatarLook(studio.look);
      saveAll();
      syncHud();
    },
    onSettingsChange(settings) {
      world.settings = settings;
      audio.applySettings(settings.audio);
      applyAtmosphereToStage();
      saveAll();
    },
    onCoPresenceModeChange(mode) {
      world.coPresenceMode = mode;
      coPresenceSim.setMode(mode);
      saveAll();
      syncHud();
    },
    onPrintAvatar:canvas=>stage.printAvatar(canvas),
    onBindAvatarPreview(previewCanvas, yawOffset, previewLook,pose) {
      stage.setAvatarPreviewTarget(previewCanvas, yawOffset, previewLook,pose);
    },
    onStartFocus(durationMin: FocusDurationMin, kind: "incense" | "tea") {
      const nowMs = Date.now();
      world.focus = {
        durationMin,
        startedAtMs: nowMs,
        endsAtMs: nowMs + durationMin * 60_000,
        kind,
        label: kind === "tea" ? "松风一盏茶" : "一炷香静坐",
      };
      hud.showToast(`已开启 ${durationMin} 分钟「${world.focus.label}」`);
      saveAll();
      syncHud();
    },
    onCancelFocus() {
      world.focus = null;
      saveAll();
      syncHud();
    },
    getFocusState() {
      return computeFocusState(world, Date.now());
    },
    async onFulfillWish(wishId, note) {
      const target = wishes.find((w) => w.id === wishId);
      if (target && !target.fulfilledAtMs) {
        target.fulfilledAtMs = Date.now();
        target.fulfilledNote = sanitizeWishText(note) || "心愿已圆满还愿";
        world.stats.wishesFulfilled += 1;
        addWorldMerit(world, 6);
        stage.syncPondState(world.koi, wishes);
        saveAll();
        hud.showToast(await store.flush() ? "已记下还愿感言 · +6 福慧" : "感言暂存于本页，请勿关闭");
        syncHud();
      }
    },
    async onAscendWish(wishId) {
      const target = wishes.find((w) => w.id === wishId);
      if (target && !target.ascendedAtMs) {
        target.ascendedAtMs = Date.now();
        world.stats.skyLanterns += 1;
        if (!stage.pondActive) stage.enterPondMode();
        stage.launchSkyLantern(target.id, target.style);
        audio.playBlessingChime();
        stage.syncPondState(world.koi, wishes);
        addWorldMerit(world, 8);
        saveAll();
        hud.showToast(await store.flush() ? "莲灯化作孔明灯冉冉升空 · +8 福慧" : "升空记录暂存于本页，请勿关闭");
        syncHud();
      }
    },
    onOpenWishComposer() {
      ritualDialogs.openWishComposer();
    },
    storageReady:()=>store.persistent,
    onStudyKoi:(canvas,index)=>stage.studyKoi(canvas,index),
    onRipple:(u,v)=>stage.touchPool(u,v),
    async onRenameKoi(index, newName) {
      const koi=world.koi[index];
      const clean=sanitizeWishText(newName).slice(0,12);
      if(!koi||!clean)return false;
      koi.name=clean;
      saveAll();
      return store.flush();
    },
    onVisitPond(){
      if(!stage.pondActive)stage.enterPondMode();
      awardDiscovery("pond_visit");syncHud();
    },
    onFeedKoiFromJournal(){
      feedPond();
      return store.flush();
    },
  });

  if(world.vase)stage.displayFlowers(world.vase,true);
  if(world.sharedWalks?.includes("magnolia"))stage.rememberOffering();
  // Initial state sync to 3D stage (including Frame-0 co-presence so badge never flashes 0)
  stage.syncAvatarLook(world.studio.look);
  stage.syncPondState(world.koi, wishes);
  applyAtmosphereToStage();
  const params=new URLSearchParams(window.location.search);
  const visit=params.get("hall");
  if (visit==="1" || visit==="face" || visit==="three" || visit==="walk" || visit==="dragon") {
    stage.teleportTo(0,-36,true);
    if(visit!=="walk")stage.inspectAltar(visit==="three" ? "all":0,true,visit==="face",visit==="dragon");
  } else if (world.currentZone !== "south_ginkgo_avenue") {
    stage.teleportToZone(world.currentZone);
  }
  const initWallNow = Date.now();
  const initMetrics = stage.getMetrics();
  coPresenceSim.step(0, initWallNow, initMetrics.playerWorldPos.x, initMetrics.playerWorldPos.z);
  lastMergedPeers = [...coPresenceSim.getTravelers()];
  stage.syncCoPresence(lastMergedPeers);
  syncHud();

  if(room.BroadcastChannel) hud.showToast("已进入同一局域网的庭院 · 只分享位置、动作与装扮。");
  store.onFailure = () => hud.showToast("浏览器未能保存。请先保留本页，检查可用空间。");
  if (!store.persistent) hud.showToast("当前为临时游览，关闭后进度和心愿将无法保留。");
  document.addEventListener("visibilitychange", () => { if (document.hidden) void store.flush(); });
  window.addEventListener("pagehide", () => { presenceSync?.close(); presenceSync=null; void store.flush(); });
  window.addEventListener("keydown",e=>{
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
    const keys:Record<string,string> = {"1":"dock-bow-btn","2":"dock-beads-btn","3":"dock-greet-btn","5":"dock-woodfish-btn",m:"hud-map-btn",r:"echo-start",l:"garden-ticket"};
    const key=e.key.toLowerCase();
    if(key==="u"&&!e.isComposing&&!stage.pondActive&&getEffectiveAtmosphere(world).weather==="rain"){
      world.settings.umbrella=!world.settings.umbrella;
      stage.chooseUmbrella(world.settings.paper,world.settings.umbrella);
      hud.showToast(world.settings.umbrella?"走到雨里会自动撑伞":"收起油纸伞");
      saveAll();
    }
    else if(key==="k"&&!e.isComposing&&!stage.pondActive&&!(e.target instanceof HTMLInputElement)&&
        !(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLElement&&e.target.isContentEditable)){
      const hint=stage.offerHand();
      if(hint)hud.showToast(hint);
    }
    else if(key==="h"&&!e.isComposing&&stage.companion)showCatBook();
    else if(key==="g"&&!e.isComposing)groupPicture();
    else if(key==="t"&&!e.isComposing)openSeasons();
    else if(key==="c"&&!e.isComposing&&stage.canCatch)openSeasons(true);
    else if(key==="y"&&!e.isComposing)seeTheDay();
    else if(key==="q"&&!e.isComposing&&!(e.target instanceof HTMLInputElement)&&
        !(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLElement&&e.target.isContentEditable))joinXiaoman();
    else if(key==="b"&&!e.isComposing&&!(e.target instanceof HTMLInputElement)&&
        !(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLElement&&e.target.isContentEditable))highWalk();
    else if(key==="i"&&!e.isComposing&&!(e.target instanceof HTMLInputElement)&&
        !(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLElement&&e.target.isContentEditable))rainConcert();
    else if(key==="p")openPicture();
    else if((key==="f"||key==="escape")&&!stage.pondActive&&!e.isComposing){
      const view=shell.querySelector<HTMLButtonElement>("#ys-view");
      if(key==="f"||view?.getAttribute("aria-pressed")==="true")view?.click();
    }
    else if (Object.hasOwn(keys,key)) shell.querySelector<HTMLButtonElement>(`[data-testid="${keys[key]}"]`)?.click();
    else if (key==="escape" && stage.pondActive) shell.querySelector<HTMLButtonElement>('[data-testid="pond-back-btn"]')?.click();
  });
  try {
    await audio.prepareSounds(step);
    await stage.prepareViews(coPresenceSim.residentLooks());
  } catch (error) {
    // A direct hall link can already have a native modal in the top layer.
    // Release the partial scene and room before placing the retry button.
    presenceSync?.close();
    presenceSync = null;
    window.removeEventListener("pointerdown", unlockAudio);
    window.removeEventListener("keydown", unlockAudio, true);
    audio.dispose();
    stage.dispose();
    store.close();
    throw error;
  }
  document.getElementById("arrival")?.remove();
  // Main animation & simulation loop
  let lastFrameMs = performance.now();
  document.addEventListener("visibilitychange",()=>{lastFrameMs=performance.now()});
  let lastFocusSec = -1;
  let lastCoinCheckMs = Date.now();
  let lastPruneMs = Date.now();

  const frame = (rafNow: number): void => {
    const dtSec=walkTime((rafNow-lastFrameMs)/1000,document.hidden);
    lastFrameMs = rafNow;
    const wallNow = Date.now();
    // Do not change the angle of the sun halfway through one four-panel view.
    if(!stage.takingPrint&&world.settings.atmosphereMode==="live"){
      const minute=Math.floor(wallNow/60_000);
      if(minute!==checkedMinute){
        checkedMinute=minute;
        const actual=gardenLight(world.settings,wallNow);
        if(actual.timeOfDay!==lastLight.timeOfDay||actual.season!==lastLight.season){
          applyAtmosphereToStage();
          journalDialogs.showBeijingTime(actual.season,actual.timeOfDay);
        }
      }
    }

    const pose = stage.publicPose();
    coPresenceSim.step(dtSec, wallNow, pose.x, pose.z);
    echo.update(pose.x,pose.z,stage.pondActive);
    if (world.coPresenceMode === "solo") {
      if (presenceSync) {
        presenceSync.close();
        presenceSync = null;
        aliases.clear();
        hud.guestAlias = "";
      }
    } else {
      if (!presenceSync) { presenceSync=startPresence(); presenceSync.requestPoses(); }
      presenceSync.sendPose({...pose,look:world.studio.look});
    }
    if (wallNow - lastPruneMs > 2000) {
      presenceSync?.pruneExpired(wallNow);
      lastPruneMs = wallNow;
    }

    const remotePeers: CoPresenceTraveler[] = (presenceSync?.interpolatePeers(wallNow, world.settings.reduceMotion) ?? [])
      .map((p) => ({
        id: p.presenceId,
        source: "broadcast",
        label: aliases.get(p.presenceId) ?? "行者",
        statusTag: "共游静境 · Together",
        x: p.x,
        z: p.z,
        yaw: p.face,
        action: p.action,
        look: p.look ?? world.studio.look,
        lastBlessingAtMs: 0,
      }));

    if(realCount !== remotePeers.length) {
      realCount=remotePeers.length; hud.showTravelers(world.coPresenceMode,realCount);
    }
    lastMergedPeers = [...remotePeers, ...coPresenceSim.getTravelers()];
    stage.syncCoPresence(lastMergedPeers);

    stage.tick(dtSec, wallNow, journalDialogs.reading||stage.takingGroup);
    hud.company(stage.companion?.name??"",stage.waitingOutside);
    audio.setChantingProximity(stage.getChantingProximityGain());
    const ear=stage.listeningPoint;
    audio.hearGarden(ear,ear.still);
    audio.hearRain(stage.rainCover,stage.paperOverhead);

    if (world.currentZone === "main_hall_sutra") {
      const chantSnap = getChantingSnapshot(chantingRuntime, wallNow);
      hud.setChantingState(chantSnap, true);
    }

    if (world.focus) {
      const focusState = computeFocusState(world, wallNow);
      const secBucket = Math.ceil(focusState.remainingMs / 1000);
      if (!focusState.active) {
        world.focus = null;
        addWorldMerit(world, 10);
        audio.playDiscoveryChime();
        hud.showToast("一炷香圆满 · +10 福慧", true);
        saveAll();
        syncHud();
      } else if (secBucket !== lastFocusSec) {
        lastFocusSec = secBucket;
        hud.setFocusState(focusState);
      }
    }

    if (wallNow - lastCoinCheckMs > 5000) {
      lastCoinCheckMs = wallNow;
      if (applyCoinRegen(world, wallNow) > 0) {
        saveAll();
        syncHud();
      }
    }

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  if(!visit){
    const who=params.get("friend");
    const walk=promenades.find(story=>story.key===params.get("stroll"));
    if(params.get("play")==="1"||params.get("play")==="lamps")showTicket(params.get("play")==="lamps"?"lights":"stamps");
    else if(params.get("day")==="1")seeTheDay();
    else if(params.get("rain")==="1")rainConcert();
    else if(params.get("roof")==="1")highWalk();
    else if(params.get("duet")==="1")joinXiaoman();
    else if(params.get("portrait")==="1")openSeasons(true);
    else if(params.get("together")==="1")groupPicture();
    // Opening a page in the book never creates a meeting or changes
    // the visitor's location. The player chooses how to get there.
    else if(who&&courtyardGuests.some(p=>p.subject.id===who))sitTogether(who);
    else if(walk)unfoldWalk(walk.key,()=>{});
  }
  // Gated E2E Test Bridge — ONLY exposed when ?e2e=1
  if (params.get("e2e") === "1") {
    window.__yongheSanctuary = {
      residentFrames:()=>stage.residentFrames(),
      beadFrame:()=>stage.beadFrame(),
      lotFrame:hall=>stage.lotFrame(hall),
      telescopeFrame:()=>stage.telescopeFrame(),
      instrumentFrames:()=>stage.instrumentFrames(),
      censerFrame:()=>stage.censerFrame(),
      wireFrames:()=>stage.wireFrames(),
      cameraFrame:()=>stage.cameraFrame(),
      hillFrames:()=>stage.hillFrames(),
      trayCenters:()=>stage.trayCenters(),
      wheelFrames:()=>stage.wheelFrames(),
      shoalFrames:()=>stage.shoalFrames(),
      snapshot(): SanctuarySnapshot {
        const m = stage.getMetrics();
        const eff = getEffectiveAtmosphere(world);
        return {
          entered: true,
          zone: m.zone,
          visitedZones: [...world.visitedZones],
          inPondMode: m.inPondMode,
          playerWorldPos: { ...m.playerWorldPos },
          cameraState: { ...m.cameraState },
          mainHallRoofOpacity: m.mainHallRoofOpacity,
          drawCalls: m.drawCalls,
          flatShadedMeshCount: m.flatShadedMeshCount,
          fps: m.fps,
          merit: world.merit,
          coins: world.coins,
          combo: world.combo,
          discoveryCount: countDiscoveries(world),
          discoveries: Object.keys(world.discoveries).filter((k) =>
            Boolean(world.discoveries[k as DiscoveryId]),
          ),
          litLampsCount: world.litLamps.filter(Boolean).length,
          incenseLitCount: world.incenseLitCount,
          incenseSmouldering: world.incenseActiveUntilMs>Date.now(),
          sevenWheelsCount: world.sevenWheelsCount,
          bellRings: world.bellRings,
          drumBeats: world.drumBeats,
          chantOnBeatTotal: world.chantOnBeatTotal,
          chant: getChantingSnapshot(chantingRuntime),
          bowlHits:world.stats.bowlHits,
          steleRubProgress: world.steleRubProgress,
          leavesScattered: world.leavesScattered,
          teaBrewCount: world.teaBrewCount,
          wishCount: wishes.length,
          koiCount: world.koi.length,
          beadCount: world.beadCount,
          beadRounds: world.beadRounds,
          beadMaterial: world.beadMaterial,
          blessingsSent: world.blessingsSent,
          coPresenceMode: world.coPresenceMode,
          peerCount: lastMergedPeers.length,
          timeOfDay: eff.timeOfDay,
          weather: eff.weather,
          season:eff.season,
          equipped: { ...world.studio.equipped },
          focusActive: Boolean(world.focus && world.focus.endsAtMs > Date.now()),
          localStorageLength: window.localStorage.length,
          unobstructedRatio: hud.computeUnobstructedRatio(),
        };
      },

      teleportTo(x: number, z: number): void {
        stage.teleportTo(x, z, true);
        syncHud();
      },

      teleportZone(zone: ZoneId): void {
        stage.teleportToZone(zone);
        syncHud();
      },

      walkPathTo(x: number, z: number): boolean {
        return stage.walkPathTo(x, z);
      },

      setOrbit(yaw: number, pitch: number, dist: number): void {
        stage.setOrbit(yaw, pitch, dist);
      },

      reattachCamera(): void {
        stage.reattachCamera();
      },

      openPond(): void {
        stage.teleportTo(WISHPOND_COVE.standX, WISHPOND_COVE.standZ, true);
        stage.enterPondMode();
        awardDiscovery("pond_visit");
        syncHud();
      },

      closePond(): void {
        stage.exitPondMode();
        syncHud();
      },

      throwPondCoin(hit = true): boolean {
        if (world.coins <= 0) world.coins = 1;
        if (stage.flickCoin(0, 1, hit)) {
          world.coins -= 1;
          saveAll();
          syncHud();
          return true;
        }
        return false;
      },

      feedPondKoi(): void {feedPond()},

      spinAllPrayerWheels(): void {stage.spinAllPrayerWheels()},

      lightAllButterLamps(): void {
        world.litLamps = world.litLamps.map(() => true);
        world.studio.hiddenUnlocked = true;
        world.studio.hiddenUnlockReason = "正殿七星长明灯圆满";
        awardDiscovery("seven_lamps");
        applyAtmosphereToStage();
        saveAll();
      },

      strikeWoodfishOnBeat(): void {
        const nowMs = Date.now();
        if (chantingRuntime.startedAtMs <= 0) {
          chantingRuntime = startChantingSession(chantingRuntime, nowMs, 0);
        }
        const elapsed = Math.max(0, nowMs - chantingRuntime.startedAtMs);
        const beatIdx = Math.round(elapsed / 900);
        const exactBeatMs = chantingRuntime.startedAtMs + beatIdx * 900;
        const res = tapChantingInstrument(chantingRuntime, "woodfish", exactBeatMs);
        chantingRuntime = res.runtime;
        world.chantOnBeatTotal += 1;
        world.chantBestStreak = Math.max(world.chantBestStreak, res.beatInfo.streak);
        addWorldMerit(world, res.beatInfo.meritEarned);
        if (res.beatInfo.streak >= 5) {
          stage.consecrateChant();
          awardDiscovery("sutra_harmony");
        }
        saveAll();
        syncHud();
      },

      countPrayerBeads(n = 1): void {
        const steps = Math.max(1, Math.min(216, Math.trunc(n)));
        for (let i = 0; i < steps; i += 1) {
          const res = advancePrayerBead(beadsRuntime, Date.now());
          beadsRuntime = res.runtime;
          world.beadCount = beadsRuntime.count;
          world.beadRounds = beadsRuntime.rounds;
          collectKeepsakes(world);
          world.stats.beadsTotal += 1;
          addWorldMerit(world, res.meritDelta);
        }
        saveAll();
        syncHud();
      },

      sendBlessingSpark(): { sent: boolean; targetLabel: string } {
        const res = stage.sendBlessingSpark();
        if (res.sent) {
          world.blessingsSent += 1;
          addWorldMerit(world, 1);
          saveAll();
          syncHud();
        }
        return res;
      },

      setCoPresenceMode(mode: CoPresenceMode): void {
        world.coPresenceMode = mode;
        coPresenceSim.setMode(mode);
        lastMergedPeers = [...coPresenceSim.getTravelers()];
        stage.syncCoPresence(lastMergedPeers);
        saveAll();
        syncHud();
      },

      openStationDialog(kind: StationActionKind): void {
        const found = WORLD_STATIONS.find((s) => s.kind === kind);
        if (found) {
          handleStationActivate(found);
        }
      },

      openJournalTab(tab: JournalTab, cat?: KeepsakeCategory): void {
        journalDialogs.openJournal(tab, world, wishes, cat);
      },

      openMap(): void {
        const m = stage.getMetrics();
        journalDialogs.openMapDialog(world, {
          playerX: m.playerWorldPos.x,
          playerZ: m.playerWorldPos.z,
          peers: lastMergedPeers,
        alias: hud.guestAlias,
        pathTo: (x, z) => navGrid.findPath(m.playerWorldPos.x, m.playerWorldPos.z, x, z),
        meet(id) {
          const companion = lastMergedPeers.find(peer => peer.id === id && peer.source === "broadcast");
          if (!companion || world.coPresenceMode === "solo") {
            hud.showToast("对方已离开庭院。");
            return;
          }
          leaveWaterForRoute();
          const result = stage.meetVisitor(companion);
          hud.showToast(result === "near" ? companion.label + "就在身边。" :
            result === "walking" ? "正走向" + companion.label + "所在的位置。移动可停下。" : "暂时找不到路，试着换个位置。");
        },
        });
      },

      setAtmosphere(time: TimeOfDay, weather: WeatherType): void {
        world.settings.atmosphereMode = "custom";
        world.settings.timeOfDay = time;
        world.settings.weather = weather;
        applyAtmosphereToStage();
        saveAll();
      },

      advanceFocusMs(ms: number): void {
        if (!world.focus) return;
        world.focus.startedAtMs -= ms;
        world.focus.endsAtMs -= ms;
        const focusState = computeFocusState(world, Date.now());
        if (!focusState.active) {
          world.focus = null;
          addWorldMerit(world, 10);
        }
        saveAll();
        syncHud();
      },

      async flush(): Promise<void> {
        await store.flush();
      },
    };
  }
}

void bootstrapSanctuary().catch(() => {
  document.getElementById("arrival")?.remove();
  document.getElementById("bronze-view")?.remove();
  const root=document.getElementById("app")!;
  root.innerHTML='<section class="ys-fallback"><h1>雍和拾音</h1><p>庭院未能打开。请在 Chrome 中开启图形加速，再试一次。</p><button>重新进入</button></section>';
  root.querySelector("button")!.onclick=()=>location.reload();
});
