// 통화 화면: 답변 선택지가 잘리지 않고 끝까지 보이는지
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const W=+(process.env.W||390);let got=0;
for(let ses=0;ses<8&&!got;ses++){const ctx=await b.newContext({viewport:{width:W,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await ctx.newPage();p.setDefaultTimeout(5000);
await p.addInitScript(()=>{window.__skew=0;const D=Date.now.bind(Date);Date.now=()=>D()+window.__skew});
try{await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1200);
for(let i=0;i<3;i++){await p.locator('.qi:not(.dn)').first().click();await p.waitForTimeout(500);const segs=p.locator('.slide.list .cov .seg');const m=await segs.count();for(let k=0;k<m;k++)await segs.nth(k).locator('button').last().click().catch(()=>{});await p.locator('#go').click();await p.waitForTimeout(400);
 if(await p.locator('#gpop:not([hidden]) [data-frv],#gpop:not([hidden]) [data-pv]').count()){const o=p.locator('#gpop [data-frv],#gpop [data-pv]').first();await o.click();await o.click()}
 await p.waitForTimeout(600);await p.locator('#go').click().catch(()=>{});await p.waitForTimeout(400)}
await p.evaluate(()=>{window.__skew+=150*1000});await p.waitForTimeout(2500);
const ring=p.locator('#ring:not([hidden])');if(await ring.count()){console.log('ring found');await ring.locator('button').first().click().catch(()=>{});await p.waitForTimeout(1500);
 const info=await p.evaluate(()=>{const o=[...document.querySelectorAll('.ns')].map(b=>{const t=b.querySelector('.ntxt')||b;return{txt:t.innerText.trim().slice(0,40),sh:t.scrollHeight,ch:t.clientHeight,clamped:t.scrollHeight>t.clientHeight+1}});return o});
 console.log(JSON.stringify(info));if(info.length){await p.screenshot({path:OUT+`/call_${W}.png`});got=1}}
}catch(e){console.log('err',String(e.message).split('\n')[0])}
await ctx.close()}
if(!got)console.log('통화 선택지를 못 찾음');await b.close();srv.close()})();
