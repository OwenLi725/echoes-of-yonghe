import {expect,test,vi,afterEach} from "vitest";
import {openingQuality,firstFrames,QualityRecovery,WalkingLoad} from "../../src/scene/firstFrames";

afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()});

test("only spend the available display time and never raise a mobile ceiling",()=>{
  expect([10,14,15,20,21,48].map(t=>openingQuality("high",t))).toEqual(
    ["high","high","balanced","balanced","mobile","mobile"]);
  expect(openingQuality("balanced",15)).toBe("balanced");
  expect(openingQuality("balanced",18)).toBe("mobile");
  expect(openingQuality("mobile",4)).toBe("mobile");
});

function signal(){
  vi.stubGlobal("document",{hidden:false});
  return {
    SYNC_GPU_COMMANDS_COMPLETE:1,TIMEOUT_EXPIRED:2,WAIT_FAILED:3,ALREADY_SIGNALED:4,
    isContextLost:()=>false,flush:vi.fn(),fenceSync:vi.fn(()=>({})),
    clientWaitSync:vi.fn(()=>4),deleteSync:vi.fn(),
  };
}

test("time the draws only after uploads, keep the shadow in the sample and release both signals",async()=>{
  const g=signal(),paint=vi.fn();
  vi.useFakeTimers();
  g.clientWaitSync.mockReturnValueOnce(2).mockReturnValueOnce(4);
  const reading=firstFrames(g as unknown as WebGL2RenderingContext,"high",paint);
  await vi.runAllTimersAsync();
  expect(await reading).toBe("high");
  expect(paint.mock.calls).toEqual([[false],[true],[false]]);
  expect(g.deleteSync).toHaveBeenCalledTimes(2);
  expect(g.flush).toHaveBeenCalledTimes(2);
  for(const args of g.clientWaitSync.mock.calls as unknown as unknown[][])
    expect(args.slice(1)).toEqual([0,0]);
});

test("a busy GPU or loss of the canvas cannot indefinitely hold the first walk",async()=>{
  const g=signal(),paint=vi.fn();
  vi.useFakeTimers();
  g.clientWaitSync.mockReturnValue(2);
  const reading=firstFrames(g as unknown as WebGL2RenderingContext,"high",paint);
  await vi.runAllTimersAsync();
  expect(await reading).toBe("mobile");
  expect(g.deleteSync).toHaveBeenCalledTimes(1);
  expect(paint).not.toHaveBeenCalled();
  g.isContextLost=()=>true;
  expect(await firstFrames(g as unknown as WebGL2RenderingContext,"high",paint)).toBe("high");
  expect(g.fenceSync).toHaveBeenCalledTimes(1);
});

test("a background page can start without a signal or an extra frame",async()=>{
  const g=signal(),paint=vi.fn();
  vi.stubGlobal("document",{hidden:true});
  expect(await firstFrames(g as unknown as WebGL2RenderingContext,"balanced",paint)).toBe("balanced");
  expect(g.fenceSync).not.toHaveBeenCalled();
  expect(paint).not.toHaveBeenCalled();
});

function recovery(){
  vi.useFakeTimers();
  const g=signal(),lens=new QualityRecovery(),gl=g as unknown as WebGL2RenderingContext;
  async function run(seconds:number,tier:"mobile"|"balanced",idle=true,small=false,hz=60){
    for(let i=0;i<seconds*hz;i++){
      const next=lens.frame(1/hz,hz,tier,small,idle);
      if(next)return next;
      if(lens.due){
        const probe=lens.measure(gl,performance.now(),tier);
        await vi.runAllTimersAsync();
        await probe;
      }
    }
  }
  return {lens,g,gl,run};
}

test("stays at the current resolution while turning, then recovers one tier at a time",async()=>{
  const {run,g}=recovery();
  expect(await run(17,"mobile",false)).toBeUndefined();
  expect(g.fenceSync).not.toHaveBeenCalled();
  expect(await run(1,"mobile")).toBeUndefined();
  expect(await run(3,"mobile")).toBe("balanced");
  expect(g.fenceSync).toHaveBeenCalledTimes(5);
  expect(await run(24,"balanced",true,true)).toBeUndefined();
  expect(g.fenceSync).toHaveBeenCalledTimes(5);
  expect(await run(10,"balanced")).toBe("high");
  expect(g.deleteSync).toHaveBeenCalledTimes(10);
});
test("a sequence of jumps between gardens cannot pass for a resting camera",async()=>{
  const {run,g,lens}=recovery();
  for(let i=0;i<32;i++){
    lens.relocate();
    expect(await run(.377,"balanced")).toBeUndefined();
  }
  expect(g.fenceSync).not.toHaveBeenCalled();
  lens.relocate();
  expect(await run(1.31,"balanced")).toBeUndefined();
  expect(g.fenceSync).not.toHaveBeenCalled();
  expect(await run(3,"balanced")).toBe("high");
  expect(g.fenceSync).toHaveBeenCalledTimes(5);
  lens.lowered();
  lens.relocate();
  expect(await run(98,"mobile")).toBeUndefined();
  expect(await run(12,"mobile")).toBe("balanced");
});
test("a slow renderer cannot qualify on the animation clock alone",async()=>{
  const {run,g,lens}=recovery();
  expect(await run(23,"mobile",true,false,48)).toBeUndefined();
  expect(g.flush).not.toHaveBeenCalled();
  g.clientWaitSync.mockReturnValue(2);
  expect(await run(30,"mobile")).toBeUndefined();
  expect(g.deleteSync).toHaveBeenCalledTimes(3);
  g.clientWaitSync.mockReturnValue(4);
  lens.lowered();
  expect(await run(19,"mobile")).toBeUndefined();
  expect(await run(6,"mobile")).toBe("balanced");
  lens.lowered();
  expect(await run(90,"mobile")).toBeUndefined();
  expect(await run(19,"mobile")).toBe("balanced");
});
test("reading the journal is neither a speed sample nor a quality reset",async()=>{
  const {run,g,lens}=recovery();
  expect(await run(9,"mobile")).toBe("balanced");
  lens.lowered();
  expect(await run(17,"mobile")).toBeUndefined();
  for(let i=0;i<425;i++)lens.reading();
  expect(await run(41,"mobile")).toBeUndefined();
  expect(g.flush).toHaveBeenCalledTimes(5);
  expect(await run(53,"mobile")).toBe("balanced");
  expect(g.flush).toHaveBeenCalledTimes(10);
});
test("ignore late signals after a change of view or a manual quality choice",async()=>{
  const {run,lens,gl,g}=recovery();
  for(let i=0;i<381;i++)lens.frame(1/60,60,"balanced",false,true);
  expect(lens.due).toBe(true);
  const late=lens.measure(gl,performance.now(),"balanced");
  lens.reset();
  await vi.runAllTimersAsync();
  await late;
  expect(await run(6,"balanced")).toBeUndefined();
  expect(await run(4,"balanced")).toBe("high");
  expect(g.deleteSync).toHaveBeenCalledTimes(6);
});

test("use a movement reserve only for sustained load and only while travelling",()=>{
  const q=new WalkingLoad();
  const glide=(n:number,fps:number,walking=true)=>{
    for(let i=0;i<n;i++)q.frame(1/fps,walking,"mobile");
    return q.travelling;
  };
  expect(glide(160,60)).toBe(false);
  expect(glide(1,5)).toBe(false);
  expect(glide(60,60)).toBe(false);
  expect(glide(60,60,false)).toBe(false);
  expect(glide(4,12,false)).toBe(false);
  expect(q.urgent).toBe(true);
  expect(glide(1,60)).toBe(true);
  expect(glide(1440,60)).toBe(true);
  expect(glide(20,60,false)).toBe(true);
  expect(glide(22,60,false)).toBe(false);
  expect(glide(60,60)).toBe(false);
  expect(glide(33,30)).toBe(true);
  expect(q.frame(.08,true,"balanced")).toBe(false);
  expect(q.frame(.08,true,"high")).toBe(false);
  q.reset();
  expect(q.urgent).toBe(false);
  expect(glide(2,60)).toBe(false);
});
