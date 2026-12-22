import * as T from "three";
import {gauss,mix,smooth,tau} from "./carver";
import type {Role} from "./figure";
import {blowHole,flautistSpan} from "./holding";
import {brushLength,spanBeads} from "./crafts";

// Pose of the centre of a grip, in the undressed body frame. Rotations
// describe the object, so fingers may curl around handles independently.
class Grip {
  readonly p=new T.Vector3();
  readonly q=new T.Quaternion();
  private axes=new T.Euler();
  set(x:number,y:number,z:number,pitch=0,yaw=0,tilt=0){
    this.p.set(x,y,z);
    this.q.setFromEuler(this.axes.set(pitch,yaw,tilt,"YXZ"));
    return this;
  }
}
const cyc=(t:number,period:number)=>t/period-Math.floor(t/period);
const rise=(u:number,a:number,b:number,c:number,d:number)=>smooth(a,b,u)*smooth(d,c,u);

export class CraftGesture {
  readonly left=new Grip();
  readonly right=new Grip();
  readonly mouth=new T.Vector3();
  readonly head=new T.Quaternion();
  private readonly aim=new T.Quaternion();
  readonly eye=new T.Vector3();
  private readonly point=new T.Vector3();
  private readonly tool=new T.Vector3();
  look=0;
  turn=0;
  blink=0;
  lift=0;
  focus=0;
  lead(role:Role,clock:number,work:number,aware:number,fluteHeight?:number){
    const t=clock;
    this.look=this.turn=this.blink=this.lift=this.focus=0;
    const beat=cyc(t,6.58);
    const leisure=(1-aware)*work;
    const watch=rise(beat,.049,.192,.671,.868)*leisure;
    switch(role){
      case "scribe":case "bridgeArtist":case "server":
        this.focus=.24*(1-aware)+.76*watch;
        this.look=(role==="server"?.236:.286)*this.focus;
        this.turn=(-.101+.078*Math.cos(t*1.727))*this.focus;
        break;
      case "teaGuest":{
        this.lift=rise(beat,.163,.362,.537,.727)*leisure;
        this.focus=(.28+.665*this.lift)*(1-aware);
        this.look=.077*(1-aware)+.088*this.lift;
        this.blink=rise(beat,.294,.358,.551,.63)*leisure;
        break;
      }
      case "flute":{
        this.lift=fluteHeight??rise(cyc(t,9.131),.093,.23,.681,.836)*leisure;
        this.blink=this.lift*smooth(.48,.777,Math.cos(2.49*t));
        this.focus=.38*this.lift;
        this.look=.08*this.lift;
        break;
      }
      case "beadMaker":case "neighbour":
        this.focus=.79*watch;
        this.look=.238*this.focus;
        this.turn=.144*Math.sin(t*1.682)*this.focus;
        break;
      case "florist":case "lotusArtist":
        this.focus=.438*watch;
        this.turn=(role==="florist"?.401:.294)*watch;
        this.look=.108*watch;
        break;
      case "joiner":
        // Compare a timber square against the distant galleries.
        this.lift=watch;
        this.look=watch*-.219;
        this.turn=watch*.214;
        break;
      case "guide":
        this.turn=-.201*watch;
        break;
    }
  }

  plan(role:Role,t:number,walk:number,quiet:boolean,aware:number,bow:number,sway:number,bob:number){
    const {left:l,right:r}=this;
    const free=quiet?0:1-aware,lean=.017*walk-.336*bow;
    const air=quiet?0:Math.sin(t*2.054);
    const side=.012*air+.031*sway;
    const held=.009*air+.012*bob;
    const busy=free*(1-walk)*(1-bow);
    const y=held+lean-.025*aware,z=.131*bow,speed=.107*sway;
    switch(role){
      case "bridgeArtist":case "scribe":case "server":{
        const color=role==="server";
        const rhythm=t*(color?3.876:4.321);
        const tou=cyc(rhythm/tau,1);
        const stroke=rise(tou,.082,.26,.652,.819)*this.focus;
        const tilt=color?-.187:-.394;
        l.set(.246+side,1.145+y+.032*this.focus+.082*bow,.483+z-.087*bow,
          tilt-.16*this.focus+.058*air*free,.073*free*Math.sin(t*.983)+.081*sway,.026*air+.068*sway);
        // The brush is measured from the nib. Derive the hand from the
        // next mark on the moving page, including the page's own tilt.
        const x=color?-.225-.114*smooth(-.62,.62,Math.sin(.96*t)):-.313+.038*Math.cos(rhythm+.211);
        const dy=color?.097:.082;
        const a=color?.02:.093*Math.sin(rhythm);
        const pause=smooth(.57,.08,this.focus);
        const tip=this.point.set(mix(x,-.577,pause),
          dy+.038*(1-this.focus)+.054*(1-stroke),mix(a*busy,-.074,pause));
        tip.applyQuaternion(l.q).add(l.p);
        // Tilt the ferrule outwards. When listening or walking the brush
        // is held beside the album, clear of both the cheek and wet ink.
        r.set(0,0,0,-.052+.115*pause,.082+.083*sway,
          .679+.135*Math.cos(rhythm+.093)*this.focus+.213*pause);
        r.p.copy(tip).add(this.tool.set(0,brushLength,0).applyQuaternion(r.q));
        break;
      }
      case "teaGuest":{
        const a=this.lift;
        const x=.111+side;
        l.set(x,1.132+y+.278*a,.437+z+.097*a,-.062+.152*a+.024*air,.091*sway,.042*air);
        r.q.copy(l.q);
        r.p.set(-.222,0,0).applyQuaternion(l.q).add(l.p);
        break;
      }
      case "beadMaker":case "neighbour":{
        const display=role==="beadMaker",press=busy*Math.sin(t*3.647);
        const angle=-.128+.131*press;
        l.set(side+.5*spanBeads,(display?1.319:1.157)+y+.045*press+(display?.064:.173)*aware,
          (display?.56:.449)+z+.027*air,.047*air,.176*press+speed,angle);
        r.q.copy(l.q);
        r.p.set(-spanBeads,0,0).applyQuaternion(l.q).add(l.p);
        break;
      }
      case "flute":{
        const a=this.lift;
        // Roll the flute into the hands as it comes away from the face.
        // Leave room between the lowered elbows and the two palms.
        const lower=1-a;
        l.set(.17+side,1.146+y+.081*bow+.049*lower,.369+z-.093*bow+.043*lower,
          -.096+.923*lower,(speed+.061*air)*lower-.059*a,.073+.116*air*lower+.093*a);
        l.q.slerp(this.aim.multiplyQuaternions(this.head,l.q),a);
        // The near hole rests just outside the lips. Carry low between
        // phrases, and let the elbows leave the ribs as the flute rises.
        const end=this.point.copy(this.mouth).sub(this.tool.set(blowHole,.014,-.02426).applyQuaternion(l.q));
        l.p.lerp(end,a);
        r.q.copy(l.q);
        r.p.set(-flautistSpan,0,0).applyQuaternion(l.q).add(l.p);
        break;
      }
      case "florist":case "lotusArtist":{
        const round=role==="lotusArtist";
        const grow=busy*Math.sin(t*(round?3.061:1.357));
        const tip=round?.198*grow-.132*(1-walk):.018+.064*grow;
        l.set((round?.368:.325)+side+.032*grow,1.083+y+.062*this.focus,.398+z+.033*grow,
          tip+.131*walk,(round?.31:.17)*grow+speed,-.249-.114*grow-.082*aware);
        break;
      }
      case "guide":
        // Show the lamp as the guide greets a guest. Bring the elbow
        // forward while lifting the rod, with the lantern below the hand.
        l.set(.371+side-.039*aware,1.009+y+.436*aware+.039*bow,.327+z+.043*bob-.052*bow+.126*aware,
          .101*sway+.047*air,.176+speed-.194*aware,.076*air);
        break;
      case "joiner":{
        const a=this.lift+.495*aware;
        l.set(.389+side+.121*a,1.009+y+.391*a+.048*bow,.321+z+.178*a-.049*bow,.18+.093*air,.146*air,-.366+.37*a);
        break;
      }
      case "printer":
        l.set(.229+side,1.101+y+.053*aware,.412+z,.112*air+.017,.231+.109*air,.673+.12*air);
        break;
    }
  }
}

// A small vocal gesture, broken into phrases at Chinese punctuation.
// Reading speed changes the duration, not the size of the mouth.
export function phraseShape(line:string,seconds:number){
  if(seconds<0)return 0;
  const t=seconds*4.99;
  const i=Math.floor(t);
  if(i>=line.length||/\s|[，。！；？、,.!?；：…]/.test(line[i]))return 0;
  const a=gauss(t-i-.457,.271);
  const strength=.55+.19*Math.sin(i*1.37)+.23*Math.sin(line.charCodeAt(i)*.209);
  return a*strength;
}

// Eyelids close quickly, remain closed for part of a beat and reopen
// more slowly. Sample the elapsed time directly so that even a low
// frame rate can reach full closure. Offsets vary across the courtyard.
export function blinkAt(t:number,seed:number){
  const now=t*(.983+.031*Math.sin(2.13*seed))+3.15*seed;
  const cycle=Math.floor(now/17.2);
  const beat=now-cycle*17.2;
  const turns=stamp(cycle+seed*79);
  const first=.83+.43*(turns-.5);
  const second=4.83+.69*(stamp(turns*257)-.5);
  const third=9.31+.8*(stamp(turns*167)-.5);
  const fourth=12.81+.38*(turns-.5);
  // A second blink sometimes follows quickly, more often much later.
  const last=fourth+(turns<.32?.456+.103*turns:1.55+1.184*turns);
  const age=beat<3.2?beat-first:beat<7.8?beat-second:beat<11.85?beat-third:
    beat<fourth+.34?beat-fourth:beat-last;
  if(age<0||age>=.271)return 0;
  const close=.059+.018*turns;
  return smooth(0,close,age)*(1-smooth(close+.071,.207+turns*.052,age));
}

// Continuous clock, discrete points of interest. All boundaries return to
// centre, so a change of view, a pause or a seek cannot skip an eye cue.
// No mutable randomness or iterator shared by the people in the courtyard.
function stamp(i:number){
  let x=Math.imul(Math.floor(i*7411)^0x5ca894bb,0x7feb352d);
  x=Math.imul(x^x>>>16,0x846ca68b);
  return ((x^x>>>16)>>>0)/4294967296;
}

export class Regard {
  across=0;
  level=0;
  turn=0;
  interest=0;
  sample(seconds:number,seed:number){
    const length=3.276+.771*stamp(seed+219.48);
    const t=seconds+9.31*seed;
    const i=Math.floor(t/length);
    const key=i+37.517*seed;
    const age=t-i*length-(.179+.338*stamp(key+61));
    const hold=.703+1.361*stamp(key+234);
    const side=stamp(key+109)>.5?1:-1;
    const span=.306+.405*stamp(key+712);
    const high=.516*stamp(key+349)-.264;
    // The eyes acquire the point first. As the chin arrives the pupils
    // ease back in their sockets. A brief second look stays near it.
    const gaze=rise(age,0,.131,hold,hold+.143);
    const head=rise(age,.142,.598,hold+.141,hold+.576);
    const second=rise(age,hold*.68,hold*.68+.105,hold,hold+.136);
    const nudge=second*(stamp(key+507)-.5);
    this.turn=side*span*.299*head;
    this.across=side*span*(gaze-.535*head)+.18*nudge;
    this.level=high*gaze-.127*nudge;
    this.interest=span*rise(age,.04,.205,.336,.652);
  }
}
