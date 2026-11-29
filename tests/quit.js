// 시나리오: 접수건을 다 처리하기 전에는 퇴근(업무 종료)이 막히는지, 18:00 이후 남은 접수가 몰려오는지, 다 처리하면 끝나는지
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__skew=0;const D=Date.now.bind(Date);Date.now=()=>D()+window.__skew});
await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'시나리오 모드'}).first().click();await p.locator('button',{hasText:'시작하기'}).first().click();await p.waitForTimeout(600);
await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(800);
const state=()=>p.evaluate(()=>({q:document.querySelectorAll('.qi:not(.dn)').length,dn:document.querySelectorAll('.qi.dn').length,cf:!document.getElementById('cf').hidden,end:!!document.querySelector('.paper.end'),toast:(document.querySelector('.toast,#toast')||{}).innerText||''}));
// 1) 미처리 상태에서 업무 종료
await p.locator('#quit').click();await p.waitForTimeout(500);let s=await state();console.log(JSON.stringify(s));ok(!s.cf&&!s.end,'미처리 접수가 있으면 업무 종료 확인창이 안 뜸');
// 2) 18:00 넘기기
await p.evaluate(()=>{window.__skew+=900*1000});await p.waitForTimeout(2500);
s=await state();console.log('18:00 이후',JSON.stringify(s));ok(!s.end,'미처리 접수가 남아 있으면 18:00에도 자동 퇴근하지 않음');
// 3) 전부 처리
for(let guard=0;guard<30;guard++){const n=await p.locator('.qi:not(.dn)').count();if(!n)break;await p.locator('.qi:not(.dn)').first().click();await p.waitForTimeout(500);
 const segs=p.locator('.slide.list .cov .seg');const m=await segs.count();for(let k=0;k<m;k++)await segs.nth(k).locator('button').last().click().catch(()=>{});
 await p.locator('#go').click();await p.waitForTimeout(400);
 if(await p.locator('#gpop:not([hidden]) [data-frv],#gpop:not([hidden]) [data-pv]').count()){const o=p.locator('#gpop [data-frv],#gpop [data-pv]').first();await o.click();await o.click()}
 await p.waitForTimeout(600);await p.locator('#go').click().catch(()=>{});await p.waitForTimeout(500);
 if(await p.locator('.paper.end').count())break}
await p.waitForTimeout(1800);s=await state();console.log('전부 처리 후',JSON.stringify(s));
if(!s.end){await p.locator('#quit').click().catch(()=>{});await p.waitForTimeout(500);s=await state();ok(s.cf,'전부 처리하면 업무 종료 확인창이 뜸')}else ok(true,'전부 처리하면 퇴근 화면으로 넘어감');
console.log('JS 오류:',errs.join('|')||'없음');await b.close();srv.close()})();
