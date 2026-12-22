// The avenue and the two side walks are long rectangular stones.
// Describe the upper faces directly rather than sampling several
// hundred thousand flat grid cells at stair-nosing resolution.
function rise(x:number){
  const u=Math.max(0,Math.min(1,x));
  return u*u*(3-2*u);
}
export class Walkway{
  readonly h:number;
  constructor(readonly x:number,readonly z:number,readonly width:number,readonly depth:number,
    readonly thickness:number,readonly curb?:{x:number;depth:number;width:number;h:number}){
    this.h=thickness-.005;
  }
  distance(x:number,z:number){
    const u=Math.abs(x-this.x),v=Math.abs(z-this.z),c=this.curb;
    const edge=Math.abs(Math.min(.5*this.width-u,.5*this.depth-v));
    return c?Math.min(edge,Math.abs(Math.min(.5*c.width-Math.abs(u-c.x),.5*c.depth-v))):edge;
  }
  blend(x:number,z:number){
    return 1-rise((this.distance(x,z)-.48)/.406);
  }
  height(x:number,z:number,grade:boolean|"clear"=false){
    const u=Math.abs(x-this.x),v=Math.abs(z-this.z),c=this.curb;
    const walk=Math.min(.5*this.width-u,.5*this.depth-v);
    const lip=c?Math.min(.5*c.width-Math.abs(u-c.x),.5*c.depth-v):-1;
    if(grade===true){
      const road=this.h*rise(.5+walk/.488);
      return c?road+(c.h-road)*rise(.5+lip/.436):road;
    }
    const pad=grade==="clear"?.078:0;
    return c&&lip>=-pad?c.h:walk>=-pad?this.h:0;
  }
}
export const avenues=[
  new Walkway(0,40.5,6.8,33.5,.06,{x:3.52,width:.28,h:.12,depth:33.4}),
  new Walkway(0,-8.8,7.2,33,.06,{x:3.72,width:.28,h:.12,depth:32.8}),
  new Walkway(21.5,-20.8,11,3.4,.05),
  new Walkway(-21.5,-27.5,11,3.4,.05)
];
