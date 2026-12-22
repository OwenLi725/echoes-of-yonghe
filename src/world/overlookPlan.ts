export const DECK={x:-33,z:-51.5,top:.409,wide:4.53,deep:3.24} as const;
export const MAT={x:-33.2,z:-51.2} as const;
export const LENS={x:-31,z:-53,pivot:2.068,bearing:.663,altitude:.467} as const;
export const SCOPE={x:-31.555,z:-51.392} as const;
export const CRANES=[[-36.5,-49.5],[-29.5,-49.5]] as const;
export const deckBlocks=[
  // The rail across the far edge, the end returns and the two lamp plinths.
  [-37.69,-28.3,-54.83,-54.14],
  [-37.67,-37.11,-54.44,-48.455],[-28.92,-28.25,-54.44,-48.455],
  ...CRANES.map(([x,z])=>[x-.481,x+.481,z-.488,z+.488] as const),
  [LENS.x-.861,LENS.x+.861,LENS.z-.866,LENS.z+.861],
] as const;

export const deckLens=[
  ...CRANES.map(([x,z])=>[x,z,.349,.34,0,2.827] as const),
  [LENS.x,LENS.z,.342,.356,DECK.top,LENS.pivot+.411],
  [LENS.x+.38,LENS.z-.402,.334,.362,LENS.pivot,LENS.pivot+.662],
  [DECK.x,-54.47,4.357,.158,0,1.396],
  [-37.43,DECK.z,.18,2.793,0,1.406],[-28.57,DECK.z,.18,2.793,0,1.406],
] as const;

export function terraceHeight(x:number,z:number){
  const dx=Math.abs(x-DECK.x),dz=z-DECK.z;
  const run=(inset:number,span:number)=>{
    const t=Math.max(0,Math.min(1,1+inset/span));
    return t*t*(3-2*t);
  };
  // The side returns are closed by stone. In front, each of the three
  // landings runs the full width, so a diagonal step never hits a cliff.
  const top=Math.min(DECK.wide-dx,DECK.deep-Math.abs(dz));
  const height=Math.min(run(top,1.058),run(DECK.wide+.154-dx,.926));
  const cushion=.232*run(.369-Math.hypot(x-MAT.x,z-MAT.z),.458);
  return DECK.top*height+cushion;
}
