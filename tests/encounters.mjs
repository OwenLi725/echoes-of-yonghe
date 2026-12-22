// Use the authored character's projected head, then a real pointer or touch.
// Read back visible text, the portrait and the actual walk. No control clicks
// inside page.evaluate, no access to player names or wish contents.
import {chromium} from "playwright";
import {strict as assert} from "node:assert";
import {mkdirSync} from "node:fs";
const base=new URL(process.argv[2]||"http://127.0.0.1:5190/");
assert(base.protocol==="file:"||base.hostname==="127.0.0.1");
base.search="?e2e=1";
const out=process.argv[3]||".work/atelier/encounters";
mkdirSync(out,{recursive:true});
const errors=[];
const browser=await chromium.launch({channel:"chrome",headless:true,args:process.platform==="darwin"?[
  "--use-gl=angle","--use-angle=metal","--ignore-gpu-blocklist"
]:[]});
const cats=[
  ["suyou","酥油",2.2,34],
  ["yinxing","银杏",-21.431,9.4],
  ["xuanmo","玄墨",-35.591,-34.891]
];
const talks=[
  ["monk_mingchen","明尘师父"],["pilgrim_lin_tea","林居士"],["pilgrim_su_willow","苏姑娘"],
  ["pilgrim_zhou_court","周姨"],["monk_qingfeng_court","清风法师"],["abbot_huiming","慧明禅师"],
  ["keeper_shen","沈掌柜"],["hermit_qimen","奇门居士"],["bridge_painter","阿沅"],
  ["lin_uncle","陆伯"],["north_path","拂晓"],["florist_qiao","乔师傅"],["yongyou_guest","阿禾"],
  ["novice_yuan","小圆"],["falun_keeper","和音师父"],["falun_musician","小满"],
  ["falun_reader","闻竹","teaching"],["wanfu_painter","宝珠"],["wanfu_carpenter","木师傅","lotus"],
  ["wanfu_visitor","如意","crown"]
];
try{
  const company=process.argv.includes("company");
  const answers=process.argv[6]==="answers";
  const sizes=[[1260,786,false],[391,844,true],[850,393,true],[320,581,true],[568,320,true],[667,375,true],[1024,768,false]];
  const requested=process.argv[4]?.split(",").map(Number);
  if(requested)for(const width of requested)assert(sizes.some(([w])=>w===width),"unsupported width "+width);
  const focus=process.argv[5]==="company"?undefined:process.argv[5]?.split(",");
  if(focus)for(const id of focus)assert([...cats,...talks].some(([entry])=>entry===id),"unknown resident "+id);
  for(const [width,height,touch] of sizes){
    if(process.argv[4]&&!process.argv[4].split(",").includes(String(width)))continue;
    const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
      deviceScaleFactor:width===391?2:1,locale:"zh-CN",offline:base.protocol==="file:"});
    page.on("pageerror",e=>{errors.push(e.name);console.log("page error",e.name,String(e.message).split("?")[0].slice(0,100))});
    page.on("console",m=>{if(m.type()==="error"&&!/ws:|Vite|WebSocket|token/i.test(m.text()))errors.push("console")});
    page.setDefaultTimeout(6490);
    const press=touch?"tap":"click";
    const shot=async name=>{
      // Capture the composited browser surface as well as the canvas.
      // Force a failure if the HUD survives but the 3D view drops out.
      const frame=await page.screenshot({path:out+"/"+width+"-"+name+".jpg",quality:93});
      const contrast=await page.evaluate(async b64=>{
        const jpg=new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:"image/jpeg"});
        const bitmap=await createImageBitmap(jpg),ctx=new OffscreenCanvas(52,38).getContext("2d");
        ctx.drawImage(bitmap,0,0,52,38);bitmap.close();
        const {data}=ctx.getImageData(8,12,36,13);
        let sum=0,area=0,count=0;
        for(let i=0;i<data.length;i+=4){
          const v=(data[i]+data[i+1]*2+data[i+2])*.25;
          sum+=v;area+=v*v;count++;
        }
        return Math.sqrt(area/count-(sum/count)**2);
      },frame.toString("base64"));
      assert(contrast>4,width+" uniform middle "+name);
    };
    const position=()=>page.evaluate(()=>window.__yongheSanctuary.snapshot().playerWorldPos);
    const target=id=>page.evaluate(id=>window.__yongheSanctuary.residentFrames().find(p=>p.id===id),id);
    const set=async(id,yaw,pitch,xShift,zShift=2.51)=>{
      const {x,z}=await target(id);
      await page.evaluate(([x,z,yaw,pitch,dist])=>{
        const game=window.__yongheSanctuary;
        game.teleportTo(x,z);
        game.setOrbit(yaw,pitch,dist);
      },[x+xShift,z+zShift,yaw,pitch,width<500?8.7:6.927]);
    };
    const front=page.locator('dialog.ys-dialog[open]');
    const meet=async (id,name)=>{
      const cat=cats.some(c=>c[0]===id);
      let ok=false;
      for(const [yaw,tilt,x,z] of [[0,cat?.31:.195,1.35,2.46],[-.16,.36,-1.73,2.81],[0,.46,1.568,3.774],[Math.PI,.381,-1.42,-2.95]]){
        await set(id,yaw,tilt,x,z);
        await page.waitForTimeout(369);
        const state=await target(id);
        if(!state.seen)continue;
        const head=state.head;
        if(!await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.tagName==="CANVAS",head))continue;
        if(touch)await page.touchscreen.tap(head.x,head.y);
        else await page.mouse.click(head.x,head.y);
        await page.waitForTimeout(338);
        if(await front.isVisible()&&await front.locator("h1").textContent()===name){ok=true;break}
        console.log("other target",name,head.x,head.y,await page.locator("dialog[open] h1").allTextContents());
        if(await page.locator("dialog[open]").count()){
          await page.keyboard.press("Escape");await page.waitForTimeout(337);
        }
      }
      if(!ok){await shot(id+"-miss");console.warn("MISS",width,id,await target(id),await position());}
      assert(ok,"Pick "+id+" at "+width);
      await page.waitForFunction(()=>{
        const c=document.querySelector("dialog[open] .yc-figure canvas");
        if(!c)return false;
        const g=c.getContext("2d");
        return g.getImageData(c.width/2,c.height*.414,1,1).data[3]===255&&g.getImageData(3,3,1,1).data[3]===0;
      });
      const at=await target(id);
      await page.waitForTimeout(267);
      const after=await target(id);
      assert(Math.hypot(at.x-after.x,at.z-after.z)<.01,"pause during conversation");
      const bounds=await front.evaluate(d=>{
        const b=d.getBoundingClientRect(),body=d.querySelector(".ys-dialog-body");
        return b.x>=0&&b.y>=0&&b.right<=innerWidth+.5&&b.bottom<=innerHeight+.5&&body.scrollWidth<=body.clientWidth+1;
      });
      assert(bounds,"outside viewport "+id);
      await shot(id);
    };
    await page.goto(base.href);
    await page.waitForFunction(()=>window.__yongheSanctuary,null,{timeout:25800});
    await page.locator("#arrival").waitFor({state:"detached",timeout:14130});
    if(process.argv.includes("--layouts")){
      await meet("suyou","酥油");
      const cases=[
        [1260,786],[391,844],[850,393],[320,581],[568,320],[667,375],[1024,768],
        [1180,820],[1100,710],[1060,730],[971,720],[969,612],[968,720],[910,666],[845,603],
        [740,430],[720,470],[692,391],[640,364],[542,400],[590,460],[540,444],[512,416],
        [480,320],[462,371],[444,320],[420,396],[414,408],[383,423],[375,445],[320,449],[320,320],
        [360,760],[365,699],[366,699],[367,735],[370,670],[375,812],[399,862],[440,920],
        [428,940],[410,788],[328,802],[768,1024],[820,1180],[960,1280],[1472,819],[1920,1080]
      ];
      let miss=0;let least=1e3;
      for(const [w,h] of cases){
        await page.setViewportSize({width:w,height:h});
        await page.waitForTimeout(88);
        const stats=await front.evaluate(d=>{
          const buttons=[...d.querySelectorAll(".yc-responses button")],info=[];
          for(const b of buttons){
            const {x,y,width,height}=b.getBoundingClientRect();
            const range=document.createRange();range.selectNodeContents(b);
            const line=range.getBoundingClientRect();
            const r={x,y,width,height,room:width-line.width,head:height-line.height};
            r.visible=x>=1&&y>=1&&x+width<=innerWidth-1&&y+height<=innerHeight-1&&
              b.contains(document.elementFromPoint(x+width/2,y+height/2))&&
              line.left>=x+1&&line.right<=x+width-1&&line.height<=height-1;
            info.push(r);
          }
          const title=d.querySelector("h1"),body=d.querySelector(".ys-dialog-body"),story=d.querySelector(".yc-story"),face=d.querySelector("canvas");
          const bb=face.getBoundingClientRect();
          const head=bb.y+bb.height*.414;
          const intact=title.clientWidth>=title.scrollWidth-1&&
            body.scrollWidth<=body.clientWidth+1&&body.scrollHeight<=body.clientHeight+1&&
            story.clientHeight>=22&&bb.height>86&&head>4&&face===document.elementFromPoint(bb.x+bb.width*.5,head);
          const clean=info.length===4&&info.every((q,i)=>q.visible&&q.width>=44&&q.height>=40&&
            q.room>3&&q.y===info[0].y&&(!i||q.x>info[i-1].x+info[i-1].width+2.9));
          return {clean,intact,least:Math.min(...info.map(v=>v.room)),title:[title.clientWidth,title.scrollWidth],body:[body.scrollWidth-body.clientWidth,body.scrollHeight-body.clientHeight],story:story.clientHeight,face:[Math.round(bb.height),Math.round(head)],room:info.map(v=>Math.round(v.room))};
        });
        const pass=stats.clean&&stats.intact;
        if(!pass){miss++;console.log(w,h,JSON.stringify(stats))}
        least=Math.min(least,stats.least);
        if(!pass||[1024,371,320,568,462,391,968,399,444,1260,820].includes(w)){
          await page.waitForTimeout(189);
          await page.screenshot({path:out+"/"+w+"-"+h+".jpg",quality:94});
        }
      }

      console.log("Total",cases.length,"misses",miss,"room",least);
      assert.equal(miss,0);
      await page.close();
      continue;
    }
    const stroll=async(id,name)=>{
      // Compare to projected body height, including the optical pan
      // on phones. A readable tag does not imply a visible companion.
      const together=async(state)=>{
        const c=await page.evaluate(()=>window.__yongheSanctuary.cameraFrame());
        const a=await target(id),head=a.head;
        const margin=Math.abs(head.x-(1+c.center)*width*.5)/((c.top-c.bottom)*height*.5);
        assert(a.seen&&c.present&&margin>.255,width+" "+id+" behind guest at "+state+" "+margin);
        assert(head.x>.047*width&&head.x<width*.953&&head.y>44&&head.y<height-44,"offscreen at "+state);
        assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.tagName==="CANVAS",head),id+" behind control at "+state);
        console.log(width,id,state,"span",margin.toFixed(3));
      };
      const invite=front.getByText("陪我慢走",{exact:true});
      const area=await invite.evaluate(el=>{
        const controls=[...el.parentElement.querySelectorAll("button")];
        const buttons=controls.map(b=>b.getBoundingClientRect());
        const fit=buttons.every((b,i)=>b.width>=44&&b.height>=40&&b.x>0&&b.y>0&&
          b.right<innerWidth&&b.bottom<innerHeight&&(!i||b.left>=buttons[i-1].right+3));
        const active=controls.every((b,i)=>{
          const {x,y,width,height}=buttons[i];
          return !b.disabled&&b.contains(document.elementFromPoint(x+width/2,y+height/2));
        });
        return {fit,active,labels:controls.map(b=>b.textContent),rows:new Set(buttons.map(b=>b.y)).size};
      });
      assert.deepEqual(area,{fit:true,active:true,labels:["再摸摸","蹲下陪它","陪我慢走","跟它走"],rows:1});
      await invite[press]();
      await page.waitForTimeout(492);
      await shot(id+"-first");
      await page.waitForTimeout(1621);
      await shot(id+"-arrived");await together("arrived");
      const badge=page.locator('[data-testid="cat-book"]');
      const book=page.locator(".pw-book[open]");
      const align=await badge.evaluate(b=>{
        const within=(a,c)=>a.x>=c.x-.501&&a.y>=c.y-.501&&a.right<=c.right+.51&&a.bottom<=c.bottom+.51;
        const pill=b.closest(".ys-top-left").getBoundingClientRect(),area=b.getBoundingClientRect();
        const all=[...b.querySelectorAll("span,svg")].map(e=>e.getBoundingClientRect());
        const valid=all.every(a=>within(a,area)&&within(a,pill));
        const full=within(area,pill);
        const sink=document.elementFromPoint(area.x+area.width*.5,area.y+area.height*.5)?.closest("button")===b;
        return [valid,full,sink,pill.right,document.querySelector(".ys-top-right").getBoundingClientRect().x,
          area.width,area.height];
      });
      assert(align.slice(0,3).every(Boolean)&&align[3]<align[4]&&align[5]>=38&&align[6]>=34,"badge "+align);
      const record=async(state,downloadImage,key=false)=>{
        if(key)await page.keyboard.press("h");else await badge[press]();
        await book.waitFor();
        const file=book.locator("[data-save]");
        await page.waitForFunction(()=>document.querySelector(".pw-book [data-save]")?.disabled===false,null,{timeout:15000});
        const area=await book.evaluate(d=>{
          const b=d.getBoundingClientRect();
          return [b.width,b.height,b.bottom,b.x,b.y,d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth,
          d.querySelector("header span").textContent, d.querySelector(".pw-words h2").textContent];
        });
        assert(area[2]<height&&area[3]>0&&area[4]>0&&!area[5]&&!area[6],JSON.stringify(area));
        await shot(id+"-"+state);
        if(downloadImage){
          const download=page.waitForEvent("download",{timeout:10250});
          await file[press]();
          const c=await download;
          assert.equal(c.suggestedFilename(),"雍和拾音 · 与"+name+"同行.png");
          await c.saveAs(out+"/"+width+"-"+id+"-"+state+".png");
        }
        if(key)await page.keyboard.press("Escape");else await book.locator("[data-keep]")[press]();
        await book.waitFor({state:"detached"});
        await page.waitForTimeout(492);
      };
      await page.evaluate(()=>{
        const g=window.__yongheSanctuary;
        g.teleportTo(0,47.51);g.setOrbit(0,.239,6.74);
      });
      await page.waitForTimeout(543);
      const mark=page.locator('button[data-resident="'+id+'"]');
      const text=await mark.textContent();
      assert(text.startsWith("同行"),text);
      const from=await position();
      await page.keyboard.down("w");
      await page.waitForTimeout(1810);
      await shot(id+"-am");await together("am");
      await page.waitForTimeout(2044);
      await shot(id+"-pm");await together("pm");
      await page.keyboard.up("w");
      await page.waitForTimeout(1640);
      await shot(id+"-walk");await together("walk");
      await record("trail",true);
      const at=await target(id),left=await position();
      const gap=Math.hypot(left.x-at.x,left.z-at.z);
      assert(Math.hypot(left.x-from.x,left.z-from.z)>5.27&&gap>.88&&gap<1.78,"gap "+gap);
      await page.evaluate(()=>{
        const g=window.__yongheSanctuary;
        g.teleportTo(0,-34);g.setOrbit(0,.218,6.85);
      });
      await page.waitForTimeout(983);
      await shot(id+"-inside");
      assert((await badge.textContent()).includes("等候"),"waiting badge");
      if(width===1260)await record("door",false,true);
      const door=await target(id);
      assert((await mark.textContent()).includes("门外"),"waiting");
      assert(Math.abs(door.z+28.342)<.15,"cat came inside or got lost");
      await page.evaluate(()=>{const g=window.__yongheSanctuary;g.teleportTo(.26,-23.25);g.setOrbit(Math.PI,.273,7.63)});
      await page.waitForTimeout(1802);
      await shot(id+"-outside");
      await page.waitForTimeout(3056);
      await shot(id+"-catch");await together("catch");
      const pos=await position(),who=await target(id);
      assert(Math.hypot(who.x-pos.x,who.z-pos.z)<1.86&&who.seen,"missed reunion");
      if(await mark.isVisible())await mark[press]();
      else if(who.seen){
        if(touch)await page.touchscreen.tap(who.head.x,who.head.y);
        else await page.mouse.click(who.head.x,who.head.y)
      }else throw Error("not seen after leaving the hall");
      await front.waitFor({timeout:4816});
      await page.waitForTimeout(516);
      await shot(id+"-talk");
      await front.getByText("去歇会儿",{exact:true})[press]();
      await page.waitForTimeout(814);
      await shot(id+"-home");
      assert((await mark.textContent()).includes("寺猫"));
      assert(!await badge.isVisible());
      await page.keyboard.press("h");
      assert(!await book.isVisible());
    };
    const chosen=focus;
    for(const [id,name,x,z] of cats){
      if(answers)continue;
      if(chosen&&!chosen.includes(id))continue;
      if(!company&&touch&&width!==391&&id!=="xuanmo")continue;
      if(id==="xuanmo")await page.evaluate(()=>window.__yongheSanctuary.setAtmosphere("night","sunny"));
      await meet(id,name);
      if(company){await stroll(id,name);continue}
      // Press the moving animal itself. Touch capture must also survive
      // dragging past the ear onto the transparent portrait background.
      const canvas=front.locator(".yc-figure canvas");
      const rect=await canvas.boundingBox();
      assert(rect);
      const point=(u,v)=>({x:rect.x+rect.width*u,y:rect.y+rect.height*v});
      const {x:px,y:py}=point(.582,.29);
      assert(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.matches(".yc-figure canvas"),[px,py]));
      const finger=touch?await page.context().newCDPSession(page):undefined;
      const move=async(type,u,v)=>{
        const pos=point(u,v);
        if(finger)return finger.send("Input.dispatchTouchEvent",{type,
          touchPoints:type==="touchEnd"?[]:[{...pos,id:2,radiusX:2.4,radiusY:2.4}]});
        if(type==="touchEnd")return page.mouse.up();
        await page.mouse.move(pos.x,pos.y);
        if(type==="touchStart")await page.mouse.down();
      };
      await move("touchStart",.582,.29);
      await page.waitForTimeout(288);
      await shot(id+"-stroke");
      for(let k=1;k<=6;k++)await move("touchMove",.582-.062*k,.29+.041*k);
      await move("touchEnd",0,0);
      await finger?.detach();
      await page.waitForTimeout(110);
      assert(await front.isVisible(),"A hand can leave the fur without dismissing the portrait");
      await front.getByText("再摸摸",{exact:true})[press]();
      await page.waitForTimeout(297);
      await shot(id+"-pet");
      await front.getByText("跟它走",{exact:true})[press]();
      await page.waitForTimeout(1227);
      const start=await position();
      const at=await target(id);
      await shot(id+"-trail");
      await page.waitForFunction(id=>{
        const a=window.__yongheSanctuary.residentFrames().find(p=>p.id===id);
        return !a.moving&&!a.following;
      },id,{timeout:22500});
      const end=await position();
      const after=await target(id);
      await shot(id+"-end");
      assert(Math.hypot(x-after.x,z-after.z)<.32,"cat strayed "+id);
      const space=Math.hypot(x-end.x,z-end.z);
      assert(space<1.84&&space>1.12,"no place beside "+id);
      console.log(width,id,"Walk",Math.hypot(x-start.x,z-start.z).toFixed(2),"lead",Math.hypot(at.x-start.x,at.z-start.z).toFixed(2),"landed",end.x.toFixed(2),end.z.toFixed(2));
    }
    await page.evaluate(()=>window.__yongheSanctuary.setAtmosphere("noon","sunny"));
    if(company){await page.close();continue}
    for(const [id,name,view] of talks){
      if(chosen&&!chosen.includes(id))continue;
      if(!answers&&!chosen&&touch&&!["monk_mingchen","florist_qiao","lin_uncle","falun_musician","wanfu_visitor"].includes(id))continue;
      await meet(id,name);
      if(answers){
        const ask=front.locator(".yc-ask");
        const story=front.locator(".yc-turns");
        const words=()=>story.locator('div[aria-hidden="false"] .yc-first').innerText();
        const greet=await words();
        const first=await ask.innerText();
        const positions=[];
        const seen=new Set([greet]);
        let scroll=0;
        for(let i=0;i<3;i++){
          const bounds=await front.evaluate(d=>{
            const box=el=>el.getBoundingClientRect();
            const controls=[...d.querySelectorAll("button:not([hidden])")].map(box);
            const ask=box(d.querySelector(".yc-ask"));
            const reply=box(d.querySelector(".yc-responses"));
            const story=d.querySelector(".yc-turns"),body=d.querySelector(".ys-dialog-body");
            return {
              fit:controls.every(b=>b.left> -1&&b.right<innerWidth+1&&b.top> -1&&b.bottom<innerHeight+1&&b.width>=31&&b.height>=35),
              clash:controls.some((a,i)=>controls.some((b,j)=>j>i&&a.left+.2<b.right&&a.right>b.left+.2&&a.top+.2<b.bottom&&a.bottom>b.top+.2)),
              spill:body.scrollWidth-body.clientWidth+story.scrollWidth-story.clientWidth,
              below:story.scrollHeight-story.clientHeight,
              positions:[ask.right,ask.top,reply.right,reply.bottom],
              active:box(story).height,close:box(d.querySelector(".ys-dialog-close")).right
            };
          });
          scroll=Math.max(scroll,bounds.below);
          assert(bounds.fit&&!bounds.clash&&!bounds.spill&&bounds.active>48&&bounds.below<=1,
            JSON.stringify({width,id,i,bounds}));
          positions.push(bounds.positions);
          const said=await ask.innerText();
          if(i===2)assert.equal(said,"回到开头");
          if(width===1260&&i===1){
            await ask.focus();await page.keyboard.press("Enter");
          }else await ask[press]();
          const text=await words();
          if(i<2){
            assert.match(said,/^[^？]+？$/);
            assert(!seen.has(text)&&text.length>12);
            seen.add(text);
            assert((await story.locator('[aria-hidden="false"] .yc-echo').innerText()).includes(said));
            await page.waitForTimeout(876);
            await shot(id+"-say"+i);
          }else{
            assert.equal(text,greet);assert.equal(await ask.innerText(),first);
          }
        }
        for(const line of positions)line.forEach((v,i)=>assert(Math.abs(v-positions[0][i])<1.1,
          JSON.stringify({width,id,positions})));
        console.log(width,id,"answered twice, returned",scroll);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(271);
        await front.waitFor({state:"hidden"});
        continue;
      }
      if(id==="falun_musician"){
        const isUp=()=>page.waitForFunction(()=>document.querySelector(".yc-notes .sounding"));
        if(width===1260){
          await front.getByText("听她吹笛",{exact:true})[press]();
          await isUp();
          await page.keyboard.press("Escape");
          await page.waitForTimeout(639);
          assert((await target(id)).lift<.037,"release on exit");
          await meet(id,name);
        }
        await front.getByText("听她吹笛",{exact:true})[press]();
        await isUp();
        assert((await target(id)).lift>.982,"plays with flute held to lips");
        await shot("bamboo");
        const go=front.getByText("去敲铃",{exact:true});
        await go.waitFor({state:"visible",timeout:9682});
        const notes=await front.locator(".yc-notes span").allTextContents();
        assert(notes.length===3&&notes.every(n=>"宫商角徵羽".includes(n)));
        if(width===391){
          await front.getByText("再听",{exact:true})[press]();
          await isUp();
          await go.waitFor({state:"visible",timeout:9682});
          assert.deepEqual(await front.locator(".yc-notes span").allTextContents(),notes);
        }
        await shot("replay");
        await go[press]();
        const bells=page.locator("dialog.nv[open] .nv-phrase");
        await bells.waitFor({timeout:19915});
        await page.waitForTimeout(624);
        assert.deepEqual(await bells.locator("b").allTextContents(),notes,"same request after walking to the bells");
        await shot("echo");
        for(const note of notes)await page.locator('[data-tone="'+("宫商角徵羽".indexOf(note))+'"]')[press]();
        assert.equal(await bells.locator(".nv-solved").count(),3);
        await page.keyboard.press("Escape");
        console.log(width,"From flute to bells",notes.join(""));
      }else if(view){
        await front.locator(".yc-responses .ys-btn-primary")[press]();
        const ctl=page.locator('dialog.nv[open] [data-view="'+view+'"][aria-pressed="true"]');
        await ctl.waitFor({timeout:15400});
        await page.waitForTimeout(731);
        await shot(id+"-detail");
        await page.keyboard.press("Escape");
      }else{
        await front.getByText("合十辞别",{exact:true})[press]();
        await page.waitForTimeout(444);
        assert.equal((await target(id)).action,"bowing");
        if(width>900||id==="monk_mingchen")await shot(id+"-bye");
      }
      await page.waitForTimeout(378);
      assert.equal(await page.locator("dialog[open]").count(),0);
      if(id!=="falun_musician")console.log(width,name,view||"bow");
    }
    // Also enter through the keyboard-accessible world tag. Dragging a
    // portrait's 3D head should turn the camera without opening a dialog.
    if(!answers&&!touch&&(!chosen||chosen.includes("tags"))){
      const id="falun_keeper";
      await set(id,0,.208,1.93,2.71);
      await page.waitForTimeout(542);
      const {head}=await target(id);
      await page.mouse.move(head.x,head.y);await page.mouse.down();
      await page.mouse.move(head.x+61,head.y+12,{steps:4});
      await page.mouse.up();
      await page.waitForTimeout(311);
      assert.equal(await page.locator("dialog[open]").count(),0);
      await set(id,0,.217,1.87,2.83);
      const nameplate=page.locator('[data-resident="falun_keeper"]');
      await nameplate.focus();await page.keyboard.press("Enter");
      await front.waitFor();
      assert.equal(await front.locator("h1").textContent(),"和音师父");
      await front.locator(".ys-btn-primary").click();
      await page.waitForTimeout(642);
      await page.keyboard.down("s");await page.waitForTimeout(148);await page.keyboard.up("s");
      await page.waitForTimeout(459);
      const stop=await position();
      await page.waitForTimeout(637);
      const here=await position();
      assert(Math.hypot(here.z-stop.z,here.x-stop.x)<.014);
      assert.equal(await page.locator("dialog[open]").count(),0);
      console.log(width,"Drag, accessible nameplate, station walk interrupted by S");
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
