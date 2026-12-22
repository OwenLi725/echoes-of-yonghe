// Coordinates on the carving, measured from its upper left corner.
// The same locations drive the sculpture, camera, touch targets and score.
export const HILL_W=1086,HILL_H=1448;
export const HILL_SCALE=3.52/HILL_W;
export const scenes=[
  {
    name:"桥畔说法",short:"说法",x:238,y:1308,w:169,h:122,alloy:"铜",
    hint:"山脚有一座拱桥。往桥左边看，谁在抬手讲经？",
    story:"一个人抬起手，另一个把身子稍稍倾向他。山里的话，隔着溪水也能听见。",
  },{
    name:"松下参禅",short:"入定",x:336,y:746,w:144,h:120,alloy:"铁",
    hint:"山腰向左，一株大松树的上方，有人合着双眼。",
    story:"袈裟垂在石头上，身旁的松针密密层层。把灯停在这里，听一阵风。",
  },{
    name:"乘龙云游",short:"乘龙",x:734,y:552,w:187,h:142,alloy:"金",
    hint:"往右上方看。山崖边伸出一对弯角，身后拖着一条长尾。",
    story:"龙回头看了看身上的旅人。沿着鳞片上的金光，能一直看到卷起的尾巴。",
  },{
    name:"吹箫引凤",short:"吹箫",x:417,y:443,w:167,h:135,alloy:"锡",
    hint:"回到左边的山亭上方。听听，谁把一只长尾鸟引到了身边？",
    story:"箫声才起，凤已经偏过头来。它把尾羽轻轻搭在石头边上。",
  },{
    name:"乘鹤凌云",short:"骑鹤",x:849,y:194,w:203,h:144,alloy:"银",
    hint:"最上面的塔尖往右，有一双银色的翅膀。",
    story:"鹤颈向前伸，脚向后收。云头托着翅膀，也托着这位不赶时间的旅人。",
  }
] as const;
export type HillIndex=0|1|2|3|4;
export const fullHill=(1<<scenes.length)-1;
export const hillLight=(i:number)=>1<<i;
export const hasLight=(mask:number,i:number)=>!!(mask&hillLight(i));
export const hillCount=(mask:number)=>scenes.reduce((n,_,i)=>n+Number(hasLight(mask,i)),0);
export const nearbyLight=(x:number,y:number,pad:number=0)=>{
  let nearest=-1,dist=1;
  for(let i=0;i<scenes.length;i++){
    const g=scenes[i],d=Math.hypot((x-g.x)/(.516*g.w+pad),(y-g.y+.42*g.h)/(.56*g.h+pad));
    if(d<dist){nearest=i;dist=d}
  }
  return nearest;
};

export class LanternHill{
  seen=0;
  selected=-1;
  interest=-1;
  constructor(visited=0){
    this.seen=visited&fullHill;
  }
  get complete(){return this.seen===fullHill}
  get next(){return scenes.findIndex((_,k)=>!hasLight(this.seen,k))}
  inspect(index:number){
    if(!Number.isInteger(index)||!scenes[index])return false;
    const first=!hasLight(this.seen,index);
    this.selected=index;
    this.seen|=hillLight(index);
    return first;
  }
  pick(x:number,y:number,margin=0){
    const k=nearbyLight(x,y,margin);
    if(k===-1)return -1;
    this.inspect(k);
    return k;
  }
  turn(step:number){
    const n=scenes.length;
    this.interest=(this.interest<0?(step<0?n-1:0):(this.interest+step+n)%n);
    return this.interest;
  }
  leave(){this.selected=this.interest=-1}
}
