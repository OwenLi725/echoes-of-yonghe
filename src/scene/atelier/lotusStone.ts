import {tau} from "./carver";
import {type Model,white} from "./studio";
import {finish as F} from "./patina";

const frost="#eeeadd",cool="#d1d1cb";

// A collar, an overturned calyx, overlapping rows of petals and a bud.
// The profile is read from the foot of the shaft. Each petal shares a
// seam with its neighbour. The point of the inner row falls between two
// points of the outer one, leaving a dark pocket behind the carved edge.
export function lotusStone(g:Model,water=false){
  if(g.simple){
    g.turned(F.marble,[0,0,0],[[.751,.13],[.792,.169],[.84,.169],[.878,.102],
      [.934,.1],[.99,.179],[1.046,.171],[1.071,.144],[1.163,.086],[1.225,.004]],frost,12);
    return;
  }
  const n=water?24:16;
  g.turned(F.marble,[0,0,0],[[.728,.113],[.765,.164],[.788,.174],[.819,.174],[.832,.149],
    [.841,.147],[.863,.099],[.883,.094],[.904,.112],[.917,.115],[.933,.093]],white,n);
  g.turned(F.marble,[0,0,0],[[.829,.151],[.84,.16],[.847,.158],[.855,.128]],cool,n);
  // t, radius at the midrib, lift at the point, depth at the seam.
  type Lip=[number,number,number,number];
  const row=(petals:number,shift:number,course:Lip[])=>{
    g.patch(petals*(water?8:4),course.length-1,white,F.marble,(u,_v,_i,j)=>{
      const theta=tau*(u+shift);
      const [y,r,lift,groove]=course[j];
      const rib=Math.pow(.5+.5*Math.cos(tau*u*petals),.471);
      const tip=rib*(.55+.45*rib);
      const radius=r-groove*(1-rib);
      return [radius*Math.sin(theta),y+lift*tip,radius*Math.cos(theta),
        (.488+.313*rib+.245*tip)*(.676+.324*Math.min(1,j/2))];
    },true);
  };
  row(8,0,[[.908,.085,0,.005],[.936,.128,-.014,.016],[.974,.165,-.019,.025],
    [.998,.173,.01,.031],[1.013,.167,.046,.039],[1.009,.155,.048,.045],[.978,.098,.036,.012]]);
  row(8,.0625,[[.971,.115,0,.013],[1.006,.139,.009,.009],[1.042,.149,.019,.016],
    [1.071,.133,.032,.027],[1.087,.119,.047,.022],[1.046,.079,.047,.009]]);
  row(6,0,[[1.039,.1,0,.015],[1.104,.112,-.006,.017],[1.15,.093,.003,.016],
    [1.18,.066,.007,.008],[1.21,.028,0,.003],[1.225,.00001,0,0]]);
}

export function bridgeStone(g:Model){
  g.turned(F.marble,[0,0,0],[[0,.163],[.136,.16],[.218,.111],[.321,.122],
    [.354,.169],[.378,.172],[.4,.131],[.418,.139]],frost,16);
  g.patch(g.simple?12:64,g.simple?1:5,white,F.marble,(u,v)=>{
    const a=tau*u,rib=.5+.5*Math.cos(a*16);
    const r=.137-.016*rib*Math.sin(Math.PI*v);
    return [r*Math.sin(a),.412+.427*v,r*Math.cos(a),.957-.36*rib*Math.sin(Math.PI*v)];
  },true);
  g.turned(F.marble,[0,0,0],[[.799,.119],[.82,.169],[.842,.176],[.858,.144]],cool,22);
  g.place([0,.063,0],0,()=>lotusStone(g,true));
}
