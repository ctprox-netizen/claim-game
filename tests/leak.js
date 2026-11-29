// 심사 직후 화면에 정답/오답 단서가 남는지 검사 (실손 포함·어려움 난이도 포함). 여러 건 반복
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
let checked=0,sil=0;const leaks=new Set();
for(let ses=0;ses<+(process.env.S||4);ses++){const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(5000);
try{await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'매우 어려움'}).first().click().catch(()=>{});await p.locator('button',{hasText:'실손 포함'}).first().click().catch(()=>{});await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});
await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1500);
const n=Math.min(await p.locator('.qi').count(),6);
for(let i=0;i<n;i++){await p.locator('.qi').nth(i).click();await p.waitForTimeout(600);
 if(await p.locator('.cov .silv').count())sil++;
 const segs=p.locator('.slide.list .cov .seg');const m=await segs.count();for(let k=0;k<m;k++)await segs.nth(k).locator('button').nth(k%2).click().catch(()=>{});
 await p.locator('#go').click();await p.waitForTimeout(500);
 if(await p.locator('#gpop:not([hidden]) [data-frv],#gpop:not([hidden]) [data-pv]').count()){const o=p.locator('#gpop [data-frv],#gpop [data-pv]').first();await o.click();await o.click()}
 await p.waitForTimeout(700);
 if(await p.locator('.stamp').count()){checked++;const t=await p.evaluate(()=>[...document.querySelectorAll('.paper.policy .res,.paper.policy .mk,.notice .res')].map(e=>e.innerText.trim().slice(0,60)));t.forEach(x=>leaks.add(x));const tot=await p.evaluate(()=>(document.querySelector('.total')||{}).innerText||'');if(/정답/.test(tot))leaks.add('합계:'+tot.replace(/\s+/g,' '))}
 await p.waitForTimeout(1500);await p.locator('#go').click().catch(()=>{});await p.waitForTimeout(400)}}catch(e){}
await ctx.close()}
console.log(`확인한 심사 ${checked}건 (실손 있는 건 ${sil}건) · 노출된 단서:`,leaks.size?[...leaks]:'없음');await b.close();srv.close()})();
