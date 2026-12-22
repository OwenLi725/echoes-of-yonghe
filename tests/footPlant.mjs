// Run against the local Vite server. Capture the undecimated architectural
// meshes before any change of viewing distance. Keep all probes in this tab.
import {strict as assert} from "node:assert";
import {collectStone} from "./measuredFloor.mjs";
import {chromium} from "playwright";
const url=new URL(process.argv[2]??"http://127.0.0.1:5190/");
assert.equal(url.hostname,"127.0.0.1");
url.search="?e2e=1";
const browser=await chromium.launch({channel:"chrome",headless:true,
  args:process.platform==="darwin"?["--use-angle=metal","--ignore-gpu-blocklist"]:[]});
try{
  const p=await browser.newPage({viewport:{width:1040,height:644},locale:"zh-CN"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.name));
  await collectStone(p,url);
  const roads=process.argv.includes("avenues");
  const checks=await p.evaluate(async roads=>{
    const {HumanAvatarRig}=await import("/src/scene/atelier/walker.ts");
    const {createDefaultPublicLook}=await import("/src/state/avatarStudio.ts");
    const {OpenWorldNavGrid}=await import("/src/world/navGrid.ts");
    const {paving}=await import("/src/world/footing.ts");
    const {solePhase}=await import("/src/scene/atelier/steps.ts");
    const {strideArc}=await import("/src/world/walk.ts");
    const grid=new OpenWorldNavGrid(),look=createDefaultPublicLook();
    const rig=new HumanAvatarRig(look),treads=window.stones,v=rig.group.position.clone();
    const {measuredFloor}=await import("/tests/measuredFloor.mjs");
    const {out,exact,get,bones}=await measuredFloor(rig);
    if(roads)rig.turning(0);
    const result={strips:out.length,faces:out.reduce((n,q)=>n+q.tris.length,0),
      still:0,moving:0,touch:0,failure:0,turn:0,lowest:100,rest:0,highest:0};
    function check(tag,k,stance,walking,release=false){
      const gap=get(k);
      if(walking)result.moving++;else result.still++;
      if(stance&&walking)result.touch++;
      result.lowest=Math.min(gap,result.lowest);
      if(!walking)result.rest=Math.max(gap,result.rest);
      else if(stance)result.highest=Math.max(gap,result.highest);
      if(!Number.isFinite(gap)||gap< -6||(stance&&gap>(walking?(release?71:27):16))){
        result.failure++;result.first??={tag,k,gap};
      }
    }
    // A boot balanced on a single tip passed the old lowest-point test.
    // Sample the area inside the welt against the original triangles.
    const pad=[];
    for(let i=-5;i<=5;i++)for(let j=-9;j<=9;j++){
      if(i*i/25+j*j/81<=1)pad.push([i*.0169,-.097,.064+j*.01812]);
    }
    const areas={};
    function support(name,k){
      const shoe=bones[k].matrixWorld;
      let hits=0;
      for(const row of pad){
        v.set(...row).applyMatrix4(shoe);
        const dy=v.y-exact(v.x,v.z);
        if(dy>-.008&&dy<.022)hits++;
      }
      const a=areas[name]??={n:0,patch:0,bare:0};
      a.n++;a.patch+=hits/pad.length;a.bare+=+(hits<.081*pad.length);
    }
    const series=(x,z,dx,dz,n)=>Array.from({length:n},(_,i)=>[x+i*dx,z+i*dz]);
    const spots=roads?{
      avenue:[...series(2.582,45,.027,0,66),...series(-4.297,39,.033,0,58)],
      forecourt:[...series(2.739,-16,.031,0,64),...series(-4.491,-13,.037,0,48)],
      ends:[...series(3.47,56.31,0,.043,38),...series(-3.71,-24.29,0,.042,32)],
      east:[...series(22.345,-23.28,0,.033,41),...series(15.388,-20.71,.031,0,39)],
      west:[...series(-20.37,-26.48,0,.033,48),...series(-27.704,-27.76,.04,0,33)],
    }:{
      flat:[[0,47.5]],willow:[[-27.9,24.8],[-29,25.9],[-30.4,25.874],[-32.15,23.98],...series(-32.71,25,.137,0,41),...series(-30.635,25.26,0,.088,16)],
      tea:[...series(31.5,38.94,0,.068,20),...series(28.02,38.644,.066,0,17),...series(34,38.387,.062,0,19)],
      west:[...series(-34.5,-35.515,0,.073,22),...series(-36.178,-35.514,0,.081,22)],
      east:series(34,-16.31,0,.057,30),
      bridge:[[0,11.38],[0,13],[0,20.8],[0,22.94],[0,23.407]],
      cove:[...series(-20.5,7.605,0,.107,44),...series(-27.014,9.52,.083,0,21)],
      gate:[...series(0,4.817,0,.079,69),...series(4.5,-1.118,0,.077,24),...series(0,-9.562,0,.087,23)],
      main:[...series(0,-28.171,0,.098,45),...series(2.267,-28.216,0,.091,49)],
      porch:series(-33,-48.718,0,.056,39),
      north:[...series(0,-67.01,0,.083,41),...series(2,-102.81,0,.092,43),...series(-1.32,-148.178,0,.069,60)],
      light:series(20.31,-136.824,.062,0,39),
    };
    const types=["balanced","petite","tall","slim"];
    for(const type of types){
      rig.applyLook({...look,body:type});
      for(const [name,list] of Object.entries(spots))for(const [x,z] of list){
        if(!grid.isWalkable(x,z))continue;
        rig.group.position.set(x,paving(x,z),z);
        for(let j=0;j<16;j++){
          rig.group.rotation.y=j*Math.PI/8;
          rig.onPaving(treads);
          rig.animate("still",0,2,true,1/30,0);
          rig.group.updateMatrixWorld(true);
          for(const k of [13,16]){
            check([type,name,x,z,j],k,true,false);
            support(name,k);
          }
        }
      }
    }

    const tests=roads?[
      ["avenue",1.887,47.182,5.325,47.182],["avenue2",1.844,42.187,4.97,44.31],
      ["corner",3.473,55.268,3.473,58.556],["corner2",-2.35,55.179,-5.11,58.11],
      ["court",1.92,-16,5.21,-16],["court2",-5.164,-13.21,-1.62,-10.913],
      ["side",21.51,-24.16,21.51,-18.54],["side2",-21.5,-30.33,-21.5,-24.275],
      ["end",-28.587,-27.51,-24.835,-27.51],["end2",14.628,-20.8,17.402,-20.8],
    ]:[
     ["flat",0,46,0,42],["bridge",0,22.941,0,10.869],
     ["landing",-30.24,26.83,-30.24,24.5],["ramp",-27.181,25.182,-29.4,25.182],
     ["corner",-27.252,26.5,-29.75,24.521],
     ["west",-34.55,-33.925,-34.55,-35.633],["tea",31.5,40.46,31.5,38.742],
     ["shore",-27.095,9.52,-25.13,9.52],["pool",-20.32,7.395,-20.32,10.873],
     ["gate",4.56,1.065,4.56,-1.852],["south",0,10.79,0,4.33],
     ["main",2.231,-23.623,2.231,-28.746],["slab",0,-23.623,0,-28.746],
     ["porch",-33,-46.933,-33,-48.831],["high",0,-63.351,0,-67.489],
     ["wanfu",-.134,-143.545,-.134,-148.417],["light",19.99,-136.82,22.985,-136.82]];
    const q=bones[13].quaternion.clone();
    for(const type of types){
      rig.applyLook({...look,body:type});
      for(const [name,x0,z0,x1,z1] of tests)for(const speed of [1.32,2.61,4.12,6.32])for(const direction of [0,1]){
        const hz=60,duration=Math.hypot(x1-x0,z1-z0)/speed;
        const yaw=Math.atan2(x1-x0,z1-z0)+Math.PI*direction;
        const scale=rig.pose.scale;
        const begin=direction?[x1,z1]:[x0,z0];
        const last=[];
        for(let i=-38;i<=duration*hz;i++){
          const t=i/hz,x=begin[0]+t*speed*Math.sin(yaw),z=begin[1]+t*speed*Math.cos(yaw);
          rig.group.position.set(x,paving(x,z),z);
          rig.group.rotation.y=yaw;
          rig.onPaving(treads);
          const theta=i*strideArc(speed/hz,1/hz)+1.2;
          rig.animate("walking",theta,2+t,false,1/hz,speed);
          rig.group.updateMatrixWorld(true);
          for(const k of [13,16]){
            bones[k].getWorldQuaternion(q).normalize();
            if(i>=0&&last[k]&&grid.isWalkable(x,z)){
              const phase=solePhase(theta,k===13?1:-1,speed,scale.z/.83,rig.slope.forward*scale.z/scale.y);
              // The trailing foot lifts first when climbing over a high
              // edging. Check toe-off separately from a loaded sole.
              const release=roads&&phase.t>.9*phase.stance;
              check([type,name,i,x,z,speed,direction],k,phase.t<phase.stance,true,release);
              result.turn=Math.max(result.turn,q.angleTo(last[k])*180/Math.PI);
            }
            last[k]=q.clone();
          }
        }
      }
    }
    const samples=Object.values(areas);
    result.coverage=samples.reduce((n,a)=>n+a.patch,0)/result.still;
    result.least=Math.min(...samples.map(a=>a.patch/a.n));
    if(!roads)result.north=areas.north.patch/areas.north.n;
    result.bare=samples.reduce((n,a)=>n+a.bare,0);
    rig.dispose();
    return result;
  },roads);
  console.log(checks);
  assert.deepEqual(errors,[]);
  assert.equal(checks.strips,14);
  assert(checks.faces>14000);
  if(roads){
    assert(checks.still>=39000&&checks.moving>=37000&&checks.touch>9600);
    assert(checks.coverage>.949&&checks.least>.82&&checks.bare<100);
  }else{
    assert(checks.still>=77000&&checks.moving>=95000&&checks.touch>=22000);
    assert(checks.coverage>.927&&checks.north>.91&&checks.least>.87&&checks.bare<128);
  }
  assert(checks.turn<15);
  assert.equal(checks.failure,0);
}finally {await browser.close()}
