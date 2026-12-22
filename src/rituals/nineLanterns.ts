import type {DiscoveryId,SanctuaryWorldState} from "../types/sanctuary";

// Each cell is an existing, verifiable achievement. Visiting a place
// alone is insufficient. Revisiting a finished page is always possible.
export const outings=[
  ["cat_suyou","摸摸酥油","点一下三花猫酥油，看看它愿不愿意跟你散步。"],
  ["morning_bell","撞晨钟","向后拉开钟槌，松手撞钟。"],
  ["evening_drum","击暮鼓","敲一下鼓面，再试试鼓边的声音。"],
  ["vase_arranged","插瓶花","挑几枝花，转一转花瓶，点「摆好」放上供案。"],
  ["four_strings","弹琵琶","照着琴谱弹完《归雁》，也可以先听示范。"],
  ["stele_rubbing","拓花笺","选一块花木刻板，按住纸面慢慢抹开，拓出整幅图。"],
  ["dipper","拼北斗","转动三道圆环，让七颗星珠回到星位。"],
  ["seven_wheels","拂经筒","沿经筒横向轻划，让七只经筒一起转动。也可以点「连拂」。"],
  ["five_tones","听檐铃","听一句，敲一句，在五只铜铃上答完三句。"]
] as const satisfies readonly (readonly [DiscoveryId,string,string])[];

export const ribbons=[
  [[0,1,2],"钟鼓相迎","猫在石阶上，听一声钟，一声鼓。"],
  [[3,4,5],"花间有信","春花隔着纸，听见了一行雁。"],
  [[6,7,8],"月下七星","长廊里最后一声铃，落在星河里。"],
  [[0,3,6],"杏叶藏星","花影轻轻一动，一双猫眼亮了。"],
  [[1,4,7],"声过长廊","铜钟响过，弦音还在廊下。"],
  [[2,5,8],"竹窗疏影","鼓声渐远，一枚竹叶留在纸上。"],
  [[0,4,8],"铃随猫步","一串脚印，像琴上跳动的音。"],
  [[2,4,6],"雁归北斗","鼓点停时，雁阵刚好掠过北斗。"],
  [[], "九灯长明","花窗里，九盏灯都亮了。"]
] as const;

export function tickets(book:SanctuaryWorldState["discoveries"],solved:number){
  const marks=outings.map(([id])=>Boolean(book[id]));
  const earned=ribbons.map(([cells])=>cells.length?cells.every(i=>marks[i]):solved>0);
  return {marks,earned,lines:earned.slice(0,8).filter(Boolean).length};
}

// Toggle a lantern and the neighbours that share a side of its pane.
// The low bit is the top left window, so the four corners never wrap.
export const allLit=511;
export const touches=Array.from({length:9},(_,i)=>{
  let mask=1<<i;
  if(i>=3)mask|=1<<(i-3);
  if(i<6)mask|=1<<(i+3);
  if(i%3)mask|=1<<(i-1);
  if(i%3!==2)mask|=1<<(i+1);
  return mask;
});
const count=(n:number)=>{let v=0;for(;n;n&=n-1)v++;return v};
const undo=new Uint16Array(512);
for(let presses=1;presses<=allLit;presses++){
  let change=0;
  for(let i=0;i<9;i++)if(presses&(1<<i))change^=touches[i];
  undo[change]=presses;
}

// First teach centre, edge and corner switches. The remaining windows
// alternate short and long solutions, with no repeat until the last.
const first=[16,1|256,2|8|128,1|4|64|256,16|32|64,2|8|32|128,1|2|16|128|256,2|16,1|4|16|64|256];
const cycle=Array.from({length:allLit},(_,i)=>(i*157+32)%allLit+1);
export const designs=[...first,...cycle.filter(v=>!first.includes(v))];

export function lanterns(round:number){
  let board=allLit;
  for(let i=0;i<9;i++)if(designs[round]&(1<<i))board^=touches[i];
  return board;
}
export function solution(board:number){
  const mask=undo[allLit^board];
  return {left:count(mask),next:mask?31-Math.clz32(mask&-mask):-1,lit:count(board)};
}

export interface LanternGame{
  round:number;
  board:number;
  turns:number;
  solved:number;
}
export function restoreLanterns(raw:unknown):LanternGame{
  const fresh={round:0,board:lanterns(0),turns:0,solved:0};
  if(!raw||typeof raw!=="object")return fresh;
  const {round,board,turns,solved}=raw as LanternGame;
  if(![round,board,turns,solved].every(Number.isSafeInteger)||
    round<0||round>=designs.length||board<0||board>allLit||turns<0||
    turns>=1e7||solved<round||solved>designs.length)return fresh;
  if(solved!==designs.length&&solved!==round+Number(board===allLit))return fresh;
  // A restored position must be reachable in the recorded move count.
  const minimum=count(undo[board^lanterns(round)]);
  if(minimum>turns||(turns-minimum)%2)return fresh;
  return {round,board,turns,solved};
}

export function changeLamp(state:LanternGame,index:number):LanternGame{
  if(!Number.isInteger(index)||index<0||index>=9||state.board===allLit)return state;
  const board=state.board^touches[index];
  const solved=board===allLit?Math.max(state.solved,state.round+1):state.solved;
  return {...state,board,turns:state.turns+1,solved};
}
export function beginLanterns(state:LanternGame,next=false):LanternGame{
  const round=next&&state.board===allLit?(state.round+1)%designs.length:state.round;
  return {round,board:lanterns(round),turns:0,solved:state.solved};
}
