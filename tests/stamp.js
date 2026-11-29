const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(4000);
await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor();await p.waitForTimeout(1200);
await p.locator('.qi').first().click();await p.waitForTimeout(1000);
await p.locator('.cov .seg button').first().click();
let i=0;for(const t of [0,40,80,120,170,280]){await p.evaluate(t=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=t}),t);await p.screenshot({path:`${OUT}/st_${i++}.png`,clip:{x:0,y:100,width:390,height:300}})}
await b.close();srv.close()})();
