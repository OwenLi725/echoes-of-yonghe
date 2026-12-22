import type {P} from "./carver";
import {mix} from "./carver";
import {finish as F} from "./patina";
import {Model,pair} from "./studio";

const lapis="#215a76",pine="#286956",jade="#70ac94",red="#902d20";
const glint="#ffebb2",seal="#d09c52";
// Curved queti on the lower face of each tie beam. An inset green
// leaf and a gilt spiral sit on both faces of the same scroll.
export function scroll(g:Model){
  const n=48,z=.123;
  const bottom=(u:number)=>-.389+.321*(1-(1-u)**1.92)
    -.053*Math.sin(u*Math.PI*4.44)*Math.sin(u*Math.PI);
  const x=(u:number)=>.226+.973*u;
  for(const s of pair){
    g.patch(n,5,lapis,F.painted,(u,v)=>{
      const t=s>0?u:1-u;
      return [x(t),mix(bottom(t),.052,v),s*z,.94-.36*v];
    });
    if(s>0)g.patch(n,1,pine,F.painted,(u,v)=>[x(u),.052,z*(1-2*v),.62]);
    else g.patch(n,12,pine,F.chasing,(u,v)=>{
      const middle=Math.sin(Math.PI*v),leaf=Math.sin(u*Math.PI);
      const rib=1.1-.24*Math.pow(Math.sin(v*Math.PI*2),2);
      return [x(u),bottom(u)-.043*leaf*middle*rib,z*(2*v-1),.721+.24*middle,u,v];
    });
    g.patch(1,1,pine,F.painted,(u,v)=>{
      const t=s>0?1:0;
      return [x(t),mix(bottom(t),.052,v),s*z*(1-2*u)];
    });
    const rim=Array.from({length:n+1},(_,i):P=>[x(i/n),bottom(i/n)+.011,s*z]);
    g.line(glint,rim,.009,F.brass,6);
    // Pick out the rising edge with two raised scrolls and a pearl.
    const vine=(x:number,y:number,r:number,lean:number)=>{
      const points=Array.from({length:26},(_,i):P=>{
        const angle=i*.309+lean,reach=r*(1-i*.0347);
        return [x+reach*Math.cos(angle)*1.311,y+reach*Math.sin(angle),s*(z+.006)];
      });
      g.line(seal,points,points.map((_,i)=>.0093-.0046*i/25),F.brass,6);
      g.dome(glint,points[25],[.006,.007,.007],F.brass,6,4);
    };
    vine(.591,-.107,.046,.16);vine(.738,-.081,.031,1.33);
    g.dome(red,[.414,-.149,s*z],[.079,.077,.022],F.painted,24,10);
    // An eight-petal flower in the heart of the spiral. Every petal runs
    // under the gold boss and folds down into its vermilion ground.
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      g.patch(4,5,i%2?jade:"#ffe1a2",i%2?F.painted:F.brass,(u,v)=>{
        const lift=Math.sin(Math.PI*v),t=a+.28*(2*u-1)*lift,r=.026+.039*v;
        return [.418+r*Math.cos(t),-.147+r*Math.sin(t),s*(z+.022-.014*v+
          .012*lift*(1-.834*Math.abs(2*u-1))),.74+.32*lift];
      },false,s>0);
    }
    g.dome(glint,[.296,-.241,s*z],[.024,.026,.016],F.brass,9,6);
    g.line(jade,[[.246,-.291,s*z],[.527,-.167,s*z],[.716,-.086,s*z],[.894,-.083,s*z],[1.122,-.028,s*z]],
      [.024,.019,.023,.014,.006],F.painted,7,3);
    const coil:P[]=[];
    for(let j=0;j<32;j++){
      const a=1.86+j*.252,r=.105*(1-j/38);
      coil.push([.418+.992*r*Math.cos(a),-.147+r*Math.sin(a),s*(z+.011)]);
    }
    g.line(glint,[[.961,-.026,s*(z+.013)],[.81,-.066,s*(z+.032)],[.619,-.047,s*(z+.021)],...coil],.011,F.brass,7);
    g.dome("#f1c47d",[.418,-.147,s*(z+.021)],[.033,.032,.031],F.brass,15,9);
    g.line(glint,[[.292,-.073,s*(z+.005)],[.512,-.035,s*(z+.005)],[.795,-.038,s*(z+.005)],
      [.892,-.103,s*(z+.005)],[.913,-.08,s*(z+.005)]],
      .008,F.brass,5,3);
  }
  g.bevel(F.painted,[.714,.01,0],1.054,.078,.281,.015,pine);
  g.cube(F.brass,[.71,-.009,0],[1.055,.009,.29],seal);
}
