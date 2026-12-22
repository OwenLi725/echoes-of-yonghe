// Each place is a piece of paving inside the drip line. A tea bowl,
// a brush or a flute stays with its owner. The dry-weather destination
// is retained so a break in the rain can resume the original walk.
function eave(x:number,z:number,face:number,pace:number,arrival:string,waiting:string){
  return {x,z,face,pace,lines:[arrival,waiting]};
}
export const shelters=new Map([
  ["monk_mingchen",eave(-1.46,37.55,.43,1.632,
    "来，门下这块地是干的。","湿叶子贴在石头上，得慢慢扫。")],
  ["pilgrim_lin_tea",eave(30.64,39.42,2.802,1.62,
    "正好。雨停之前，够喝两盏。","听，松针上的雨比瓦上的轻。")],
  ["bridge_painter",eave(-1.438,8.716,.132,1.792,
    "纸差点湿了。还好有这道门。","隔着雨看，桥像是用淡墨画的。")],
  ["lin_uncle",eave(13.524,-19.581,-1.81,1.571,
    "她带着伞。我在这儿等她。","水落一滴，经筒正好转一圈。")],
  ["monk_qingfeng_court",eave(6.367,-19.63,-.716,1.421,
    "往里站站，檐边还滴着水。","雨声里，还听得出是哪一只吗？")],
  ["falun_musician",eave(1.845,-102.922,.55,1.839,
    "笛孔可不能进水。","我吹一声，你听听，雨接上没有？")],
  ["wanfu_painter",eave(-1.769,-148.694,-.91,1.737,
    "这点石青，差点让雨冲跑了。","等木头干透，才能落笔。")]
]);
