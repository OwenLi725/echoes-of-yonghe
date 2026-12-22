import {tau,type P} from "./carver";
import {type Model,pair,white} from "./studio";
import {finish as F} from "./patina";

const ivory="#fcf9eb",vein="#dddcd3",patina="#c7c9c4",shadow="#aba99d",hollow="#8e918c";
export const mouthWidth=.046;

// A block projecting from the top course of the plinth. Carve the
// bore into the muzzle and carry two opposite points of its lip with
// the casting. They locate the water even inside a translated court.
export function stoneMouth(g:Model,at:P,size=1){
  g.place(at,0,()=>{
    const m=F.marble,n=g.simple?8:20;
    g.bevel(m,[0,.008,.03],.382,.308,.304,.041,vein);
    g.bevel(m,[0,.014,.134],.395,.321,.074,.026,ivory);
    g.dome(vein,[0,.009,.202],[.176,.154,.143],m,12,7);
    // Muzzle section, stepping inward to a deep water-stained throat.
    // The lower lip stops short of the nose and the paired teeth.
    type Ring=[number,number,number,number,number];
    const section:Ring[]=[
      [.202,-.025,.155,.091,.66],[.276,-.033,.149,.108,.83],
      [.327,-.047,.138,.101,.98],[.365,-.058,.118,.089,.84],
      [.395,-.062,.099,.085,.975],[.403,-.065,.077,.068,1.08],
      [.398,-.065,.06,.053,.84],[.385,-.065,mouthWidth,.036,.36],
      [.309,-.052,.035,.02,.036],[.302,-.052,.001,.001,.01]
    ];
    const lip=g.count+(n+1)*7;
    g.mouths.push(lip,lip+n/2);
    g.patch(n,section.length-1,ivory,m,(u,_v,_i,j)=>{
      const [z,y,xr,yr,light]=section[j],a=tau*u;
      return [xr*Math.cos(a),y+yr*Math.sin(a),z+(j<7?.012:0)*Math.sin(a),light];
    },true);
    if(g.simple)return;
    const curl=(tone:string,points:P[],width:number[])=>g.line(tone,points,width,m,7,2);
    g.dome("#403d36",[0,-.065,.353],[.051,.039,.006],m,12,6);
    g.dome(ivory,[0,.063,.297],[.076,.086,.084],m,12,7);
    g.dome(vein,[0,.005,.388],[.099,.044,.052],m,18,8);
    g.dome(white,[0,.106,.284],[.042,.057,.058],m,9,6);
    // A raised, split forehead and the pearl between the two brows.
    g.dome(ivory,[0,.102,.355],[.031,.035,.027],m,12,8);
    g.dome(vein,[0,.14,.302],[.021,.034,.024],m,10,6);
    g.dome(white,[0,-.021,.407],[.028,.025,.02],m,11,6);
    g.dome(patina,[0,-.139,.303],[.118,.045,.081],m,11,5);
    // Deep sockets, lids and cheeks form a single sweeping line.
    for(const s of pair)g.place([0,0,0],0,()=>{
      g.dome(patina,[.112,-.011,.256],[.082,.081,.076],m,9,6);
      g.dome(vein,[.118,.062,.28],[.073,.081,.066],m,11,6,.23);
      g.dome(shadow,[.111,.069,.327],[.061,.042,.037],m,12,7,.244);
      g.dome(white,[.111,.067,.348],[.052,.03,.032],m,15,7,.304);
      g.dome(hollow,[.102,.066,.377],[.019,.019,.008],m,13,6);
      g.dome(patina,[.102,.066,.383],[.012,.012,.004],m,10,6);
      curl(vein,[[.053,.052,.367],[.096,.028,.37],[.139,.035,.347],[.176,.062,.304]],
        [.012,.014,.017,.005]);
      curl(white,[[.029,.084,.339],[.057,.087,.367],[.114,.105,.348],[.144,.137,.321],
        [.175,.151,.273],[.187,.133,.206],[.162,.125,.17]],[.013,.028,.032,.03,.021,.017,.004]);
      curl(vein,[[.023,.113,.315],[.092,.131,.311],[.119,.165,.271],[.156,.172,.181],[.131,.15,.07]],
        [.006,.022,.024,.027,.001]);
      curl(patina,[[.062,.104,.378],[.115,.118,.369],[.157,.143,.323],[.178,.14,.262]],[.003,.009,.009,.001]);
      curl(vein,[[.034,.137,.292],[.068,.156,.284],[.087,.17,.247],[.071,.177,.212],
        [.041,.172,.214],[.035,.166,.232],[.058,.16,.241]],
        [.005,.013,.015,.017,.014,.011,.003]);
      // The inner corner of each brow turns into a little cloud.
      curl(white,[[.083,.105,.347],[.057,.104,.369],[.034,.107,.376],
        [.028,.128,.362],[.041,.133,.353],[.051,.122,.355]],
        [.012,.017,.013,.012,.009,.001]);
      curl(vein,[[.049,.135,.312],[.046,.135,.334],[.08,.136,.328],[.12,.156,.29]],
        [.002,.008,.01,.004]);
      // Flared nose, whisker, short tapering fang and two scrolls
      // turning back into the squared stone bed.
      g.dome(ivory,[.053,.002,.393],[.049,.032,.041],m,13,6,.108);
      curl(shadow,[[.028,.002,.438],[.038,.009,.435],[.056,.011,.431],[.067,.006,.429],
        [.064,.001,.429]],[.001,.004,.006,.005,.002]);
      curl(white,[[.014,.021,.422],[.035,.023,.433],[.059,.023,.429],
        [.084,.018,.42],[.092,-.002,.409]],[.004,.008,.01,.009,.004]);
      curl(white,[[.004,-.016,.402],[.032,-.023,.427],[.082,-.022,.412],[.143,-.04,.358],
        [.181,-.01,.334],[.194,.012,.274],[.178,.026,.196]],
        [.003,.014,.016,.018,.017,.012,.003]);
      curl(vein,[[.033,-.027,.421],[.082,-.033,.412],[.148,-.049,.352],[.18,-.011,.329]],
        [.004,.01,.01,.004]);
      curl(patina,[[.091,-.049,.372],[.147,-.072,.313],[.172,-.074,.243],
        [.165,-.062,.174]],[.006,.013,.014,.004]);
      curl(white,[[.077,-.023,.373],[.069,-.066,.413],[.05,-.094,.409]],
        [.019,.013,.001]);
      curl(ivory,[[.154,.066,.272],[.186,.104,.271],[.214,.11,.202],
        [.222,.119,.151],[.23,.155,.101]],[.006,.019,.026,.021,.002]);
      const braid:P[]=[],radii:number[]=[];
      for(let j=0;j<=13;j++){
        const a=j*.496,r=.064-.0037*j;
        braid.push([.166+Math.sin(j*.247)*.032,-.023+r*Math.cos(a),.218+r*Math.sin(a)]);
        radii.push(.016-.00045*j);
      }
      g.line(ivory,braid,radii,m,6);
      for(let j=0;j<2;j++){
        const x=.027+j*.052;
        curl(ivory,[[x,-.127,.356],[x*.916,-.165,.357],[x*.682,-.181,.277],
          [x*.593,-.125,.184]],[.005,.016,.017,.004]);
      }
    },1,0,0,s===-1);
  },size);
}
