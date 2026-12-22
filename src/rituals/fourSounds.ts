import type {P} from "../scene/atelier/carver";
import {RIVER_CENTER_Z as bridgeZ} from "../world/worldLayout";

// World coordinates. The bell's support, the head of each stalk and the touch
// targets all use the same layout. Facing east puts +z on the listener's right.
export const windPin=(n:number):P=>[(n-1)*.994,4.59,37.717];
export const chimeScale=(n:number)=>1.024-.086*n;
export const rainPin=(n:number):P=>[[6.664,6.94,6.697][n],[.418,.565,.453][n],bridgeZ+(n-1)*1.088];
export const rainSize=(n:number)=>[1.138,1.258,1.112][n];
export const voices=["wind","drops","bell","wood"] as const;
export type EchoVoice=typeof voices[number];
export type Sight={x:number;y:number;visible:boolean};

export function breath(age:number,phase:number,air:number){
  const kick=Math.exp(-2.514*age);
  const gust=Math.sin(phase)*.064+.036*Math.sin(.774*phase);
  const impulse=.322*kick*Math.sin(11.53*age);
  return {
    swing:air*(gust+impulse),
    lean:air*(.03*Math.cos(phase*1.463)+kick*.143*Math.sin(13.86*age)),
    pendulum:air*(.73*gust-.369*kick*Math.sin(12.853*age)),
    turn:air*(.347*Math.sin(phase*.842)+.772*kick*Math.sin(7.62*age)),
    light:Math.min(1,2.64*Math.exp(-5.17*age)),
  };
}

export function shower(age:number,air:number){
  const active=age>=0&&age<.694&&air>0;
  const contact=Math.max(0,age-.098);
  const fall=Math.min(1,age/.098);
  const t=Math.min(1,contact/.458);
  return {
    active,
    height:.879*(1-fall*fall),
    scatter:t,
    lift:1.378*t*(1-t),
    settle:-.123*Math.sin(24.45*contact)*Math.exp(-6.39*contact)*air,
    light:Math.min(1,4.92*Math.exp(-6.05*contact)),
  };
}
