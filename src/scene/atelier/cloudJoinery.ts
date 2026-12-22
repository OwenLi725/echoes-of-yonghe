import {Model,pair} from "./studio";
import {tau,type P} from "./carver";
import {WOOD,LEAF,HIGH,LOW,STONE,SILK,CARVED,honey,bright,old,under,verdigris,ochre,red,pearl} from "./carvedLight";
import {ribbon} from "./woodFlame";

const {PI,sin,cos,abs}=Math;
const panel="#752c1b",bay="#992b16",dark="#461815",sepia="#713317";
const jade="#1a534e",sky="#12414a",lacquer="#9e3017";
const line="#e8ad59",wire="#ebba75",brass="#b37332",ivory="#f4c384";

// Continuous cloud scroll with a large head and two small cusps.
// The end turns through the opening. The paired veins sit clear of
// the underside of the previous lobe.
function mist(g:Model,x:number,y:number,z:number,s:number,turn=0,flip=false,col=ochre){
  g.place([x,y,z],0,()=>{
    const spiral:P[]=[];
    const radii:number[]=[];
    for(let j=0;j<=16;j++){
      const a=(1-j/16)*PI*2.366,r=.263-.211*j/16;
      spiral.push([-.016+cos(a)*r,sin(a)*r+.046,.037+.046*j/16]);
      radii.push(.074-.039*j/16);
    }
    g.line(col,spiral,radii,CARVED,g.simple?4:7);
    if(!g.simple)g.line(wire,spiral.map(([x,y,z],i)=>[x,y,z+radii[i]*.98]),.0139,HIGH,5);
    const stem:P[]=[[.092,.268,.03],[.291,.316,.019],[.458,.201,.026],[.433,.057,.033],
      [.331,.038,.057],[.289,.118,.079],[.358,.152,.092]];
    const tail:P[]=[[.063,-.201,.037],[-.191,-.226,.052],[-.427,-.124,.027],
      [-.521,.057,.038],[-.403,.179,.035],[-.336,.134,.066],[-.369,.076,.081]];
    g.line(col,stem,[.08,.076,.078,.064,.055,.044,.029],LEAF,7,g.simple?1:2);
    g.line(col,tail,[.084,.063,.062,.05,.059,.045,.02],LEAF,6,g.simple?1:2);
    ribbon(g,[[-.073,-.198,.041],[.311,-.221,.023],[.578,-.127,.039],[.806,-.235,.081],
      [.954,-.254,.066],[1.231,-.129,.02]],.096,col,LEAF,false,10);
  },s,0,turn,flip);
}

function moulding(g:Model,x:number,y:number,z:number,width:number,h:number){
  g.place([x,y,z],0,()=>{
    for(const [r,t,d,c,k] of [
      [.071,.141,.222,sepia,WOOD],[.164,.047,.233,honey,LEAF],
      [.253,.129,.161,lacquer,WOOD],[.391,.141,.132,ochre,LEAF],
      [.526,.083,.208,jade,STONE],[.61,.079,.229,bright,HIGH],
      [.757,.214,.307,brass,LEAF],[.916,.091,.357,old,WOOD],
      [.977,.037,.391,line,HIGH]
    ] as const)g.bevel(k,[0,h*r,d*.5],width+d,h*t,d,Math.min(.019,h*t*.37),c);
  });
}

function sunColumn(g:Model,s:number){
  const x=s*1.473;
  const column=-.204;
  g.turned(WOOD,[x,1.104,column],[[0,.24],[.172,.236],[.256,.178],[.306,.16],[.402,.148],
    [1.293,.148],[3.379,.146],[3.986,.153],[4.239,.224],[4.331,.211]],lacquer,29);
  for(const kind of pair){
    const top=kind>0;
    for(const [y,r,w,c,k] of [
      [.076,.244,.058,old,LEAF],[.139,.246,.019,bright,HIGH],
      [.196,.215,.038,honey,LEAF],[.292,.171,.023,verdigris,STONE],
      [.343,.172,.014,honey,HIGH],[.394,.161,.013,line,HIGH]
    ] as const)g.torus(k,[x,top?5.522-y:1.109+y,column],r,w,c,false,23,6);
  }
  g.bevel(WOOD,[x,5.406,column],.755,.141,.74,.024,old);
  g.bevel(HIGH,[x,5.465,column],.822,.047,.803,.012,line);
  // Following the rear of the same pillar at the centre of each cloud.
  for(let i=0;i<=5;i++){
    const t=i/5;
    const j=i%2?1:-1;
    mist(g,x+s*.152*j,1.614+t*2.463,column+.039,.359+j*.037,j*.293,j*s===1,i%2?old:brass);
  }
}

// Projecting fins, inner rolls and the repeated fret along a pointed arch.
function archivolt(g:Model,x:number,y:number,z:number,w:number,rise:number,major:boolean){
  const scale=major?1:.716;
  const point=(t:number,off:number,front:number):P=>{
    const a=PI*t;
    return [x+(w+off)*cos(a),y+(rise+off)*sin(a),z+front];
  };
  const band=(off:number,w:number,front:number,r:number,c:string,channel:number)=>{
    const coarse=g.simple?26:52,n=r>.082?10:7;
    g.patch(coarse,n,c,channel,(u,v)=>{
      const a=tau*v;
      return [...point(u,off+w*cos(a),front+r*sin(a)),.784+.22*sin(a)];
    });
  };
  band(0,.197*scale,-.107,.127,dark,WOOD);
  band(-.16*scale,.034*scale,.039,.04,brass,LEAF);
  band(-.113*scale,.017*scale,.047,.038,bright,HIGH);
  band(.165*scale,.049*scale,.022,.056,honey,LEAF);
  band(.203*scale,.019*scale,.043,.041,bright,HIGH);
  band(.252*scale,.043*scale,-.018,.041,verdigris,STONE);
  band(.305*scale,.032*scale,-.041,.052,old,LEAF);
  const n=major?28:20;
  for(let j=0;j<n;j++){
    const a=(j+.5)/n;
    if(!major){
      const [tx,ty,tz]=point(a,.031,.048);
      g.dome(honey,[tx,ty,tz],[.055,.054,.031],LEAF,7,4);
      g.dome((j%3===1)?verdigris:bright,[tx,ty,tz+.027],[.027,.027,.017],STONE,7,4);
    }
    const d=major?.169:.102;
    const [cx,cy,cz]=point(a,.27*scale,-.068);
    g.place([cx,cy,cz],0,()=>{
      g.bevel(LEAF,[0,d*.52,0],d*.833,d*1.29,.061,.012,brass);
      if(!g.simple)g.dome(ivory,[0,d*.68,.03],[.024,.042,.018],HIGH,8,5);
    },1,0,PI*(a-.5));
  }
}

function side(g:Model){
  // Silk lining is set well behind the fret and the gilded animals.
  g.panel(SILK,[2.601,3.328,-1.672],2.503,4.503,0,bay);
  g.panel(SILK,[4.452,3.428,-1.389],1.711,4.577,0,sky);
  g.bevel(WOOD,[2.578,3.351,-1.932],2.616,4.723,.47,.038,under);
  g.bevel(WOOD,[4.457,3.355,-1.66],1.879,4.655,.502,.044,old);
  for(const x of [1.656,3.546]){
    g.turned(LEAF,[x,1.127,-.83],[[0,.097],[.091,.124],[.134,.087],[3.089,.081],[3.214,.134],[3.446,.132]],brass,14);
    g.turned(WOOD,[x,1.154,-.84],[[0,.128],[.144,.143],[.21,.132],[3.095,.12],[3.202,.137],[3.395,.126]],lacquer);
    for(const k of [1.248,1.382,4.245,4.381,4.427])g.torus(LEAF,[x,k,-.841],.131,.026,line,false,14);
  }
  archivolt(g,2.602,4.119,-.721,.964,.775,false);
  for(const [cx,bx,roof] of [[3.633,-.237,5.038],[5.326,-.317,5.594]] as const){
    const top=roof-1.061;
    const h=.5*top+1.067;
    g.bevel(WOOD,[cx,h,bx-.108],.477,top,.428,.032,sepia);
    g.panel(SILK,[cx,h,bx+.108],.309,top-.135,0,dark);
    for(const s of pair){
      g.bevel(LEAF,[cx+.202*s,h,bx+.114],.064,top-.018,.114,.02,brass);
      g.bevel(HIGH,[cx+.189*s,h,bx+.169],.011,top-.027,.013,.003,wire);
    }
    for(const y of [1.147,1.251,roof-.171,roof-.064]){
      g.bevel(LEAF,[cx,y,bx-.017],.564,.087,.546,.023,old);
      g.bevel(HIGH,[cx,y+.049,bx-.007],.583,.034,.568,.011,line);
    }
  }
  for(const s of pair)for(let i=0;i<9;i++){
    const t=(i+.5)/9;
    mist(g,4.474+s*(.297+.116*sin(22.88*t)),1.31+3.426*t,-.603+.072*sin(i+.23),
      .387+.056*sin(i*.754),i*.81,s<0,i%2?old:brass);
  }
  for(const k of [1.331,1.744,2.528,3.279,3.781,4.417]){
    mist(g,4.5,k,-.683,.516,k*.924,k<3,verdigris);
  }
  // A horizontal frieze and a pair of shoulders above each side vault.
  g.bevel(WOOD,[3.539,5.327,-.604],3.991,1.004,.599,.041,under);
  g.panel(SILK,[3.498,5.14,-.282],3.72,.624,0,"#5f2216");
  g.panel(SILK,[3.502,5.665,-.286],3.731,.332,0,sky);
  for(const y of [4.809,5.486,5.829])g.bevel(LEAF,[3.574,y,-.219],3.862,.076,.262,.013,brass);
  moulding(g,3.532,5.833,-.384,3.843,.336);
  for(let j=0;j<7;j++)mist(g,2.111+j*.489,5.055+(j%2)*.209,-.216,.25,PI*(j%2),j>2,brass);
}

function front(g:Model){
  // The base carries two long rolling dragons and fourteen smaller ones.
  g.panel(SILK,[0,.489,.253],10.87,.541,0,dark);
  g.panel(SILK,[0,.924,.481],10.981,.318,0,"#561617");
  for(let i=0;i<22;i++)mist(g,(i-10.5)*.473,.432+.132*(i%2),.254,.269,PI*(i%2),i>12,old);
  g.bevel(LEAF,[0,.756,.335],11.197,.042,.195,.011,brass);
  g.bevel(HIGH,[0,.78,.379],11.158,.017,.118,.004,bright);
  g.dome(verdigris,[0,.51,.377],[.167,.171,.076],STONE,18,12);
  g.torus(LEAF,[0,.51,.413],.162,.024,line,true,28,7);
  g.torus(HIGH,[0,.51,.446],.113,.012,line,true,24,6);
}

function crown(g:Model){
  // Two returns and an overhead beam carry the gilded crest through
  // the central opening of the gallery into the upper storey.
  g.bevel(WOOD,[0,7.941,-2.03],6.517,6.114,.369,.039,dark);
  g.panel(SILK,[0,8.941,-1.791],6.121,3.603,0,sky);
  for(const s of pair){
    const x=s*2.901;
    g.bevel(WOOD,[x,8.059,-1.141],.608,4.724,1.079,.034,panel);
    for(const v of [-.22,.22]){
      g.bevel(LEAF,[x+v,8.102,-.598],.097,4.667,.131,.029,honey);
      g.bevel(HIGH,[x+v,8.063,-.515],.023,4.537,.042,.009,ivory);
    }
    g.panel(SILK,[x,8.036,-.574],.328,4.601,0,dark);
    for(const y of [6.442,7.181,7.882,8.566,9.212,9.796]){
      mist(g,x-s*.524,y,-.892,.493,.192*cos(y*8.281),s>0);
      mist(g,x-s*.689,y-.209,-1.097,.619,.413*sin(y*17.41),s>0,old);
    }
    for(let j=0;j<6;j++){
      const z=-.474-.123*j,x=s*(1.744+j*.132);
      g.turned(LEAF,[x,5.788,z],[[0,.051],[.101,.083],[.139,.053],[2.197-.147*j,.037],[2.241-.147*j,.018]],old,8);
      mist(g,x,6.278+j*.204,-.313-.117*j,.344,.612*j,s>0,line);
    }
  }
  g.bevel(WOOD,[0,10.447,-.925],6.403,.39,.621,.052,sepia);
  g.panel(SILK,[0,10.468,-.581],6.251,.284,0,sky);
  moulding(g,0,10.636,-.739,6.511,.539);
  for(const s of pair){
    for(let j=0;j<9;j++){
      const a=(j+.448)/9*PI;
      mist(g,s*(1.217+.996*cos(a)),8.886+sin(a)*1.036,-.67,.57,a,s<0,j%2?honey:old);
      mist(g,s*(1.305+.927*cos(a)),8.669-sin(a)*1.08,-.574,.43,-a,s<0,j%2?brass:verdigris);
    }
    for(let i=0;i<4;i++)mist(g,s*(2.289-.48*i),7.497,-.873,.427,i*1.362,s<0,i%2?old:line);
  }
  for(let j=0;j<11;j++){
    const x=(j-5)*.524;
    mist(g,x,10.038,-.871,.427,.351*cos(j),j>5);
  }
  g.bevel(LEAF,[0,10.241,-.561],6.226,.089,.236,.032,brass);
}

export function joinery(g:Model){
  front(g);
  g.bevel(WOOD,[0,4.322,-2.446],3.861,6.521,.214,.038,dark);
  g.panel(SILK,[0,4.286,-2.298],3.804,6.461,0,panel);
  for(const s of pair){
    g.place([0,0,0],0,()=>side(g),1,0,0,s<0);
    sunColumn(g,s);
    for(let i=0;i<9;i++){
      const t=i/8;
      mist(g,s*(1.177+.058*sin(t*23)),1.473+4.267*t,-1.766,.417,.391-i*.533,s>0,old);
    }
  }
  crown(g);
  archivolt(g,0,5.497,-.056,1.58,1.992,true);
}
