import * as T from "three";
import {WORLD_SEATED_MONKS} from "../../world/worldLayout";
import {HumanAvatarRig,lookForNpcKind} from "../avatarRig";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {Model,pair,white,type Studio} from "./studio";
import {finish as F} from "./patina";
import {gauss,tau} from "./carver";
import {readsFolio} from "./likeness";

const dark="#4c171c",gold="#ffca86",cream="#fff1d2";
type Finish=(typeof F)[keyof typeof F];

// A cloth roll, puckered in twelve places along a flat woven edge.
export function brocade(g:Model,silk:Finish=F.red,hue=white){
  const fold=(u:number,v:number,r:number)=>{
    const a=u*tau,b=v*Math.PI;
    const arc=.558+.094*Math.sin(b);
    const crease=.014*Math.cos(a*12+.81*Math.sin(b))+.008*Math.cos(a*19);
    const w=arc+r+crease;
    return [Math.sin(a)*w,.093-.093*Math.cos(b)+.27*crease,Math.cos(a)*w*.91,
      .82+.17*Math.sin(b)+5*crease,4*u,v] as [number,number,number,number,number,number];
  };
  g.patch(52,8,hue,silk,(u,v)=>fold(u,v,0),true);
  g.turned(silk,[0,0,0],[[.153,.568],[.191,.497],[.179,.098],[.177,.001]],hue,36);
  for(const b of [.166,.508,.841]){
    g.patch(52,1,b===.508?"#d38332":gold,F.brass,(u,v)=>fold(u,b+v*.058,.004),true);
  }
}

function cushion(g:Model,n:number){
  const edge=n%3===1?F.blue:F.red;
  g.bevel(F.walnut,[0,.032,0],1.246,.047,1.218,.015,dark);
  g.bevel(edge,[0,.085,0],1.27,.078,1.24,.03);
  g.bevel(F.brass,[0,.076,0],1.275,.011,1.244,.004,gold);
  for(const x of pair)for(const z of pair){
    g.drum(F.brass,[x*.542,.12,z*.54],.066,.01,gold,10);
    g.drum(F.jade,[x*.542,.127,z*.54],.046,.009,white,9);
  }
  g.place([0,.118,0],0,()=>brocade(g,n%3===0?F.red:n%3===1?F.satin:F.brocade),.947);
}
// Long leaves between lacquer boards. The opened leaves show an
// illuminated frontispiece. No prayer or visitor text enters the book.
function folio(g:Model,n:number,open:boolean){
  const cover=n%2?F.red:F.blue;
  const silk=open?"#832521":"#b83819",indigo="#132346";
  g.bevel(cover,[0,.352,0],.723,.031,.289,.007);
  g.bevel(F.painted,[0,.39,0],.708,.046,.271,.006,"#ffeab9");
  for(const s of pair){
    for(const [h,c] of [[.375,"#bf9159"],[.382,"#81522c"],[.39,"#d49962"],[.404,"#b8824d"]] as const){
      g.cube(F.painted,[0,h,s*.136],[.701,.0019,.002],c);
    }
    g.bevel(F.brass,[s*.333,.352,0],.031,.033,.29,.003,gold);
  }
  g.bevel(open?F.painted:cover,[0,.419,.002],.728,.018,.286,.005,open?indigo:white);
  // Work in the plane of the leaf with the top edge furthest from the reader.
  g.place([0,.429,0],Math.PI,()=>{
    const rule=(w:number,h:number,t:number,lift:number,color:string)=>{
      for(const s of pair){
        g.panel(F.painted,[0,s*h,lift],w*2+t,t,0,color);
        g.panel(F.painted,[s*w,0,lift],t,h*2,0,color);
      }
    };
    rule(.346,.125,.006,.001,gold);
    rule(.337,.116,.0025,.0018,cream);
    if(open){
      for(const end of pair){
        g.panel(F.lotusBand,[0,.094*end,.003],.65,.029);
        g.panel(F.painted,[.262*end,0,.003],.128,.128,0,gold);
        g.panel(n===1?F.lotus:n===2?F.knot:F.lotusWood,[.262*end,0,.004],.122,.122);
        g.panel(F.painted,[.185*end,0,.003],.004,.145,0,gold);
        for(const row of pair){
          for(let i=0;i<6;i++)g.dome(i%2?gold:cream,[end*(.041+.024*i),row*.062,.004],[.004,.004,.002],F.painted,5,3);
        }
      }
      g.panel(F.painted,[0,0,.002],.113,.113,0,gold);
      g.panel(F.coffer,[0,0,.003],.104,.104);
      for(const s of pair){
        // Paired palmettes of shell gold, silver and cinnabar.
        for(let i=0;i<7;i++){
          const a=(i-3)*.51;
          const x=s*(.088+Math.cos(a)*.046),y=Math.sin(a)*.034;
          g.dome(i%2?cream:gold,[x,y,.005],[.041,.008,.0025],F.painted,8,4,a*s);
        }
        g.dome(silk,[s*.082,0,.007],[.019,.02,.004],F.painted,10,5);
        g.dome(gold,[s*.082,0,.01],[.011,.011,.003],F.painted,8,4);
      }
    }else{
      // The centre borrows a lotus from the carved door leaves. Two
      // narrow cords, each bound twice, pass around the closed boards.
      g.panel(F.painted,[0,0,.002],.395,.182,0,indigo);
      rule(.193,.087,.006,.003,gold);
      g.panel(F.lotusWood,[0,0,.004],.159,.159);
      for(const s of pair){
        g.panel(F.knot,[s*.134,0,.004],.087,.089);
        g.cube(F.painted,[s*.253,0,-.045],[.039,.292,.099],silk);
        for(const dx of [-.013,.013]){
          g.cube(F.painted,[s*.253+dx,0,-.045],[.004,.294,.102],gold);
        }
        g.dome(gold,[s*.253,-.048,.008],[.025,.024,.009],F.painted,10,6);
        g.dome("#318680",[s*.253,-.048,.014],[.017,.016,.009],F.jade,9,6);
      }
    }
  },1,-Math.PI/2);
  // A marker hangs clear of the page and the corner of the table.
  const s=n%2?1:-1;
  g.line(silk,[[.282*s,.399,.114],[.305*s,.402,.163],[.331*s,.345,.202],
    [.329*s,.293,.212],[.325*s,.249,.207]],.005,F.plain,6,2);
  g.dome(gold,[.325*s,.251,.207],[.012,.013,.012],F.brass,8,5);
  g.dome("#198379",[.325*s,.226,.208],[.015,.017,.015],F.jade,8,5);
  g.turned(F.painted,[.327*s,.215,.209],[[-.082,.021],[-.046,.016],[-.014,.011],[0,.006]],silk,10);
  g.drum(F.brass,[.327*s,.202,.209],.013,.012,gold,9);
}

function lectern(g:Model,n:number,open:boolean){
  const w=.855;
  for(const x of pair){
    g.bevel(F.lacquer,[.306*x,.168,0],.065,.284,.292,.016,dark);
    g.bevel(F.walnut,[.306*x,.048,0],.113,.066,.377,.012);
    g.cube(F.brass,[.306*x,.172,.152],[.026,.224,.018],gold);
  }
  g.bevel(F.lacquer,[0,.252,0],.658,.076,.186,.014);
  g.panel(F.phoenixBand,[0,.249,.098],.563,.07);
  g.bevel(F.walnut,[0,.308,0],w,.057,.39,.021);
  g.bevel(F.brass,[0,.315,0],w+.004,.011,.394,.004,gold);
  folio(g,n,open);
}

// Each response starts a little after the previous one, like people taking
// the pulse from opposite sides of the room. Silence has no forced beat.
export function reciting(age:number,delay:number){
  if(age<delay||age>1.15)return 0;
  const t=age-delay;
  return (1-Math.exp(-22*t))*(.88*gauss(t-.163,.151)+.44*gauss(t-.403,.141));
}

export function seatedLook(i:number){
  const s=WORLD_SEATED_MONKS[i],look=lookForNpcKind("sweeping_monk");
  look.body=s.body;look.outfitColor=s.dye;look.skinTone=s.skin;
  look.expression=(["intent","serene","dimple","aloof","warmSmile","crescent"] as const)[i];
  if(i===0)look.hairColor="silver";
  return look;
}

export function chantingHall(studio:Studio,parent:T.Group,atmosphere:PainterlyAtmosphereUniforms){
  const g=new Model();
  const choir=WORLD_SEATED_MONKS.map((s,i)=>{
    const yaw=s.x>0?-1.724:1.724,look=seatedLook(i);
    g.place([s.x,0,s.z],yaw,()=>{
      cushion(g,i);
      g.place([0,0,.789],0,()=>lectern(g,i,readsFolio(look)));
    });
    const monk=studio.track(new HumanAvatarRig(look,atmosphere,false,"chorister"));
    monk.group.position.set(s.x,.298,s.z);
    monk.group.rotation.y=yaw;
    parent.add(monk.group);
    studio.shadows.follow(monk);
    monk.animate("chanting",0,i,true);
    return monk;
  });
  studio.mesh("Brocade seats and folded sutras",g,true,parent);
  const point=new T.Vector3();
  return {
    get visible(){return parent.visible},
    frame(elapsed:number,reduced:boolean,age:number,dt:number,camera:T.PerspectiveCamera,height:number){
      if(!parent.visible)return;
      // The seated silhouette is shorter than a standing figure. Keep its
      // fingers and all the coloured bands, reducing only the subdivisions.
      const pixels=height*camera.projectionMatrix.elements[5]*.731;
      for(let i=0;i<choir.length;i++){
        const phase=WORLD_SEATED_MONKS[i].phase,rig=choir[i];
        point.copy(rig.group.position).applyMatrix4(parent.matrixWorld);
        point.y+=.729;
        const depth=-point.applyMatrix4(camera.matrixWorldInverse).z;
        rig.frameHeight(depth<-.88?0:pixels*rig.robeHeight/Math.max(.5,depth));
        rig.sing(reduced?0:reciting(age,phase*.037));
        rig.animate("chanting",0,elapsed+phase*.23,reduced,dt);
      }
    },
    forPrint(){
      const restore=choir.map(rig=>rig.openForPhoto());
      return ()=>{for(const back of restore)back()};
    },
  };
}
