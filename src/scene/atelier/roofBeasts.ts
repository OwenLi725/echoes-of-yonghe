import type {Companion} from "./ridgeMarks";
import {pair,type Model} from "./studio";
import {finish as F} from "./patina";
import {wax,rim,clay,ochre,well,shade,plume,pebble,rope,sight,saddle,feather,bird} from "./roofClay";

function paw(g:Model,x:number,z:number){
  pebble(g,ochre,[x,.108,z],[.072,.061,.101]);
  if(!g.simple)for(const d of [-1,0,1]){
    pebble(g,wax,[x+.041*d,.095,z+.069-.022*d*d],[.029,.026,.057]);
    pebble(g,rim,[x+.042*d,.078,z+.104-.02*d*d],[.014,.016,.026]);
  }
}
function jaw(g:Model,x:number,y:number,z:number){
  pebble(g,well,[0,y-.031,z],[x*.872,.062,.109]);
  pebble(g,ochre,[0,y-.095,z],[x,.048,.12]);
  pebble(g,wax,[0,y+.024,z],[x*1.1,.062,.131]);
  if(g.simple)return;
  for(const s of pair){
    pebble(g,clay,[s*x*.368,y+.064,z+.08],[.048,.033,.059]);
    pebble(g,well,[s*x*.4,y+.065,z+.127],[.018,.016,.017]);
    rope(g,rim,[[x*.803*s,y+.025,z+.06],[x*.797*s,y-.048,z+.074],[x*.674*s,y-.084,z+.062]],[.018,.014,.002]);
    rope(g,ochre,[[x*.711*s,y-.079,z+.06],[x*.88*s,y-.061,z+.022],[x*.998*s,y-.033,z-.076]],[.017,.018,.006]);
  }
}

// A long-necked dragon and the last of the seven, a fish with a dragon's
// head. Paired fins and a split tail separate its profile from the antlers.
function dragon(g:Model,fish:boolean){
  rope(g,wax,[[0,.211,-.243],[0,.252,-.065],[0,.262,.111],[0,.403,.136],[0,.559,.093],[0,.613,.213]],
    [.097,.165,.141,.129,.116,.107],12,3);
  pebble(g,wax,[0,.639,.202],[.137,.14,.164]);
  jaw(g,.101,.614,.363);
  sight(g,.117,.679,.268,.036);
  if(!g.simple)for(let i=0;i<5;i++){
    const y=.276+i*.056,z=.241-.011*i+.019*Math.sin(i*.68);
    rope(g,i%2?ochre:rim,[[-.071,y+.028,z-.106],[-.068,y+.011,z+.003],[0,y,z+.05],[.068,y+.011,z+.003],[.071,y+.028,z-.106]],[.006,.013,.014,.013,.006]);
  }
  for(const s of pair){
    if(!fish){
      if(!g.simple){
        // Three overlapping ranks of scalloped scales follow the flank.
        for(let i=0;i<5;i++){
          const z=.077-.05*i;
          for(let j=0;j<3;j++){
            const x=s*(.157-.01*Math.abs(j-1)-.004*Math.abs(2-i));
            const y=.246+.039*j;
            g.dome(j===2?rim:wax,[x,y,z-.016*(j%2)],[.016,.031,.047],F.ochreClay,7,5,-.211);
          }
        }
      }
      rope(g,ochre,[[s*.064,.721,.175],[s*.103,.797,.083],[s*.092,.842,-.016],[s*.104,.925,-.104]],[.044,.034,.022,.005]);
      if(!g.simple){
        rope(g,rim,[[s*.092,.824,.017],[s*.111,.915,.017],[s*.105,.966,.056]],[.02,.013,.002]);
        plume(g,s*.076,.677,.154,s*.109,.127,-.172,.028,.04,ochre);
      }
    }else{
      plume(g,s*.052,.741,.183,s*.061,.107,-.217,.028,.055,rim);
    }
    plume(g,.087*s,.579,.184,.078*s,.042,-.301,.072,.062);
    if(!g.simple){
      rope(g,rim,[[s*.093,.708,.348],[s*.137,.726,.279],[s*.143,.756,.203],[s*.123,.752,.078]],[.012,.037,.026,.002]);
      rope(g,rim,[[s*.075,.638,.439],[s*.166,.593,.412],[s*.186,.553,.286],[s*.196,.606,.204],[s*.214,.632,.241]],
        [.013,.019,.017,.011,.002],6,3);
      plume(g,.081*s,.532,.175,.064*s,.014,-.286,.054,.04,ochre);
    }
    if(fish){
      for(let j=0;j<(g.simple?1:4);j++){
        plume(g,.089*s,.243,.127,.148*s,.169-j*.066,-.264,.096,.071,j%2?ochre:rim);
      }
    }else{
      rope(g,ochre,[[s*.063,.342,.067],[s*.146,.327,.06],[s*.138,.168,.188],[s*.109,.121,.22]],[.081,.061,.041,.035]);
      paw(g,s*.11,.23);
      pebble(g,ochre,[.116*s,.197,-.148],[.081,.126,.159]);
      paw(g,s*.134,-.103);
    }
  }
  if(fish){
    rope(g,ochre,[[0,.246,-.127],[0,.269,-.246],[0,.393,-.365],[0,.557,-.348]],[.143,.107,.081,.05]);
    for(const s of pair){
      plume(g,.018*s,.454,-.349,.032*s,.278,-.169,.059,.096);
      plume(g,.018*s,.457,-.36,.031*s,.216,.166,-.044,.074,rim);
      if(!g.simple){
        rope(g,rim,[[.033*s,.46,-.344],[.071*s,.564,-.383],[.058*s,.646,-.44],[.042*s,.697,-.489]],
          [.004,.013,.009,.002]);
        rope(g,rim,[[.039*s,.439,-.345],[.081*s,.53,-.351],[.097*s,.646,-.341],[.049*s,.684,-.332]],
          [.017,.043,.039,.006]);
      }
    }
    pebble(g,ochre,[0,.122,-.077],[.121,.056,.152]);
    if(!g.simple)for(const s of pair)for(let j=0;j<3;j++)for(let i=0;i<5;i++){
      const z=.028-i*.063-(j%2)*.028;
      pebble(g,i%2?wax:rim,[s*(.158-.011*Math.abs(j-1)-.011*i),.207+j*.042+.005*i,z],[.018,.029,.045]);
    }
  }else{
    rope(g,ochre,[[0,.21,-.205],[0,.26,-.341],[0,.428,-.441],[0,.501,-.387],[0,.455,-.302]],
      [.106,.077,.05,.034,.008]);
    for(let i=0;i<4;i++)plume(g,0,.309+i*.091,.033,.006,.132,-.196,.059,.051,i%2?ochre:rim);
  }
}

function lion(g:Model,wild:boolean){
  const y=wild ? .642 : .524;
  pebble(g,ochre,[0,.264,-.081],[.177,.179,.251]);
  pebble(g,wax,[0,.366,.123],[.16,y-.198,.181]);
  pebble(g,wax,[0,y,.217],[.176,.168,.165]);
  jaw(g,.117,y-.012,.355);
  sight(g,.143,y+.045,.307,.041);
  rope(g,wax,[[0,.227,-.174],[0,.256,-.362],[0,.435,-.409],[0,.519,-.338],[0,.427,-.261]],
    [.086,.061,.043,.039,.025]);
  pebble(g,ochre,[0,.442,-.313],[.092,.075,.078]);
  for(const s of pair){
    pebble(g,ochre,[.132*s,.206,-.162],[.094,.151,.137]);
    rope(g,wax,[[.114*s,.367,.149],[.133*s,.26,.147],[.136*s,.12,.19]],[.081,.067,.042]);
    paw(g,.128*s,.208);
    paw(g,.159*s,-.114);
    pebble(g,wax,[.155*s,y+.095,.123],[.073,.081,.063],-.58*s);
    if(!g.simple){
      rope(g,rim,[[.021*s,y+.096,.371],[.113*s,y+.101,.34],[.181*s,y+.128,.268]],[.019,.037,.012]);
      pebble(g,clay,[.183*s,y+.109,.151],[.043,.044,.036],-.56*s);
    }
    if(wild){
      if(!g.simple){
        for(let i=0;i<4;i++){
          const h=.29+i*.045;
          plume(g,.141*s,h,.039,.064*s,.057,-.162,.018,.041,i%2?rim:wax);
        }
      }
      rope(g,ochre,[[.066*s,y+.108,.231],[.103*s,y+.174,.137],[.126*s,y+.239,.111],[.099*s,y+.295,.157]],[.054,.043,.024,.004]);
      const n=g.simple?2:6;
      for(let j=0;j<n;j++){
        const a=j/(n-1);
        plume(g,s*.122,y+.042-.271*a,.172,s*.088,.04-.22*a,-.366+.064*a,.093,.069,j%2?ochre:wax);
      }
    }
  }
  if(!wild){
    const n=g.simple?6:15;
    for(let j=0;j<n;j++){
      const a=(j/(n-1)-.5)*Math.PI*1.513,x=.176*Math.sin(a),h=y+.171*Math.cos(a);
      pebble(g,j%2?ochre:wax,[x,h,.144],[.067,.066,.081]);
      if(g.simple)continue;
      const path=Array.from({length:10},(_,i)=>{
        const arc=.819*i,r=(1-.084*i)*.057;
        return [x+r*Math.sin(arc),h+r*Math.cos(arc),.199+i*.003] as [number,number,number];
      });
      rope(g,rim,path,.011,5,1);
    }
  }
}

// One horse bears a feathered wing. Its companion has a scalloped mane,
// bent foreleg and a scroll of water below the belly.
function horse(g:Model,sea:boolean){
  pebble(g,wax,[0,.349,-.047],[.137,.143,.241]);
  rope(g,wax,[[0,.37,.089],[0,.486,.176],[0,.658,.171],[0,.727,.214]],
    [.137,.114,.093,.088],11,3);
  rope(g,wax,[[0,.731,.193],[0,.713,.289],[0,.647,.402]],[.074,.089,.057],10,3);
  pebble(g,ochre,[0,.641,.405],[.066,.062,.074]);
  sight(g,.08,.729,.283,.021);
  rope(g,ochre,[[0,.403,-.219],[0,.382,-.329],[0,.263,-.394],[0,.14,-.459],[0,.161,-.506]],
    [.076,.089,.059,.026,.007]);
  for(const s of pair){
    rope(g,ochre,[[s*.043,.753,.184],[s*.073,.808,.165],[s*.093,.875,.145]],[.042,.031,.003]);
    if(!g.simple){
      pebble(g,shade,[s*.04,.652,.449],[.016,.016,.026]);
      rope(g,clay,[[s*.066,.65,.36],[s*.061,.612,.404],[s*.03,.608,.468]],[.004,.008,.003]);
      rope(g,rim,[[.057*s,.602,.266],[.08*s,.583,.254],[.081*s,.486,.27],[.092*s,.423,.244]],.012);
      rope(g,rim,[[.045*s,.436,-.249],[.073*s,.36,-.354],[.045*s,.192,-.425],[.014*s,.147,-.488]],[.004,.017,.009,.002]);
    }
    pebble(g,ochre,[s*.094,.318,-.177],[.084,.124,.119]);
    rope(g,ochre,[[s*.106,.318,-.169],[s*.116,.219,-.109],[s*.116,.169,-.213],[s*.118,.103,-.203]],
      [.08,.057,.032,.031]);
    pebble(g,clay,[s*.116,.092,-.195],[.042,.034,.052]);
    const bent=s===1;
    rope(g,wax,[[s*.079,.361,.13],[s*.092,.246,bent ? .293 : .171],[s*.101,bent ? .181 : .119,bent ? .19 : .18]],
      [.074,.04,.027]);
    pebble(g,clay,[s*.104,bent ? .18 : .104,bent ? .185 : .205],[.037,.035,.057]);
    if(!g.simple){
      // A cheek strap curves back to the ears and the loose end tucks into the breast collar.
      rope(g,rim,[[s*.069,.683,.34],[s*.078,.711,.247],[s*.059,.784,.185]],[.008,.013,.007]);
      rope(g,clay,[[s*.062,.674,.356],[s*.077,.642,.348],[s*.05,.612,.357]],[.005,.014,.006]);
      rope(g,wax,[[s*.069,.638,.35],[s*.102,.519,.306],[s*.109,.463,.137],[s*.102,.46,.076]],
        [.013,.014,.014,.01]);
      pebble(g,rim,[s*.077,.688,.247],[.018,.023,.022]);
    }
    if(!sea){
      feather(g,s,.124,.456,.112,.999);
      if(!g.simple){
        plume(g,s*.139,.521,.063,s*.031,.253,-.369,.064,.045,ochre);
        rope(g,rim,[[s*.157,.482,.065],[s*.188,.541,-.036],
          [s*.194,.666,-.204],[s*.17,.758,-.301]],[.015,.026,.014,.003],6,3);
      }
    }
    else{
      plume(g,s*.105,.391,.072,s*.055,.043,-.27,.086,.061);
      if(!g.simple){
        // A breaker under each hoof and a curl of foam reaching the chest.
        rope(g,wax,[[s*.101,.076,-.277],[s*.151,.105,-.145],[s*.167,.129,-.053],
          [s*.159,.213,-.021],[s*.143,.223,-.062],[s*.159,.192,-.068]],
          [.011,.036,.048,.036,.024,.004],8,3);
        rope(g,rim,[[s*.118,.084,-.075],[s*.165,.092,.03],[s*.171,.113,.079],
          [s*.166,.176,.093],[s*.169,.188,.064],[s*.156,.161,.044]],
          [.011,.024,.023,.021,.013,.003],7,3);
        plume(g,s*.129,.084,.085,s*.029,.048,.185,.049,.043,rim);
        plume(g,s*.132,.334,.049,s*.033,.036,-.268,.079,.053,rim);
      }
      rope(g,rim,[[s*.07,.094,-.106],[s*.105,.13,.013],[s*.111,.207,-.028],[s*.116,.216,-.075],[s*.104,.178,-.098]],
        [.041,.043,.037,.022,.002]);
    }
  }
  const n=g.simple?3:7;
  for(let i=0;i<n;i++){
    const u=i/(n-1);
    plume(g,0,.763-.325*u,.171-u*.087,0,.014+.092*(1-u),-.163+.05*u,.043,.043,sea&&i%2?rim:ochre);
  }
}

export function carveBeast(g:Model,piece:Companion){
  saddle(g);
  if(piece==="rider"||piece==="phoenix")bird(g,piece==="rider");
  else if(piece==="dragon"||piece==="fish")dragon(g,piece==="fish");
  else if(piece==="lion"||piece==="suanni")lion(g,piece==="suanni");
  else horse(g,piece==="seaHorse");
}
