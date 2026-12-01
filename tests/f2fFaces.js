// 손님 10명의 눈 깜빡임(감김)·입 벌림 위치가 얼굴과 맞는지 강제 프레임으로 캡처
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
for(let i=1;i<=10;i++){const id='p'+i;const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await ctx.newPage();p.setDefaultTimeout(20000);
 await p.goto(base);await p.waitForTimeout(300);await p.evaluate(x=>{window.__f2f.force=[x,'p1']},id);await p.locator('#f2fBeta').click();
 await p.waitForFunction(()=>document.getElementById('f2c')?.classList.contains('here')&&document.getElementById('f2w').classList.contains('open'),null,{timeout:20000});await p.waitForTimeout(1300);
 await p.addStyleTag({content:'.f2say,.f2idle{display:none!important}.f2cw .f2jaw,.f2cw .f2mo,.f2cw .f2eye{animation:none!important}'});
 const w=await p.locator('#f2w').boundingBox();const clip={x:w.x+40,y:w.y+20,width:w.width-80,height:w.height*.62};
 const frames={a:'.f2jaw{transform:translateY(0)!important}.f2mo{transform:scaleY(0)!important}.f2eye{transform:scaleY(0)!important}',b:'.f2jaw{transform:translateY(14%)!important}.f2mo{transform:scaleY(1)!important}.f2eye{transform:scaleY(1)!important}'};
 for(const [k,css] of Object.entries(frames)){const h=await p.addStyleTag({content:css});await p.waitForTimeout(120);await p.screenshot({path:OUT+`/face_${id}_${k}.png`,clip});await h.evaluate(e=>e.remove())}
 await ctx.close()}
await b.close();srv.close();console.log('ok')})();
