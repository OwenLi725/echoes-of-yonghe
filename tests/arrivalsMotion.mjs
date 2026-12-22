// Rehearse entries through the actual compiled slots with distinct guests.
// The independent Chrome profiles and the real transport live in gathering.mjs.
import {visit} from "./compiledCourt.mjs";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";

await visit("movingGuests","391",async({p,width,wait,dir})=>{
  await p.evaluate(()=>{
    const g=window.__yongheSanctuary;
    g.setCoPresenceMode("solo");g.setAtmosphere("noon","sunny");
    g.teleportTo(0,47.5);g.setOrbit(0,.155,9.4);
  });
  await wait(762);
  const records=[];
  const landings=[
    ["gate",0,47.5,3.1,3.1],["hall",0,-36,3.1,0],["sutra",2.5,-31.4,2.24,3.1],
    ["tea",30.25,41.08,3.1,1.87],["lotus",-30.5,36,3.1,3.1],["bridge",0,17,2.4,2.4],
    ["court",0,3.416,3.1,3.1],["market",33,-11.5,3.1,3.1],["bamboo",-32,-28,3.1,3.1],
    ["pool",-20.5,9.4,3.1,0],["yongyou",0,-58.82,3.1,3.1],["falun",0,-94.68,3.1,3.1],
    ["wanfu",0,-135.24,3.1,3.1]
  ];
  // Zero is one walker. Steps of 1, 2 and 4 cover all 21 unordered
  // pairs of seven companions. A negative step moves the local player.
  const trials=[[24,4.12,0],[60,4.12,0],[30,4.12,4],[60,6.32,4],
    [30,4.12,1],[60,6.32,1],[30,4.12,2],[60,6.32,2],
    [24,4.12,-1],[60,4.12,-1],[30,6.32,-1],[60,6.32,-1]];
  for(const [zone,startX,startZ,across,along]of landings)for(const vertical of [false,true]){
    // At the altar and the water the other axis ends at the offering table or rail.
    const span=vertical?along:across;
    if(!span)continue;
    for(const [hz,pace,gap]of trials){
      const summary=await p.evaluate(([hz,pace,gap,startX,startZ,zone,span,vertical])=>{
        const hero=gap<0,dual=gap>0;
        const s=window.__yongheSanctuary.stage,dt=1/hz;
        s.teleportTo(startX,startZ);
        const stats={zone,vertical,hz,pace,gap,paths:0,pairs:0,tests:0,off:0,worst:0,pops:0,turn:0,flips:0,min:10,crowding:0,
          inspections:0,lag:0,late:0,quiet:0,jitter:0,stuck:0,overlap:[],last:[],still:[]};
        const hair=["bun","ponytail","longFlow","twinBuns","shortModern","zenCrown","braids"];
        const bodies=["balanced","petite","tall","slim"];
        const guests=hair.map((hairStyle,i)=>({
          id:"visitor"+i,source:"broadcast",label:["河畔","朔月","梧桐","星河","林深","听雨","云来"][i],
          statusTag:"",x:startX,z:startZ,yaw:Math.PI,action:"still",
          look:{...s.playerRig.getLook(),hairStyle,body:bodies[i%4],
            hairColor:["ink","silver","auburn","chestnut"][i%4],outfit:i%2?"newChinese":"trenchCoat"},
          lastBlessingAtMs:0,previous:null
        }));
        const turn=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));
        const step=()=>{
          s.elapsed+=dt;
          s.pedestrians.begin(s.playerX,s.playerZ,dt);
          s.updateCoPresenceSlots(dt);
        };
        for(let pivot=0;pivot<(hero?1:guests.length);pivot++)for(const side of [1,-1]){
          s.syncCoPresence([]);step();
          for(const who of guests){who.previous=null;who.action="still";who.x=startX;who.z=startZ;who.yaw=Math.PI}
          s.syncCoPresence(guests);
          const first=guests[pivot],second=guests[(pivot+Math.max(1,gap))%7];
          stats.paths++;let before=0,t=0;
          for(const [goal,pause]of [[0,.416],[span*side,1.14],[-span*side,1.14],[0,4.16]]){
            const duration=Math.ceil(hz*Math.abs(goal-before)/pace);
            const end=duration+Math.round(hz*pause);
            for(let f=0;f<=end;f++,t++){
              const moving=f<duration;
              const update=(who,sign)=>{
                who.action=moving?"walking":"still";
                if(moving){
                  const forward=Math.sign(goal-before)*sign;
                  who.yaw=vertical?(forward>0?0:Math.PI):forward*Math.PI*.5;
                }
                // Include an uneven network cadence. The final 'still'
                // packet supplies the exact endpoint of the walking path.
                const u=moving?Math.max(0,Math.min(1,(f+1-.41*(t%3))/duration)):1;
                const offset=(before+u*(goal-before))*sign;
                if(vertical)who.z=startZ+offset;
                else who.x=startX+offset;
              };
              if(hero){
                const offset=before+(moving?(f+1)/duration:1)*(goal-before);
                if(vertical)s.playerZ=startZ+offset;
                else s.playerX=startX+offset;
              }else{
                update(first,1);
                if(dual)update(second,-1);
              }
              step();
              const placed=[[s.playerX,s.playerZ,"hero"]];
              for(const slot of s.peerSlots){
                if(!slot.inUse)continue;
                const guest=s.peerDataById.get(slot.peerId);
                const g=slot.rig.group,{x,z}=g.position,heading=g.rotation.y;
                const last=guest.previous;
                stats.tests++;
                if(!s.navGrid.isWalkable(x,z))stats.off++;
                if(last){
                  const speed=Math.hypot(x-last.x,z-last.z)*hz,rate=turn(heading-last.heading)*hz;
                  stats.worst=Math.max(stats.worst,speed);stats.turn=Math.max(stats.turn,rate);
                  if(speed>6.40001)stats.pops++;
                  if(rate>10.431)stats.flips++;
                  if(!goal&&t>hz&&f>end-6){
                    stats.quiet++;
                    const home=s.arrivals.target(guest);
                    if(Math.hypot(home.x-x,home.z-z)>.425){
                      stats.stuck++;
                      if(stats.still.length<3)stats.still.push([pivot,side,t,slot.peerId,x,z,home.x,home.z]);
                    }
                    if(speed>.14||rate>.165){
                      stats.jitter++;
                      if(stats.still.length<3)stats.still.push([pivot,side,t,slot.peerId,...[x,z,speed,rate,Math.hypot(home.x-x,home.z-z)].map(u=>+u.toFixed(3))]);
                    }
                  }
                }
                if(!hero&&goal!==0&&f>end-6&&(guest===first||dual&&guest===second)){
                  const d=Math.hypot(x-guest.x,z-guest.z);
                  stats.inspections++;stats.lag=Math.max(stats.lag,d);
                  if(d>1.085){stats.late++;if(stats.last.length<7)stats.last.push([pivot,side,+d.toFixed(3)])}
                }
                for(const [u,v,id]of placed){
                  const d=Math.hypot(u-x,v-z);
                  stats.min=Math.min(stats.min,d);stats.pairs++;
                  if(d<.799){
                    stats.crowding++;
                    if(stats.overlap.length<5)stats.overlap.push([pivot,side,t,slot.peerId,id,+d.toFixed(4)]);
                  }
                }
                placed.push([x,z,slot.peerId]);
                guest.previous={x,z,heading};
              }
            }
            before=goal;
          }
        }
        s.syncCoPresence([]);step();
        return stats;
      },[hz,pace,gap,startX,startZ,zone,span,vertical]);
      records.push(summary);
      const faults=["pops","off","flips","crowding","late","stuck","jitter"].some(k=>summary[k]);
      if(faults)console.error("Missed",JSON.stringify(summary));
    }
    writeFileSync(join(dir,width+".json"),JSON.stringify(records));
  }
  const total=k=>records.reduce((a,b)=>a+b[k],0);
  assert.equal(records.length,24*trials.length);
  assert.equal(total("paths"),24*(14*8+2*4));
  assert.equal(total("pairs"),total("tests")*4);
  assert.equal(total("quiet"),total("paths")*7*6);
  assert.equal(total("inspections"),24*14*12*(2+6*2));
  assert.ok(total("tests")>8000000);
  console.log("Paths",total("paths"),"poses",total("tests"),"pairs",total("pairs"),"stopped",total("quiet"),
    "min gap",Math.min(...records.map(r=>r.min)),"max speed",Math.max(...records.map(r=>r.worst)),
    "max turn",Math.max(...records.map(r=>r.turn)),"max lag",Math.max(...records.map(r=>r.lag)));
  for(const key of ["off","pops","flips","crowding","late","stuck","jitter"])assert.equal(total(key),0,key);
});
