import illustrated from "../assets/palace/florilegium.webp?inline";
import glaze from "../assets/palace/teaGlazes.webp?inline";
import {blends} from "../rituals/teaService";
import {inscription,keepLotCard} from "./lotCard";

const song='"Songti SC",STSong,"Noto Serif SC","Noto Serif CJK SC",SimSun,serif';
const hand='"Kaiti SC",STKaiti,KaiTi,'+song;
const swatches=["#124b43","#192f58","#83291c"];
const medal=["清芬","金风","余温"];
const red="#a83c27",gold="#ad8140",paper="#ffefcf",ink="#372117";
const dateStamp=new Intl.DateTimeFormat("zh-CN",{
  day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Shanghai"
});
const loaded=new Map<string,Promise<HTMLImageElement|null>>();
function getImage(url:string){
  let p=loaded.get(url);
  if(!p){
    p=new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>resolve(null);
      image.src=url;
    });
    loaded.set(url,p);
  }
  return p;
}

// Bookmark data is an index into the three local paintings and the date
// of the first cup. No profile, location, private text or picture is read.
export async function teaMark(canvas:HTMLCanvasElement,index:number,day:number){
  const [picture,seal]=await Promise.all([getImage(illustrated),getImage(glaze)]);
  const tea=blends[index],dark=swatches[index],date=new Date(day);
  const width=canvas.width=1024,height=canvas.height=2176;
  const g=canvas.getContext("2d")!;
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality="high";
  const line=(points:number[][],paint=gold,n=3)=>{
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.lineWidth=n;g.strokeStyle=paint;g.stroke();
  };
  const circle=(x:number,y:number,r:number,tone:string,w:number)=>{
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.strokeStyle=tone;g.lineWidth=w;g.stroke();
  };
  const words=(text:string,x:number,y:number,size:number,gap:number,color:string,vertical=false,
    font=song,weight=600)=>{
    g.fillStyle=color;g.textAlign="center";g.textBaseline="middle";
    g.font=`${weight} ${size}px ${font}`;
    const letters=[...text];
    letters.forEach((c,i)=>{
      const d=(i-(letters.length-1)*.5)*gap;
      g.fillText(c,x+(vertical?0:d),y+(vertical?d:0),size*1.07);
    });
  };
  const frame=(space:number,tone:string,n:number)=>{
    g.lineWidth=n;g.strokeStyle=tone;g.strokeRect(space,space,width-space*2,height-space*2);
  };
  g.fillStyle=paper;g.fillRect(0,0,width,height);
  if(picture){
    const left=[0,484,1018][index],right=[483,1018,1536][index];
    g.drawImage(picture,left,0,right-left,picture.naturalHeight,0,53,width,2070);
  }
  for(const side of [1,-1]){
    g.save();
    if(side<0){g.translate(width,height);g.rotate(Math.PI)}
    g.fillStyle=dark;g.fillRect(0,0,width,76);
    if(seal){
      g.save();g.globalAlpha=.44;g.globalCompositeOperation="screen";
      g.drawImage(seal,6,index*seal.naturalHeight/3+121,1182,96,0,11,width,59);
      g.restore();
    }
    line([[0,75],[width,75]],gold,7);
    line([[0,85],[width,85]],dark,2);
    for(const turn of [1,-1]){
      g.save();
      if(turn===-1){g.translate(width,0);g.scale(-1,1)}
      line([[36,192],[36,122],[81,122],[81,159],[54,159],[54,104],[132,104]],dark,4);
      line([[50,134],[66,134],[66,147],[50,147]],gold,3);
      g.restore();
    }
    g.restore();
  }
  frame(8,dark,16);frame(14,gold,4);frame(22,dark,3.5);
  g.save();g.translate(width/2,252);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    line([[148,0],[399,0]],gold,3);
    line([[175,-12],[353,-12]],gold,1.5);
    line([[175,12],[353,12]],gold,1.5);
    for(const x of [175,353,398]){
      line([[x-11,0],[x,-12],[x+11,0],[x,12],[x-11,0]],dark,4);
    }
    g.restore();
  }
  for(let j=0;j<20;j++){
    g.rotate(Math.PI*.1);
    g.beginPath();g.moveTo(0,-141);g.quadraticCurveTo(29,-130,0,-95);
    g.quadraticCurveTo(-29,-130,0,-141);g.strokeStyle=gold;g.lineWidth=3;g.stroke();
  }
  circle(0,0,115,dark,11);
  if(seal){
    g.save();g.beginPath();g.arc(0,0,111,0,Math.PI*2);g.clip();
    g.drawImage(seal,1214,index*seal.naturalHeight/3+13,314,314,-112,-112,224,224);
    g.restore();
  }
  circle(0,0,108,gold,5);g.restore();
  words(tea.label,512,477,113,151,dark,false,hand,700);
  words("松风茶亭",512,591,42,73,ink);
  line([[139,589],[303,589]],dark,2);line([[721,589],[885,589]],dark,2);
  for(const x of [339,512,685])line([[x,665],[x,1098]],gold,1.7);
  tea.verse.forEach((text,i)=>words(text,599-i*174,887,59,65,ink,true,hand,600));
  const dateText=inscription(date);
  words(dateText,787,858,33,Math.min(39,411/dateText.length),dark,true,song,500);
  words("雍和拾音",239,756,36,42,dark,true);
  g.save();g.translate(239,967);g.rotate(-.033);
  g.fillStyle=red;g.fillRect(-35,-61,70,122);
  g.strokeStyle=paper;g.lineWidth=3;g.strokeRect(-29,-55,58,110);
  words(medal[index],0,3,44,51,paper,true,hand,700);
  g.restore();
  canvas.setAttribute("aria-label",tea.label+"。"+tea.verse.join("，")+"。"+dateStamp.format(date));
  return "雍和拾音·"+tea.label+"·"+dateStamp.format(date)+".png";
}

export function openTeaMark(owner:HTMLDialogElement,index:number,day:number){
  const dlg=document.createElement("dialog");
  const tea=blends[index];
  dlg.className="tea-letter";
  dlg.setAttribute("aria-label",tea.label+"茶笺");
  dlg.setAttribute("closedby","any");
  dlg.innerHTML=`
    <div class="tea-illustration">
      <button type="button" aria-label="放大茶笺" aria-pressed="false"><canvas></canvas></button>
    </div>
    <footer>
      <button type="button" class="tea-return">返回</button>
      <button type="button" class="tea-save" disabled>保存茶笺</button>
    </footer>`;
  const pane=dlg.querySelector<HTMLElement>(".tea-illustration")!;
  const art=dlg.querySelector("canvas")!;
  const zoom=pane.querySelector("button")!;
  const save=dlg.querySelector<HTMLButtonElement>(".tea-save")!;
  const exit=dlg.querySelector<HTMLButtonElement>(".tea-return")!;
  exit.onclick=()=>dlg.close();
  zoom.onclick=()=>{
    const close=dlg.classList.toggle("large");
    zoom.setAttribute("aria-pressed",String(close));
    zoom.setAttribute("aria-label",close?"缩小茶笺":"放大茶笺");
    pane.scrollTop=0;
  };
  const leave=()=>dlg.close();
  owner.addEventListener("close",leave);
  dlg.addEventListener("close",()=>{
    owner.removeEventListener("close",leave);dlg.remove();
  },{once:true});
  document.body.appendChild(dlg);
  dlg.showModal();exit.focus({preventScroll:true});
  void teaMark(art,index,day).then(file=>{
    if(!dlg.open)return;
    save.disabled=false;
    save.onclick=()=>keepLotCard(art,file);
  });
}
