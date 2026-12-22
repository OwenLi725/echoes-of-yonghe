import {CatmullRomCurve3,Vector3} from "three";
import type {AvatarPublicLook as Look} from '../../types/sanctuary';
import {mantle,vestmentColors} from './vestments';
import {skinPaint} from './likeness';
import {getOutfitPalette} from '../../state/avatarStudio';
import {Carver,gradient,mix,sat,smooth,tau,type P,type Section} from './carver';
import {GOLD,JEWEL,SKIN,THREAD,CREST,SILK,EMBROIDERY,LINEN,TWILL} from './wardrobe';
import {hang} from "./ornament";
import {wrist as stringBeads} from "./bracelet";
import {palm} from "./fingers";
import {holding,workingHand,paperGrip} from "./holding";
import {silkBow} from "./knotwork";
import type {Role} from './figure';

const pair=[-1,1] as const;
const ivory='#fff1cf',jade='#39afa1',gold='#ffdb85',bronze='#c3873e';
interface Dye {
  silk:string; dawn:string; lower:string; lining:string; trim:string; knot:string; cuff:string;
  print:number; monk:boolean; fitted:boolean; cloud:boolean; coat:boolean; imperial:boolean;
}
export function selectDyes(l:Look,role:Role|undefined,monk:boolean):Dye{
  const o=getOutfitPalette(l.outfitColor);
  const kind=({celadon:0,cinnabar:1,moonIvory:2,lapis:3,obsidianGold:3,giltAmber:2})[l.outfitColor];
  const vest=vestmentColors(role,l);
  const silk=monk?vest.silk:({
    celadon:'#40988b',cinnabar:'#b12d30',moonIvory:'#f2e1bd',lapis:'#365b8e',obsidianGold:'#292231',giltAmber:'#ce872e',
  })[l.outfitColor];
  const lower=monk?vest.skirt:({
    celadon:'#19434b',cinnabar:'#541b2e',moonIvory:'#647c70',lapis:'#172944',obsidianGold:'#14161e',giltAmber:'#7c3027',
  })[l.outfitColor];
  const lining=monk?vest.belt:gradient(lower,'#190e23',.49);
  const trim=monk?vest.selvedge:kind===2?'#b04330':o.accent;
  return {silk,lower,lining,trim,monk,print:SILK+kind,dawn:monk?'#dc7921':gradient(silk,'#fff6db',.26),
    knot:monk?'#75242a':kind===0?'#184853':kind===2?'#ac382b':'#edd49a',cuff:monk?vest.skirt:lower,
    fitted:l.outfit==='newChinese',cloud:l.outfit==='hanfuCape',coat:l.outfit==='trenchCoat',imperial:l.outfit==='imperialBroca'}
}

const chest=(_x:number,y:number,_z:number):[number,number,number]=>[0,2,smooth(1.03,1.43,y)];
export function slippers(g:Carver,p:Dye,look:Look,s:number){
  const x=.118*s,n=g.simple?10:20,i=s>0?11:14;
  const boot=p.coat||p.imperial;
  const shade=boot?'#452a27':p.monk?'#493227':p.lining;
  g.joint=(_x,y)=>[i,i+1,smooth(.638,.461,y)];
  const leg:Section[]=[
    [.089,.068,.072,x],[.168,.073,.077,x],[.263,.08,.09,x],[.308,.078,.081,x,-.009]
  ];
  if(p.fitted&&!p.monk)leg.push([.383,.071,.069,x],[.47,.062,.062,x,.012],
    [.535,.055,.056,x,.012],[.628,.037,.033,x,.009],[.736,.018,.021,x,.006]);
  else leg.push([.337,.063,.061,x,-.006],[.363,.031,.032,x,.009],[.371,.002,.004,x,.008]);
  g.loft(boot?p.lower:p.fitted?ivory:p.lining,leg,0,n,.015);
  g.joint=i+1;
  if(boot){
    g.loft(shade,[[.114,.083,.1,x],[.223,.098,.107,x],[.338,.101,.109,x,-.008],[.347,.105,.12,x,-.009],[.375,.084,.085,x,-.004],[.409,.067,.068,x,.002],[.425,.057,.055,x,.005]],0,n);
    g.loft(bronze,[[.327,.105,.118,x,-.009],[.339,.107,.122,x,-.009]],GOLD,n);
    const welt=gradient(shade,bronze,.33);
    const leather=gradient(shade,"#140c1e",.59);
    g.loft(leather,[[.182,.093,.113,x,.005],[.217,.104,.115,x,.003]],0,n);
    for(const y of [.186,.209]){
      g.loft(welt,[[y,.105,.117,x,.005],[y+.004,.105,.117,x,.005]],THREAD,n);
    }
    g.line(welt,[[x+.088*s,.215,.044],[x+.091*s,.267,.041],[x+.094*s,.329,.038]],.005,0,6,2);
    g.dome(bronze,[x+.091*s,.202,.058],[.013,.022,.02],GOLD,8,5);
    g.dome(leather,[x+.099*s,.202,.062],[.009,.014,.014],0,7,4);
    // The leather ends below the bend. A trouser leg continues into the
    // opening of a short coat. Above the knee it follows the thigh.
    if(p.coat){
      g.joint=(_x,y)=>[i,i+1,smooth(.615,.448,y)];
      g.loft(p.lower,[
        [.355,.069,.071,x],[.417,.073,.073,x,.004],[.479,.071,.069,x,.011],
        [.521,.072,.068,x,.013],[.567,.069,.071,x,.012],[.712,.079,.078,x,.006],
        [.837,.071,.073,x],[.921,.042,.044,x],
      ],0,n,.019);
    }
  }
  g.joint=i+2;
  g.loft('#563632',[[.007,0,0,x,.069],[.007,.013,.15,x,.069],[.011,.093,.181,x,.064],[.046,.106,.193,x,.068],[.052,.102,.191,x,.067]],0,n);
  g.loft('#d9b78b',[[.042,.107,.194,x,.067],[.056,.107,.194,x,.067]],0,n);
  g.loft(shade,[[.05,.105,.193,x,.067],[.087,.11,.192,x,.067],[.11,.102,.191,x,.064],
    [.127,.097,.173,x,.056],[.145,.083,.139,x,.026],[.18,.085,.101,x,.004],[.198,.072,.077,x,0]],0,n);
  if(!p.monk){
    g.line(p.trim,[[x-.082,.097,.188],[x-.029,.131,.202],[x,.137,.219],[x+.025,.131,.202],[x+.082,.097,.188]],.006,THREAD,6,2);
    g.loft(boot?bronze:p.dawn,[[.169,.089,.112,x,.014],[.181,.088,.106,x,.01]],boot?GOLD:0,n);
    if(!boot){
      const band=gradient(shade,p.trim,.74);
      for(const side of pair){
        g.line(band,[[x,.13,.201],[x+.047*side,.123,.191],[x+.052*side,.128,.163],
          [x+.021*side,.14,.179],[x,.135,.196]],[.005,.006,.007,.006,.005],THREAD,5,2);
      }
      g.dome(gold,[x,.136,.193],[.017,.014,.016],GOLD,9,5);
      g.dome(p.silk,[x,.145,.198],[.011,.009,.01],JEWEL,7,5);
    }
  }
}

// Long garments have three layers. An unbroken inner dress lets the
// two weighted front panels part naturally over the forward knee.
function hemline(g:Carver,p:Dye){
  const {monk,fitted,coat,cloud,imperial}=p;
  const low=g.simple,N=low?34:68;
  const length=coat?.56:fitted?.725:cloud?.866:monk?.882:imperial?.846:.839;
  const base=1.129-length;
  const bell=coat?.148:fitted?.202:cloud?.266:monk?.231:.196;
  const hue=monk?p.lower:fitted?p.lower:p.silk;
  // Four dyes share each of the skirt, cloud cape and sleeve patterns.
  // The fractional part of a paint number is reserved for cloth motion.
  const code=monk?LINEN:coat?TWILL:EMBROIDERY+(fitted?0:cloud?4:imperial?8:12)+(p.print-SILK);
  const under=monk?'#7b2928':coat?'#403744':fitted?'#f4e9cc':p.lining;
  const point=(u:number,t:number,add=0,underside=false):[number,number,number,number,number,number]=>{
    const a=tau*(u-.5),f=1-t;
    const pleat=Math.cos(11*a+.51*f)+Math.cos(17*a-f*.75)*.58+.45*Math.sin(7*a+.69*t);
    const fold=pleat*f*(fitted||cloud?.015:.009);
    const scallop=f*f*(.021*Math.cos(4*a+.16)+.013*Math.sin(7*a));
    const cut=underside?0:coat?.175*Math.pow(Math.max(0,Math.cos(a)),8)*f*f:
      fitted?.052*Math.sin(3*a+.67)*f*f:monk?.055*Math.cos(a-.8)*f:0;
    // Gather the two skirts under the braid. Allow for both spine sway and
    // cloth movement so no stitch shines through the lower edge of the sash.
    const tuck=smooth(.177,.021,length*f);
    const w=.229+f*bell+.021*Math.sin(Math.PI*t)+fold+add-.031*tuck;
    const d=.193+f*(bell*.806+.037)+.017*Math.sin(Math.PI*t)+fold+add-.035*tuck;
    const x=w*Math.sin(a),y=base+t*length+scallop+cut,z=d*Math.cos(a)-f*.031;
    return [x,y,z,.8+.19*Math.sin(Math.PI*t)+fold*6.9,3.47*u,1.28*t];
  };
  // The hem has an additional response to the two leg positions.
  // It spans the centre continuously when the feet exchange the lead.
  g.joint=19;
  const anchor=g.count;
  const drop=fitted?.097:cloud?.058:coat?.092:.044;
  g.patch(N,4,under,0,(u,t)=>point(u,mix(-drop,coat?.42:.137,t),-.029,true),true);
  g.patch(N,low?12:21,hue,code,(u,t)=>point(u,t),true);
  const welt=(a:number,b:number,tint:string,k=0,delta=.006)=>{
    g.patch(N,1,tint,k,(u,t)=>point(u,mix(a,b,t)/length,delta),true)
  };
  welt(0,.036,p.lining);welt(.008,.018,monk?p.trim:gold,THREAD,.01);
  welt(.033,.041,p.trim,THREAD);
  if(!monk&&!coat){
    welt(.043,.077,fitted?p.silk:p.lower,p.print);
    welt(.076,.084,gold,THREAD);
  }
  const stripe=(s:number,w:number,tint:string,k:number,add=.009)=>{
    g.patch(2,low?12:21,tint,k,(u,t)=>point(.5+s+(u-.5)*w*(1-.24*t),t,add));
  };
  if(monk){
    const border=gradient(p.lower,p.lining,.33);
    welt(.044,.107,border);
    welt(.098,.107,p.trim,THREAD,.011);
    for(let i=0;i<8;i++)stripe((i+.13)/8-.45,.0053,border,0);
    stripe(.045,.031,border,0);
    stripe(.052,.004,p.lining,0,.012);
  }
  if(imperial||coat){
    stripe(0,.049,p.lower,0);
    for(const s of pair)stripe(.024*s,.004,coat?bronze:gold,THREAD,.013);
  }
  if(fitted||cloud){
    // A scalloped overskirt, indigo on the reverse with hand-piped edges.
    const outer=(u:number,v:number,off:number)=>{
      const start=.317+.21*Math.pow(Math.cos(Math.PI*(u-.5)),8)+.034*Math.cos(10*Math.PI*u);
      const t=mix(start,1.008,v);
      return point(u,t,off+.027*(1.-t));
    };
    g.patch(N,low?8:13,fitted?p.silk:p.lower,p.print,(u,v)=>outer(u,v,.014),true);
    for(const [a,b,col] of [[0,.038,p.lining],[.034,.059,gold],[.067,.09,p.trim]] as const){
      g.patch(N,1,col,THREAD,(u,v)=>outer(u,mix(a,b,v),.021),true)
    }
  }
  for(let i=anchor;i<g.count;i++)g.surface[3*i+2]+=.25;
  if(!coat&&!monk)silkBow(g,p,length,bell);
}

const shape=[
  [.986,.21,.15],[1.04,.207,.159],[1.136,.188,.151],[1.21,.197,.16],[1.305,.218,.17],
  [1.398,.232,.169],[1.453,.239,.159],[1.49,.215,.15],[1.535,.157,.124],[1.566,.113,.101],
];
const surface=(y:number)=>{
  let i=1;
  while(i<shape.length-1&&shape[i][0]<y)i++;
  const a=shape[i-1],b=shape[i],t=sat((y-a[0])/(b[0]-a[0]));
  return [mix(a[1],b[1],t),mix(a[2],b[2],t)];
};
function front(x:number,y:number,off=.008){
  const [w,d]=surface(y);
  return d*Math.sqrt(Math.max(0.,1-x*x/(w*w)))+off
}

function collar(g:Carver,p:Dye,look:Look){
  const {monk,coat,fitted,cloud,imperial}=p,low=g.simple,n=low?26:50;
  g.joint=chest;
  const neck=monk?'#e88628':p.dawn;
  const silk=monk?gradient(p.lower,p.silk,.364):p.silk;
  const material=monk?LINEN:coat?TWILL:p.print;
  g.loft(silk,shape as Section[],material,n,.009,0,1.83);
  g.loft(neck,[[1.491,.171,.151],[1.54,.152,.135],[1.575,.13,.122],[1.605,.123,.113]],0,n);
  // Turn the silk back into the collar. The rim must meet the neck
  // around the entire opening, including in a view down from the steps.
  g.loft(monk?'#fa9b34':ivory,[[1.584,.132,.122],[1.606,.124,.117],
    [1.61,.118,.111],[1.608,.099,.093],[1.601,.087,.087]],0,n);
  if(!monk)g.loft(p.lower,[[1.566,.139,.128],[1.585,.134,.124]],0,n);
  const band=(sign:number,offset:number,tint:string,w:number,key:number,layer:number,short=false)=>{
    g.patch(4,low?8:14,tint,key,(u,t)=>{
      const y=mix(1.55,short?1.357:1.12,t);
      const from=short?.103:.102,to=short?0:.194;
      const x=(mix(from,-to,t)+offset+w*(u-.5))*sign;
      return [x,y,front(x,y,layer+.007*Math.sin(u*Math.PI)),.85+.15*Math.sin(u*Math.PI),u,t]
    });
  };
  if(coat&&!monk){
    // A stand collar under the notched lapels. Draft the whole notch on
    // the breast curve, so its ends meet even over a moving shoulder.
    const fold=gradient(p.silk,p.lower,.491);
    const binding=gradient(p.trim,bronze,.366);
    g.patch(10,10,ivory,0,(u,t)=>{
      const y=mix(1.304,1.561,t),x=(u-.5)*(.251*t+.015);
      return [x,y,front(x,y,.017),.847+.142*Math.cos(x*17)-.2*t];
    });
    const m=g.simple?11:22;
    for(const s of pair){
      const panel=(q:number,t:number,offset:number):P=>{
        const y=mix(1.247,1.557,t);
        const inner=.001+.112*t,edge=.21*(1-.82*(1-t)**1.93);
        const cut=.049*Math.max(0,1-Math.abs(t-.689)*12);
        const x=s*mix(inner,edge-.069*smooth(.793,1,t)-cut,q);
        return [x,y,front(x,y,.038+.021*Math.sin(q*Math.PI)+offset)];
      };
      const lapel=(q:number,v:number,raise=0)=>{
        const t=.5-.5*Math.cos(v*Math.PI);
        return panel(q,t,raise);
      };
      g.patch(6,m,fold,0,(q,v)=>[...lapel(q,v),.791+.226*(1-q)]);
      for(const a of [.013,.916])g.patch(1,m,a<.1?binding:p.lower,a<.1?THREAD:0,
        (q,v)=>lapel(a+q*.066,v,.005));
      g.line(gradient(p.silk,p.trim,.167),[lapel(.064,.61,.007),
        lapel(.631,.643,.006),lapel(.946,.683,.008)],[.005,.006,.002],0,6,2);
      for(let i=0;i<2;i++){
        const y=1.221+.078*i,x=s*.104;
        const z=front(x,y,.015);
        g.dome(p.lining,[x,y,z],[.023,.023,.012],0,10,7);
        g.dome(bronze,[x,y,z+.008],[.019,.019,.011],GOLD,10,7);
        g.dome(binding,[x,y,z+.015],[.013,.013,.006],THREAD,9,6);
      }
    }
    // Rounded, split storm flap with top stitching on the lower edge.
    const flap=(u:number,t:number,d=0):P=>{
      const a=(u-.5)*2.957;
      const h=1.291+.052*Math.abs(Math.sin(a))+.046*Math.exp(-104*a*a);
      const y=mix(h,1.548,t);
      const [w,r]=surface(y);
      const off=.014+.029*(1-t)+.009*Math.sin(7*a+t*.53)+d;
      return [(w+off)*Math.sin(a),y,-(r+off)*Math.cos(a)];
    };
    const n=low?21:40;
    g.patch(n,low?6:13,fold,0,(u,t)=>[...flap(u,t),.892+.066*Math.cos(u*13+t)+.135*t]);
    g.patch(n,1,p.lower,0,(u,t)=>flap(u,t*.058,.004));
    g.patch(n,1,binding,THREAD,(u,t)=>flap(u,.075+t*.013,.004));
    g.dome(bronze,[0,1.397,-.207],[.021,.021,.011],GOLD,low?7:11,6);
    g.dome(binding,[0,1.397,-.216],[.014,.014,.008],THREAD,low?7:10,5);
  }else if(!fitted||monk){
    for(const s of [-1,1]){
      const right=s===1;
      const trim=monk?'#e88f2d':p.trim;
      band(s,0,ivory,.073,0,.021,!right);
      band(s,.023,trim,monk?.072:.047,0,.031,!right);
      band(s,.054,monk?'#b14322':p.lower,.019,0,.037,!right);
      if(!monk)band(s,.058,bronze,.007,THREAD,.043,!right);
    }
  }else{
    const piped=(xOffset:number,c:string,r:number)=>{
      const points:P[]=[[.001,1.561],[.001,1.445],[.051,1.359],[.13,1.295],[.177,1.165]].map(([x,y])=>[x+xOffset,y,front(x+xOffset,y,.014)]);
      g.line(c,points,r,0,low?5:8,3);
    };
    piped(0,p.lower,.013);
    piped(-.006,p.trim,.005);
    for(let j=0;j<3;j++){
      const x=[0,.04,.121][j],y=1.472-j*.084;
      for(const s of pair){
        const v:P[]=[];
        for(let i=0;i<=8;i++){
          const a=tau*i/8,X=x+s*(1-Math.cos(a))*.023,Y=y+Math.sin(a)*.012;
          v.push([X,Y,front(X,Y,.03)]);
        }
        g.line(p.lower,v,.006,0,5);
      }
      g.dome(gold,[x,y,front(x,y,.036)],[.016,.014,.012],GOLD,8,6)
    }
  }
  if(cloud||imperial||fitted&&!monk){
    // The outer quarter of the cloud cape follows the sleeve cap. A
    // rounded shoulder leaves room for the seam even when the arm rises.
    g.joint=(x,y)=>[2,x<0?8:5,.97*smooth(.133,.349,Math.abs(x))*smooth(1.592,1.433,y)];
    const edge=(u:number,v:number,a:number)=>{
      const phi=tau*(u-.5),wave=.5+.5*Math.cos(8*phi);
      const f=.5+.5*Math.cos(phi);
      const l=.163+.094*(1-f)+.031*wave;
      const h=fitted?1-f*.63:1;
      const y=1.569-l*v*v*h;
      const shoulder=Math.pow(Math.sin(phi),4)*Math.sin(v*2.643);
      const wing=smooth(.26,.779,Math.abs(Math.sin(phi)))*smooth(.216,.884,v);
      const x=Math.sin(phi)*(.119+(.241+(cloud?.025:0))*v+a+.058*shoulder+.019*wing);
      const z=Math.cos(phi)*(.115+(.109+(cloud?.017:0))*v+a+.029*shoulder+.052*wing);
      return [x,y,z,.98-.13*v+.08*wave,u*2.3,v] as [number,number,number,number,number,number];
    };
    const c=cloud?ivory:p.lower;
    // Contiguous rings keep the gold thread unbroken when the shoulder
    // rotates. Overlaid patches would bend along different diagonals.
    g.patch(n,low?5:9,c,EMBROIDERY+16+(cloud?2:p.print-SILK),(u,v)=>edge(u,v*.87,0),true);
    for(const [a,b,col,k] of [[.87,.906,p.lower,0],[.906,.95,gold,THREAD],[.95,.969,p.lower,0],[.969,1,p.trim,0]] as const){
      g.patch(n,1,col,k,(u,v)=>edge(u,mix(a,b,v),0),true)
    }
    g.joint=chest;
    if(!monk){
      // The badge follows the curve of the back instead of floating over it.
      const cy=1.418,r=.094;
      const disc=(x:number,y:number):P=>{
        let s=0,v=.73;
        // Invert the same scallop and flare used above at each point
        // of the roundel. This keeps the entire embroidery exposed.
        for(let i=0;i<3;i++){
          s=x/(.119+(.241+(cloud?.025:0))*v);
          const wave=.5+.5*Math.cos(8*Math.asin(s));
          const f=.5-.5*Math.sqrt(1-s*s);
          v=Math.sqrt((1.569-y)/((.163+.094*(1-f)+.031*wave)*(fitted?1-f*.63:1)));
        }
        const z=-(.115+(.109+(cloud?.017:0))*v)*Math.sqrt(1-s*s)-.012;
        return [x,y,z];
      };
      g.patch(low?18:32,low?4:8,'#fff1dc',CREST,(u,v)=>{
        const a=u*tau,d=v*.995+.003,x=d*Math.sin(a),y=d*Math.cos(a);
        return [...disc(x*r,cy+y*r),.95+.05*(1-d),-x,y]
      },true,true);
      const circle:P[]=[];
      for(let j=0;j<=32;j++){
        const a=j*tau/32;
        circle.push(disc(r*Math.sin(a),cy+r*Math.cos(a)));
      }
      g.line(gold,circle,.008,GOLD,6);
    }
  }
}

function sash(g:Carver,p:Dye,look:Look,role?:Role){
  const n=g.simple?23:44,{monk,coat}=p;
  g.joint=chest;
  const braid=(y:number,thick:number,extra:number,tone:string,kind:number)=>{
    const line=(a:number)=>{
      const ease=smooth(1.077,1.178,a);
      return [a,.258+extra-.029*ease,.217+extra-.026*ease] as Section;
    };
    g.loft(tone,[line(y),line(y+thick*.5),line(y+thick)],kind,n,0,.12,2.3);
  };
  g.loft(p.lining,[[1.06,.214,.17],[1.077,.255,.214],[1.176,.224,.184],[1.179,.222,.184],[1.18,.169,.146]],0,n,0,.12);
  braid(1.077,.102,.001,p.knot,0);
  braid(1.09,.066,.005,monk?p.lining:p.lower,0);
  for(const y of [1.081,1.163])braid(y,.012,.009,monk?p.trim:gold,THREAD);
  if(coat){
    g.dome(bronze,[0,1.122,.218],[.056,.045,.012],GOLD,10,6);
    g.dome(p.knot,[0,1.122,.226],[.039,.029,.009],0,10,6);
    for(const s of pair){
      for(const side of [.735,2.51]){
        const angle=side*s;
        g.patch(4,5,p.silk,0,(u,t)=>{
          const a=angle+.139*(u-.5);
          const off=.014*Math.sin(Math.PI*t);
          const ease=smooth(.104,.923,t);
          return [(.27-.031*ease+off)*Math.sin(a),1.061+.133*t,(.228-.026*ease+off)*Math.cos(a)];
        });
      }
    }
  }else if(!monk){
    g.dome(bronze,[-.101,1.124,.208],[.052,.053,.023],GOLD,12,8);
    g.dome(jade,[-.101,1.124,.231],[.036,.036,.015],JEWEL,12,8);
  }
  if(monk&&role!=="keeper"||look.talismanColor||role==="guide"){
    g.joint=chest;
    // Thread the amber beads at equal arc lengths. The thread runs behind
    // the collar, follows both lapels, and returns to the centre pendant.
    const layered=p.cloud||p.fitted||p.imperial;
    const branch:P[]=look.talismanColor?[
      [.123,1.581,-.075],[.156,1.58,-.021],[.178,layered?1.569:1.551,.051],
      [.175,1.542,layered?.132:.078],[.154,1.511,layered?(p.fitted?.214:.191):.125],
      [.144,1.466,layered?.231:.164],[.121,1.422,layered?.241:.182],
      [.081,1.373,layered?.245:p.coat?.228:.202],
      [.04,1.34,layered?.25:.234],[0,1.323,layered?.257:.238],
    ]:[[.112,1.563,-.063],[.138,1.552,.006],[.15,1.519,.071],
      [.157,1.476,.142],[.148,1.436,.171],[.136,1.391,.191],
      [.119,1.347,.206],[.093,1.299,.221],[.063,1.263,.235],
      [.027,1.237,.243],[0,1.232,.244]];
    for(const s of pair){
      const knots=branch.map(([x,y,z])=>new Vector3(x*s,y,z+(monk?
        smooth(1.589,1.515,y)*((s===1?.031:.015)+.041*smooth(1.53,1.295,y)
          +(role==="chorister"&&s===1?.063*smooth(1.61,1.512,y)*smooth(1.245,1.381,y):0)):0)));
      const line=new CatmullRomCurve3(knots).getSpacedPoints(look.talismanColor?12:13);
      g.line("#673820",line.map(p=>p.toArray()),.008,THREAD,5);
      for(let j=s===1?0:1;j<line.length;j++){
        const index=line.length-1-j;
        const tip=index===0,fill=tip||index===6||index===11;
        const r=tip?.026:.019;
        const p=line[index].toArray();
        g.dome(fill?gold:monk?'#542619':jade,p,[r,r,r],fill?GOLD:JEWEL,g.simple?7:10,g.simple?5:7);
      }
    }
    const back:P[]=Array.from({length:7},(_,j)=>{
      const a=2.08+j*(tau-4.16)/6;
      return [.128*Math.sin(a),1.562-.009*Math.sin(j*Math.PI/6),.129*Math.cos(a)];
    });
    g.line("#673820",back,.009,THREAD,5);
    for(const v of back.slice(1,-1))g.dome(monk?"#542619":jade,v,[.019,.019,.019],JEWEL,g.simple?7:10,g.simple?5:7);
    if(look.talismanColor){
      g.line("#831d1a",[[0,1.323,layered?.257:.238],[0,1.307,.261],[0,1.271,.261]],.008,THREAD,6);
      hang(g,"talisman",look.talismanColor,[0,1.21,.251],.074,.088);
    }else{
      const depth=monk?.306:.249;
      g.line("#6e381c",[[0,1.231,depth],[0,1.185,depth-.015]],.01,THREAD,6);
      g.dome(bronze,[0,1.186,depth-.014],[.029,.042,.016],GOLD,12,8);
    }
  }
  if(look.pouchColor){
    g.joint=0;
    g.line(gold,[[-.107,1.131,.217],[-.136,1.088,.255],[-.148,1.031,.286]],.008,GOLD,6);
    hang(g,"pouch",look.pouchColor,[-.145,.886,.327],.125,-.224);
  }else if(role==='pilgrim'){
    g.joint=0;
    g.line(gold,[[.133,1.127,.202],[.222,1.01,.165],[.222,.959,.191]],.008,GOLD,6);
    g.dome('#96221d',[.222,.899,.199],[.078,.095,.055],SILK+1,12,7);
    g.dome(gold,[.222,.889,.251],[.027,.027,.009],GOLD,7,4);
    g.line(jade,[[.222,.814,.199],[.218,.729,.199]],[.009,.021],THREAD,7);
  }
}

// The cloth follows each knee round to the ankle under the opposite thigh.
// Cross the shins at different heights. Even at a distance the lifted fold,
// the shaded underfold and the two hollow pockets stay distinct.
function seatedFolds(g:Carver,p:Dye,look:Look){
  g.joint=0;
  const deep=gradient(p.lower,'#390d22',.37),edge=gradient(p.trim,p.lower,.41);
  const nearer=look.body==="balanced"||look.body==="slim"||look.body==="petite"?1:-1;
  g.loft(deep,[[.774,.315,.253],[.826,.376,.286],[.977,.322,.232],[1.073,.283,.218],[1.151,.193,.165]],LINEN,24,.031);
  for(const s of pair){
    const high=s===nearer;
    const silk=high?gradient(p.lower,'#b33731',.224):p.lower;
    g.dome(p.lower,[s*.255,.939,.005],[.281,.17,.277],LINEN,16,10,s*.191);
    const bend=new CatmullRomCurve3([
      new Vector3(.563,.976,.105),new Vector3(.527,.996,.165),
      new Vector3(.431,1.008,.205),new Vector3(.283,.995,.256),
      new Vector3(.109,high?.982:.891,high?.359:.292),
      new Vector3(-.043,high?.937:.855,high?.412:.271),
      new Vector3(-.207,.867,high?.364:.237),new Vector3(-.367,.84,.221)
    ]);
    const at=new Vector3();
    const steps=g.simple?18:28;
    const cloth=(angle:number,t:number):[...P,number,number,number]=>{
      bend.getPoint(t,at);
      const a=angle*Math.PI,crease=Math.sin(6*a-5.8*t)+.593*Math.cos(11*a+8.23*t+.31);
      const r=Math.sqrt(smooth(0,.26,t))*(1-smooth(.798,1,t));
      const fold=crease*.009*r;
      const taper=smooth(.278,.799,t);
      const ry=(.161-(high?.073:.086)*taper)*r+fold;
      const rz=(.197-.079*taper)*r+fold;
      const y=at.y+Math.sin(a)*ry,z=at.z+Math.cos(a)*rz;
      const tint=.826+.143*Math.sin(a)+.082*crease-.092*taper;
      return [s*at.x,y,z,tint,t*2.08,angle*1.14];
    };
    // Adjacent bands share one crease, with exactly the same samples on
    // both sides of each seam. The hems cannot flicker through the silk.
    const tuck=(t:number)=>.115+.28*Math.sin(t*5.12-.73)-.489*t;
    for(const [a,b,color,kind,knots] of [
      [-1.19,-.19,silk,LINEN,15],[-.19,-.081,deep,0,2],
      [-.081,-.052,edge,THREAD,1],[-.052,.053,high?p.lining:deep,SILK+1,2],
      [.053,.089,p.trim,THREAD,1],[.089,.138,deep,0,1],[.138,.81,silk,LINEN,11],
    ] as const){
      g.patch(knots,steps,color,kind,(u,t)=>cloth(tuck(t)+mix(a,b,u),t),false,s<0,[Math.ceil(knots*.58),17]);
    }
  }
}

export function dress(g:Carver,p:Dye,look:Look,role?:Role){
  if(role!=='chorister')hemline(g,p);
  else seatedFolds(g,p,look);
  collar(g,p,look);
  if(p.monk)mantle(g,look,role);
  sash(g,p,look,role);
}

export function arms(g:Carver,s:number,look:Look,p:Dye,role?:Role,paper=false,gathered=false,formal=false){
  const id=s>0?5:8,n=g.simple?12:24;
  const {cloud,monk,fitted,coat,imperial}=p;
  const wide=monk||cloud||(!coat&&!fitted&&!imperial);
  const style=formal?undefined:paper?paperGrip:holding(role,s);
  // Working sleeves turn back from the palm. A thin silk undersleeve
  // continues around the wrist inside the coloured bands.
  const carry=style&&["board","paint","tea","bamboo","lid"].includes(style.shape);
  const joined=style?.shape==="tea"||style?.shape==="bamboo"||(!paper&&style?.shape==="staff");
  const r=gathered?.085:carry?.087:style?.105:wide?.148:coat?.102:.125;
  const wrist=gathered?.935:joined?(style.shape==="staff"?.932:.898):carry?.926:style?.909:wide?.864:.892;
  const trim=p.trim;
  const dye=p.silk,code=monk?LINEN:coat?TWILL:EMBROIDERY+20+(p.print-SILK);
  g.joint=(_x,y,_z)=>[id,id+1,smooth(1.29,1.053,y)];
  // Weave the cuff and sleeve across matching sections. Every ring has
  // the same seam, fold displacement and joint weights as its neighbour.
  // The lining returns inside the cuff into the narrower wrist.
  const closed=monk?p.lower:ivory;
  const cuffTop=.093;
  const profile:Section[]=[
    [wrist+cuffTop,r*.939,r*1.067,.292*s,.047],
    [wrist+.106,r*.959,r*1.078,.294*s,.046],
    [wrist+.126,r*.954,r*1.069,.293*s,.044],
    [wrist+.153,r*.863,r*1.019,.293*s,.041],
    [Math.max(wrist+.169,1.072),r*.812,r*.981,.291*s,.038],
    [1.124,.121,.128,.284*s,.033],[1.159,.111,.12,.279*s,.024],
    [1.182,.108,.119,.273*s,.02],[1.204,.113,.123,.268*s,.013],
    [1.229,.117,.129,.264*s,.01],[1.293,.119,.125,.254*s,.002],
    [1.373,.116,.122,.238*s,-.002],[1.431,.108,.115,.222*s,.002],
    [1.47,.101,.109,.215*s,.007],[1.496,.084,.096,.195*s,.012],[1.525,.057,.067,.172*s,0],
    [1.546,.023,.039,.154*s,0],
  ];
  const ring=(u:number,t:number,section:Section,extra=0,light=1):[...P,number,number,number]=>{
    const [y,w,d,x=0,z=0]=section,phi=tau*(u-.5)+.17;
    const pleat=Math.cos(6*phi+.47*t)+.496*Math.sin(phi*10-3.73*t)+.293*Math.sin(4*phi+.63*t);
    const droop=.615+.385*Math.sin(phi*s+.64*t);
    const gathered=smooth(wrist+.089,wrist+.173,y)*(1-smooth(1.228,1.41,y));
    const crease=.019+(.031+.023*droop)*gathered;
    const underCollar=fitted||cloud||imperial;
    const offset=1+crease*pleat-(underCollar?.164*smooth(1.293,1.46,y):0);
    const ao=(.915+(.053+.074*gathered)*pleat)*(.869+.15*droop);
    return [x+(w*offset+extra)*Math.sin(phi),y,z+(d*offset+extra)*Math.cos(phi),light*ao,u*1.17,t];
  };
  g.patch(n,profile.length-1,dye,code,(u,_v,_i,j)=>{
    const a=profile[j];
    const t=(a[0]-wrist)/(.68-(wrist-.864));
    return ring(u,t,a);
  },true);
  g.joint=id+1;
  const cuff=(d:number,f:number):Section=>[
    wrist+d,r*f,r*f*1.136,(.285+.075*d)*s,.059-.129*d
  ];
  const rings:[number,number,string,number][]=[
    [-.044,.438,closed,0],[-.044,.687,closed,0],[-.037,.709,closed,0],
    [-.016,.723,p.lining,0],[-.012,.881,p.trim,THREAD],[-.007,.911,p.trim,THREAD],
    [.001,.918,p.cuff,0],[.021,.924,monk?p.silk:gold,THREAD],[.031,.93,p.cuff,0],
    [.066,.948,bronze,THREAD],[.078,.948,p.cuff,0],[.086,.945,p.cuff,0],[cuffTop,.939,p.cuff,0],
  ];
  for(let i=0;i<rings.length-1;i++){
    const [y,f,base,k]=rings[i],[to,toF]=rings[i+1];
    g.patch(n,1,base,k,(u,v)=>{
      const d=mix(y,to,v);
      const band=d===cuffTop?profile[0]:cuff(d,mix(f,toF,v));
      return ring(u,d/(.68-(wrist-.864)),band,0,i===0||i===3?.64:1);
    },true);
  }
  g.patch(n,1,p.lining,0,(u,v)=>ring(u,0,cuff(mix(-.044,.027,v),mix(.438,.336,v)),0,.48),true,true);
  const tint=skinPaint(look,role,monk);
  // Close the deep end of the lining. No arm angle can expose a view
  // through the hollow sleeve to the sky or the back of a sash.
  g.patch(n,3,p.lining,0,(u,t)=>ring(u,0,cuff(.027+.019*t,mix(.336,.0001,t)),0,.384-.198*t),true,true);
  if((style||gathered)&&!joined){
    const mute=gradient(tint,"#992c21",.067);
    g.loft(mute,[[.829,.021,.027,.283*s,.07],[.841,.034,.039,.283*s,.068],
      [.857,.036,.04,.283*s,.067],[.872,.037,.041,.283*s,.063],[.906,.039,.044,.282*s,.057],
      [.946,.044,.05,.282*s,.048]],SKIN,n);
    g.dome(mute,[.283*s,.849,.067],[.037,.032,.04],SKIN,n,8);
  }
  if(style)workingHand(g,s,tint,style,joined);
  else palm(g,s,id+2,tint,!role);
  if(look.braceletColor&&s>0){
    // A working hand is built in the frame of the object it carries.
    // The string around the wrist belongs to the hand, before that turn.
    g.joint=id+2;
    stringBeads(g,look.braceletColor,wide);
  }
}
