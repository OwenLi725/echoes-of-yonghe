import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";

// Load in the isolated offline page. Keep all full-length PCM inside the
// browser until the signal has been measured.
export function measureAndEncode(){
  window.signalStats=function(audio,intervals,wave){
    const rate=audio.sampleRate,n=audio.length;
    const l=audio.getChannelData(0),r=audio.getChannelData(1);
    const region=(a,b)=>{
      let left=0,right=0,peak=0,delta=0,derivative=0;
        const start=Math.floor(rate*a),last=Math.min(n,Math.round(rate*b)),count=last-start;
        for(let i=start;i<last;i++){
          left+=l[i]**2;right+=r[i]**2;delta+=(l[i]-r[i])**2;
          if(i>0)derivative+=(l[i]-l[i-1])**2;
          peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
        }
        return [peak,Math.sqrt(left/count),Math.sqrt(right/count),Math.sqrt(delta/count),Math.sqrt(derivative/count)];
    };
    const stats=intervals.map(([a,b])=>region(a,b));
    if(wave){
      const bytes=new Uint8Array(44+n*4),d=new DataView(bytes.buffer);
      const put=(i,s)=>bytes.set(new TextEncoder().encode(s),i);
      const small=(i,v)=>d.setUint16(i,v,true),large=(i,v)=>d.setUint32(i,v,true);
      put(0,"RIFF");large(4,36+n*4);put(8,"WAVEfmt ");large(16,16);small(20,1);small(22,2);
      large(24,rate);large(28,rate*4);small(32,4);small(34,16);put(36,"data");large(40,4*n);
      const scale=.81*32767/stats[0][0];
      for(let i=0;i<n;i++){
        d.setInt16(44+4*i,Math.round(l[i]*scale),true);d.setInt16(46+4*i,Math.round(r[i]*scale),true);
      }
      window.pcm=bytes;
    }
    return stats;
  };
}

export async function sendWave(p,result,path){
  const chunks=[];
  for(let part=0;part<44+4*result.n;part+=196608){
    const v=await p.evaluate(part=>{
      const data=window.pcm.subarray(part,part+196608);
      let raw="";
      for(let i=0;i<data.length;i+=16384)raw+=String.fromCharCode(...data.subarray(i,i+16384));
      return btoa(raw);
    },part);
    chunks.push(Buffer.from(v,"base64"));
  }
  const body=Buffer.concat(chunks);
  assert.equal(body.length,44+result.n*4);
  writeFileSync(path,body);
}
