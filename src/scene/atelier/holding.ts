import * as T from "three";
import type {Role} from "./figure";
import {Carver,gradient,mix,smooth,tau,type P} from "./carver";
import {SKIN} from "./wardrobe";
import {handPatches} from "./knuckles";
import {firstFinger} from "./fingers";

type Shape="string"|"stem"|"brush"|"scroll"|"square"|"tea"|"board"|"paint"|"lamp"|"bamboo"|"staff"|"pot"|"lid";
type Hand={
  shape:Shape;
  wrist:T.Vector3;
  turn:T.Quaternion;
  inverse:T.Quaternion;
};

const forward=new T.Vector3(0,.106,-.016);
const set=(shape:Shape,x:number,y:number,z:number)=>{
  const pair:Hand[]=[];
  for(const side of [-1,1]){
    const wrist=new T.Vector3(x*side,y,z).setLength(forward.length());
    const turn=new T.Quaternion().setFromUnitVectors(forward.clone().normalize(),wrist.clone().normalize());
    pair.push({shape,wrist,turn,inverse:turn.clone().invert()});
  }
  return pair;
};

// A grip point belongs to the object. Each pair of wrists has the same
// reach as an empty hand. The wrist offsets and sculpted knuckles use
// a common local frame, even when a brush rolls or a cup tilts.
const modes={
  string:set("string",.034,-.002,-.106),
  staff:set("staff",.012,.054,-.103),
  pot:set("pot",.012,.012,-.103),
  lid:set("lid",.103,.06,-.018),
  stem:set("stem",.023,.006,-.108),
  brush:set("brush",.038,.008,-.099),
  scroll:set("scroll",.043,.014,-.103),
  square:set("square",.049,.012,-.096),
  tea:set("tea",.034,-.024,-.098),
  board:set("board",.069,-.047,-.092),
  paint:set("paint",.086,-.047,-.081),
  lamp:set("lamp",.079,.047,-.076),
  bamboo:set("bamboo",.042,-.092,-.028),
};
export const paperGrip=modes.staff[0];
export function holding(role:Role|undefined,side:number){
  const index=side===1?1:0;
  switch(role){
    case "sweeping_monk":case "gardener":return side<0?modes.staff[index]:undefined;
    case "tea_host":return side<0?modes.pot[index]:modes.lid[index];
    case "florist":case "lotusArtist":return side>0?modes.stem[index]:undefined;
    case "beadMaker":case "neighbour":return modes.string[index];
    case "flute":return modes.bamboo[index];
    case "guide":return side>0?modes.lamp[index]:undefined;
    case "teaGuest":return modes.tea[index];
    case "joiner":return side>0?modes.square[index]:undefined;
    case "printer":return side>0?modes.scroll[index]:undefined;
    case "bridgeArtist":case "scribe":return side===1?modes.board[index]:modes.brush[index];
    case "server":return side===1?modes.paint[index]:modes.brush[index];
  }
}

type Ring=[x:number,y:number,z:number,width:number,height?:number];

// A section running through the wrist and knuckles, or one finger. Keep
// the nail on the back of the distal phalanx as it wraps around a handle.
function model(g:Carver,side:number,complexion:string,wrist?:Hand){
  const skin=gradient(complexion,"#bf5234",.061);
  const nail=gradient(skin,"#fff4e1",.323);
  const pad=gradient(skin,"#d35c3e",.063);
  const low=g.simple;
  const v=new T.Vector3(),aim=new T.Vector3();
  const zeroX=.283*side;
  const item=side>0?23:24;
  const patches=wrist?handPatches(g,side,wrist):undefined;
  let joined=false;
  const shape=(rings:Ring[],outer:P,digit:boolean,nailSide=1,nailAt=.827,closed=false)=>{
    const n=closed?(low?14:20):low?8:wrist&&!digit?20:13;
    const curve=new T.CatmullRomCurve3(rings.map(([x,y,z])=>new T.Vector3(x,y,z)));
    const m=(closed?(low?4:6):(low?2:4))*(rings.length-1);
    const end=digit?.868:1;
    // Transport the nail direction back down each bending digit.
    // Independent cross products at the knuckles can reverse the seam.
    const anchor=curve.getTangent(1);
    const pin=new T.Vector3(...outer);
    if(Math.abs(pin.dot(anchor))>.966)pin.set(0,Math.abs(anchor.y)<.966?1:0,Math.abs(anchor.y)<.966?0:1);
    pin.addScaledVector(anchor,-pin.dot(anchor)).normalize();
    const framesAt=[pin];
    let tangentAt=anchor;
    const count=24;
    for(let i=count-1;i>=0;i--){
      const tangent=curve.getTangent(i/count);
      const q=new T.Quaternion().setFromUnitVectors(tangentAt,tangent);
      framesAt.unshift(framesAt[0].clone().applyQuaternion(q));
      tangentAt=tangent;
    }
    const frame=(t:number)=>{
      const phase=Math.min(t/end,1),x=phase*(rings.length-1);
      const i=Math.min(rings.length-2,Math.floor(x)),l=x-i;
      const r=rings[i],s=rings[i+1],a=mix(r[3],s[3],l),b=mix(r[4]??r[3],s[4]??s[3],l);
      const p=curve.getPoint(phase),tangent=curve.getTangent(phase);
      const f=Math.min(count-1,Math.floor(phase*count));
      const right=framesAt[f].clone().lerp(framesAt[f+1],phase*count-f);
      const up=new T.Vector3().crossVectors(tangent,right).normalize();
      right.crossVectors(up,tangent).normalize();
      // Keep the flautist's palm sections parallel. Aligning each
      // section to the sharp turn at the thumb folds the palm inside out.
      if(wrist?.shape==="bamboo"&&!joined){
        right.set(0,0,side);up.set(side,0,0);
      }
      const tip=Math.max(0,(t-end)/.132),size=t<=end?1:Math.sqrt(Math.max(.00001,1-tip*tip));
      p.addScaledVector(tangent,a*tip);
      return {p,right,up,a:a*size,b:b*size};
    };
    const frames=Array.from({length:m+1},(_,j)=>frame(j/m));
    // Continue the skin from inside the sleeve to the knuckles.
    // Unrotate just the first patch into the forearm's bind space.
    // The wrist pivots under it while the prop and fingers keep
    // their own grip space, even with both elbows bent.
    const blend=!joined&&wrist;
    let hinge=0;
    if(blend){
      const elbow=side>0?6:9;
      g.joint=()=>[elbow,elbow+1,hinge];
      joined=true;
    }
    const start=g.count;
    g.patch(n,m,digit?pad:skin,SKIN,(u,t,_i,j)=>{
      const {p,right,up,a,b}=frames[j],q=tau*u;
      v.copy(p).addScaledVector(right,a*Math.cos(q)).addScaledVector(up,b*Math.sin(q));
      // A fingertip flattens against the cylindrical wall. Soften the
      // transition from the contact patch back to the rounded pad.
      if(closed&&t>.387&&v.y>0){
        const d=Math.hypot(v.y,v.z);
        if(d<.0298){
          const soft=Math.max(0,d-.0263);
          const ratio=(.02752+.042*(d-.024)+soft*soft*166.27)/d;
          v.y*=ratio;v.z*=ratio;
        }
      }
      const crease=digit?.146*Math.exp(-Math.pow((t-.608)*38,2))+.084*Math.exp(-Math.pow((t-.39)*46,2)):0;
      const light=(digit?.87+.107*Math.sin(.3+t*2):.731+.233*smooth(0,.72,t))+
        .045*Math.sin(q)-crease-.19*(1-smooth(-.095,-.044,v.z));
      if(blend){
        hinge=smooth(1.13,4.914,t*(rings.length-1));
        v.x*=side;v.applyQuaternion(blend.inverse);
        return [zeroX+v.x,.745+v.y,.083+v.z,light];
      }
      return [zeroX+side*v.x,.745+v.y,.083+v.z,light];
    },true,side<0);
    patches?.push({start,end:g.count,digit});
    if(blend)g.joint=item;
    if(!low&&digit&&nailSide){
      const layers=Array.from({length:9},(_,j)=>frame(nailAt+.087*(j/4-1)));
      g.patch(8,8,nail,SKIN,(u,t,_i,j)=>{
        const {p,right,up,a,b}=layers[j];
        const q=(2*u-1)*.636*Math.sqrt(1-.998*(t*2-1)**2);
        const c=nailSide*Math.sqrt(1-q*q);
        aim.copy(p).addScaledVector(right,c*(a+.00089)).addScaledVector(up,b*q);
        return [zeroX+side*aim.x,.745+aim.y,.083+aim.z,.91+.089*t];
      },false,side*nailSide>0);
    }
  };
  const knuckle=(rings:Ring[],axis:P)=>shape(rings,axis,false);
  const finger=(line:P[],r:number,axis:P,nail=1,at=.818,closed=false)=>{
    const last=line.length-1;
    shape(line.map(([x,y,z],i)=>{
      const k=i/last;
      const swell=k===0?1.12:k<.36?1.054:k<.53?.983:k<.74?1.024:.916;
      return [x,y,z,r*swell,r*swell*.945] as Ring;
    }),axis,true,nail,at,closed);
  };
  return {knuckle,finger,item};
}

export function workingHand(g:Carver,s:number,tone:string,h:Hand,join:boolean){
  const {wrist:w,shape}=h;
  const {knuckle,finger,item}=model(g,s,tone,join?h:undefined);
  g.joint=item;
  const x=s*w.x,y=w.y,z=w.z;
  // Tuck the start of the wrist inside the open cuff.
  const cuff:Ring[]=join?[
    [x*1.987,y*1.987,z*1.987,.045,.049],
    [x*1.63,y*1.63,z*1.63,.042,.044],
    [x*1.256,y*1.256,z*1.256,.046,.048],
    [x,y,z,shape==="staff"?.037:.042,.044],
  ]:[
    [x*1.07,y*1.07,z*1.07,.026,.028],
    [x,y,z,.037,.041],
  ];
  if(shape==="string"||shape==="brush"||shape==="stem"||shape==="scroll"||shape==="square"||shape==="staff"||shape==="pot"){
    const string=shape==="string",brush=shape==="brush";
    const r=shape==="scroll"?.067:shape==="square"?.049:string?.023:brush?.017:shape==="staff"?.0185:shape==="pot"?.021:.014;
    const thick=r>.03;
    // A strand is pinched between finger and thumb. The last two fingers
    // rest beside it. A cylindrical tool is cradled by all four fingers.
    const wall=r+.021;
    if(join)cuff.push([x+.005,.022,-.086,.034,.044]);
    knuckle([...cuff,
      [x*.57+wall*.43,.002,-.083,.037,.046],
      [wall-.004,.001,-.062,.032,.054],
      [wall,-.003,-.041,.029,.057],
      [wall+.002,-.004,-.019,.022,.055],
      [wall,-.002,-.005,.016,.046],
      [wall,-.004,.002,.009,.037]
    ],[1,0,0]);
    for(let i=0;i<4;i++){
      const radius=[.0146,.0149,.0139,.012][i];
      const level=[.037,.009,-.019,-.044][i];
      const extra=string?[0,.004,.009,.013][i]:brush?[.001,0,.003,.009][i]:0;
      const grip=r+radius;
      const d=string?[.56,.47,.26,.02][i]:brush?[.31,.341,.16,.055][i]:[.28,.43,.36,.124][i];
      const bend=(string?.57:brush?.463:.206)*(1.46-i);
      const reach=thick?.692:d;
      const tip=thick?grip*(i===3?.52:.37):-grip*reach+extra;
      const f=level+(i===0&&brush?.012:.004*bend);
      const skew=string?.008*(i-1.34):.0033*(i-1);
      const shift=string?i*.006:0;
      finger([
        [wall-.002,level,-.034],
        [wall+.003,level+.001,-.014],
        [grip+.009+extra,level+.003+skew,.007],
        [grip*.89+.003+extra,f+.002,grip*.638],
        [grip*.641+extra,f,grip*.919+shift*.7],
        [(.5*tip+.329*grip)+extra,f-.004-skew,grip*1.034+shift],
        [tip,f-.007-skew*1.2,grip*(thick?.949:1-.39*reach*reach)+shift]
      ],radius,[0,0,1],1,.794);
    }
    if(thick){
      finger([[x,.017,-.079],[.021,.034,-r-.008],[-.011,.038,-r-.02],
        [-.039,.037,-r-.014],[-r-.004,.032,-r*.757],[-r-.014,.028,-.019],[-r-.016,.023,.005]],
        .0188,[-1,0,0]);
    }else{
      const pinch=string||brush;
      finger([[x-.003,.016,-.073],[.012,.028,-.062],[-.011,.038,-.048],
        [-r-.012,.035,-.024],[-r-.014,.028,-.002],
        [-r-.015,.024,.016],[pinch?-r-.005:-r-.009,pinch?.031:.027,r+.019],
        [pinch?-.007:-r+.005,pinch?.036:.026,r+.033]],
        .0174,[0,0,1],1,.783);
    }
  }else if(shape==="tea"){
    // Rest the heel of each palm just below the porcelain. The broad
    // thenar eminence overlaps the first joint, tapering into the thumb.
    knuckle([...cuff,[.032,.004,-.077,.04,.048],[.032,.02,-.049,.036,.056],
      [.026,.0253,-.027,.0344,.064],[.019,.029,-.002,.029,.067],
      [.012,.029,.017,.024,.062],[.008,.032,.031,.017,.056],
      [.008,.035,.041,.006,.046]],[0,1,0]);
    knuckle([[.041,-.008,-.076,.023,.023],[.064,.01,-.062,.032,.031],
      [.081,.031,-.052,.032,.027],[.095,.045,-.046,.024,.021],
      [.107,.061,-.041,.018,.016],[.111,.075,-.036,.01,.01]],[1,0,0]);
    for(let i=0;i<4;i++){
      const px=.051-i*.029,len=[.094,.109,.099,.071][i],r=[.0145,.0153,.0146,.0127][i];
      const pad=(phase:number,dy:number):P=>{
        const z=phase*len;
        const x=px+(.006*i-.027)*phase+.003*Math.sin(phase*Math.PI);
        const radial=Math.hypot(.111+x,z);
        const h=.052+Math.max(0,radial-.091)*.025/.097;
        return [x,h-r-dy,z];
      };
      finger([[px+.014,.013,-.033],[px+.006,.021,-.009],
        pad(.135,.011),pad(.37,.005),pad(.572,.0012),
        pad(.74,.0016),pad(.934,-.0002),pad(1,.0008)],r,[0,-1,0],1,.784);
    }
    finger([[.054,.003,-.062],[.081,.027,-.053],[.103,.049,-.045],
      [.113,.071,-.038],[.115,.096,-.029],[.11,.112,-.018],
      [.095,.118,-.006],[.078,.116,.006]],.0181,[0,1,0],1,.821);
  }else if(shape==="board"||shape==="paint"){
    const paint=shape==="paint";
    const top=paint?-.002:.026;
    const ledge=paint?.076:.066;
    // Open palms under a brush tray or book. Pad heights follow the
    // underside. The thumbs come around the edge, clear of wet paint.
    knuckle([...cuff,[x*.86,top-.043,-.067,.031,.049],
      [.042,top-.034,-.042,.026,.054],[.031,top-.027,-.012,.024,.057],
      [.018,top-.021,.008,.021,.046],[.012,top-.019,.014,.014,.041]
    ],[0,1,0]);
    for(let i=0;i<4;i++){
      const px=.034-i*.028,len=[.089,.101,.096,.077][i],r=.0139-i*.0004;
      const edge=top-.001;
      finger([[px+.036,top-.036,-.034],[px+.015,top-.023,-.011],
        [px,edge-r-.004,.013],[px-.01,edge-r-.001,.036],
        [px-.023,edge-r-.003,len*.747],[px-.024+.003*i,edge-r,len]],r,[0,-1,0],1);
    }
    const h=paint?.071:.088;
    finger([[x+.003,y+.012,z+.031],[ledge-.031,top-.03,-.047],
      [ledge+.009,top-.011,-.022],[ledge+.019,h-.04,-.005],
      [ledge+.017,h-.009,.019],[ledge+.003,h+.005,.034],[ledge-.013,h+.005,.036]],
      .0174,[0,1,0]);
  }else if(shape==="lamp"){
    knuckle([...cuff,[.057,.034,-.045,.038,.042],[.048,.029,-.007,.035,.052],
      [.032,.031,.016,.019,.048],[.015,.036,.02,.014,.037]],[0,1,0]);
    for(let i=0;i<4;i++){
      const d=.042-i*.029,base=-.007*Math.abs(d/.05),r=.0143-.00067*i;
      finger([[.057,.036,d-.009],[.033,.041+base,d-.004],[.009,.036+base,d],
        [-.016,.029+base,d],[-.029,.016+base,d],[-.031,-.002+base,d],
        [-.023+i*.002,-.024+base,d-.002]],r,[0,-1,0]);
    }
    finger([[x,.016,z+.027],[.055,-.007,-.017],[.042,-.024,.011],
      [.024,-.032,.034],[.011,-.036,.045],[.001,-.044,.046]],.018,[0,-1,0]);
  }else if(shape==="lid"){
    // The middle pair balance the rounded finial as the pot tips. Keep
    // the knuckles high enough for the thumb to cradle the far edge.
    knuckle([...cuff,[.081,.056,-.009,.034,.046],[.067,.057,.002,.031,.054],
      [.054,.06,.011,.024,.053],[.046,.061,.012,.014,.049],[.041,.06,.013,.005,.033]],[0,1,0]);
    for(let i=0;i<4;i++){
      const near=[-.029,-.005,.021,.044][i];
      const reach=[-.029,-.038,-.022,.003][i];
      const h=[.041,.0454,.04,.033][i];
      const a=[-.023,-.003,.023,.051][i];
      finger([[.062,.056,near],[.047,.063,near+.001],[.031,.065,a],
        [reach*.28+.024,.061,a],[reach*.81+.008,h+.006,a],[reach,h,a+.001]],
        [.0141,.0147,.0139,.0119][i],[0,1,0]);
    }
    finger([[.086,.053,-.036],[.077,.044,-.045],[.059,.029,-.051],
      [.037,.018,-.052],[.016,.012,-.059],[.006,.009,-.06]],.0174,[0,0,-1]);
  }else if(shape==="bamboo"){
    // The upper hand reaches around the front. The lower hand curls
    // over the far side. Keep the two webs and the supporting thumbs
    // in the hand frame while the six pads articulate independently.
    const near=s>0;
    if(near){
      knuckle([...cuff,[.016,-.075,.003,.032,.047],[.003,-.062,.025,.025,.057],
        [-.003,-.043,.044,.023,.064],[-.006,-.022,.052,.016,.061],
        [-.008,-.011,.053,.009,.047]],[0,1,0]);
      knuckle([[.023,-.076,.007,.023,.019],[.031,-.059,-.012,.025,.022],
        [.032,-.046,-.024,.018,.016],[.031,-.039,-.026,.012,.011]],[1,0,0]);
      finger([[.021,-.077,-.012],[.031,-.061,-.016],[.032,-.048,-.023],
        [.032,-.0384,-.0257],[.029,-.0344,-.0287],[.024,-.0284,-.0327]],.0177,[0,-1,0]);
    }else{
      knuckle([...cuff,[.032,-.082,-.034,.037,.046],[.016,-.064,-.044,.034,.059],
        [.009,-.045,-.05,.026,.067],[.001,-.023,-.054,.02,.061],
        [.001,-.012,-.056,.009,.045]],[0,0,-1]);
      knuckle([[.031,-.075,-.036,.022,.021],[.013,-.064,-.023,.024,.024],
        [-.005,-.059,-.014,.022,.021],[-.018,-.054,-.008,.011,.011]],[1,0,0]);
      finger([[.024,-.072,-.037],[.012,-.067,-.023],[-.006,-.056,-.009],
        [-.018,-.04835,-.003],[-.023,-.0444,.007],[-.026,-.0404,.017]],.0177,[0,-1,0]);
    }
    for(let i=0;i<4;i++){
      const pinky=i===3;
      const dx=toneHoleX[i]*s,r=[.0145,.0151,.0143,.0122][i];
      const k=firstFinger(s)+3-i;
      if(!pinky)g.joint=(_x,Y)=>[item,k,smooth(-.042,-.011,Y-.745)];
      const reach=[.001,.008,.004,-.007][i];
      const joint=[.051,.055,.052,.049][i];
      const tip=near?.0355:.0357;
      const cover=near?.016:-.014;
      const pad:P[]=pinky?[
        [dx+.001,tip-.006+reach,.04*s],[dx,tip+.005+reach*.41,.029*s],
        [dx,tip+.004,(cover+.02*s)*.5],[dx,tip,cover]]:near?[
        [dx+.001,.026+reach,.041],[dx,.031+reach*.39,.029],
        [dx,.0323,.0156],[dx,.0347,.0016]]:[
        [dx+.001,.034+reach,-.039],[dx,.0389+reach*.43,-.019],
        [dx,.0358,-.001],[dx,.0318,.016]];
      finger([[dx*.591+.011,-.051,.044*s],[dx*.773+.007,-.027,(.05+reach)*s],
        [dx*.941+.004,-.003,(.052+reach)*s],[dx+.003,.018+reach,joint*s],
        ...pad],r,[0,1,0],1,.827,!pinky);
      g.joint=item;
    }
  }
  g.joint=item;
}

export const toneHoleX=[.042,.001,-.04,-.075] as const;
export const flautistSpan=.332;
export const blowHole=.137;

// Place the hinge through the centre of each knuckle. Leave the thumb
// and little finger in the grip frame as the other three roll open.
const nearHand=[.679,.636,.656,0] as const;
const farHand=[-.627,-.602,-.613,0] as const;
export function mountFingers(bones:T.Bone[]){
  for(const side of [1,-1])for(let i=0;i<4;i++){
    const b=bones[firstFinger(side)+3-i];
    bones[side===1?23:24].add(b);
    b.position.set(toneHoleX[i]*.79+.006*side,-.026,[.051,.058,.054,.047][i]*side);
  }
}

export function playFingers(bones:T.Bone[],pitch:number,lift:number,dt:number,still:boolean){
  // Lift from the far end of the pipe as the tune rises. Retain two
  // supporting thumbs and relaxed little fingers throughout.
  // A finite stroke has to close the hole before the next note,
  // even when a short grace note has just interrupted the previous one.
  const travel=still?1:dt/.081;
  for(const side of [1,-1])for(let i=0;i<4;i++){
    const b=bones[firstFinger(side)+3-i];
    const order=side===-1?2-i:5-i;
    // Rotating the curved finger uncovers the hole without pulling
    // on the web of the hand. The two palms face opposite ways.
    const amount=mix(i===1?.018:.061,order<pitch?1:0,lift);
    const angle=(side===1?nearHand:farHand)[i];
    if(!angle)continue;
    let next=amount;
    if(travel<1){
      // Follow the same cosine arc backwards if a finger changes
      // direction before reaching the bamboo.
      const current=Math.max(0,Math.min(1,b.rotation.x/angle));
      const phase=Math.acos(1-2*current)/Math.PI;
      const goal=Math.acos(1-2*amount)/Math.PI;
      const delta=goal-phase;
      if(Math.abs(delta)>travel){
        next=.5-.5*Math.cos(Math.PI*(phase+Math.sign(delta)*travel));
      }
    }
    const bend=angle*next;
    b.rotation.set(bend,0,(i-1)*.029*Math.abs(bend));
  }
}
