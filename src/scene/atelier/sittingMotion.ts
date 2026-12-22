import type {AvatarAction} from "../../types/sanctuary";
import {smooth} from "./carver";
import {Nuzzle} from "./nuzzle";

// Finish lowering a raised hand before joining the palms or reaching
// towards the stool. Reversing the same gesture unwinds its own path.
export class SittingMotion{
  readonly bond=new Nuzzle();
  private held=0;
  private u=0;
  clear(){this.bond.clear();this.u=this.held=0}
  get wave(){return this.held===1?this.amount:0}
  get face(){return this.held===2?this.amount:0}
  get hands(){return this.held===2?0:this.amount}
  private get amount(){return smooth(0,1,this.u)}
  get action():AvatarAction{
    return this.held===1?"greeting":this.held===3?"chanting":"still";
  }
  ready(pose:number){
    if(pose===4)return this.bond.ready;
    return !this.bond.active&&this.held===pose&&this.u===(pose?1:0);
  }
  advance(pose:number,dt:number,reduced:boolean){
    const stroke=pose===4;
    if(reduced){
      this.held=stroke?0:pose;
      this.u=+!!this.held;
    }else if(this.held&&this.held!==pose){
      this.u=Math.max(0,this.u-dt/.467);
      if(!this.u)this.held=0;
    }else if(!this.bond.active&&!stroke&&pose){
      this.held=pose;
      this.u=Math.min(1,this.u+dt/(pose===2?.487:.556));
    }
    this.bond.advance(stroke&&!this.held,dt,reduced);
  }
}
