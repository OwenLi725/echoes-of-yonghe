import { Model, white } from "./studio";
import { tau, type P } from "./carver";
import { finish as F } from "./patina";

const origin:P=[0,0,0];
const pi=Math.PI;
const gold="#f3cd81";

// A fluted bronze foot just breaks the water. Leave a small collar about the
// pin: the enamel cup above it can nod without pulling free of its socket.
export function standard(g:Model,x:number,y:number,z:number){
  g.turned(F.bronze,[x,0,z],[[-.23,.117],[.055,.141],[.071,.153],[.093,.138],
    [.099,.107],[.118,.073],[.161,.031],[y-.068,.024],[y-.009,.048],[y+.008,.008]],"#92ab9e",16);
  g.torus(F.gilded,[x,.077,z],.149,.004,gold);
  g.torus(F.brass,[x,.125,z],.068,.011,gold);
  g.dome("#91c9c4",[x,y-.065,z],[.047,.062,.047],F.glaze,16,8);
  g.torus(F.brass,[x,y-.057,z],.046,.006,gold);
}

// Three tiers of hand-bent glass separated by a raised brass wire. The
// luminous cabochon at their centre receives the same droplet as a blossom.
export function winterCup(g:Model){
  const n=g.simple?4:8,m=g.simple?6:11;
  g.turned(F.bronze,origin,[[-.062,.018],[-.045,.082],[-.016,.126],[.014,.118],[.023,.041]],"#cbaf79",19);
  g.torus(F.gilded,[0,-.021,0],.124,.007,gold,false,32);
  for(let k=0;k<3;k++){
    const count=k===2?7:9;
    for(let i=0;i<count;i++)g.place(origin,(i+(k===1?.5:.127*k))*tau/count,()=>{
      const pt=(u:number,v:number):P=>{
        const arc=Math.sin(pi*v);
        const radial=(.345-k*.107)*v+(.015+.018*k)*arc;
        const width=(.131-.022*k)*(.036+.964*arc**.74)*(.78+.397*v);
        const crease=(.046-.006*k)*arc*u*u;
        const y=.009*k+(.076+.081*k)*v**1.53+.032*arc+crease-.012;
        return [u*width,y,.073+radial-.637*crease];
      };
      g.patch(n,m,[white,"#e1fff7","#fffff6"][k],F.iceGlass,(u,v)=>{
        return [...pt(2*u-1,v),.857+.12*v,u,v];
      },false,true);
      for(const sign of [-1,1]){
        const outline=Array.from({length:m+1},(_,j)=>pt(sign,j/m));
        g.line(gold,outline,g.simple?.0051:.0042,F.gilded,4);
      }
      if(!g.simple){
        // Foil inlay and a round drop of enamel near the tip.
        if(k!==2){
          const thread=Array.from({length:7},(_,j)=>pt(0,j*.113+.124));
          g.line(gold,thread,.0027,F.brass,4);
          const bead=pt(0,.801);bead[1]+=.004;
          g.dome("#6fc6c9",bead,[.015,.009,.017],F.glaze,9,5);
          g.torus(F.gilded,bead,.016,.0024,gold,false,10,3);
        }
      }
    });
  }
  g.turned(F.gilded,origin,[[0,.047],[.048,.101],[.061,.097],[.073,.066],[.085,.06]],gold,24);
  g.dome("#ffe7a7",[0,.117,0],[.072,.081,.072],F.amber,19,10);
  g.torus(F.brass,[0,.104,0],.072,.0041,gold,false,24);
  g.dome("#ffeed1",[-.031,.176,.022],[.019,.018,.016],F.riceLight,10,6);
}
