import type { SanctuaryWorldState, ZoneId } from "../types/sanctuary";
import { SCENIC_ZONES, ZONE_ORDER, worldToMapPct } from "../world/worldLayout";
import { getOutfitPalette } from "../state/avatarStudio";
import type { MapDialogContext } from "./journalDialogs";
import garden from "../assets/sanctum/garden.webp?inline";
import winterCourt from "../assets/palace/northFive.webp?inline";
import {LIGHT_HALL} from "../world/lightHall";
import {CARVED_HILL,NORTH_ENTRY,northern} from "../world/northPlan";
import "./gardenMap.css";

const details: Record<ZoneId, string> = {
  south_ginkgo_avenue: "沿银杏向北，穿过琉璃牌楼。在落叶间听一段风铃，记住它的次序。",
  southeast_pine_tea: "松荫下有间茶寮。坐下来喝杯茶，听风穿过树梢。",
  southwest_willow_lotus: "顺着垂柳走到荷塘边。放慢脚步，看看莲叶间的白鹤。",
  jade_river_bridge: "过白石桥，循水声到西侧的许愿池。喂鱼、投币，或写一盏只属于自己的莲灯。",
  courtyard_cloister: "昭泰门内，钟鼓隔院相望。绕过香炉，沿东廊转动七只经筒。",
  east_tianji_garden: "穿过东墙的角门，在天机阁换一身衣裳，试试手边的珠串。往东走，还能亲手转动北斗星盘。",
  main_hall_sutra: "拾级入殿，听六位僧人课诵。轻点三世佛，细看手印与莲座，也可以在案前点一盏灯。",
  northwest_stele_bamboo: "在御碑亭留一张拓片，再往北走。云台的两盏鹤灯之间，架着一支能看见四季星空的望远镜。",
  yongyou_hall:"绕过正殿，走进五开间的永佑殿。在窗边插一瓶清供，留给下一次来访。",
  falun_hall:"循着屋顶的五座金塔，走到宗喀巴大师像前。听清檐下的铃声，再把它敲回来。",
  wanfu_pavilion:"从左右飞廊之间入阁，抬头望白檀木大佛。从莲座开始，慢慢看清每一重衣纹。"
};

const routeStamp = `<svg viewBox="0 0 80 44" width="72" height="40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
  <path d="M8 40h64M18 39v-9m7 9v-9m30 9v-9m7 9v-9M10 28q9 2 21-7h18q12 9 21 7l-4 4H14Zm14-3v-7m32 7v-7M18 16Q30 15 34 9h12q4 6 16 7l-3 3H21Zm18-7V6h8v3m-4-3V2"/>
  <path d="M32 40v-7h16v7m-8 0v-7M4 24h10m52 0h10M24 3h7m18 0h7" />
</svg>`;

export function createGardenMap(
  world: SanctuaryWorldState, ctx: MapDialogContext, go: (zone:ZoneId, walk:boolean,side?:"mountain"|"light") => void,
): HTMLElement {
  const wrap = document.createElement("section");
  wrap.className = "ya";
  let back=northern(world.currentZone);
  const light=worldToMapPct(LIGHT_HALL.stand,LIGHT_HALL.z,true);
  const pin = worldToMapPct(ctx.playerX, ctx.playerZ,back);
  const visited = new Set(world.visitedZones);
  const current = world.currentZone;
  const peers = (north:boolean)=>ctx.peers.slice(0,32).filter(p=>(p.z<NORTH_ENTRY)===north).map(p => {
    const dot = worldToMapPct(p.x, p.z);
    const real = p.source === "broadcast";
    const colour = real ? getOutfitPalette(p.look.outfitColor).primary : "#184836";
    return `<i class="ya-dot${real?" real":""}" style="left:${dot.x}%;top:${dot.y}%;background:${colour}"></i>`;
  }).join("");
  const nodes = ZONE_ORDER.map(id => {
    const zone = SCENIC_ZONES[id];
    return `<button class="ya-node" type="button" data-testid="map-node-${id}" data-zone="${id}"
      style="left:${zone.mapPos.x}%;top:${zone.mapPos.y}%" aria-pressed="false" ${id===current?'aria-current="location"':''}>
      <span>${zone.shortName}</span></button>`;
  }).join("");
  wrap.innerHTML = `
    <div class="ya-spread" role="group" aria-label="切换游园图">
      <button type="button" data-testid="map-south">前院</button>
      <button type="button" data-testid="map-north">北院</button>
    </div>
    <div class="ya-chart" data-testid="scroll-map" role="group" aria-label="选择要去的地方">
      <img alt="" draggable="false" class="ya-picture" />
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" class="ya-route">
        <path vector-effect="non-scaling-stroke" /><path vector-effect="non-scaling-stroke" />
      </svg>
      <div aria-hidden="true" class="ya-guests"></div>
      ${nodes}
      <button type="button" class="ya-node" data-testid="map-node-light" data-zone="wanfu_pavilion"
        data-light style="left:${light.x}%;top:${light.y}%" aria-pressed="false"><span>照佛楼</span></button>
      <i class="ya-pin" data-testid="map-player-pin" style="left:${pin.x}%;top:${pin.y}%" role="img" aria-label="你在${SCENIC_ZONES[current].shortName}"></i>
    </div>
    <section class="ya-leaf">
      <div class="ya-index"><span>已游 ${visited.size} / ${ZONE_ORDER.length}</span><span>所在 · ${SCENIC_ZONES[current].shortName}</span></div>
      <div class="ya-main" aria-live="polite" aria-atomic="true">
        ${routeStamp}
        <div><h2></h2><small></small><button type="button" data-testid="map-aisle" hidden></button></div>
        <p></p>
      </div>
      <div class="ya-key"><i></i><span></span></div>
      <div class="ya-actions">
        <button type="button" class="ya-walk">漫步前往</button>
        <button type="button" class="ya-go">直接到达</button>
      </div>
    </section>`;
  const image=wrap.querySelector<HTMLImageElement>(".ya-picture")!;
  const buttons = [...wrap.querySelectorAll<HTMLButtonElement>(".ya-node")];
  const walk = wrap.querySelector<HTMLButtonElement>(".ya-walk")!;
  const jump = wrap.querySelector<HTMLButtonElement>(".ya-go")!;

  // Project the actual navigation path, including the bridge and the two
  // side gates. The ink route never runs a second movement simulation.
  function select(id: ZoneId,behind=false,shine=false) {
    const zone = SCENIC_ZONES[id];
    const u=shine?LIGHT_HALL.stand:behind?CARVED_HILL.x:zone.spawnX;
    const v=shine?LIGHT_HALL.z:behind?CARVED_HILL.stop:zone.spawnZ;
    const route = ctx.pathTo(u,v);
    const choice=wrap.querySelector<HTMLButtonElement>('[data-testid="map-aisle"]')!;
    choice.hidden=id!=="falun_hall";
    choice.textContent=behind?"看殿前 · 听铃":"看像后 · 罗汉山";
    choice.setAttribute("aria-pressed",String(behind));
    choice.onclick=()=>select(id,!behind);
    let x=ctx.playerX, z=ctx.playerZ, distance=0;
    let path="";
    let started=false;
    const project=(px:number,pz:number)=>{
      if((pz<NORTH_ENTRY)!==back){started=false;return}
      const q=worldToMapPct(px,pz,back);
      path+=(started?"L":"M")+q.x.toFixed(2)+" "+q.y.toFixed(2);
      started=true;
    };
    project(x,z);
    for (const p of route) {
      distance += Math.hypot(p.x-x, p.z-z);
      const n = Math.max(1, Math.ceil(Math.abs(p.z-z)/2));
      for (let i=1; i<=n; i++) {
        project(x+(p.x-x)*i/n,z+(p.z-z)*i/n);
      }
      x=p.x; z=p.z;
    }
    if(!path)project(u,v);
    wrap.querySelectorAll(".ya-route path").forEach(el => el.setAttribute("d", path));
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.zone===id&&button.hasAttribute("data-light")===shine)));
    wrap.querySelector(".ya-main")!.setAttribute("data-seen", shine?(world.cloudLight?"已寻":"未寻"):visited.has(id) ? "已游" : "未游");
    wrap.querySelector("h2")!.textContent = shine?"照佛楼":behind?"五百罗汉山":zone.shortName;
    wrap.querySelector(".ya-main small")!.textContent = shine?"引光寻龙":behind?"借灯看山":zone.subtitle;
    wrap.querySelector(".ya-main p")!.textContent = shine?"万福阁前向东，走进朝西的小楼。顺着楠木上的金鳞，从龙尾引一缕光到龙首。":behind?"从法轮殿两侧绕到大师像后。借一盏灯，在木雕里找五处小景。":details[id];
    wrap.querySelector(".ya-key span")!.textContent = !route.length ? "暂时无法步行到达" :
      distance < .75 ? "已在此处，点图选下一站" : `步行约 ${Math.round(distance)} 米`;
    walk.dataset.testid = "map-walk-" + (shine?"light":behind?"wood-hill":id);
    jump.dataset.testid = "map-go-" + (shine?"light":behind?"wood-hill":id);
    walk.disabled = !route.length || distance < .75;
    jump.disabled = !shine&&!behind&&distance < .75 && !!route.length;
    const side=shine?"light":behind?"mountain":undefined;
    walk.onclick = () => go(id,true,side);
    jump.onclick = () => go(id,false,side);
  }
  for (const button of buttons) button.onclick = () => select(button.dataset.zone as ZoneId,false,button.hasAttribute("data-light"));
  const pages=wrap.querySelectorAll<HTMLButtonElement>(".ya-spread button");
  const you=wrap.querySelector<HTMLElement>(".ya-pin")!;
  const companions=wrap.querySelector<HTMLElement>(".ya-guests")!;
  const last:{front:ZoneId;rear:ZoneId}={
    front:current==="main_hall_sutra"?"jade_river_bridge":"main_hall_sutra",
    rear:current==="yongyou_hall"?"falun_hall":current==="falun_hall"?"wanfu_pavilion":"yongyou_hall",
  };
  let east=false;
  function switchTo(north:boolean){
    if(back)east=buttons.some(b=>b.hasAttribute("data-light")&&b.getAttribute("aria-pressed")==="true");
    const chosen=buttons.find(el=>el.getAttribute("aria-pressed")==="true")?.dataset.zone as ZoneId|undefined;
    if(chosen)last[back?"rear":"front"]=chosen;
    back=north;
    for(const button of buttons)button.hidden=northern(button.dataset.zone as ZoneId)!==back;
    pages.forEach((page,i)=>page.setAttribute("aria-pressed",String(!!i===north)));
    you.hidden=northern(current)!==north;
    image.src=north?winterCourt:garden;
    companions.innerHTML=peers(north);
    select(back?last.rear:last.front,false,back&&east);
  }
  pages.forEach((page,i)=>page.onclick=()=>switchTo(!!i));
  switchTo(back);
  return wrap;
}
