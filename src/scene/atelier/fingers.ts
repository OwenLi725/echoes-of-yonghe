import type {Bone} from "three";
import {Carver,gradient,mix,smooth,type Section} from "./carver";
import {SKIN} from "./wardrobe";

// Measured along the hand from the ulnar to the radial edge. Skin is
// continuous to the first bend. The ends taper to a pad, never a tube.
const digits=[
  ["little",.046,.769,.691,.0122,-.253],
  ["ring",.072,.766,.668,.0136,-.094],
  ["middle",.099,.762,.658,.0144,.038],
  ["index",.127,.763,.668,.014,.204],
  ["thumb",.13,.801,.724,.019,.36],
] as const;
export const firstFinger=(s:number)=>s>0?25:30;
export const fingerBones=([1,-1] as const).flatMap(s=>digits.map(([name,z,y])=>
  [name+(s>0?"L":"R"),s>0?7:10,.278*s,y,z] as [string,number,number,number,number]
));

// The visitors' free hands have a middle and terminal joint on each
// finger. A tool-bearing hand keeps its own grip and cord skeleton.
const knuckle=(s:number)=>s>0?41:49;
const middle=.418,end=.724;
type Pivot=[string,number,number,number,number];
export const bends:Pivot[]=([1,-1] as const).flatMap(s=>
  digits.slice(0,4).flatMap(([name,z,y,h],i):Pivot[]=>{
    const hand=s>0?"L":"R";
    return [[name+"Middle"+hand,firstFinger(s)+i,.2826*s,mix(y,h,middle),z],
      [name+"End"+hand,knuckle(s)+i*2,.282*s,mix(y,h,end),z+.001*(i-1.3)]];
  })
);

export function digitOf(s:number,joint:number){
  const i=joint-firstFinger(s),j=joint-knuckle(s);
  return i>=0&&i<5?i:j>=0&&j<8?(j>>1):-1;
}

export function flex(bones:Bone[],s:number,prayer:number,wave:number,reach:number,pulse:number,free?:number){
  const start=firstFinger(s);
  const relax=1-Math.max(prayer,wave,.82*reach);
  for(let i=0;i<5;i++){
    const bone=bones[start+i],spread=digits[i][5];
    const open=wave*(1+.123*pulse)+reach*.43;
    const curl=i===4?.089:mix(.401-.046*i,.306-.042*i,free??0);
    // Only the gait owns the two distal joints. A secondary grip may
    // refine the proximal grip after the hand has started to unfold.
    if(i<4&&free!==undefined){
      const j=knuckle(s)+i*2;
      const rest=free*(1+.129*pulse)*(.526-.086*i);
      bones[j].rotation.z=-s*rest;
      bones[j+1].rotation.z=-s*.532*rest;
    }
    // Rotate the knuckles inwards while the wrists remain in their
    // natural V. Shorter fingers travel less than the middle pair.
    const fold=[.272,.166,.132,.166,.015] as const;
    bone.rotation.set(-(spread*open+.031*relax*(i-1.5)),0,
      -s*(relax*curl*(1+.152*pulse)+wave*(i===4?.18:.024)+reach*.076+prayer*fold[i]),"ZXY");
  }
}

export function palm(g:Carver,s:number,id:number,complexion:string,articulate=false){
  const low=g.simple,skin=gradient(complexion,"#b3492a",.087);
  const tip=gradient(skin,"#d26342",.072);
  const nail=gradient(skin,"#ffe9d4",.248);
  const start=g.count;
  g.joint=id;
  // Curve the two sides of the wrist into the arm. Join the knuckles
  // progressively. A narrow palm at the thumb leaves room for its pad.
  const hand:Section[]=[
    [.734,.004,.032,.279*s,.09],[.741,.019,.047,.28*s,.089],
    [.751,.024,.053,.281*s,.089],[.766,.027,.057,.281*s,.088],
    [.783,.031,.057,.281*s,.087],[.803,.036,.052,.281*s,.081],
    [.826,.036,.046,.282*s,.075],[.848,.034,.043,.283*s,.069],
    [.865,.035,.043,.284*s,.066],[.903,.041,.047,.286*s,.058],[.937,.048,.054,.287*s,.047],
  ];
  g.joint=(_x,y)=>[id,id-1,smooth(.829,.914,y)];
  g.loft(skin,hand,SKIN,low?12:20);
  g.joint=id;
  const fingers=firstFinger(s);
  for(let i=0;i<4;i++){
    const [,z,y,h,r]=digits[i];
    const joint=fingers+i,pip=knuckle(s)+i*2;
    g.joint=(_x,Y)=>{
      const u=(y-Y)/(y-h);
      if(!articulate||u<.26)return [id,joint,smooth(y+.018,y-.019,Y)];
      if(u<.61)return [joint,pip,smooth(.282,.574,u)];
      return [pip,pip+1,smooth(.613,.863,u)];
    };
    const line:Section[]=[];
    // A subtle crease either side of the first joint and a rounded
    // finger pad. The middle pair stop on the plane of the joined hands.
    for(const [t,x,f] of [[1,.279,.001],[.993,.2794,.33],[.968,.2798,.639],
      [.935,.28,.881],[.89,.281,.934],[.71,.282,.963],[.627,.2824,1.012],
      [.548,.2828,.963],[.418,.2829,.997],[.366,.2832,1.047],
      [.235,.2842,1.024],[.135,.284,1.107],[-.046,.283,1.11],[-.192,.28,.886]]){
      if(low&&(t===.968||t===.627||t===.418||t===.235))continue;
      const u=mix(z,z+.0011*(i-1.3),t);
      line.push([y+(h-y)*t,r*f,r*.982*f,x*s,u]);
    }
    g.loft(tip,line,SKIN,low?8:12);
    if(!low)g.dome(nail,[s*(.28+r*.961),h+.016,z+.001*(i-1.3)],[.0024,.009,.0081],SKIN,8,6);
  }
  g.joint=(_x,y,z)=>[id,fingers+4,smooth(.12,.153,z)*smooth(.818,.768,y)];
  const thumb:Section[]=[
    [.722,.0001,.0001,.261*s,.152],[.723,.005,.006,.261*s,.152],
    [.727,.011,.012,.261*s,.152],[.735,.016,.016,.261*s,.152],
    [.749,.017,.017,.26*s,.15],[.762,.018,.019,.261*s,.146],
    [.778,.019,.024,.262*s,.14],[.792,.023,.027,.269*s,.122],
    [.804,.021,.023,.274*s,.112],[.816,.016,.018,.277*s,.101],
    [.825,.007,.008,.278*s,.09],
  ];
  g.loft(skin,thumb,SKIN,low?9:14);
  if(!low)g.dome(nail,[s*.268,.739,.166],[.008,.01,.003],SKIN,10,5);
  for(let n=start*3;n<g.positions.length;n+=3){
    const x=g.positions[n]*s,y=g.positions[n+1],z=g.positions[n+2];
    const inner=1-smooth(.242,.291,x);
    const cuff=smooth(.796,.892,y);
    const tip=1-smooth(.669,.752,y);
    const arch=smooth(.771,.799,y)*(1-smooth(.802,.821,y))*(1-smooth(.004,.029,Math.abs(z-.098)));
    const shade=Math.min(.74,.205*inner+.402*cuff+.049*tip+.075*arch);
    g.tint[n]*=1-.85*shade;g.tint[n+1]*=1-1.12*shade;g.tint[n+2]*=1-1.24*shade;
  }
  g.joint=id;
}
