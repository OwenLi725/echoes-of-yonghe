import {afterEach,expect,it,vi} from "vitest";
import type {WebGLRenderer,Camera,Scene} from "three";
import {linkScene} from "../../src/scene/sceneLinks";

afterEach(()=>{vi.useRealTimers()});

function example(parallel=true){
  vi.useFakeTimers();
  const flag=100,status=200;
  const gl={
    getExtension:()=>parallel?{COMPLETION_STATUS_KHR:flag}:null,
    flush:vi.fn(),isContextLost:()=>false,LINK_STATUS:status,
    getProgramParameter:vi.fn((_p:number,q:number)=>q===status),
    getProgramInfoLog:vi.fn(()=>"link failure"),
  };
  const programs=[{program:0}];
  const renderer={
    getContext:()=>gl,info:{programs},
    compile:vi.fn(()=>{for(let i=1;i<=21;i++)programs.push({program:i})})
  };
  const done=linkScene(renderer as unknown as WebGLRenderer,{} as Scene,{} as Camera);
  const links=()=>gl.getProgramParameter.mock.calls.filter(([_,q])=>q===status).map(([p])=>p);
  return {gl,done,renderer,links};
}

it("lets wardrobe work run during link and bounds polling even when every completion hint stays false",async()=>{
  const {gl,done,renderer,links}=example();
  expect(renderer.compile).toHaveBeenCalledOnce();
  expect(gl.flush).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(260);
  expect(gl.getProgramParameter).not.toHaveBeenCalled();
  const ready=done();
  await vi.advanceTimersByTimeAsync(100);
  expect(links()).toHaveLength(0);
  await vi.advanceTimersByTimeAsync(240);
  expect(links()).toEqual(Array.from({length:21},(_,i)=>21-i));
  await ready;
  expect(vi.getTimerCount()).toBe(0);
});
it.each([true,false])("returns promptly when already linked, with parallel link extension %s",async parallel=>{
  const {gl,done,links}=example(parallel);
  gl.getProgramParameter.mockReturnValue(true);
  await done();
  expect(performance.now()).toBe(0);
  expect(links()).toHaveLength(21);
  expect(gl.getProgramParameter).toHaveBeenCalledTimes(parallel?42:21);
  expect(vi.getTimerCount()).toBe(0);
});
it("never hides an invalid shader under a completion timeout",async()=>{
  const {gl,done,links}=example();
  gl.getProgramParameter.mockReturnValue(false);
  const result=expect(done()).rejects.toThrow("link failure");
  await vi.advanceTimersByTimeAsync(613);await result;
  expect(links()).toEqual([21]);
  expect(gl.getProgramInfoLog).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});
it("abandons pending work on loss of the rendering context",async()=>{
  const {gl,done,links}=example();
  const result=expect(done()).rejects.toThrow("context lost");
  gl.isContextLost=()=>true;
  await vi.advanceTimersByTimeAsync(13);await result;
  expect(links()).toHaveLength(0);
  expect(vi.getTimerCount()).toBe(0);
});
