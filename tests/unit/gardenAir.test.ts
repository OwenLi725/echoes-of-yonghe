import {describe,it,expect} from "vitest";
import {gardenField,type Listener} from "../../src/audio/gardenAir";
import {silkWave,type Touch} from "../../src/audio/silk";
import {purr} from "../../src/audio/purr";
import {RIVER_CENTER_Z,WISHPOND_COVE} from "../../src/world/worldLayout";

const visitor:Listener={x:0,z:21.3,rightX:0,rightZ:1,sky:"sunny",day:"dawn",season:"spring",roof:0};
const listen=(o:Partial<Listener>={})=>gardenField({...visitor,...o});
describe("the view from the water",()=>{
  it("uses camera right and the actual bank, including both sides of the crossing",()=>{
    const bank=listen(),reverse=listen({rightZ:-1}),ahead=listen({rightX:1,rightZ:0});
    expect(bank.flow).toBeGreaterThan(.8);
    expect(bank.current).toBeLessThan(-.51);
    expect(reverse.current).toBeCloseTo(-bank.current,8);
    expect(listen({z:2*RIVER_CENTER_Z-visitor.z}).current).toBeCloseTo(reverse.current,8);
    expect(ahead.current).toBeCloseTo(0);
    expect(ahead.flow).toEqual(bank.flow);
    expect(listen({z:49}).flow).toBe(0);
    const pond=listen({x:WISHPOND_COVE.standX,z:WISHPOND_COVE.standZ});
    expect(pond.current).toBeGreaterThan(.49);
    expect(pond.flow).toBeGreaterThan(.92);
  });
  it("leaves space for chanting under the eaves and for the drops in a shower",()=>{
    const a=listen(),covered=listen({roof:1}),rain=listen({sky:"rain"});
    expect(covered.bird).toBeLessThan(.18);
    expect(covered.flow).toBeLessThan(.15);
    expect(rain.wind).toBeLessThan(a.wind*.33);
    expect(covered.wind).toBeLessThan(a.wind*.1);
    expect(listen({sky:"breeze"}).wind).toBeGreaterThan(a.wind);
    expect(listen({roof:3})).toEqual(covered);
    expect(listen({roof:-1})).toEqual(a);
  });
  it("quiets the frozen channel and reserves the answering crickets for summer evenings",()=>{
    for(const season of ["spring","summer","autumn","winter"] as const){
      const dawn=listen({season}),late=listen({season,day:"dusk"}),night=listen({season,day:"night"});
      expect(dawn.bird>0).toBe(season!=="winter");
      expect(late.flow>0).toBe(season!=="winter");
      expect(night.bird).toBe(0);
      expect(dawn.insect).toBeLessThan(.16);
      expect(late.insect>.6).toBe(season==="summer");
      expect(night.insect>.9).toBe(season==="summer");
    }
  });
  it("crosses the bank without a hard level change or a singularity at the centre",()=>{
    for(const x of [0,WISHPOND_COVE.centerX]){
      let prior=listen({x,z:0});
      for(let j=1;j<=3800;j++){
        const frame=listen({x,z:j/100});
        if(Math.abs(prior.flow-frame.flow)>.0022||Math.abs(prior.current-frame.current)>.0036||
           !Number.isFinite(frame.flow+frame.current)||Math.abs(frame.current)>.571)throw Error(String(j));
        prior=frame;
      }
    }
  });
});

const waveform=(samples:Float32Array,rate:number)=>{
  let sum=0,peak=0,jump=0;
  for(let i=0;i<samples.length;i++){
    const v=samples[i];sum+=v;
    peak=Math.max(peak,Math.abs(v));
    if(i>0)jump=Math.max(jump,Math.abs(v-samples[i-1]));
  }
  expect(Math.abs(samples[0])).toBeLessThan(.0001);
  expect(Math.abs(samples[samples.length-1])).toBeLessThan(.0001);
  expect(Math.abs(sum/samples.length)).toBeLessThan(.00001);
  const energy=(a:number,b:number)=>{
    const from=Math.round(a*rate),end=Math.round(b*rate);
    let square=0;
    for(let i=from;i<end;i++)square+=samples[i]**2;
    return Math.sqrt(square/(end-from));
  };
  // Project a Hann window onto the named partial, away from the attack.
  const tone=(f:number,a=.103,b=.66)=>{
    let x=0,y=0;
    for(let i=Math.round(a*rate);i<Math.round(b*rate);i++){
      const p=2*Math.PI*f*i/rate,s=samples[i]*Math.sin((i/rate-a)*Math.PI/(b-a))**2;
      x+=s*Math.cos(p);y+=s*Math.sin(p);
    }
    return 4*Math.hypot(x,y)/(rate*(b-a));
  };
  return {peak,jump,energy,tone};
};

const strings:ReadonlyArray<[Touch,number]>=[["open",146.83],["pressed",220],["harmonic",392]];
for(const rate of [44100,48000]){
  describe(rate+" Hz",()=>{
    it.each(strings)("keeps %s in tune with a decaying soundboard",(touch,hz)=>{
      const {peak,jump,energy,tone}=waveform(silkWave(touch,rate),rate);
      expect(peak).toBeGreaterThan(.22);expect(peak).toBeLessThan(.36);
      expect(jump).toBeLessThan(.059);
      const note=tone(hz);
      expect(note).toBeGreaterThan(.028);
      expect(tone(hz*.94)+tone(hz*1.08)).toBeLessThan(.004);
      expect(tone(2*hz)).toBeGreaterThan(.016);
      expect(tone(3*hz)/note<.2).toBe(touch==="harmonic");
      expect(energy(1.55,1.67)).toBeLessThan(.17*energy(.1,.354));
    });
    for(const [id,pitch] of [["suyou",421],["yinxing",358],["xuanmo",307]] as const){
      it("keeps "+id+"'s call above its breath and below the footfall mix",()=>{
        const clip=new Float32Array(Math.round(1.871*rate));
        purr(clip,rate,id);
        const {peak,jump,energy,tone}=waveform(clip,rate);
        expect(peak).toBeGreaterThan(.027);expect(peak).toBeLessThan(.057);
        expect(jump).toBeLessThan(.01);
        expect(tone(pitch*1.08,.12,.323)).toBeGreaterThan(.005);
        expect(energy(.1,.354)).toBeGreaterThan(.013);
        expect(energy(1.06,1.22)).toBeLessThan(energy(1.55,1.67)*.71);
        expect(energy(1.79,1.87)).toBeLessThan(.0021);
      });
    }
  });
}
