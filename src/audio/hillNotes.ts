import {strike} from "./towerNotes";

// Copper, iron, gold, pewter and silver. Each casting answers the
// previous note. The phrases are original, as are the overtone ratios.
const patina=[
  [1.0023,2.192,3.117,4.92, 2.72,.008],
  [1.0061,2.695,4.113,5.97, 1.88,.004],
  [1.0018,1.981,2.754,4.31, 3.14,.014],
  [1.0038,2.024,3.423,5.36, 2.33,.018],
  [1.0012,2.578,3.51,5.181,3.71,.009],
];
const pitches=[293.665,329.628,391.995,440,523.251];
export function hillNote(ctx:BaseAudioContext,out:AudioNode,index:number,power=1,delay=0,octave=0){
  if(!patina[index])return;
  const [pair,m,n,s,len,attack]=patina[index];
  const f=pitches[index]*2**octave,t=ctx.currentTime+delay;
  strike(ctx,out,t,.221*power,[
    [f,.436,len,1.31,attack],
    [f*pair,.221,len*.86,.391,attack+.014],
    [f*m,.156,len*.79,2.398,attack*.771],
    [f*n,.083,len*.59,1.63],
    [f*s,.058,len*.24,3.02],
    [f*6.14,.031,.146,2.153],
  ],[-.371,-.154,.262,-.208,.451][index]);
}

// A bridge, a pause in the pine shade, a dragon, a call and an answer.
// In the coda all five notes descend into the same low D.
export const hillTune=[
  [0,0,1,0],[.58,1,.641,0],[.985,2,.723,0],[1.774,0,.533,-1],
  [2.646,1,.963,0],[3.332,3,.639,0],[3.736,2,.758,0],[4.287,1,.674,0],
  [5.386,2,.933,0],[5.801,3,.626,0],[6.264,4,.771,0],[6.986,0,.561,1],[7.331,2,.475,0],
  [8.249,3,.945,0],[8.723,4,.636,0],[9.12,3,.682,0],[9.795,2,.703,0],[10.283,1,.492,0],
  [11.113,4,1.013,0],[11.946,0,.704,1],[12.13,2,.431,1],[12.64,4,.539,0],
  [13.237,3,.617,0],[13.816,2,.654,0],[14.114,1,.488,0],[14.912,0,.877,0],[15.042,0,.433,-1],
] as const;
export const hillBars=[0,2.646,5.386,8.249,11.113,14.912] as const;
