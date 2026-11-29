// 증권 탭 표가 화면 폭을 넘는지(오른쪽으로 튀어나오는지) 폭별로 검사
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
for(const W of (process.env.WS||'320,360,390').split(',').map(Number)){const ctx=await b.newContext({viewport:{width:W,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await ctx.newPage();p.setDefaultTimeout(5000);
await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'보통'}).first().click().catch(()=>{});await p.locator('button',{hasText:'실손 포함'}).first().click().catch(()=>{});await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});
await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1200);
const n=Math.min(await p.locator('.qi').count(),4);let worst=null;
for(let i=0;i<n;i++){await p.locator('.qi').nth(i).click();await p.waitForTimeout(700);
 // 증권 탭 열기(이미 열려 있을 수 있음)
 const tab=p.locator('#files .file',{hasText:'증권'}).first();if(await tab.count())await tab.click().catch(()=>{});await p.waitForTimeout(500);
 const r=await p.evaluate(()=>{const vw=innerWidth;const out=[];document.querySelectorAll('aside.policy *, .slide *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width)return;if(r.right>vw+1&&getComputedStyle(e).position!=='fixed')out.push((e.tagName+'.'+String(e.className).slice(0,30)+' '+(e.innerText||'').trim().slice(0,20)).replace(/\s+/g,' ')+' R='+Math.round(r.right))});return{vw,docW:document.documentElement.scrollWidth,out:out.slice(0,6)}});
 if(r.out.length||r.docW>r.vw){worst=r;await p.screenshot({path:OUT+`/pol_${W}.png`});break}
 await p.locator('#back').click().catch(()=>{});await p.waitForTimeout(300)}
console.log(W,worst?JSON.stringify(worst):'넘침 없음');await ctx.close()}
await b.close();srv.close()})();
