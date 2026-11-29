// 두 번째 고객(스님)까지 빠르게 진행해 입 모양 프레임을 캡처 (키보드로 도장 찍기)
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await ctx.newPage();p.setDefaultTimeout(15000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(base);await p.waitForTimeout(400);await p.locator('#f2fBeta').click();
const stampFin=async()=>{await p.waitForFunction(()=>document.querySelectorAll('.f2doc.spill').length>=3&&document.querySelectorAll('.f2doc.spill').length===document.querySelectorAll('.f2doc').length);await p.waitForTimeout(1500);await p.locator('.f2sg').focus();await p.keyboard.press('Enter');await p.waitForTimeout(200);await p.locator('#f2ok').click()};
await stampFin();
await p.waitForFunction(()=>/창구 2 \/ 2/.test(document.getElementById('f2hd')?.textContent||''));
await p.waitForFunction(()=>document.getElementById('f2c')?.classList.contains('here'));await p.waitForTimeout(500);
await p.addStyleTag({content:'.f2say,.f2idle{display:none!important}.f2cw .f2jaw,.f2cw .f2mo,.f2cw .f2eye{animation:none!important}'});
const shots={a:'.f2jaw{transform:translateY(0)!important}.f2mo{transform:scaleY(0)!important}.f2eye{transform:scaleY(0)!important}',b:'.f2jaw{transform:translateY(11%)!important}.f2mo{transform:scaleY(1)!important}.f2eye{transform:scaleY(0)!important}',c:'.f2jaw{transform:translateY(5%)!important}.f2mo{transform:scaleY(.5)!important}.f2eye{transform:scaleY(1)!important}'};
const w=await p.locator('#f2w').boundingBox();
for(const [k,css] of Object.entries(shots)){const h=await p.addStyleTag({content:css});await p.waitForTimeout(150);await p.screenshot({path:OUT+`/f2f_monk_${k}.png`,clip:{x:w.x+60,y:w.y+10,width:w.width-120,height:w.height-60}});await h.evaluate(e=>e.remove())}
console.log(errs.join('|')||'ok');await b.close();srv.close()})();
