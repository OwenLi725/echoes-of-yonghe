import {inscription} from "./lotCard";
const song='"Songti SC",STSong,"Noto Serif CJK SC",SimSun,serif';
const hand='"Kaiti SC",STKaiti,KaiTi,'+song;

// The mount is separate from the exposure. A visitor can take the
// identical moment home with or without the inscription, even when
// the scene underneath is still moving.
function mounted(photo:HTMLCanvasElement,place:string,date:Date){
  const card=document.createElement("canvas");
  const w=photo.width,h=photo.height,p=Math.max(1,Math.round(Math.min(w,h)*.032));
  const W=card.width=w+2*p,H=card.height=h+6*p;
  const g=card.getContext("2d")!;
  const gold="#a07132",ink="#173b37",vermilion="#9e3222";
  const paper=g.createLinearGradient(0,0,W,H);
  for(const [at,tone] of [[0,"#e7c988"],[.18,"#fff4d6"],[.56,"#f4e1b4"],[.85,"#fff6db"],[1,"#eed29c"]] as const)
    paper.addColorStop(at,tone);
  g.fillStyle=paper;g.fillRect(0,0,W,H);
  g.save();g.fillStyle="#894a22";g.globalAlpha=.053;
  for(let x=1;x<W;x+=5)g.fillRect(x,0,1,H);
  g.fillStyle="#fffcf2";g.globalAlpha=.11;
  for(let y=2;y<H;y+=4)g.fillRect(0,y,W,1);
  g.restore();
  const rule=(d:number,t:number,c:string,bottom=H)=>{
    g.strokeStyle=c;g.lineWidth=Math.max(1,t*p);
    g.strokeRect(d*p,d*p,W-d*p*2,bottom-d*p*2);
  };
  rule(.121,.139,ink);rule(.256,.026,gold);rule(.849,.033,gold,h+2*p);
  rule(.962,.044,ink,h+2*p);
  g.drawImage(photo,p,p);
  // Lacquer corner joints and a double rule, kept outside every pixel
  // of the original photograph.
  for(const x of [0,W])for(const y of [0,h+2*p]){
    g.save();g.translate(x,y);g.scale(x?-p:p,y?-p:p);
    g.lineWidth=.051;g.strokeStyle=ink;g.beginPath();g.moveTo(1.62,.612);
    g.lineTo(.4,.612);g.lineTo(.4,.412);g.lineTo(.619,.412);g.lineTo(.619,1.62);g.stroke();
    g.restore();
  }
  const centre=h+3.387*p;
  g.textBaseline="middle";g.textAlign="center";
  const box=(x:number,y:number,size:number,fill:string)=>{
    g.fillStyle=fill;g.fillRect(x-size*p/2,y-size*p/2,size*p,size*p);
  };
  g.save();g.translate(2.25*p,centre);g.rotate(-.031);
  box(0,0,2.46,vermilion);box(0,0,2.29,"#ffedbc");box(0,0,2.197,vermilion);
  g.fillStyle="#fff0c2";g.font=`700 ${.928*p}px ${hand}`;
  g.fillText("雍和",0,-p*.445);g.fillText("拾音",0,p*.535);
  g.restore();
  const day=inscription(date);
  const start=4.49*p,right=W-1.24*p;
  const brush=(s:string,x:number,y:number,px:number,font:string,tone:string,align:CanvasTextAlign,max:number)=>{
    g.font=`600 ${px*p}px ${font}`;g.fillStyle=tone;g.textAlign=align;
    g.fillText(s,x,y,max);
  };
  const narrow=w/p<37||Array.from(place).length>16;
  const space=(narrow?7.32:12.88)*p;
  const room=right-space-start-p*1.39;
  const title=Math.min(1.419,room/Math.max(1,Array.from(place).length*p));
  brush(place,start,centre+.057*p,title,hand,ink,"left",room);
  if(narrow){
    const i=day.indexOf("年")+1;
    brush(day.slice(0,i),right,centre-.49*p,.73,song,gold,"right",space);
    brush(day.slice(i),right,centre+.55*p,.824,song,ink,"right",space);
  }else brush(day,right,centre+.06*p,.807,song,ink,"right",space);
  // A small gold cloud separates the two inscriptions where they
  // leave enough room. Never put ornament through the lettering.
  const a=start+(Array.from(place).length*title+.69)*p,b=right-space-p*.43;
  if(b-a>5.17*p){
    g.save();g.translate((a+b)/2,centre);g.scale(p,p);g.strokeStyle=gold;
    g.lineWidth=.033;
    for(const sign of [-1,1]){
      g.save();g.scale(sign,sign);g.beginPath();
      g.moveTo((b-a)/(2*p),0);g.lineTo(1.371,0);
      g.bezierCurveTo(.92,-.023,.766,-.597,.219,-.597);
      g.bezierCurveTo(-.412,-.597,-.617,-.033,-.361,.174);
      g.bezierCurveTo(-.063,.466,.361,.073,.089,-.089);
      g.stroke();g.restore();
    }
    g.restore();
  }
  return card;
}

export function postcard(source:HTMLCanvasElement,place:string,render:()=>HTMLCanvasElement|void,
    group?:()=>void,quietStreet?:()=>HTMLCanvasElement|undefined):void{
  // Copy synchronously before a WebGL back buffer is recycled. No DOM,
  // nameplates, saved wishes, journal entries or account data are sampled.
  const view=render()||source;
  const date=new Date();
  const card=mounted(view,place,date);
  const p=Math.round((card.width-view.width)/2);
  const second=view!==source?quietStreet?.():undefined;
  const dialog=document.createElement("dialog");
  dialog.className="ys-postcard";
  dialog.setAttribute("aria-label","游园留影");
  const mark=(path:string)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  dialog.innerHTML=`<footer>
    <div><button type="button">${mark("M20 12H4m7-7-7 7 7 7")}返回</button></div>
    <div class="pc-options"><label><input type="checkbox" checked>题签</label></div>
    <span role="status">装裱中</span>
  </footer>`;
  const choice=dialog.querySelector("input")!;
  const ready=dialog.querySelector("span")!;
  const day=new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",year:"numeric",month:"long",day:"numeric"}).format(date);
  card.setAttribute("aria-label",place+" · "+day);
  let current=card,original:HTMLCanvasElement|undefined,version=0;
  let walkers:HTMLInputElement|undefined,alone:HTMLCanvasElement|undefined;
  if(second&&second.width===view.width&&second.height===view.height){
    const option=document.createElement("label");
    option.title="只收起路过的模拟游客。同游的朋友、常住的人和猫咪还在。";
    option.innerHTML='<input type="checkbox" data-walkers checked>路人';
    choice.closest("label")!.before(option);
    walkers=option.querySelector("input")!;
  }
  const save=()=>{
    const take=++version;
    ready.textContent="正在准备";
    const link=document.createElement("a");
    const quiet=walkers&&!walkers.checked;
    link.download=`雍和拾音·${place}·${day}${quiet?"·清景":""}${choice.checked?"":"·原景"}.png`;
    link.innerHTML=mark("M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5")+(choice.checked?"保存明信片":"保存原景");
    const ok=(url:string)=>{
      if(take!==version||!dialog.open)return;
      link.href=url;
      ready.replaceChildren(link);
    };
    const direct=()=>{if(take===version&&dialog.open)ok(current.toDataURL("image/png"))};
    // Let the picture appear while Chrome writes the PNG. A late result
    // from a different mount must never replace the current download.
    current.toBlob(blob=>{
      if(take!==version||!dialog.open)return;
      if(!blob){direct();return}
      const reader=new FileReader();
      reader.onload=()=>ok(reader.result as string);
      reader.onerror=direct;
      reader.readAsDataURL(blob);
    },"image/png");
  };
  function show(){
    let next=card;
    if(walkers&&!walkers.checked&&second){
      if(choice.checked){
        if(!alone){
          alone=mounted(second,place,date);
          alone.setAttribute("aria-label",place+" · 清景 · "+day);
        }
        next=alone;
      }else{
        next=second;
        next.setAttribute("aria-label",place+" · 清景 · 原景");
      }
    }else if(!choice.checked){
      if(!original){
        original=document.createElement("canvas");
        original.width=card.width-2*p;original.height=card.height-6*p;
        original.setAttribute("aria-label",place+" · 原景");
        original.getContext("2d")!.drawImage(card,-p,-p);
      }
      next=original;
    }
    if(next!==current){current.replaceWith(next);current=next}
    save();
  }
  choice.onchange=show;
  if(walkers)walkers.onchange=show;
  dialog.prepend(card);
  dialog.querySelector("button")!.onclick=()=>dialog.close();
  if(group){
    const button=document.createElement("button");
    button.type="button";button.innerHTML=mark("M2 20c0-7 13-7 13 0M8.5 5a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 1 1 0-6.6M15 5a3 3 0 0 1 0 6M16.5 15Q22 15.5 22 20")+"合影";button.title="庭前合影（G）";
    button.onclick=()=>{dialog.close();group()};
    dialog.querySelector("footer button")!.after(button);
  }
  dialog.onclose=()=>{version++;dialog.remove()};
  document.body.appendChild(dialog);
  dialog.showModal();
  save();
}
