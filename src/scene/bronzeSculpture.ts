/**
 * The three bronzes use a common set of anatomical measurements in drawing
 * units. Y runs down the sculptor's elevation. Z grows towards the worshipper.
 * Each patch has its own UVs. Repeated lotus leaves use a single repoussé die,
 * while the hands, curls, ears and metalwork are modeled independently.
 */
import * as THREE from "three";

export type Epoch = -1 | 0 | 1;
type XYZ = [number, number, number];
type Sample = [number, number, number, number?, number?, number?, number?, number?];
type Knot = [number, number, number, number, number?];
type Profile = readonly (readonly number[])[];
const { PI, sin, cos, sqrt, exp, abs, pow, max, min } = Math;
const tau = 2 * PI;
const clamp = (x: number, a = 0, b = 1) => max(a, min(b, x));
const mix = (a:number,b:number,t:number)=>a+(b-a)*t;
const sq = (a:number)=>a*a;
const gauss = (x:number,y=0)=>exp(-x*x-y*y);
const ease = (x:number)=>{const f=clamp(x);return f*f*(3-2*f)};
const fineness = 1254;
export const BRONZE_HEIGHT = 1204;
const GOLD = 0, HAIR = 1, TURQUOISE = 2, CORAL = 3, LAPIS = 4, ETCHED = 5, DARK_GOLD = 6, CLOTH = 7;

// Shape-preserving cubic interpolation. Monotone adjacent rows should not
// produce additional bulges between the sculpted control rings.
function at(path:Profile, y:number, i=1) {
  let k=0;
  if (y<=path[0][0]) return path[0][i];
  while (k+1<path.length && y>path[k+1][0]) k++;
  if (k===path.length-1) return path[k][i];
  const a=path[k], b=path[k+1];
  const step=b[0]-a[0], t=(y-a[0])/step, v=b[i]-a[i];
  const slope=(j:number)=>{
    const l=path[j-1],r=path[j+1],m=path[j];
    if(!l||!r) return v;
    const s=(m[i]-l[i])/(m[0]-l[0]), e=(r[i]-m[i])/(r[0]-m[0]);
    return s*e<=0 ? 0 : step*2*s*e/(s+e);
  };
  return a[i]+v*t*t*(3-2*t)+t*(1-t)*((1-t)*slope(k)-t*slope(k+1));
}
const interpolate=(p:Profile, t:number)=>{
  const v=t*(p.length-1), i=Math.min(p.length-2,Math.floor(v));
  return mix(p[i][0],p[i+1][0],v-i);
};

// Parametric patches let a second index follow the original contours.
// Keep the baked vertex order and the two UV edges of each seam intact.
export type Patch=[base:number,across:number,down:number,keepProfile:boolean];
const panels=new WeakMap<THREE.BufferGeometry,Patch[]>();
export function castingPanels(g:THREE.BufferGeometry){return panels.get(g)}
export function setCastingPanels(g:THREE.BufferGeometry,patches:Patch[]){
  if(patches.length)panels.set(g,patches);
}
class Carving {
  private patches:Patch[]=[];
  private pts:number[]=[];
  private paint:number[]=[];
  private uv:number[]=[];
  private idx:number[]=[];
  private seams:number[]=[];
  readonly detail:number;
  constructor(detail:number) { this.detail=detail; }
  // Transform only the new vertices before the sculpt's shared normals
  // and occlusion are computed. Y is expressed in elevation coordinates.
  place([sx,sy,sz]:XYZ,[dx,dy,dz]:XYZ,make:()=>void){
    const start=this.pts.length;
    make();
    for(let i=start;i<this.pts.length;i+=3){
      this.pts[i]=sx*this.pts[i]+dx;
      this.pts[i+1]=1219-dy-sy*(1219-this.pts[i+1]);
      this.pts[i+2]=sz*this.pts[i+2]+dz;
    }
  }
  incline(angle:number,pivot:number,make:()=>void){
    const start=this.pts.length,co=cos(angle),si=sin(angle);
    make();
    const y0=1219-pivot;
    for(let i=start;i<this.pts.length;i+=3){
      const y=this.pts[i+1]-y0,z=this.pts[i+2];
      this.pts[i+1]=y0+y*co-si*z;
      this.pts[i+2]=si*y+z*co;
    }
  }
  surface(cols:number,rows:number,sample:(a:number,t:number)=>Sample, closed=true,keepProfile=false) {
    const base=this.pts.length/3;
    const nx=max(4,Math.round(cols*this.detail)),ny=max(2,Math.round(rows*this.detail));
    if(this.detail===1)this.patches.push([base,nx,ny,keepProfile]);
    for(let j=0;j<=ny;j++){
      for(let i=0;i<=nx;i++) {
        const [x,y,z,u=590,v=441,amount=0,channel=GOLD,occlusion=1]=sample((i/nx-.5)*tau,j/ny);
        this.pts.push(x,1219-y,z);
        this.uv.push(u/fineness,1-v/fineness);
        this.paint.push(amount,channel,occlusion);
        const a=base+j*(nx+1)+i,b=a+nx+1;
        if(i<nx&&j<ny)this.idx.push(a,b,a+1,b,b+1,a+1);
        if(closed&&i===0)this.seams.push(a,a+nx);
      }
    }
  }
  round(pos:XYZ,r:XYZ,channel=GOLD,shade=1,n=14,twist=0) {
    const [x,y,z]=pos, [w,h,d]=r;
    const co=cos(twist),si=sin(twist);
    this.surface(n,n*.67,(a,t)=>{
      const b=(t-.5)*PI, xx=sin(a)*cos(b)*w, zz=cos(a)*cos(b)*d;
      return [x+co*xx+si*zz,y+sin(b)*h,z-si*xx+co*zz,0,0,0,channel,shade];
    });
  }
  lathe(contour:Profile,cz:number,depth:number,channel=GOLD,shade=1,cols=88,dy=0) {
    this.surface(cols,contour.length-1,(a,t)=>{
      const i=Math.round(t*(contour.length-1));
      const [y,r]=contour[i];
      return [r*sin(a),y+dy,cz+depth*r*cos(a),0,0,0,channel,shade];
    },true,true);
  }
  // Elliptical rings along a Catmull-Rom centre line, with a stable reference
  // normal. The last two entries of each knot are the cross-section radii.
  sweep(knots:Knot[],channel=GOLD,shade=1,n=14,sections=3,front:XYZ=[0,0,1]) {
    const path=new THREE.CatmullRomCurve3(knots.map(([x,y,z])=>new THREE.Vector3(x,y,z)),false,"catmullrom",.46);
    const roll=new THREE.Vector3(...front);
    const widths=knots.map((p,i)=>[i,p[3],p[4]??p[3]]);
    let prev=-1,rx=0,rz=0;
    const center=new THREE.Vector3(),axis=new THREE.Vector3(),side=new THREE.Vector3(),forward=new THREE.Vector3();
    this.surface(n,sections*(knots.length-1),(a,t)=>{
      if(t!==prev){
        prev=t;
        path.getPoint(t,center);
        path.getTangent(t,axis);
        side.crossVectors(axis,roll).normalize();
        forward.crossVectors(side,axis).normalize();
        rx=at(widths,t*(knots.length-1));rz=at(widths,t*(knots.length-1),2);
      }
      const xx=sin(a)*rx,zz=cos(a)*rz;
      return [center.x+side.x*xx+forward.x*zz, center.y+side.y*xx+forward.y*zz,
        center.z+side.z*xx+forward.z*zz,0,0,0,channel,shade];
    });
  }
  finish(){
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(this.pts,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(this.uv,2));
    geo.setAttribute("patina",new THREE.Float32BufferAttribute(this.paint,3));
    geo.setIndex(this.idx);
    geo.computeVertexNormals();
    const n=geo.getAttribute("normal"),tmp=new THREE.Vector3(),s=new THREE.Vector3();
    for (let i=0;i<this.seams.length;i+=2) {
      const a=this.seams[i], b=this.seams[i+1];
      tmp.fromBufferAttribute(n,a).add(s.fromBufferAttribute(n,b)).normalize();
      n.setXYZ(a,tmp.x,tmp.y,tmp.z); n.setXYZ(b,tmp.x,tmp.y,tmp.z);
    }
    geo.computeBoundingSphere();
    setCastingPanels(geo,this.patches);
    return geo;
  }
}

function head(c:Carving,epoch:Epoch,cover:"curls"|"crown"|"cap"="curls") {
  // Height, half-width, front radius, centre. The bridge of the nose,
  // wings, orbital rims, lips and chin are all part of one continuous skin.
  const jaw=[
    [91,31,44,7],[112,73,75,8],[148,86,89,9],[188,83,92,10],
    [208,81,93,12],[230,79,92,13],[249,76,88,15],[264,72,83,19],
    [279,66,76,22],[293,57,68,27],[303,47,59,32],[311,34,49,35],
    [319,19,34,37],[322,7,18,43],[323,0,1,46]
  ];
  const bridge=[[175,0,17],[188,2,15],[203,7,11],[220,15,10.5],[239,24,10.6],
    [247,27,10],[252,24,9],[256,14,7],[261,1,6],[266,0,6]];
  c.surface(160,111,(a,v)=>{
    const y=mix(91,323,v), half=at(jaw,y), x=sin(a)*half;
    const ax=abs(x), f=cos(a);
    const eye=215+4.3*gauss((ax-35)/16)-6*ease((ax-40)/27);
    let z=at(jaw,y,3)+at(jaw,y,2)*f;
    if(f>0) {
      const arch=184+11*sq((ax-37)/36), dx=(ax-36)/27;
      const lip=273-2.7*sq(ax/22);
      z+=ease(f*4)*(
        5.8*gauss((ax-48)/28,(y-240)/25)
       -7.1*gauss(dx,(y-205)/14.7)
       +3.8*gauss((ax-36)/35,(y-arch)/8)
       +4.6*gauss(dx,(y-eye+5)/7.5)-2.1*gauss(dx,(y-eye)/1.7)
       +1.8*gauss(dx,(y-eye-4)/2.6)
       +at(bridge,y)*gauss(x/at(bridge,y,2))
       +11.2*gauss((ax-12)/6.5,(y-248)/7)-5.8*gauss((ax-10)/4,(y-254)/2.5)
       -2.5*gauss(x/3,(y-263)/6)
       +5.0*gauss((ax-7)/12,(y-lip+3)/3.7)+7.1*gauss(x/17,(y-lip-4.7)/4.3)
       -2.8*gauss(x/19,(y-lip)/1.45)-3.2*gauss((ax-22)/3.5,(y-270)/4)
       +6.4*gauss(x/25,(y-294)/11)+4.7*gauss(x/34,(y-273)/23));
    }
    const shape=cover==="cap"?1.036+.061*gauss((y-278)/42):1-epoch*(.028+.076*gauss((y-259)/47));
    return [x*shape,y+epoch*2.8*gauss((y-280)/29),z,626+x*.992,max(154,y),ease((f+.05)/.38)*ease((317-y)/14),GOLD,
      .74+.21*ease((y-151)/24)-.26*ease((y-296)/19)];
  });
  // Urna, ears with an outer ridge, a deep concha and notched lobes.
  c.round([0,182,103.6],[5.35,5.35,4.8],epoch===0?GOLD:epoch===-1?CORAL:TURQUOISE,1.05,18);
  for(const d of [-1,1]) {
    const ears=[[190,94,1,1],[196,95,11,11],[203,94,13,16],[219,92,14,17],
      [239,90,12,15],[254,87,10,12],[265,83,9,10],[291,84,10,10],[307,87,9,10],[315,87,1,1]];
    c.surface(36,53,(a,t)=>{
      const y=mix(190,315,t), dx=at(ears,y,2)*sin(a), q=cos(a);
      const xx=at(ears,y)+dx*d;
      const z=10+at(ears,y,3)*q-9*gauss((xx-94)/7,(y-219)/19)*ease(q*3)
         +5.5*gauss((xx-90)/4,(y-235)/9)+4*gauss((xx-101)/3.4,(y-209)/15)
         -4*gauss((xx-85)/2.4,(y-286)/20);
      return [d*xx,y,z,626+d*mix(at(ears,y),xx,.83),y,ease(q*2)*.9,GOLD,.83];
    });
    c.round([d*78,224,7],[11,30,15],GOLD,.75);
  }
  // Three neck rings fade into the shoulders.
  const neck=[[269,49,59],[309,54,63],[334,58,67],[344,64,75],[358,78,77],[376,90,74]];
  c.surface(58,36,(a,t)=>{
    const y=mix(269,376,t), ring=(gauss((y-319)/3.3)+gauss((y-332)/3.5)+gauss((y-345)/3.5));
    const r=at(neck,y)-3.6*ring;
    return [r*sin(a),y+9*cos(a),-3+(at(neck,y,2)-2.3*ring)*cos(a),0,0,0,GOLD,(.31+.51*ease((y-302)/36))*(1-.46*ring)];
  });

  if(cover!=="curls"){
    if(cover==="crown"){
      c.surface(118,31,(a,t)=>{
        const y=mix(44,152+101*ease((.793-cos(a))/.791),t);
        const w=at([[44,2],[81,60],[119,91],[153,92],[182,86],[221,82],[260,75]],y);
        const flute=1.32*sin(62*a+y*.037);
        return [(w+flute)*sin(a),y,5+(w*1.084+flute)*cos(a),0,0,0,HAIR,.857+.114*flute];
      });
    }
    return;
  }
  // Lapis curls grow along the actual hairline, then up over the ushnisha.
  const cap=[[57,23,29],[70,47,50],[92,57,64],[111,84,88],[136,93,98],[161,94,97],[201,82,92],[251,71,80]];
  const hairline=(a:number)=>145+86*ease((.76-cos(a))/.96)+24*ease(-cos(a));
  c.surface(72,26,(a,t)=>{
    const y=mix(57,hairline(a),t);
    return [sin(a)*at(cap,y),y,6+cos(a)*at(cap,y,2),0,0,0,HAIR,.57];
  });
  const twist=epoch*.025;
  for(let row=0;row<12;row++){
    const y=68+15.7*row, w=at(cap,y),r=at(cap,y,2);
    const count=Math.round(tau*(w+r)/35.6);
    for(let k=0;k<count;k++){
      const a=(k+(row%2)*.5)/count*tau+twist;
      if(y>hairline(a)+.7)continue;
      const h=y+.6*sin(k*31.64+row*8);
      const cx=sin(a)*w,cz=6+cos(a)*r;
      if(c.detail<.75 || cos(a)<-.4){
        c.round([cx,h,cz],[9.6,9.6,8.9],HAIR,.9,8,a);continue;
      }
      c.surface(13,9,(phi,f)=>{
        const b=(f-.5)*PI, u=sin(phi)*cos(b),v=sin(b),p=cos(phi)*cos(b);
        const ring=1.4*sin(16*sqrt(u*u+v*v)+Math.atan2(u,v))*max(0,p);
        const xx=u*9.5, zz=p*9.7+ring;
        return [cx+cos(a)*xx+sin(a)*zz,h+v*9.35,cz-sin(a)*xx+cos(a)*zz,0,0,0,HAIR,.81+.32*p+.26*ring];
      });
    }
  }
  c.lathe([[44,10],[48,15],[50,15],[54,24],[57,26],[58,26],[62,22],[66,21],[68,0]],6,1,GOLD,.92,48);
  c.surface(60,16,(a,t)=>{
    const y=mix(15,53,t),rad=at([[15,.3],[23,10],[36,18],[43,17],[53,10]],y)*(1+.08*cos(a*9));
    return [rad*sin(a),y,6+rad*cos(a),0,0,0,GOLD,.95+.14*cos(a*9)];
  });
}


// Alternating hollow and raised pleats. Each line is a profile of the robe
// in the frontal elevation. At the flanks the cloth continues around the back.
const borders = [
  [[-150,519],[-121,522],[-80,516],[-40,499],[-5,474],[28,438],[54,393],[67,350],[69,320]],
  [[-150,549],[-113,548],[-68,541],[-17,515],[29,470],[67,409],[91,330]],
  [[-149,590],[-88,574],[-25,551],[30,507],[74,428],[101,335]],
  [[-149,618],[-118,616],[-62,604],[1,574],[70,497],[95,421],[111,332]],
  [[-150,635],[-115,633],[-48,618],[32,577],[84,500],[120,347]],
  [[-150,661],[-91,664],[-12,641],[67,576],[102,503],[137,349]],
  [[-177,698],[-115,693],[-9,663],[63,621],[101,564],[129,479],[146,373]],
  [[-165,717],[-103,716],[28,690],[98,626],[127,552],[160,414]]
];
const chest = [[309,41,41,0],[322,58,51,0],[338,104,66,-3],[355,159,84,-6],
  [372,179,100,-9],[399,177,115,-11],[429,163,124,-14],[472,154,119,-13],
  [529,136,104,-12],[560,132,101,-10],[593,129,99,-8],[625,137,107,-5],
  [651,143,113,-2],[682,154,118,-1],[703,177,126,0],[745,180,137,0],[780,130,105,0]];
function torso(c:Carving,epoch:Epoch) {
  const age=1-epoch*.038;
  c.surface(118,99,(a,t)=>{
    const y=mix(309,780,t), f=cos(a),baseX=sin(a)*at(chest,y),x=baseX+.055*max(0,baseX);
    const far=Math.max(0,.7-f);
    let amount=0, crease=0;
    for(let i=0;i<borders.length;i++){
      const line=borders[i],bound=at(line,x);
      const slope=(at(line,x+2)-at(line,x-2))*.25;
      const v=(y-bound)/sqrt(1+slope*slope);
      const depth=(i===0?7:i===1?4:8);
      const fade=ease((line.at(-1)![0]+6-x)/10)*ease((y-326)/100+.3);
      amount+=fade*(depth*gauss((v-4)/6.7)-3*gauss((v+2)/3.8));
      crease+=.25*fade*gauss((v+2)/4);
    }
    const flesh=gauss((abs(x)-75)/59,(y-439)/56)*15+gauss(x/75,(y-646)/56)*9;
    const wrap=6.8*sin((y-x*.21)*.109)*ease((y-453)/60);
    const movement=mix(amount+flesh,wrap,ease(far*1.5));
    const rad=at(chest,y,2)+movement;
    const z=at(chest,y,3)+f*rad;
    const clothed=x>74 || y>at(borders[0],x);
    // Keep the robe's pattern on its own surface, clear of the bowl.
    const mask=ease((f+.035)/.61)*ease((y-322)/30)*ease((722-y)/18)
      *(1-ease((y-600)/14)*ease((78-abs(x))/19));
    const u=626+clamp(x+Math.sign(x)*min(0,abs(f)-.54)*17,-128,133);
    return [(x+movement*sin(a)*.32)*age,y,z,u,y,mask*(clothed?1:.88),clothed?CLOTH:ETCHED,
      (.91+.1*max(0,f)-.28*gauss(x/88,(y-343)/21))*(1-crease*ease(f*2))];
  });
  c.round([-90,471,90],[6.4,6.1,5],DARK_GOLD,.75);
  c.round([-90,471,94],[2.1,2.3,2.6],GOLD,.84,10);
}

// Upper arm and forearm of the figure on the viewer's left.
function loweredArm(c:Carving) {
  // A single casting from the deltoid to the knuckles. In particular there
  // is no overlap between the forearm and the back of the hand at the wrist.
  const arm=[
    [353,-152,1,1,-21],[363,-155,26,41,-21],[381,-164,46,54,-18],
    [408,-178,52,60,-15],[446,-187,50,59,-12],[498,-193,48,53,-8],
    [554,-201,45,49,-2],[578,-205,44,53,2],
    [609,-210,46,69,24],[636,-217,44,67,68],[667,-231,37,56,119],
    [691,-238,32,51,148],[712,-238,37,36,179],[743,-238,42,29,203],
    [762,-239,43,24,218],[778,-243,36,18,222],[793,-243,27,13,225],[801,-243,1,1,226]
  ];
  c.surface(48,88,(a,t)=>{
    const y=interpolate(arm,t),u=sin(a),f=cos(a);
    const mid=at(arm,y),r=at(arm,y,2);
    const z=at(arm,y,4)+f*at(arm,y,3)+u*ease((y-713)/49)*23;
    const x=mid+u*r;
    const shoulder=(1-ease((y-395)/34))*6.46;
    const seam=1-.12*gauss((y-584-9*u)/4);
    const hand=ease((y-665)/57);
    return [x+shoulder,y,z+2*gauss((y-768)/25)*sin(u*14),626+mid+mix(sin(.77*a)*.95,u*.83,hand)*r,y,
      ease((f+.23-.23*hand)*1.94)*ease((y-361)/29)*(1-.10*hand),GOLD,.98*seam];
  });
}

function sleeve(c:Carving,epoch:Epoch) {
  const cuff=epoch===1;
  const profile=[
    [332,94,2,2,1],[341,112,24,48,0],[352,130,37,69,0],
    [372,150,45,79,0],[410,161,52,85,-2],[471,174,61,83,-4],
    [524,181,66,78,-2],[567,185,66,78,-1],[603,179,72,94,16],
    [650,170,73,98,50],[681,156,79,95,83],[702,150,89,76,102],
    [731,142,100,49,111],[752,149,73,18,103],[761,162,1,1,89]
  ];
  c.surface(81,85,(a,t)=>{
    const y=mix(329,761,t),f=cos(a),u=sin(a);
    const mid=at(profile,y),w=at(profile,y,2),bx=mid+w*u;
    const flute=sin(a*6.8+y*.022)+.49*sin(a*13+y*.039);
    const warp=y+pow(u+.54,2)*18;
    const hem=487+49*u+14*sin(3*a+.6);
    const relief=flute*ease((y-341)/49)*6.2+gauss((y-hem+6)/7)*11-9*gauss((y-hem-5)/5)
       +(sin(warp*.131)+.37*sin(.279*warp))*4.5*ease((warp-483)/72);
    const x=bx+u*relief;
    const z=at(profile,y,4)+(at(profile,y,3)+relief)*f;
    return [x,y,z,626+mid+(.68*sin(.93*a)+.14*sin(2.8*a))*w,clamp(y,363,694),.98*ease((f+.61)*1.59)*ease((y-342)/23)
      *ease((cuff?679:714)-y),CLOTH,1-.42*gauss((y-hem-7)/9)];
  });
  // Fall of brocade over the forearm.
  const curve:Knot[]=cuff ?
    [[192,590,24,42],[186,612,65,79],[162,579,107,66],[145,539,123,59],
     [119,502,140,53],[102,483,149,47],[89,473,156,40]]:
    [[214,618,33,33],[183,629,76,64],[151,645,131,71],[128,663,160,64],[112,678,185,53],[99,687,202,46]];
  const pts=new THREE.CatmullRomCurve3(curve.map(([x,y,z])=>new THREE.Vector3(x,y,z)),false,"catmullrom",.46);
  const radii=curve.map((p,i)=>[i,p[3]]);
  const up=new THREE.Vector3(0,1,0),u=new THREE.Vector3(),v=new THREE.Vector3();
  let prev=-1,mid=new THREE.Vector3(),dir=new THREE.Vector3(),r=0;
  c.surface(56,66,(a,t)=>{
    if(prev!==t){
      pts.getPoint(t,mid);pts.getTangent(t,dir);
      u.crossVectors(dir,up).normalize();
      v.crossVectors(u,dir).normalize();
      r=at(radii,t*(curve.length-1));prev=t;
    }
    const b=t+.048*sin(a*2)+.029*sin(3*a);
    const w=(r+4.8*sin(b*32)+2.1*sin(b*47)+6*gauss((t-.91)/.045))*cos(a);
    const h=(r*.86+5*sin(b*32))*sin(a);
    const x=mid.x+w*u.x+h*v.x,y=mid.y+w*u.y+h*v.y,z=mid.z+w*u.z+h*v.z;
    return [x,y,z,756+26*sin(a)+t*17,379+t*133+17*cos(a),.91,CLOTH,1-.36*gauss((b-.73)/.028)];
  });
  const end=curve.at(-1)!;
  c.round([end[0]+12,end[1]-5,end[2]-11],[17,end[3]*.83,end[3]*.83],DARK_GOLD,.43,25);
}

function seatedLegs(c:Carving,epoch:Epoch) {
  const knees=[
    [686,108,112,0],[707,241,159,2],[723,300,195,3],[746,335,221,4],
    [772,350,231,6],[798,362,243,9],[831,362,254,13],
    [863,358,255,11],[883,379,252,5],[893,386,251,2],[901,374,244,0],[914,260,175,0]
  ];
  c.surface(142,66,(a,t)=>{
    const y=mix(686,914,t),u=sin(a),f=cos(a),w=at(knees,y),x=w*u;
    const ax=abs(x), sy=sin(a*18+.7)+.42*sin(a*28);
    const yWrap=850-sq((ax-222)/18.8);
    const v=(y-yWrap)/sqrt(1+sq((ax-222)/170));
    const relief=gauss((ax-233)/93,(y-794)/72)*27+8*sin(v*.123)*gauss(v/70)
     +gauss(x/130,(y-850)/77)*9*sy+gauss((y-783)/66)*19*gauss((x+112)/75);
    const z=at(knees,y,3)+f*(at(knees,y,2)+ease(f*4)*relief)+16*gauss((x+233)/56,(y-798)/95)*ease(f*4);
    const skirt=ease((y-850)/43);
    // An independent patch under the lowered hand keeps both knees finished
    // on the other two castings when the hands are raised.
    const ux=abs(x)*.964-43*ease((.21-f)/.71);
    return [x+skirt*u*sy*12,y+skirt*sy*5,z+skirt*f*sy*9,
      626+ux,clamp(y,727,891),ease((f+.16)*3)*ease((y-705)/29)*ease((903-y)/14),
      CLOTH,.93-.28*gauss(x/102,(y-720)/25)];
  });
  // A bare foot rests across each folded knee. Delicate toe tips remain
  // visible above the opposite ankle.
  for(const side of [-1,1]){
    const lift=side===-1 ? 0:8;
    const curve:Knot[]=[[side*18,749+lift,182,21],[side*73,743+lift,201,30,20],
     [side*127,731+lift,195,21,18],[side*159,723+lift,173,16,17],[side*194,721+lift,146,8,12]];
    c.sweep(curve,GOLD,.82,21,4);
    for(let j=0;j<5;j++)c.round([side*(194-j*5),721+j*1.8+lift,142+j*7],[11-j*.62,7-j*.42,6],GOLD,.89,10);
  }
}


// Right palm on the knee. From the thumb side to the little finger each
// digit has its own metacarpal, proximal joint, tapered tip and raised nail.
function touchingEarth(c:Carving){
  loweredArm(c);
  for(let i=0;i<4;i++){
    const x=-221-i*17.2, y=[865,878,872,855][i], d=i-1.5;
    const w=i===3?7.8:9.2, cz=230-9.4*d-1.6*d*d;
    c.sweep([[x,756,cz-15,8],[x,778,cz,11,w+2],
      [x-.7,798,cz+4,w+1.1],[x+.6,819,cz+7,w+.9],
      [x+1,y-17,cz+1,w-.4,w*.94],[x+2,y-6,cz-3,w*.78,w*.77],
      [x+2.4,y-1,cz-5,w*.51],[x+2.6,y,cz-5,0]],GOLD,1-i*.038,14,3);
    c.round([x+1.6,y-13,cz+7.5],[w*.59,8,2.7],DARK_GOLD,.97,12);
  }
  c.sweep([[-214,737,213,10],[-202,757,235,13],[-196,778,243,11.5],[-194,801,245,10],
    [-194,814,242,7],[-195,818,239,0]],GOLD,.81);
}

function alms(c:Carving, bowl:boolean) {
  // Upturned palm. The four fingers support the bowl at different depths.
  c.sweep([[135,673,183,25,28],[109,681,201,29,31],[83,690,211,24,32],
    [58,699,220,22,33],[25,700,224,21,33],[6,702,224,17,31],[-7,700,223,5,20],[-8,700,223,.2,.2]],GOLD,.94,25,4);
  for(let j=0;j<4;j++){
    const off=(1.5-j)*14.4;
    c.sweep([[22,708-off*.2,224+off,8],[1,707-off*.23,225+off,8.9],
      [-23,702-off*.21,225+off,7.8],[-48-j*3,691-off*.29,223+off,7],
      [-59-j*3,686-off*.21,220+off,5],[-63-j*3,686-off*.21,219+off,0]],GOLD,.92-.075*j,12,3);
  }
  c.sweep([[85,685,224,15],[60,684,244,15],[32,679,259,11],[7,678,268,9],[-3,678,268,7],[-8,678,267,0]],GOLD,1.02,18);
  c.round([5,678,276],[8,5,2.4],DARK_GOLD,1,14);
  if(!bowl) return;
  c.lathe([[615,43],[622,43],[626,43],[631,46],[636,49],[644,54],[658,54],[667,51],[679,44],[692,27],[695,19],[695,0]],215,1,LAPIS,1,56);
  c.lathe([[615,40],[614,46],[616,48],[619,48],[620,42],[624,41],[625,45],[628,47],[630,47],[630,44]],215,1,GOLD,1,54);
  c.lathe([[616,0],[616,42],[626,42],[632,0]],215,1,DARK_GOLD,.47,50);
  for(let j=0;j<24;j++){const a=tau*j/24;c.round([54*sin(a),650,215+54*cos(a)],[1.7,1.8,1.7],GOLD,.95,7,a);}
  c.lathe([[679,43],[682,42],[688,38],[690,29],[693,0]],215,1,GOLD,1,50);
}

// Hands with an open palm or a teaching gesture. The local Y axis points
// towards the wrist, and the Z axis points away from the body.
function raisedHand(c:Carving,teaching:boolean) {
  const angle=teaching?.295:.065;
  const x0=teaching?-101:-191,y0=teaching?505:488,z0=teaching?173:162;
  const hand=(x:number,y:number,z:number):XYZ=>[x0+x*cos(angle)-y*sin(angle),y0+x*sin(angle)+y*cos(angle),z0+z];
  const stroke=(knots:Knot[],shade=1)=>c.sweep(knots.map(([x,y,z,w,d])=>[...hand(x,y,z),w,d]),GOLD,shade,16);
  // Rings run all the way from the fingers, round the elbow and back up
  // to the shoulder. pitch follows the bend, roll turns the palm inwards.
  // No tubes intersect at the wrist or the bend of the elbow.
  // [length, x, y, z, transverse radius, depth, pitch, roll]
  const arm=[
    ...[[-92,1,1],[-84,33,11],[-73,38,16],[-67,39.5,18.7],[-57,40.8,20.65],[-48,41,21],[-40,40.4,22],[-31,39,23],[-21,36,23.7],[-12,32,24],[-2,28,25],[0,28,25]]
      .map(([s,w,d])=>[s,...hand(0,s,0),w,d,0,angle]),
    ...(teaching ? [
      [10,-104,514,170,27,25,.21,.4],[44,-123,537,149,32,31,.54,.68],
      [96,-161,557,120,40,39,.82,.74],[134,-192,576,91,43,43,1.13,.55],
      [158,-204,586,68,44.5,44,1.38,.32],
    ] : [
      [10,-192,498,160,27,25,.16,.082],[44,-195,527,148,32,31,.53,.129],
      [86,-201,556,122,40,39,.86,.11],[119,-205,577,96,44,42,1.08,.08],
      [152,-208,587,68,46,44,1.38,.06],
    ]),
    [191,-209,592,38,47,45,1.62,.014],
    [219,-207,585,11,45,47,2.16,0],
    [245,-203,563,-2,45,48,2.85,0],
    [278,-197,531,-6,46,50,3.11,0],
    [313,-193,498,-8,48,53,PI,0],
    [365,-187,446,-12,50,59,PI,0],
    [407,-175,408,-15,52,60,PI,0],
    [434,-159,381,-18,46,54,PI,0],
    [459,-149,363,-21,26,41,PI,0],
    [479,-148,353,-21,1,1,PI,0],
  ];
  c.surface(66,174,(a,t)=>{
    const s=interpolate(arm,t),u=sin(a),f=cos(a);
    const pitch=at(arm,s,6),k=at(arm,s,7);
    const cx=at(arm,s),cy=at(arm,s,2),cz=at(arm,s,3);
    const lateral=at(arm,s,4)*u;
    // Modulate height and colour separately to retain the thenar fold,
    // transverse creases and carpal lines under glancing light.
    const creases=(1.68*gauss((s+62+.16*lateral-.008*sq(lateral))/2.1)*ease((17-lateral)/12)
       +1.07*gauss((s+51-.29*lateral-.005*sq(lateral))/2.1)*ease((lateral+28)/18)
       +1.47*gauss((lateral-3-.024*sq(s+25))/2.45)*gauss((s+31)/28))*ease(f*2.12)+
       1.16*gauss((s-4-.054*lateral)/2.26)+.8*gauss((s-9+.012*lateral)/2.37);
    const palm=8.5*gauss((lateral-20)/15,(s+34)/21)+4.1*gauss((lateral+21)/12,(s+34)/24);
    const depth=f*(at(arm,s,5)+palm-creases)+4*ease(-s/32)-5*gauss(lateral/20,(s+57)/22);
    const x=cx+cos(k)*lateral-sin(k)*sin(pitch)*depth;
    const y=cy+sin(k)*lateral+cos(k)*sin(pitch)*depth;
    const z=cz+cos(pitch)*depth;
    const skin=ease((-f+.18)*2.12)*ease((s-224)/59)*ease((y-361)/29);
    return [x,y,z,626+cx+Math.sign(a)*sin(.77*(PI-abs(a)))*at(arm,s,4)*.95,y,skin,GOLD,.94-.18*creases];
  });
  // The outer digits bend gradually towards the viewer. The middle
  // phalanges are slightly narrower than the two joints either side.
  for(let i=0;i<(teaching?3:4);i++){
    const x=-27+i*17.6,h=[133,151,157,146][i],bend=(i-1.7)*(teaching?9.1:4.7),w=i===0?7.89:9.11;
    const digit:Knot[]=[[x,-59,5,w+1.2],[x,-79,6,w+1.4]];
    const shape=[
      [.14,.18,1,1],[.28,.42,1.3,.957],[.35,.5,1.5,.921],[.418,.576,1.9,.963],
      [.55,.703,3.1,.918],[.641,.796,4.6,.875],[.721,.85,6.72,.894],
      [.853,.904,11.6,.821],[.929,.925,14.92,.66],[.979,.937,16.37,.458],[1,.94,16.9,0]
    ];
    for(const [f,b,z,r] of shape){
      digit.push([x+b*bend,-79-(h-79)*f,6+(z+i)*(teaching?.91:1),w*r,w*r*1.025]);
    }
    stroke(digit,1-.018*(3-i));
  }
  if(teaching){
    // The pads of the thumb and index meet. The space inside the circle
    // must remain open in front view and on the three-quarter orbit.
    stroke([[23,-61,6,11],[28,-82,10,10],[31,-98,13,8.8],[36,-105,17,8.95],
      [45,-109,20,8.4],[55,-108,23,8.3],[64,-102,26,8.2],[68,-93,28,7.71],
      [68,-87,29,6.61],[67,-83,29,4.61],[66,-81,29,0]]);
    stroke([[17,-19,8,16],[29,-33,16,15],[47,-48,22,12],[55,-54,23,11.64],
      [62,-61,25,11.33],[66,-74,28,9.1],[67,-80,29,8.31],[66,-84,29,5.9],[65,-86,29,0]]);
  } else {
    stroke([[20,-26,5,16],[33,-43,12,16],[50,-56,18,12.5],[60,-75,26,10.1],[65,-87,32,8],[66,-91,34,0]]);
  }
}

function turningWheel(c:Carving) {
  // The back of the left hand is visible. The fingers curl in towards
  // the chest, with the tip of the middle finger touching the other seal.
  c.sweep([[116,496,146,21],[98,478,160,27,24],[84,469,176,27,23],[66,457,184,32,21],
    [48,445,192,37,18],[38,438,193,36,17],[27,433,191,24,14],[14,428,189,0]],GOLD,.94,36,6);
  const fingers:Knot[][]=[
    [[86,458,168,14],[79,437,170,15],[71,413,174,13],[55,394,179,11],[39,388,181,10.1],
      [27,388,182,9.4],[19,390,182,7.9],[15,393,182,5.3],[13,395,182,0]],
    [[57,425,192,11],[39,422,196,10.6],[21,420,196,9.42],[8,413,194,9],
      [6,405,190,8.8],[9,398,185,8],[14,394,182,6.6],[19,392,182,0]],
    [[48,436,196,11],[24,434,201,10.3],[8,435,202,9.23],[-3,437,202,9.29],
      [-10,442,201,7.9],[-12,448,200,6],[-13,451,198,0]],
    [[40,450,195,10.6],[22,451,197,10.27],[8,454,194,9.09],[-2,459,189,8.5],
      [-10,461,183,7.5],[-13,461,177,5.79],[-14,460,172,0]],
    [[44,465,191,10],[28,466,191,9.17],[13,469,185,7.66],[3,471,178,7.87],
      [-4,470,171,6.39],[-6,468,167,4.57],[-6,467,163,0]]
  ];
  for(const knots of fingers)c.sweep(knots,GOLD,.94,18,4,[0,1,0]);
  const nail=(knots:Knot[])=>c.sweep(knots,DARK_GOLD,.96,12,3);
  nail([[6,406,198,0],[7,404,198,4.69,1.33],[10,398,192,4.6,1.7],[14,396,189,0]]);
  nail([[-1,437,211,0],[-5,439,210,5,1.7],[-11,443,208,4.89,1.6],[-12,445,207,0]]);
  nail([[1,458,197,0],[-4,460,197,4.9,1.6],[-11,462,190,4.36,1.6],[-12,462,188,0]]);
  nail([[6,470,186,0],[1,471,184,3.89,1.28],[-4,471,178,3.7,1.4],[-6,470,175,0]]);
}

// Two opposing courses of hollow, scalloped lotus petals in high relief.
// Every petal is an actual spatial surface with its own embossed centre.
function lotus(c:Carving) {
  c.lathe([[896,0],[896,359],[894,397],[900,415],[906,416],[915,405],[921,401],
    [956,378],[994,362],[1016,327],[1024,324],[1053,363],[1130,392],[1161,410],
    [1172,431],[1187,430],[1191,442],[1208,448],[1214,452],[1219,447],[1219,0]],0,.678,DARK_GOLD,.82,112);
  for(const [yy,ww] of [[904,418],[919,405],[1018,354],[1026,356],[1164,435],[1184,445],[1211,454]]) {
    c.lathe([[-5,ww-8],[-3,ww],[0,ww+1],[4,ww],[6,ww-6]],0,.679,GOLD,.95,100,yy);
  }
  for(const down of [false,true]){
    const n=down?21:20;
    for(let j=0;j<n;j++) {
      const rot=tau*j/n, special=down?-1:1;
      const front=cos(rot)>-.33;
      c.surface(front?23:11,front?17:9,(a,t)=>{
        const h=down ? t:1-t;
        const w=.36+.64*pow(sin(PI*pow(h,1.16)),.41);
        const p=a/PI;
        const angle=rot+p*w*PI/n*1.17;
        const y=(down?1022:1024)-special*(h*(down?139:104)+
          (gauss((h-.17)/.16)*-4+gauss((h-.78)/.19)*9)*(1-p*p));
        const radius=345+(down?72:43)*h+52*sin(h*PI)*pow(1-p*p,.61)
          +14*gauss(p/.86,(h-.955)/.079)+6.5*gauss((abs(p)-.83)/.13)
          -6.7*gauss((abs(p)-.71)/.10)+2.6*gauss(p/.27);
        const z=radius*cos(angle)*.705;
        const u=down?626+68*p*w:628+56*p*w;
        const v=down?1025+h*132:1018-h*93;
        return [sin(angle)*radius,y,z,u,v,.97,GOLD,.81+.21*sin(h*PI)-.21*pow(abs(p),4)];
      },false);
    }
  }
  for(const [r,y,count] of [[410,912,165],[438,1175,181]]) {
    for(let i=0;i<count;i++){
      const a=i*tau/count;
      if(cos(a)<-.37 || c.detail<.7)continue;
      c.round([r*sin(a),y,.684*r*cos(a)],[6.2,6.7,6],GOLD,1.03,8,a);
    }
  }
}

export function carveBronze(epoch:Epoch, detail=1) {
  const c=new Carving(detail);
  head(c,epoch);
  torso(c,epoch);
  sleeve(c,epoch);
  seatedLegs(c,epoch);
  if(epoch===0)touchingEarth(c);
  else raisedHand(c,epoch===1);
  if(epoch===1)turningWheel(c);
  else alms(c,epoch===0);
  lotus(c);
  return c.finish();
}

// Common workshop measurements for the other carvings. Their silhouettes,
// regalia and gestures are each specified in their own elevation.
export {Carving,head,torso,raisedHand,turningWheel,sleeve,lotus,seatedLegs,loweredArm,touchingEarth,alms,at,ease,mix,gauss};
export type {Knot,XYZ,Profile,Sample};
