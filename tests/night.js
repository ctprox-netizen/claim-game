// 시나리오 1일차 → 업무 종료 → 퇴근 정산하기 → 밤 선택 화면 캡처 + 선택 바꿔 예상 값 확인
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const W=+(process.env.W||390);const ctx=await b.newContext({viewport:{width:W,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'시나리오 모드'}).first().click();await p.locator('button',{hasText:'시작하기'}).first().click();await p.waitForTimeout(600);
await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(800);
await p.locator('#quit').click();await p.waitForTimeout(500);await p.locator('button:has-text("종료"),button:has-text("확인"),button:has-text("네")').last().click().catch(()=>{});await p.waitForTimeout(1200);
await p.locator('#scnSet').click();await p.waitForTimeout(900);
const info=await p.evaluate(()=>({cards:[...document.querySelectorAll('.sxo')].map(c=>c.innerText.replace(/\s+/g,' ').trim()),prev:(document.querySelector('.sxprev')||{}).innerText,over:document.documentElement.scrollWidth>innerWidth}));
console.log(JSON.stringify(info,null,1));
const sel=p.locator('.sxo').nth(1);if(await sel.count()){await sel.scrollIntoViewIfNeeded();await sel.click();await p.waitForTimeout(500);console.log('선택 후 예상:',await p.evaluate(()=>document.querySelector('.sxprev').innerText.replace(/\s+/g,' ')))}
await p.locator('.sxos').first().scrollIntoViewIfNeeded().catch(()=>{});await p.screenshot({path:OUT+`/night_${W}.png`});
console.log('JS 오류:',errs.join('|')||'없음');await b.close();srv.close()})();
