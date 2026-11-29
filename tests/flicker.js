// 지급/부지급 클릭 직후 프레임 단위로 담보 카드 아래에 생기는 요소(좌우로 긴 선) 추적
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(4000);
await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor();await p.waitForTimeout(1200);
await p.locator('.qi').first().click();await p.waitForTimeout(900);
await p.evaluate(()=>{window.__f=[];const rec=()=>{const c=document.querySelector('.slide.list .cov');if(!c)return;const o=[];document.querySelectorAll('.slide.list .cov').forEach((cv,i)=>{const r=cv.getBoundingClientRect();o.push(i+':'+Math.round(r.y)+','+Math.round(r.height)+' '+cv.className+' '+(cv.dataset.st||''))});window.__f.push(performance.now().toFixed(0)+' '+o.slice(0,3).join(' | '))};const loop=()=>{rec();requestAnimationFrame(loop)};loop()});
const btn=p.locator('.cov .seg button').first();await btn.scrollIntoViewIfNeeded();
for(const i of [0,1]){await p.locator('.cov .seg button').nth(i).click();await p.waitForTimeout(120);await p.screenshot({path:path.join(__dirname,'out',`fl_${i}_a.png`)});await p.waitForTimeout(500);await p.screenshot({path:path.join(__dirname,'out',`fl_${i}_b.png`)})}
const f=await p.evaluate(()=>window.__f);console.log(f.length);const seen=new Set();f.forEach(x=>{const k=x.split(' ').slice(1).join(' ');if(!seen.has(k)){seen.add(k);console.log(x)}});
await b.close();srv.close()})();
