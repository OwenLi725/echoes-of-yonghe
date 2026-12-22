// Coordinates in the carving, facing east. Each entry places one whole
// relief, including its own body, head, antlers and tail. The arrangement
// of the registers and the choreography of the light are original.
export type Point=[number,number,number];
export const forms=["column","earth","profile","stride","rain","front"] as const;
export type Form=typeof forms[number];
export type Figure=Form|"small";
export type Mount={at:Point,style:Figure,size:number,angle:number,mirror:boolean,turn:number};
export const miniature={
  neck:[.216,.048,.101] as Point,size:.423,face:1.263,tilt:.094,roll:-.044
};
export const principal:Mount[]=[];
const put=(style:Form,at:Point,size=1,mirror=false,turn=0)=>{
  principal.push({style,at,size,mirror,turn,angle:0});
};
for(const s of [-1,1]){
  put("column",[s*1.473,1.194,-.204],1,s===1);
  put("earth",[s*2.654,.507,.348],1,s===1);
  put(s>0?"profile":"rain",[s*4.486,3.006,-.258],1,s===1);
  put("stride",[s*3.132,5.149,-.078],1,s===1);
}
put("front",[0,8.774,-.669]);
export const dragons:Mount[]=[...principal];
const pair=([-1,1] as const);
// Pairs are reflected in the carving itself, leaving smooth normals
// on the reverse faces. No negative scale reaches the instance buffer.
for(const s of pair){
  const little=(x:number,y:number,z:number,size:number,angle=0,flip=false)=>{
    dragons.push({style:"small",at:[x*s,y,z],size,angle:s*angle,turn:0,mirror:flip!==(s>0)});
  };
  for(let i=0;i<7;i++)little(.378+i*.748,.916,.519,.714,0,i>3);
  for(let i=0;i<6;i++){
    little(5.326,1.656+i*.692,-.058,.632,Math.PI/2);
    little(3.633,1.579+i*.579,-.047,.573,Math.PI/2,i>2);
  }
  for(let i=0;i<4;i++)little(2.374+i*.782,5.657,-.128,.68,.031*Math.sin(i*3));
  for(let i=0;i<7;i++){
    const a=(i+.5)*Math.PI/14;
    little(1.58*Math.cos(a),5.497+1.992*Math.sin(a),.026,.367+.061*Math.cos(a),
      Math.atan2(1.992*Math.cos(a),-1.604*Math.sin(a)),true);
  }
  for(let i=0;i<9;i++)little(2.901,6.407+i*.449,-.52,.452,Math.PI/2,i>5);
  for(let i=0;i<6;i++)little(.256+i*.523,10.457,-.524,.508,0,i<3);
}

export const mainDragon=(style:Form)=>principal.find(item=>item.style===style)!;
export const formText:Record<Form,{name:string,clue:string,verse:string}>={
  column:{name:"盘柱龙",clue:"沿柱身向上看，尾尖从柱后探出来。",verse:"绕柱三匝，鳞间藏一线夕照。"},
  earth:{name:"滚地龙",clue:"视线往下，找贴着供桌翻身的一条。",verse:"低回到水面，尾梢拨开一朵浪。"},
  profile:{name:"侧龙",clue:"右边那一条，长须往一侧飘。",verse:"从侧面看，长须越过两层云。"},
  stride:{name:"行云龙",clue:"横梁下面，有龙从云头飞出。",verse:"一足点云，一足踏空。"},
  rain:{name:"布雨龙",clue:"左边云里，谁正低头看水面？",verse:"雨脚落下，木上也有涟漪。"},
  front:{name:"正龙",clue:"沿着火焰背光往上找，双角对着你。",verse:"两角之间，收住最后一缕光。"}
};

// The path starts at the tail and reaches into the mane. Control points
// are shared by the sculptor and the guided light. For a clasped pillar
// the relief turns away from the viewer, then reappears on the next turn.
export type Shape={
  neck:Point;face:number;tilt:number;roll:number;size:number;r:number;
  body:Point[];light:Point;feet:number[];
};
function pillar():Point[]{
  const points:Point[]=[[-.173,.086,.105],[-.258,.237,.142],[-.119,.309,.234]];
  for(let j=0;j<=59;j++){
    const t=j/59,a=3.054*t*Math.PI*2;
    const w=.249+.052*Math.cos(11.17*t);
    points.push([Math.sin(a)*w,.358+t*3.011+.057*Math.sin(4*a/3),Math.cos(a)*w]);
  }
  points.push([.23,3.45,.224],[.238,3.661,.169],[.085,3.779,.092],[-.073,3.668,.211],[.032,3.575,.316]);
  return points;
}
export const shapes:Record<Form,Shape>={
  column:{
    neck:[.068,3.591,.331],face:.671,tilt:.178,roll:.167,size:1.004,r:.092,
    light:[.163,3.244,.634],feet:[.091,.421,.744,.949],body:pillar()
  },
  stride:{
    neck:[.558,.008,.102],face:1.057,tilt:.21,roll:.039,size:.756,r:.081,
    light:[.912,-.134,.277],feet:[.174,.306,.665,.856],
    body:[[-1.834,.133,-.02],[-1.646,-.088,.044],[-1.499,-.115,.064],[-1.335,.045,.03],
      [-1.129,.231,-.014],[-.884,.162,-.045],[-.713,-.079,.042],[-.524,-.153,.092],
      [-.337,.035,.043],[-.28,.246,.071],[-.043,.239,.118],[.02,.087,.153],
      [-.122,-.074,.199],[-.157,-.223,.092],[.043,-.248,.012],[.336,.034,.05],[.555,.007,.087]]
  },
  earth:{
    neck:[1.851,.028,.103],face:1.161,tilt:.077,roll:.079,size:.579,r:.063,
    light:[2.184,-.007,.214],feet:[.147,.337,.653,.84],
    body:[[-2.286,-.124,.043],[-1.961,.112,.012],[-1.743,.139,.069],[-1.476,-.063,.091],
      [-1.278,-.141,.054],[-1.031,-.057,.086],[-.844,.135,.061],[-.701,.118,.018],
      [-.648,-.049,.072],[-.486,-.152,.056],[-.253,.067,.098],[-.09,.139,.044],
      [.291,.069,.056],[.547,-.123,.067],[.831,-.111,.089],[1.037,.068,.042],
      [1.287,.129,.053],[1.538,-.065,.018],[1.7,-.047,.064],[1.849,.034,.084]]
  },
  rain:{
    neck:[.139,-1.017,.203],face:.946,tilt:.266,roll:-.618,size:.981,r:.106,
    light:[.396,-1.435,.406],feet:[.198,.412,.673,.874],
    body:[[-.419,1.614,.059],[-.056,1.31,.076],[.397,1.489,.129],[.41,1.139,.12],
      [.176,.956,.041],[-.197,1.086,-.027],[-.387,.803,.038],[-.296,.553,.07],
      [.183,.322,.09],[.354,.099,.128],[.193,-.068,.114],[-.071,.082,.068],
      [-.301,-.032,.01],[-.253,-.338,.05],[.167,-.459,.164],[.387,-.638,.198],
      [.123,-.779,.115],[-.224,-.69,.033],[-.406,-.873,.12],[-.243,-1.111,.131],[.139,-1.02,.172]]
  },
  profile:{
    neck:[.044,1.011,.179],face:1.327,tilt:.052,roll:-.154,size:1.138,r:.109,
    light:[.549,.842,.317],feet:[.177,.403,.739,.831],
    body:[[-.413,-1.58,.073],[-.12,-1.442,.089],[.347,-1.513,.041],[.28,-1.164,.128],
      [-.279,-1.047,.149],[-.36,-.851,.118],[-.153,-.659,.083],[.208,-.876,.036],
      [.392,-.652,.071],[.21,-.455,.16],[-.219,-.342,.032],[-.371,-.066,.031],
      [-.196,.077,.114],[.116,.257,.114],[.342,.111,.093],[.219,-.048,.177],
      [.052,.047,.241],[.31,.469,.129],[.184,.621,.071],[-.271,.509,.016],
      [-.399,.807,.074],[-.202,1.025,.093],[.048,1.012,.147]]
  },
  front:{
    neck:[0,.056,.632],face:0,tilt:.149,roll:0,size:1.91,r:.187,
    light:[0,-.866,.828],feet:[.188,.422,.57,.889],
    body:[[-2.303,.732,.118],[-1.906,.436,.231],[-1.387,.663,.15],[-.917,.573,.034],
      [-.618,.123,.104],[-.746,-.462,.179],[-1.298,-.673,.493],[-1.746,-.41,.371],
      [-1.702,.109,.278],[-1.266,.142,.167],[-1.311,-.206,.127],[-1.836,-.432,.018],
      [-2.241,-.007,.116],[-2.081,.813,.261],[-1.219,1.089,.384],[-.281,.828,.427],
      [.446,1.161,.317],[1.641,1.018,.247],[2.254,.593,.336],[2.247,-.193,.223],
      [1.773,-.611,.031],[1.153,-.314,.126],[1.048,.194,.097],[1.433,.414,.027],
      [1.736,.063,.081],[1.363,-.163,.37],[.811,-.559,.26],[.452,-.104,.212],[.781,.368,.139],
      [.571,.676,.286],[.133,.608,.277],[-.189,.477,.397],[0,.037,.585]]
  }
};
export function placePoint(m:Mount,[x,y,z]:Point):Point{
  const ca=Math.cos(m.angle),sa=Math.sin(m.angle),sx=m.mirror?-x:x;
  const a=ca*sx-sa*y,b=sa*sx+ca*y;
  return [m.at[0]+m.size*(a*Math.cos(m.turn)+z*Math.sin(m.turn)),
    m.at[1]+m.size*b,m.at[2]+m.size*(z*Math.cos(m.turn)-a*Math.sin(m.turn))];
}
export function focusPoint(style:Form):Point{
  return placePoint(mainDragon(style),shapes[style].light);
}
