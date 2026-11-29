// 샌드박스: 청구건 몇 건 처리(일부러 전부 지급) → 업무 종료 → 오판정 금액 화면. 심사 직후에는 정오답이 안 보이는지도 확인
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const MODE=process.env.MODE||'샌드박스 모드';
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:1,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(base);await p.waitForTimeout(600);await p.locator('button',{hasText:MODE}).first().click();await p.waitForTimeout(300);
if(MODE.startsWith('시나리오'))await p.locator('button',{hasText:'시작하기'}).first().click();else await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});
await p.waitForTimeout(600);await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1500);
const n=Math.min(await p.locator('.qi').count(),3);let leak=[];
for(let i=0;i<n;i++){await p.locator('.qi').nth(i).click();await p.waitForTimeout(700);
 const segs=p.locator('.slide.list .cov .seg');const m=await segs.count();for(let k=0;k<m;k++)await segs.nth(k).locator('button')[process.env.PICK||'last']().click().catch(()=>{});
 await p.locator('#go').click();await p.waitForTimeout(500);
 if(await p.locator('#gpop:not([hidden]) [data-frv],#gpop:not([hidden]) [data-pv]').count()){const o=p.locator('#gpop [data-frv],#gpop [data-pv]').first();await o.click();await o.click()}
 await p.waitForTimeout(700);
 if(i===0)await p.screenshot({path:OUT+'/er_after_submit.png'});
 leak.push(await p.evaluate(()=>({res:document.querySelectorAll('.res .mk.ok,.res .mk.bad').length,sum:(document.querySelector('.total')||{}).innerText})));
 await p.waitForTimeout(1500);await p.locator('#go').click().catch(()=>{});await p.waitForTimeout(500)}
console.log('심사 직후 노출(정답/오답 행 수, 합계 라벨):',JSON.stringify(leak));
await p.locator('#quit,button:has-text("업무 종료")').first().click().catch(()=>{});await p.waitForTimeout(600);
await p.locator('button:has-text("종료"),button:has-text("확인"),button:has-text("네")').last().click().catch(()=>{});await p.waitForTimeout(1500);
await p.screenshot({path:OUT+'/end_screen.png',fullPage:true});
console.log('끝 화면:',(await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,700))));console.log('JS 오류:',errs.join('|')||'없음');
await b.close();srv.close()})();
