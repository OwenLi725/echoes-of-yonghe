import {mount,train} from "./ridgeMarks";
import {Model,white,gold,jade,blue,rose,pair} from "./studio";
import {finish as F,type Finish} from "./patina";
import {mix,tau,type P} from "./carver";

const lead="#98611d", jadeRim="#20695f", saffron="#f8b446", umber="#54201b";
const corner=Math.PI/2;
export interface Pitch {
  ridge?:number;
  flare?:number;
  glaze?:Finish;
  simple?:boolean;
  exposed?:boolean;
  guards?:boolean;
  scale?:number;
  timber?:string;
  gable?:number;
  openSoffit?:boolean;
  // A second storey can rise through the centre of the lower course.
  terrace?:number;
}

// Project a point on a hip roof from the ridge to a flared corner. Each
// slope has its own UV basis so the pans run down the line of steepest fall.
export function crown(g:Model,at:P,width:number,depth:number,height:number,options:Pitch={}){
  const w=width/2,d=depth/2;
  const ridge=options.ridge??Math.max(0,w-d*.8),flare=options.flare??Math.min(height*.238,.62);
  const light=g.simple||!!options.simple;
  const glaze=options.glaze??F.clay;
  const rim=glaze===F.clay?ochreTile:glaze===F.greenTile?jadeRim:blue;
  const s=options.scale??Math.min(1.2,Math.max(.47,height*.68));
  const r=s*.101,lip=s*.225;
  g.place(at,0,()=>{
    for(let k=0;k<4;k++){
      const flank=!!(k&1),span=flank?d:w;
      const run=flank?w-ridge:d;
      const base=flank?ridge:0, from=flank?0:ridge;
      const inner=options.terrace??0;
      const rows=Math.max(2,Math.round(Math.hypot(height,run)*(1-inner)/.296));
      const tiles=Math.max(4,Math.round(span/.098));
      const n=light?10:22;
      const cut=options.gable??0;
      const across=(u:number)=>flank?mix(cut,1,u):u;
      const half=(u:number)=>flank?span*across(u):mix(from,span,Math.max(0,(u-cut)/(1-cut)));
      const rise=(t:number,u:number)=>height*(1-t)**1.5+flare*(t**3.4)*Math.abs(u)**3.2;
      const slope=(t:number,u:number)=>rise(across(t),u);
      g.place([0,0,0],corner*k,()=>{
        g.patch(n,light?6:11,white,glaze,(u,v)=>{
          const t=1-(1-inner)*v,X=2*u-1;
          const x=X*half(t);
          return [x,slope(t,X),base+run*t,.69+.34*t,(x/span+.9999999)*tiles/144,rows*v/31];
        });
        if(cut&&flank){
          // The upper part of a xieshan roof ends in vertical carved gables.
          g.patch(24,2,white,F.lacquer,(u,v)=>{
            const t=Math.abs(2*u-1)*cut;
            return [(2*u-1)*span*cut,mix(rise(cut,0)-.072,rise(t,1),v),ridge-.073];
          });
          for(const side of pair){
            const rail:P[]=Array.from({length:12},(_,j)=>[span*cut*side*j/11,rise(cut*j/11,1)-.112,ridge+.036]);
            g.line(blue,rail,.107*s,F.painted,7);
            g.line(gold,rail.map(([x,y,z])=>[x,y,z+.098*s]),.04*s,F.gilded,6);
          }
          const step=rise(cut,0);
          g.panel(F.blueDragon,[0,step+(height-step)*.317,ridge-.043],span*cut*.976,(height-step)*.455);
          g.cube(F.painted,[0,step,ridge],[span*cut*2,.156,.177],jadeRim);
        }
        // A dark soffit under the flaring roof hides the cavity between the beams.
        g.patch(n,2,options.timber??umber,F.painted,(u,v)=>{
          const t=1-v,x=2*u-1;
          const radius=options.openSoffit?.81+.19*t:t;
          return [span*x*radius,flare*(Math.abs(x)*radius)**3.2-lip,span?((base+run)*radius):0,.54+.35*radius];
        },false,true);
        for(const [y,h,extra,col] of [[0,.29,.001,rim],[-.29,.15,-.026,umber],[-.44,.43,-.009,jadeRim],[-.87,.13,.01,saffron]] as const){
          g.patch(n,1,col,F.painted,(u,v)=>{
            const x=2*u-1;
            return [x*(span+extra*s),slope(1,x)+(y-h+h*v)*lip,base+run+extra*s,.79+.21*v];
          });
        }
        if(!light){
          // Rounded tile heads extend beyond the eaves. The small triangular
          // pans between them cast the serrated shadow just under the roof.
          const R=span/tiles;
          for(let i=0;i<tiles;i++){
            const u=(2*i+1)/tiles-1,x=u*span,z=base+run,top=slope(1,u);
            const dz=Math.min(.43,run*.6),ti=1-dz/run;
            const iy=slope(ti,Math.min(1,Math.abs(x)/half(ti)));
            const curve=(v:number)=>top*(1-v)+iy*v;
            g.patch(6,1,rim,F.painted,(a,b)=>{
              const t=Math.PI*a;
              return [x-R*.58*Math.cos(t),curve(b)+R*.49*Math.sin(t)-.006,z+.049-(dz+.049)*b,.66+.34*Math.sin(t)]
            });
            g.patch(8,1,saffron,F.painted,(a,b)=>{
              const t=tau*a,q=R*.52*b;
              return [x+q*Math.sin(t),top+q*Math.cos(t)-.007,z+.051,.73+.27*Math.cos(t)]
            },true);
            if(i===0)continue;
            const xx=x-R,yy=slope(1,xx/span);
            if(options.exposed&&!(k&1)&&i%3===1)g.outlets.push(g.count+1);
            g.patch(2,1,lead,F.painted,(a,b)=>{
              return [xx+(a-.5)*R,yy-.014-(1-b)*(.041+.044*Math.sin(a*Math.PI)),z+.03+.021*b,.74+.26*b];
            });
          }
          for(let i=0;i<tiles-1;i+=2){
            const u=(2*i+2)/tiles-1;
            const x=u*span,y=slope(1,u)-.242*s;
            const z=base+run;
            g.cube(F.painted,[x,y,z-.38*s],[.126*s,.117*s,.637*s],i%4===0?jade:blue,0,-.021);
            g.panel(F.painted,[x,y,z-.0606*s],.073*s,.075*s,0,saffron);
          }
        }
        // Raised cover over each seam where two roof planes meet.
        const hip:P[]=Array.from({length:10},(_,i)=>{
          const t=inner+(1-inner)*i/9;return [half(t),slope(t,1)+.29*r,base+run*t]
        });
        g.line(rim,hip,r*.99,F.painted,7);
        g.line("#ffda7a",hip.map(([x,y,z])=>[x,y+r*.8,z]),r*.45,F.painted,6);
        if(options.guards&&!g.simple){
          const start=Math.max(inner,flank ? .178 : cut+.178*(1-cut));
          const count=width>=19&&depth>7 ? 5 : 3;
          train(g.crests,t=>[half(t),slope(t,1)+r*1.376,base+run*t],
            start,.424*s,count);
        }
      })
    }
    if(ridge>.08&&!options.terrace){
      g.cube(F.painted,[0,height+.036*s,0],[2*ridge,2.1*r,2.04*r],rim);
      g.shaft(F.gilded,[-ridge,height+.134*s,0],[ridge,height+.134*s,0],r*.57,gold,9);
      // Short interlocking caps run into the adjacent bay or the next
      // tier. Keep their rolled spine and reserve finials for clear ends.
      if(!light)for(const side of pair){
        mount(g.crests,"chiwen",side*ridge,height,0,-side*corner,s*.862);
      }
    }
  });
}
const ochreTile="#e6a045";

// Carved cloud spandrels at the meeting of a shaft and a short transverse beam.
export function spandrel(g:Model,at:P,turn=0,s=1,twice=true){
  if(g.simple){
    g.place(at,turn,()=>{
      for(const sign of twice?pair:[1]){
        g.cube(F.painted,[.468*sign,-.103,0],[.962,.188,.248],blue);
        g.cube(F.painted,[sign*.353,-.356,0],[.777,.171,.188],jade,0,0,sign*.763);
      }
    },s);
    return;
  }
  g.place(at,turn,()=>{
    for(const sign of (twice?pair:[1])){
      g.place([0,0,0],0,()=>{
        g.cube(F.painted,[.554,-.067,0],[1.075,.132,.255],blue);
        g.line(jade,[[.127,-.745,0],[.28,-.58,0],[.48,-.325,0],[.735,-.159,0],[1.01,-.125,0]],
          [.126,.114,.101,.093,.041],F.painted,7,2);
        for(const facing of pair){
          const z=facing*.126;
          g.line(gold,[[.131,-.682,z],[.327,-.463,z],[.51,-.275,z],[.777,-.13,z],[1.03,-.111,z]],.024,F.gilded,5,2);
          g.line(saffron,[[.316,-.092,z],[.239,-.211,z],[.302,-.325,z],[.418,-.278,z],[.407,-.202,z],[.358,-.218,z]],
            [.046,.042,.035,.026,.021,.012],F.painted,5,2);
          g.cube(F.painted,[.612,-.029,z],[.918,.021,.028],saffron);
        }
      },1,0,0,sign<0)
    }
  },s);
}

// Each bracket projects from the wall, taking the load of the eave above it.
export function tie(g:Model,at:P,turn=0,s=1,detail=true){
  if(g.simple){
    g.place(at,turn,()=>{
      g.cube(F.painted,[0,.131,0],[.371,.286,.41],blue);
      g.cube(F.painted,[0,.296,.063],[.84,.166,.252],jade);
      g.cube(F.painted,[0,.409,.253],[.332,.208,.786],saffron);
      g.cube(F.painted,[0,.558,.427],[.937,.182,.197],blue);
    },s);
    return;
  }
  g.place(at,turn,()=>{
    g.cube(F.painted,[0,.065,0],[.32,.13,.34],blue);
    g.cube(F.painted,[0,.142,0],[.40,.069,.39],saffron);
    g.cube(F.painted,[0,.229,0],[.803,.125,.212],jade);
    g.cube(F.painted,[0,.272,.156],[.172,.155,.769],blue,0,-.202);
    g.cube(F.painted,[0,.309,.531],[.193,.118,.157],saffron,0,-.176);
    for(const side of pair){
      g.cube(F.painted,[side*.315,.344,0],[.209,.117,.239],saffron);
      g.cube(F.painted,[side*.306,.449,.197],[.139,.125,.719],jade);
      g.cube(F.painted,[side*.316,.509,.526],[.17,.082,.171],rose);
      if(detail)g.cube(F.painted,[side*.306,.451,.565],[.092,.072,.038],saffron);
    }
    g.cube(F.painted,[0,.596,.427],[.976,.137,.197],blue);
    g.cube(F.painted,[0,.684,.43],[.86,.056,.23],saffron);
    if(detail){
      g.cube(F.painted,[0,.51,.544],[.188,.34,.177],jade);
      g.line(gold,[[-.055,.482,.64],[0,.508,.655],[.055,.482,.64]],.015,F.gilded,5,2);
    }
  },s)
}

// Timber lintel with separately painted and recessed faces.
export function tieBeam(g:Model,at:P,length:number,h:number,d:number,turn=0,finish:Finish=F.beam,back=true){
  g.place(at,turn,()=>{
    g.cube(F.painted,[0,0,0],[length,h,d],blue);
    for(const side of pair){
      g.cube(F.painted,[0,.487*side*h,0],[length+.036,.072*h,d+.048],saffron);
      g.cube(F.painted,[0,.598*side*h,0],[length+.014,.149*h,d+.019],side===1?jade:umber);
      if(side<0&&!back)continue;
      const n=Math.max(1,Math.round(length/(h*8.4)));
      for(let i=0;i<n;i++)g.panel(finish,[length*((i+.5)/n-.5),0,side*(.5*d+.003)],length/n,.89*h,side<0?Math.PI:0);
    }
  });
}

export function column(g:Model,[x,y,z]:P,h:number,r=.24,band=true){
  const s=r/.24;
  g.turned(F.marble,[x,y,z],[[0,.001],[0,.416*s],[.08*s,.43*s],[.14*s,.429*s],[.16*s,.35*s],
    [.25*s,.34*s],[.36*s,.403*s],[.395*s,.384*s],[.421*s,.322*s],[.43*s,.001]],white,14);
  g.turned(F.lacquer,[x,y,z],[[.381*s,r],[h*.8,r*.962],[h,.89*r],[h,.001]],white,16);
  if(band){
    for(const v of [.436*s,.497*s,h-.24*s,h-.65*s,h-.71*s])
      g.drum(F.gilded,[x,y+v,z],1.046*r,.034*s,gold,14);
    g.drum(F.painted,[x,y+h-.483*s,z],1.018*r,.18*s,blue,14);
    g.cube(F.painted,[x,y+h-.098*s,z],[2.44*r,.227*s,2.42*r],jade);
  }
}
