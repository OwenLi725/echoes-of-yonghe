import {walkingAir} from "./air";
import {frameFigure} from "./foldAtDoor";
import * as T from "three";
import type {CatId} from "../../types/sanctuary";
import type {PainterlyAtmosphereUniforms} from "../celShaders";
import {Carver,mix,smooth,tau,type P} from "./carver";
import {contactShadow,groundTilt} from "./walker";
import {PawSteps} from "./pawSteps";
import {KittenSeat} from "./kittenSeat";
import type {Treads} from "./treads";

type Coat="calico"|"ginger"|"obsidian";
const cream="#fff0d1",rose="#ee9379",dark="#2c1a1a",ochre="#df912d",yellow="#ffd469";
const sides=[-1,1] as const;
const coatInk=1,eyeInk=2,brass=3,foot=4,tuft=5;

function fur(kind:Coat,atmosphere:PainterlyAtmosphereUniforms,blink:{value:number}){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>"palace-cats-courtyard-"+kind;
  mat.onBeforeCompile=s=>{
    s.uniforms.mistColor=atmosphere.uMistColor;
    s.uniforms.mist=atmosphere.uMistDensity;
    s.uniforms.blink=blink;
    s.vertexShader="attribute vec3 surface; varying vec3 furPosition; varying float pattern; uniform float blink;\n"+s.vertexShader.replace(
      "#include <begin_vertex>",`
      #include <begin_vertex>
      furPosition=position;pattern=surface.z;
      if(surface.z==2.){
        // Fold each eye around the cheek. The joint closes the eye, the
        // lid follows a shallow arch and covers the last glint of iris.
        float x=(abs(position.x)-.094)/.052;
        float height=.48+(.496-.014*x*x-.48)*blink+.008*(1.-blink);
        float base=.48+.008*(1.-.899*blink);
        transformed.y+=(height-base)/max(.101,1.-.899*blink);
        float y=height+(position.y-.488)*(1.-.899*blink);
        float scalp=.28+.182*sqrt(max(.01,1.-pow(abs(position.x)/.226,2.)-pow(abs(y-.478)/.191,2.)));
        transformed.z=mix(transformed.z,scalp+.005+.012*(position.z-.376),blink);
      }`);
    s.vertexShader=frameFigure(s.vertexShader);
    s.fragmentShader=`
      varying vec3 furPosition;
      varying float pattern;
      uniform vec3 mistColor;
      uniform float mist;
      uniform float blink;
      float spot(vec3 q,vec3 centre,vec3 size){
        return 1.-smoothstep(.946,1.042,length((q-centre)/size));
      }
    `+s.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float id=floor(pattern+.5);
      vec3 q=furPosition;
      if(id==2.){
        // The glints and pupil stay round behind a narrowing lid.
        // Reconstruct the cornea's projected coordinates from its
        // open surface, including the shallow arch of a closed eye.
        float hand=sign(q.x);
        vec2 lens=vec2((abs(q.x)-.094)/.052,(q.y-.488)/.054);
        float edge=length(lens);
        vec2 a=vec2(lens.x,lens.y*(1.-.899*blink)+(.1481-.2593*lens.x*lens.x)*blink);
        a.x+=.037;
        float r=length(a);
        float aa=clamp(fwidth(r)*.584,.012,.138);
        float v=1.-smoothstep(-.81,.71,a.y);
        vec3 pigment=${kind==="obsidian"?"vec3(.967,.459,.028)":kind==="ginger"?"vec3(.822,.321,.043)":"vec3(.227,.502,.297)"};
        vec3 edgeInk=vec3(.027,.011,.014);
        float needle=sin(59.*a.x+41.*a.y+r*33.)*.091+sin(93.*a.y-19.*a.x+r*57.)*.045;
        vec3 glass=pigment*(.39+.72*v+needle)+vec3(.146,.095,.037)*v*v;
        glass*=1.-.629*smoothstep(.708,.921,r);
        float pupil=length(vec2(a.x*1.094,a.y-.069));
        glass=mix(vec3(.012,.006,.014)+vec3(.036,.024,.021)*v*v,glass,smoothstep(.642-aa,.642+aa,pupil));
        glass+=vec3(.039,.052,.084)*smoothstep(.114,.768,a.y);
        glass+=vec3(.103,.057,.032)*(1.-smoothstep(.12,.348,length((a-vec2(.081,-.44))*vec2(.72,1.81))));
        glass=mix(glass,vec3(1.,.989,.906),1.-smoothstep(.158-aa,.158+aa,length(a-vec2(-.212*hand,.349))));
        glass+=vec3(.864,.73,.507)*(1.-smoothstep(.084-aa*.6,.084+aa*.6,length(a-vec2(.276*hand,-.285))));
        float line=smoothstep(.818-aa,.943+aa,edge+.042*lens.y+.177*blink);
        vec3 lid=${kind==="obsidian"?"vec3(.743,.425,.142)":"vec3(.039,.015,.013)"};
        diffuseColor.rgb=mix(mix(glass,edgeInk,line),lid,smoothstep(.573,.927,blink));
      }
      if(id==1.||id==4.||id==5.){
        vec3 ink=vec3(.034,.026,.036);
        vec3 ivory=vec3(1.,.873,.641);
        vec3 chestnut=vec3(.672,.228,.036);
        vec3 p=q+.004*sin(q.zxy*52.)+.002*sin(q.yzx*127.);
        float lifted=smoothstep(.26,.606,p.y);
        float bib=spot(p,vec3(0.,.326,.331),vec3(.119,.242,.252));
        float bare=spot(p,vec3(0.,.345,.496),vec3(.164,.121,.176));
        float tabby=0.;
        float stripes=.5+.5*cos(95.*p.x+3.6*sin(p.y*17.));
        stripes=smoothstep(.38,.85,stripes)*smoothstep(.538,.632,p.y);
        float flanks=smoothstep(.16,.84,cos(65.*p.z+3.42*sin(10.*p.y)));
        flanks*=smoothstep(.203,.42,p.y)*(1.-smoothstep(.092,.245,p.z));
        vec3 threads=vec3(1.);
        ${kind==="calico"?`
          float chest=max(spot(p,vec3(-.19,.677,.297),vec3(.27,.205,.235)),spot(p,vec3(.154,.34,-.146),vec3(.148,.19,.158)));
          float black=max(spot(p,vec3(.179,.593,.236),vec3(.145,.249,.236)),spot(p,vec3(-.095,.481,-.036),vec3(.191,.202,.181)));
          black=max(black,spot(p,vec3(.006,.381,-.279),vec3(.14,.129,.14)));
          threads=mix(ivory,chestnut*(1.-.28*max(stripes,flanks)),chest);
          threads=mix(threads,ink,black);
          if(id==5.)threads=mix(ink,chestnut,step(.31,sin(p.y*30.+p.z*17.)));
        `:kind==="ginger"?`
          threads=mix(vec3(.784,.279,.047),vec3(.951,.472,.16),lifted);
          threads=mix(threads,vec3(.353,.069,.018),max(stripes,flanks)*.61);
          threads=mix(threads,ivory,max(.83*bib,bare));
          if(id==5.)threads=mix(chestnut,vec3(.31,.089,.008),smoothstep(.33,.66,sin(41.*p.y+p.z*19.)));
          if(id==4.)threads=mix(ivory,threads,smoothstep(.09,.12,p.y));
        `:`
          threads=mix(ink,vec3(.019,.017,.028),lifted);
          threads=mix(threads,vec3(.081,.059,.059),bare);
          if(id==4.)threads=mix(ink*.51,ink,smoothstep(.12,.26,p.y));
        `}
        // Taper short strokes away from the muzzle and lay them along
        // the flank. Fade fine detail before the hairs alias together.
        vec2 tuft=vec2(p.x-.33*p.y+.52*p.z,p.z+.36*p.x+.17*p.y);
        float fibre=447.*tuft.x+9.*sin(tuft.y*26.+p.y*14.)+2.6*sin(p.y*47.-p.x*63.);
        float twill=sin(fibre)*.6+.4*sin(fibre*1.713+2.33*sin(tuft.y*93.));
        float fuzz=twill*(1.-smoothstep(.611,3.8,fwidth(fibre)));
        float tip=.5+.5*sin(p.z*738.+p.y*174.+3.*sin(p.x*219.));
        float soft=.962+.013*cos(tuft.y*153.+sin(tuft.x*191.)*2.)+(.034+.038*tip)*fuzz;
        diffuseColor.rgb*=threads*soft;
      }
    `).replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n if(id==2.)roughnessFactor=mix(.236,.88,blink);else if(id==3.)roughnessFactor=.26;")
      .replace("#include <opaque_fragment>",`
        float rim=1.-clamp(dot(normal,geometryViewDir),0.,1.);
        outgoingLight+=diffuseColor.rgb*(id==2.?.49:id==3.?.36:.19);
        if(id==1.||id==4.||id==5.){
          outgoingLight+=vec3(.15,.093,.048)*rim*rim*rim;
          ${kind==="obsidian"?"outgoingLight+=vec3(.066,.052,.05)*(.12+pow(rim,2.1));":""}
        }
        ${walkingAir("mistColor","mist")}
        #include <opaque_fragment>
      `);
  };
  return mat;
}

const sockets:[number,number,number,number][]=[
  [-1,0,.288,0],[0,0,.38,.202],[0,0,.349,-.261],[2,.036,.477,-.479],[3,.052,.662,-.489],
  [0,-.093,.254,.159],[5,-.102,.136,.152],[0,.093,.254,.159],[7,.102,.136,.152],
  [0,-.097,.261,-.159],[9,-.119,.123,-.176],[0,.097,.261,-.159],[11,.119,.123,-.176],
  [1,-.093,.48,.44],[1,.093,.48,.44],[1,-.149,.602,.286],[1,.149,.602,.286],
  [6,-.098,.058,.162],[8,.098,.058,.162],[10,-.098,.058,-.148],[12,.098,.058,-.148],
  [0,0,.329,.301],[1,-.059,.417,.461],[1,.059,.417,.461],
  [21,0,.253,.317],
];

function form(kind:Coat){
  const g=new Carver(true);
  const w="#ffffff",ink=kind==="obsidian",furred=ink?'#554044':'#ffe4c4';
  g.joint=0;
  g.dome(w,[0,.263,-.032],[.163,.168,.319],coatInk,36,21);
  g.dome(w,[0,.278,.138],[.156,.183,.166],coatInk,24,16);
  g.dome(w,[0,.259,-.192],[.157,.173,.145],coatInk,26,17);
  for(const s of sides){
    const x=s*.098;
    for(let i=0;i<2;i++){
      const j=(s>0?7:5)+i*4,z=i?-.16:.15;
      // Run the leg down inside the rounded heel. A high step folds
      // the back of the hock, so spread that bend over several rings.
      const bottom=17+(j-5)/2,high=sockets[j][2],low=sockets[bottom][2];
      // Keep the first rings over the planted heel when reaching down
      // from a ledge. Blend to the shoulder further up the shin.
      g.joint=(_x,y)=>[j,bottom,1-Math.max(0,(y-low)/(high-low))**1.239];
      g.loft(w,[[.042,.027,.026,x,z+.016],[.055,.041,.039,x,z+.013],
        [.066,.048,.045,x,z+.005],[.082,.045,.045,x,z+.003],
        [.103,.043,.043,x,z-.002],[.122,.046,.047,x,z-(i?.011:.004)],
        [.142,.049,.054,x,z-(i?.017:.006)],[.163,.054,.06,x,z-(i?.009:.002)],
        [.185,.061,.071,x,z+(i?.004:.003)],[.209,.067,i?.085:.072,x,z+.009],
        [.235,.069,i?.092:.074,x,z+.013],[.256,.065,i?.085:.07,x,z+.013],
        [.274,.059,.067,x,z+.009],[.291,.045,.054,x,z+.005],
        [.307,.021,.029,x,z],[.312,.003,.004,x,z]],foot,20);
      g.joint=j+1;
      g.dome(w,[x,.049,z+.027],[.059,.046,.081],foot,20,12);
      // A raised paw turns the sole towards the viewer. Keep the
      // coloured pads just above the plane of the planted toes.
      const pad=ink?"#bf7780":"#ed9891";
      if(!i)g.dome(pad,[x,.0093,z+.03],[.034,.0081,.029],0,14,7);
      for(const off of [-1.5,-.5,.5,1.5]){
        const u=x+off*.021,v=z+.083-off*off*.0059;
        g.dome(w,[u,.036,v],[.019,.024,.024],foot,12,8);
        if(!i)g.dome(pad,[u,.0162,v+.001],[.0091,.0076,.012],0,10,6);
      }
    }
  }
  g.joint=(_x,y,z)=>y<.482?[2,3,smooth(-.365,-.457,z)]:[3,4,smooth(.555,.718,y)];
  g.line(w,[[0,.349,-.261],[.018,.392,-.399],[.036,.477,-.479],[.041,.593,-.488],
    [.052,.662,-.489],[.113,.717,-.468],[.184,.696,-.451],[.207,.667,-.441]],
    [.065,.058,.052,.05,.051,.054,.046,.02],tuft,18,7);
  g.joint=4;
  g.dome(ink?w:cream,[.202,.665,-.441],[.035,.038,.038],ink?tuft:0,9,6);
  g.joint=0;
  g.loft("#b62826",[[.281,.148,.133,0,.174],[.32,.158,.126,0,.178],[.351,.154,.109,0,.188]],0,20,.009);
  g.loft("#e9a947",[[.283,.151,.135,0,.174],[.29,.153,.134,0,.176]],brass,34);
  g.loft("#e0b675",[[.337,.158,.119,0,.183],[.344,.158,.116,0,.185]],brass,34);
  for(let j=0;j<14;j++){
    const d=(j+.5)*tau/14;
    g.dome(ochre,[.159*Math.cos(d),.312,.181+.128*Math.sin(d)],[.0055,.0055,.0055],brass,8,6);
  }
  g.joint=21;
  g.line(ochre,[[-.014,.33,.302],[0,.272,.322],[.014,.33,.302]],.007,brass,6);
  g.joint=24;
  g.dome(yellow,[0,.253,.317],[.037,.038,.035],brass,12,8);
  g.loft(ochre,[[.249,.037,.035,0,.317],[.252,.039,.037,0,.317],[.255,.037,.035,0,.317]],brass,24);
  g.dome(dark,[0,.241,.35],[.0058,.0059,.004],0,10,7);
  g.line(dark,[[0,.241,.35],[0,.229,.345],[0,.217,.331]],.0017,0,6,2);
  g.dome("#fff6df",[-.014,.266,.347],[.004,.006,.003],0,9,6);
  g.joint=1;
  g.dome(w,[0,.478,.28],[.226,.191,.182],coatInk,32,20);
  for(const s of sides){
    g.dome(w,[s*.107,.432,.327],[.124,.107,.107],coatInk,18,11);
    // Blend the root into the skull. The pinna can swivel without
    // opening a line between the back of the ear and the crown.
    g.joint=(_x,y)=>[1,s>0?16:15,smooth(.543,.658,y)];
    const a=s*.154;
    g.loft(w,[[.466,.034,.038,s*.153,.261],[.489,.067,.057,s*.157,.267],
      [.518,.085,.069,s*.163,.273],[.55,.094,.074,s*.163,.275],
      [.585,.094,.069,a+s*.015,.270],[.638,.067,.045,a+s*.036,.265],
      [.702,.035,.03,a+s*.055,.259],[.744,.012,.017,a+s*.064,.256],[.754,.003,.003,a+s*.062,.256]],coatInk,22);
    const pinna=(u:number,v:number):P=>{
      const p=2*u-1;
      const t=v+.138*p*p*(1-v);
      const x=.165+.052*t+.061*p*(1-.973*t);
      const y=.575+.143*t;
      const z=.279-.024*t+(.068-.048*t)*Math.sqrt(1-.31*p*p)+.005*smooth(.337,.941,Math.abs(p))+.013*smooth(.414,.91,t);
      return [s*x,y,z];
    };
    g.patch(16,16,ink?"#b26861":"#e99784",0,(u,v)=>{
      const [x,y,z]=pinna(u,v);
      const rim=smooth(.173,.477,Math.abs(u-.5));
      return [x,y,z,.571+.26*v+.218*rim+.069*Math.sin(13*u+2*v)];
    },false);
    for(const edge of [0,1]){
      const arc=Array.from({length:9},(_,i)=>pinna(edge,i/8));
      g.line(w,arc,[.004,.0085,.009,.009,.008,.007,.0065,.005,.002],coatInk,7,2);
    }
    const tone=ink?"#d59783":"#ffe4bf";
    for(let i=0;i<5;i++){
      const u=.097+.046*i,h=.266+.053*Math.sin(i*2.7);
      const arc=Array.from({length:5},(_,j)=>{
        const t=j/4,[x,y,z]=pinna(u+.21*t*t,.121*i/4+h*t);
        return [x,y,z+.004+.004*Math.sin(Math.PI*t)] as P;
      });
      g.line(tone,arc,[.0048,.005,.0033,.002,.00027],0,6,2);
    }
    g.joint=1;
    g.dome(furred,[s*.044,.420,.439],[.061,.046,.039],0,16,8,.11*s,.23);
    for(let j=0;j<5;j++){
      const y=.422+.013*Math.sin(j*2.4),x=.061+.017*Math.cos(j*2.4);
      const z=.439+.039*Math.sqrt(Math.max(.01,1-((x-.044)/.061)**2-((y-.42)/.046)**2));
      g.dome(ink?"#a48378":"#c9876a",[s*x,y,z],[.0027,.0027,.0018],0,6,4);
    }
    g.joint=x=>[1,s>0?23:22,smooth(.057,.195,Math.abs(x))];
    for(let j=0;j<3;j++){
      const height=.43-j*.014;
      g.line(ink?'#c3b59d':'#917962',[[s*.056,height,.466],[s*.142,height+.013-.014*j,.467],
        [s*.239,height+.024-.029*j,.427],[s*.286,height+.034-.048*j,.396]],
        [.0023,.002,.0017,.0006],0,4,2);
    }
    g.joint=1;
    g.line(ink?"#e6c4a7":"#532b27",[[0,.414,.479],[s*.022,.4,.477],[s*.052,.406,.479]],.0037,0,6,3);
    g.joint=s===1?14:13;
    // The eyes follow the actual scalp, including the foreshortening at
    // the outer corners. A second ellipsoid would sit proud in profile.
    const cornea=(x:number,y:number)=>{
      const r=(x-s*.094)/.052,h=(y-.488)/.054;
      return .28+.182*Math.sqrt(Math.max(.01,1-(x/.226)**2-((y-.478)/.191)**2))
        +.014*Math.max(0,1-r*r-h*h);
    };
    g.patch(44,8,w,eyeInk,(u,v)=>{
      const f=.001+.999*v,a=tau*u;
      const x=.094*s+Math.sin(a)*.052*f,y=.488+Math.cos(a)*.054*f;
      return [x,y,cornea(x,y)+.003]
    },true);
    g.joint=1;
  }
  g.loft(ink?'#b36c63':rose,[[.414,.004,.004,0,.481],[.433,.026,.019,0,.476],[.443,.023,.017,0,.476],[.445,.001,.001,0,.475]],0,9);
  const geo=g.geometry();
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,.34,0),1.06);
  return geo;
}

export class TempleCatRig{
  readonly group=new T.Group();
  readonly body:T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
  private readonly bones:T.Bone[]=[];
  private readonly blink={value:0};
  portrait=false;
  private nuzzle=0;
  private flick=0;
  private cheek=0;
  private stroke=0;
  private tilt=0;
  private lift=0;
  private answer=0;
  private bell=0;
  private velocity=0;
  // Touch coordinates belong to this portrait alone. Keep the last
  // pressure while a finger lifts, then release it with the purr.
  press(x:number,y:number){
    this.stroke=Math.max(-1,Math.min(1,x*1.396));
    this.tilt=Math.max(-1,Math.min(1,y));
  }
  private lids(amount:number){
    this.blink.value=amount;
    for(const i of [13,14])this.bones[i].scale.y=1-amount*.899;
  }
  openForPhoto(){
    const moment=this.blink.value;
    this.lids(moment>.745?1:0);
    return ()=>this.lids(moment);
  }
  private readonly seed:number;
  private readonly shadow:T.Mesh=contactShadow();
  constructor(id:CatId,coat:Coat,atmosphere:PainterlyAtmosphereUniforms){
    this.seed=coat==="ginger"?1.9:coat==="calico"?.41:3.44;
    this.group.name=id;
    this.body=new T.SkinnedMesh(form(coat),fur(coat,atmosphere,this.blink));
    this.body.receiveShadow=this.body.castShadow=true;
    for(const [parent,x,y,z] of sockets){
      const b=new T.Bone();
      if(parent<0){this.body.add(b);b.position.set(x,y,z)}
      else{
        const [,u,v,w]=sockets[parent];
        this.bones[parent].add(b);b.position.set(x-u,y-v,z-w);
      }
      this.bones.push(b);
    }
    this.body.updateMatrixWorld(true);
    this.body.bind(new T.Skeleton(this.bones));
    const base=this.shadow;base.position.y=.029;base.scale.set(.66,1,.95);
    this.group.add(this.body,base);
  }
  settleForPortrait(){
    this.nuzzle=this.flick=0;
    this.seat.reset();
    this.lids(0);
    this.cheek=this.stroke=this.tilt=this.lift=this.answer=this.bell=this.velocity=0;
    this.portrait=true;
  }
  readonly seat=new KittenSeat();
  private feet?:PawSteps;
  prints(write:Parameters<PawSteps["print"]>[0]){this.feet?.print(write)}
  onPaving(stones?:Treads){
    if(!this.feet){
      this.feet=new PawSteps(this.body.geometry,sockets);
      this.shadow.geometry=this.feet.shade;
      this.shadow.position.set(0,0,0);this.shadow.scale.setScalar(1);
    }
    const strip=this.feet.grade(this.group,stones);
    groundTilt(this.group,this.shadow,strip);
    this.body.quaternion.copy(this.shadow.quaternion);
    this.shadow.quaternion.identity();
  }
  animate(elapsed:number,purr:number,moving:boolean,dt=1/60,rest=false,look=0,near=0,reply=0,linger=false){
    const b=this.bones,t=rest?this.seed:elapsed+this.seed;
    if(moving&&!this.feet&&!this.portrait)this.onPaving();
    this.feet?.step(this.group,dt,rest);
    const trot=this.feet?.effort??0;
    if(rest||this.portrait)this.seat.reset();
    const sit=this.seat.step(dt,!!(linger&&!moving&&!rest&&!this.portrait&&this.feet?.canSit(this.group)),this.seed);
    this.nuzzle=mix(this.nuzzle,smooth(0,.54,purr),rest?1:-Math.expm1(-18.49*dt));
    const pet=this.nuzzle;
    // Integrate the extra swish. Changing angular velocity must not
    // move the tip to an unrelated point in the cycle on first contact.
    if(!rest)this.flick=(this.flick+3.4*pet*dt)%tau;
    const phase=this.feet?.phase??0;
    const swing=Math.sin(phase),rise=Math.cos(phase*2);
    b[0].position.y=.289+.012*rise*trot+.004*Math.sin(t*2.8);
    b[0].rotation.set(.05*rise*trot,.034*swing*trot,-.022*trot*Math.cos(phase));
    // A guide watches the path. On stairs counter the shoulders' pitch
    // so the face still points along the next tread.
    const tip=this.feet?this.body.rotation.x:0;
    const rate=rest?1:-Math.expm1(-12*dt);
    this.answer=mix(this.answer,rest||moving||this.portrait?0:reply,rate);
    this.cheek=mix(this.cheek,rest?0:this.stroke*pet,rate);
    this.lift=mix(this.lift,rest?0:this.tilt*pet,rate);
    const rub=this.cheek,answer=this.answer*(1-trot)*(1-pet);
    b[1].position.x=.037*rub;
    b[1].rotation.set(-.16*near*(1-trot)-.21*pet+.047*Math.cos(t*2.7)+(.067-.033*rise-.72*tip)*trot
      -.208*answer+.089*this.lift,
      (.62+.613*sit)*look+(.185-.142*sit)*Math.sin(1.73*t)*(1-trot)+.138*rub,
      .067*Math.sin(t*1.14)+pet*.19*Math.sin(6*t)-.227*rub+.088*answer);
    // The brass bell hangs independently from the cord. Bound the
    // integration step even on a delayed first frame after a pause.
    if(rest){this.bell=this.velocity=0}
    else{
      const swing=.258*Math.sin(phase-.42)*trot+.143*rub+.057*answer;
      for(let span=Math.min(.09,dt);span>0;){
        const h=Math.min(.008,span);
        this.velocity+=((swing-this.bell)*226-12.87*this.velocity)*h;
        this.bell+=this.velocity*h;
        span-=h;
      }
    }
    b[21].rotation.set(-.066*trot,0,this.bell);
    const turn=this.portrait?1:.37*(1-trot);
    b[2].rotation.set(-.18*trot+.044*turn,.79*turn+(.59-.38*turn)*Math.sin(1.91*t),(this.portrait?1.162:.68)*turn+.22*Math.cos(1.75*t));
    b[3].rotation.set(.16*Math.sin(t*2.3)+.52*trot,.08,.32*Math.sin(t*2.7+.67)+(this.portrait?.128:0));
    b[4].rotation.set(.17,.39*Math.cos(t*3.1),.47*Math.cos(t*2.81+(rest?0:this.flick)+1.3));
    this.seat.pose(b,t);
    if(this.feet)this.feet.pose(this.group,this.body.quaternion,b,sit);
    else for(let i=0;i<4;i++){
      const j=5+i*2;
      // Let the chest breathe without lifting a resting foot. The
      // lowest point is a pad in front and the fur of the heel behind.
      const riseAtRest=b[0].position.y-sockets[0][2]+(i<2?.0012:.003);
      b[j].position.y=sockets[j][2]-sockets[0][2]-riseAtRest;
      b[j].rotation.x=b[j+1].rotation.x=0;
    }
    const blink=rest?0:Math.pow(Math.max(0,Math.cos(t*2.09)),154);
    const soft=smooth(.879,.982,Math.cos(.99*t))*sit;
    b[1].rotation.x+=.095*soft;
    this.lids(Math.max(blink,smooth(0,.763,pet),.963*answer,.976*soft));
    for(const s of sides){
      const i=s>0?16:15;
      const twitch=rest?0:.211*Math.pow(Math.max(0,Math.cos(t*3.4+i-2)),19);
      const flatten=pet*.098+.211*Math.max(0,rub*s);
      b[i].rotation.set(twitch-.194*flatten,s*(.092*answer+.178*flatten),-s*(flatten+.051*answer));
      const tremor=rest?0:.022*Math.sin(t*5.17+.393*s);
      b[s>0?23:22].rotation.set(0,-s*(.113*pet+.126*rub*s+.098*answer+tremor),s*(.076*pet+tremor));
    }
  }
  dispose(){this.feet?.shade.dispose();this.body.skeleton.dispose();this.body.material.dispose();this.body.geometry.dispose()}
}
