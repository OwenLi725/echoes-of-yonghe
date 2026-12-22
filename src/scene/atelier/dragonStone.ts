import {smooth} from "./carver";
import {type Model,white} from "./studio";
import {finish as F} from "./patina";

// Coordinates on our stone cartoon. Each cut gives the centre, half
// width and height in millimetres. Shallow cuts in the ground are kept
// separate from the long back, paws and pearl that stand above them.
type Cut=[number,number,number,number];
const edge=6.48,span=347.04,grid=96,stride=grid+1;

function design(){
  const peak=new Float32Array(stride*stride);
  const x=(u:number)=>(u-edge)*grid/span;
  const stamp=([sx,sy,sr,h]:Cut)=>{
    const a=x(sx),b=x(sy),r=sr*grid/span;
    const i0=Math.max(0,Math.ceil(a-r)),i1=Math.min(grid,Math.floor(a+r));
    const j0=Math.max(0,Math.ceil(b-r)),j1=Math.min(grid,Math.floor(b+r));
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const n=j*stride+i;
      const t=1-((i-a)**2+(j-b)**2)/(r*r);
      if(t>0)peak[n]=Math.max(peak[n],h*t*(1.71-.71*t));
    }
  };
  const branch=(...knots:Cut[])=>{
    for(let k=1;k<knots.length;k++){
      const a=knots[k-1],b=knots[k];
      const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.65);
      for(let j=0;j<=count;j++)stamp(a.map((p,i)=>p+(b[i]-p)*j/count) as Cut);
    }
  };
  // Neck, three turns of the spine and a split tail.
  branch([185,89,19,30],[139,77,16,24],[119,78,15,28],[99,85,17,29],
    [88,100,17,30],[89,113,17,30],[101,126,17,31],[128,132,18,31],
    [160,136,18,32],[174,145,19,36],[178,157,19,36],[175,168,18,35],
    [159,178,18,32],[141,182,17,31],[94,183,17,26],[69,191,16,26],
    [55,205,15,25],[53,221,13,22],[64,238,11,19],[91,252,11,18],
    [122,251,13,24],[148,241,16,25],[164,238,16,24],[182,241,16,25],
    [212,258,15,26],[231,261,14,26],[245,254,13,26],[258,234,13,22],
    [267,214,11,21],[280,205,9,17],[305,202,5,9]);
  branch([258,230,11,20],[276,226,11,16],[293,218,10,14],[318,198,6,9]);
  branch([266,220,10,20],[271,196,10,18],[283,181,9,14],[304,166,4,8]);
  // Brow, long nose, horns, mane. The jaw is higher than the whiskers.
  branch([199,91,23,36],[214,87,18,38],[231,79,11,37]);
  branch([199,91,17,34],[211,101,12,31],[225,98,8,24]);
  branch([183,85,17,31],[159,64,16,21],[132,50,13,15],[103,38,7,9]);
  branch([213,80,11,29],[176,52,10,22],[135,26,6,14]);
  branch([180,89,11,27],[139,104,11,18],[108,103,7,13]);
  branch([216,95,6,16],[241,112,5,12],[263,105,4,10]);
  // Raised limbs in front of the clouds.
  branch([94,113,12,26],[73,118,10,26],[56,105,9,22],[43,82,9,23]);
  branch([169,136,13,27],[199,151,12,25],[225,161,13,25],[247,135,9,21],[257,115,10,22]);
  branch([157,182,13,26],[169,198,11,21],[177,213,11,20],[209,201,7,20],[221,181,9,20]);
  branch([91,251,13,24],[112,226,12,26],[98,218,10,23],[74,220,10,22]);
  for(const [x,y,turn] of [[43,82,-1],[257,115,1],[221,181,-1],[74,220,-1]]){
    for(let i=-1;i<=1;i++)branch([x,y,7,21],[x+i*13,y-12,5,15],[x+i*18+turn*4,y-18,3,11]);
  }
  stamp([293,84,17,33]);
  // Clouds, tongues of flame and the foam above the waves.
  for(const [cx,cy,r] of [[43,45,17],[217,34,19],[314,37,11],[325,118,13],
    [301,140,17],[237,226,17],[209,263,16],[171,210,13],[104,204,13],
    [36,156,15],[45,128,10],[141,157,13],[50,246,16],[135,269,16]]){
    stamp([cx,cy,r,15]);stamp([cx+r*.85,cy+4,.684*r,12]);stamp([cx-r*.83,cy+3,r*.73,11]);
  }
  for(const q of [-1,1])branch([293+q*11,84,7,14],[293+q*23,69,6,14],
    [293+q*21,54,6,13],[293+q*8,34,4,11]);
  for(let i=0;i<4;i++){
    const swell:Cut[]=[];
    for(let t=0;t<=60;t++){
      const x=24+t*5.2,a=x*.046+i*.342;
      swell.push([x,304+Math.sin(a)*(23-i*4)+i*7,8-i*.8,17-i*2.7]);
    }
    branch(...swell);
  }
  // Soften the join between neighbouring tool paths, keeping an even
  // shoulder under the border. A shoe must never meet a loose triangle.
  const level=new Float32Array(peak.length);
  for(let j=1;j<grid;j++)for(let i=1;i<grid;i++){
    const k=j*stride+i;
    const d=Math.min(i,j,grid-i,grid-j);
    const lip=d===1?10:d<=3?9:d===4?1:0;
    level[k]=Math.max(lip,d<4?0:.584*peak[k]+.104*(peak[k-1]+peak[k+1]+peak[k-stride]+peak[k+stride]));
  }
  return level;
}

export function cloudStones(g:Model,plaque:number){
  const cut=g.simple?null:design(),n=cut?grid:1;
  for(let panel=0;panel<2;panel++){
    const dz=(panel-.5)*(plaque+.016);
    g.patch(n,n,white,F.dragon,(u,v,i,j)=>{
      const h=cut?cut[(n-j)*stride+(panel?i:n-i)]:10;
      // The centre is worn smooth underfoot. Fade into the deeper work
      // along the two sides without a shelf under a turning heel.
      const relief=.54+.46*smooth(.133,.329,Math.abs(u-.5));
      const height=.016+(h-10)*.001*relief;
      return [(u-.5)*plaque,height,dz+(.5-v)*plaque,.89+Math.min(.187,h*.0076),panel?u:1-u,v];
    });
  }
}
