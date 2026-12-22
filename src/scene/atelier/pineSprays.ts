import {Carver,mix,tau,type P} from "./carver";
import {stream,type Tuft} from "./pineTree";

const {sin,cos}=Math;
const leaves=["#527e53","#55824f","#427454","#44804d","#41764e","#638448","#467251"];
const fresh=["#87a954","#689a4a","#729c5c","#779b49"];

// Each young shoot ends with several turns of paired needles. The smallest
// needles are projected onto the three curved sides of that same shoot.
// Alpha, green age and the light on the upper edge are stored separately.
export function pineFilaments(){
  const cx=document.createElement("canvas");
  cx.width=1024;cx.height=512;
  const g=cx.getContext("2d")!,rnd=stream(6131);
  function blade(y:number,dx:number,dy:number,w:number,bend:number,tone:string){
    g.beginPath();
    g.moveTo(-w*.5,y);
    g.quadraticCurveTo(dx*.4+bend-w*.62,y+dy*.388,dx,y+dy);
    g.quadraticCurveTo(dx*.4+bend+w*.64,y+dy*.412,w*.5,y);
    g.closePath();
    g.fillStyle=tone;g.fill();
  }
  for(let i=0;i<4;i++){
    g.save();g.translate(128+256*i,18);
    blade(0,0,284,12,0,"#c5740e");
    for(let j=0;j<81;j++){
      const side=j%2?-1:1;
      const t=(j+rnd()*.493)/81;
      const y=t*277;
      const d=(.62+rnd()*.38);
      const h=(.113+.905*t+.431*rnd());
      const dx=side*d*121*cos(h);
      const dy=d*192*sin(h);
      const bend=side*(rnd()-.2)*13;
      const fresh=Math.floor(206*rnd()*(.516+.484*t)+35);
      const ink=Math.floor(83+134*rnd()+29*t);
      const col="rgb("+fresh+","+ink+",230)";
      for(const sign of [-1,1]){
        blade(y,dx+sign*side*6,dy-sign*9,2.62+rnd()*4.21,bend,col);
      }
    }
    g.restore();
  }
  return cx;
}

export function pineSprays(tufts:Tuft[]){
  const far:number[]=[],tree=new Carver(false,false,far),rnd=stream(721635);
  let pairs=0;
  for(const {foot:[x,y,z],yaw,tilt,length,seed,lift} of tufts){
    const c=cos(yaw),s=sin(yaw),a=sin(tilt),b=cos(tilt);
    function at(t:number,u:number,v:number):P{
      const r=t*b-v*a;
      return [x+r*s+u*c,y+t*a+v*b+lift*t*t,z+r*c-u*s];
    }
    const tone=leaves[Math.floor(seed*leaves.length)];
    const phase=tau*seed;
    const r=.132+.06*rnd();
    for(let i=0;i<3;i++){
      const h=phase+Math.PI*i/3;
      const tile=(i+Math.floor(seed*4))%4;
      tree.patch(2,3,tone,4+.849*seed,(u,v)=>{
        const d=r*(2*u-1);
        const turn=h+.28*v-.133*u;
        const t=length*(v-.035);
        const l=.582+.597*v+.086*cos(h+v*2)+.133*sin(3*h+phase);
        return [...at(t,d*cos(turn),d*sin(turn)),l,(u+tile)*.25,v];
      },false,false,[1,1]);
    }
    for(let i=0;i<15;i++){
      const u=(i+rnd()*.691)/15;
      const t=length*(.02+.589*u);
      const h=i*2.39996+phase;
      const start=.004-.002*u;
      const size=.112+.046*rnd();
      const direction=.262+.921*u+.17*rnd();
      const divide=.061+.127*rnd();
      const twist=.92*rnd()-.46;
      const hue=u>.72&&rnd()<.613?fresh[(i+1)%4]:leaves[(i+2)%7];
      const width=.0024+.00137*rnd();
      for(const sign of [-1,1]){
        const angle=h+sign*divide;
        const tilt=direction+twist*divide*sign;
        const across=cos(tilt)*size,along=sin(tilt)*size;
        tree.patch(1,1,hue,5+seed*.923,(q,v)=>{
          const w=(2*q-1)*width*(1-.955*v);
          const d=v*across;
          const p=start*cos(h)+d*cos(angle)-w*sin(angle+twist);
          const o=start*sin(h)+d*sin(angle)+w*cos(angle+twist);
          return [...at(t+along*v,p,o),mix(.678,1.34+.218*rnd(),v),q,v];
        },false,false,[0,0]);
      }
      pairs++;
    }
  }
  return {tree,far,pairs};
}
