import {it,expect,vi} from "vitest";
import {Vector3,PerspectiveCamera,Group} from "three";
import {arrange,closestHui,example,openPitch,pitch,playing,pluck,record,stops,
  type Pick,type Reed} from "../../src/rituals/qinTune";
import {edge,inlay,topOfQin,bridge,tail,radius,endOfString} from "../../src/scene/atelier/qin";
import {WillowVisit,type WillowStage} from "../../src/scene/atelier/willowVisit";
import {SilkPlay} from "../../src/ui/silkPlay";

it("keeps all thirteen hui on the lacquer with a separate path for the heavy string",()=>{
  const [,,left]=endOfString(0,false),[,,right]=endOfString(0,true);
  for(const [i,t] of stops.entries()){
    const mark=inlay(i),r=mark.r+.002;
    expect((bridge-mark.x)/(bridge-tail)).toBeCloseTo(t,10);
    expect(closestHui(1-t)).toBe(i);
    const string=left*t+right*(1-t);
    expect(string-mark.z-r-radius(0)).toBeGreaterThan(.002);
    let margin=1;
    for(let k=0;k<256;k++){
      const a=2*Math.PI*k/256,x=mark.x+Math.cos(a)*r,z=mark.z+Math.sin(a)*r;
      margin=Math.min(margin,edge(x)+z);
    }
    expect(margin).toBeGreaterThan(.002);
    for(let key=0;key<7;key++){
      const sound=pluck(key,0,1-t,true);
      expect(sound.node).toBe(i);
      expect(pitch(sound)/openPitch[key]).toBeCloseTo([8,6,5,4,3,5,2,5,3,4,5,6,8][i],8);
    }
  }
});

it("keeps a vibrating course above the board and clear of both neighbours",()=>{
  for(let i=0;i<7;i++){
    const a=endOfString(i,false),b=endOfString(i,true);
    let below=Infinity,apart=Infinity;
    for(let j=0;j<=1024;j++){
      const u=j/1024;
      const v=.0041*(Math.sin(Math.PI*u)+.41*Math.abs(Math.sin(2*Math.PI*u)));
      const [x,y,z]=a.map((p,j)=>p+(b[j]-p)*u);
      below=Math.min(below,y-.00117*v/.0041-topOfQin(x,Math.max(0,Math.abs(z)-v)));
      apart=Math.min(apart,.01713+u*(.0259-.01713)-2*(v+radius(i)));
    }
    expect(below).toBeGreaterThan(.004);
    expect(apart).toBeGreaterThan(.002);
  }
});

it("keeps ordinary timing and bounds only the silences and grace notes",()=>{
  const phrase:Pick[]=[];
  for(const [i,gap]of [17,.368,0,43,.5].entries())record(phrase,pluck(i,0),gap);
  expect(phrase.map(x=>+x.time.toFixed(5))).toEqual([0,.368,.436,2.356]);
  expect(()=>arrange(phrase.slice(2),0)).toThrow();
  expect(()=>arrange(phrase,3)).toThrow();
  expect(()=>pluck(7,0)).toThrow();
  for(let i=0;i<3;i++){
    const s=example(i),p=arrange(s,i);
    const reed=p.cue.filter((n):n is Reed=>n.voice==="dizi");
    expect(p.call.map(d=>d.index)).toEqual(s.map(n=>n.index));
    for(let j=0;j<4;j++){
      expect(reed[j].time-p.answer).toBeCloseTo(s[j].time,7);
      expect(reed[j].index).toBe(s[j].index);
    }
    for(const n of reed){
      const on=n.time+Math.min(n.duration*.57,.113);
      const played=playing(p,on);
      expect(played.lift).toBe(1);
      expect(played.pitch).toBe(n.index);
      expect(playing(p,on,true).lift).toBe(1);
    }
    expect(playing(p,p.answer-.915).lift).toBe(0);
    expect(playing(p,p.end+1.414).lift).toBe(0);
    expect(playing(p,p.end+1.257,true).tilt).toBe(.081);
  }
});

it("answers every four-string opening in each of the three scenes",()=>{
  let checked=0;
  for(let scene=0;scene<3;scene++)for(let code=0;code<2401;code++){
    const notes=[0,1,2,3].map((k)=>pluck(Math.floor(code/(7**k))%7,
      [0,.274,.936,1.623][k],.125+k*.21,code%2===1));
    const song=arrange(notes,scene),reply=song.cue.filter(n=>n.voice==="dizi");
    if(reply.length!==15||song.cue.length!==35||song.answer<=song.call[3].time+.87||
        !song.cue.every((n,i)=>n.time>=0&&n.time<song.length&&n.index>=0&&n.index<7&&
          (!i||n.time>=song.cue[i-1].time)&&(n.voice!=="dizi"||n.duration>=.18&&n.duration<1.8))||
        notes.some((n,i)=>reply[i].index!==n.index||Math.abs(reply[i].time-n.time-song.answer)>1e-6))
      throw new Error(scene+" / "+code);
    checked++;
  }
  expect(checked).toBe(7203);
});

function lens(reduced=false){
  const root=new Group(),table=new Group(),body=new Group();
  root.add(table);table.add(body);
  table.position.y=.697;body.position.y=.0037;root.position.set(-30,.281,25.26);
  const bench={root,table,instrument:{root:body},arrive(){},light(){}} as unknown as WillowStage;
  return new WillowVisit(bench,reduced,"summer");
}
it("recovers every hui on each of seven perspective strings throughout the zoom",()=>{
  const v=lens(),c=new PerspectiveCamera(),m=v.bench.instrument.root.matrixWorld;
  let error=0,edge=1;
  for(const [w,h] of [[320,568],[391,844],[568,320],[640,870],[768,1024],[1366,768],[2080,720]]){
    c.aspect=w/h;
    v.bottom=(w<=704&&h>480?122:62)/h;v.top=(h<480?52:70)/h;
    for(let k=0;k<=24;k++){
      const b=k/24;
      Object.assign(v,{blend:b});v.apply(c);
      for(let i=0;i<7;i++)for(const t of stops){
        const p=new Vector3().fromArray(endOfString(i,true)).lerp(
          new Vector3().fromArray(endOfString(i,false)),t);
        p.y+=radius(i);
        p.applyMatrix4(m).project(c);
        const hit=v.locate((p.x+1)*w/2,(1-p.y)*h/2,w,h,true);
        if(!hit||hit.index!==i)throw new Error(w+"/"+b+"/"+i+"/"+t);
        error=Math.max(error,Math.abs(hit.u+t-1));
        edge=Math.min(edge,1-Math.abs(p.x),1-Math.abs(p.y));
      }
    }
  }
  expect(error).toBeLessThan(1e-7);
  expect(edge).toBeGreaterThan(.04);
  expect(v.locate(0,0,2080,720,true)).toBeUndefined();
});

it("records the first accompaniment once, allows a silent performance and never records a replay",()=>{
  const v=lens();
  v.sound=()=>{};
  const s=new SilkPlay(v,()=>null);
  const clock=vi.spyOn(performance,"now");let now=100;
  try{
    clock.mockImplementation(()=>now);
    for(const i of [3,0,5,6]){now+=496;s.hit(i)}
    const piece=s.piece!;
    expect(s.state).toBe("ready");
    expect(s.displayed).toBe(4);
    now+=1120;s.frame();expect(s.state).toBe("answer");
    s.hit(4);s.hit(2);expect(s.added.length).toBe(2);
    now+=piece.length*1000;s.frame();expect(s.state).toBe("finish");
    s.play();expect(s.state).toBe("show");
    now+=2347;s.frame();s.hit(0);
    expect(s.added.length).toBe(2);
    s.switchScene();expect(s.state).toBe("finish");
    expect(s.piece!.call).toEqual(piece.call);
    s.reset(true);
    for(const i of [0,1,2,3,4,5,6])s.hit(i);
    expect(s.state).toBe("solo");
    expect(s.call.length).toBe(0);
    s.leave();expect(v.step).toBeUndefined();
  }finally{clock.mockRestore()}
});
