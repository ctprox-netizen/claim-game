// 첫 하루 플레이 기록: 단계별 스크린샷과 탭 수
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:1,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(4000);
let taps=0;const tap=async(l,t)=>{await l.click();taps++;await p.waitForTimeout(t||500)};const shot=n=>p.screenshot({path:`${OUT}/pt_${n}.png`});
const txt=()=>p.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,500));
await p.goto(base);await p.waitForTimeout(800);await shot('1home');
await tap(p.locator('button',{hasText:'시나리오 모드'}).first());await tap(p.locator('button',{hasText:'시작하기'}).first(),900);await shot('2hub');console.log('2 허브 탭',taps);
await tap(p.locator('button',{hasText:'출근하기'}).first(),1500);await shot('3sched');console.log('3 일정 탭',taps,(await txt()).slice(0,200));
await tap(p.locator('.qi').first(),900);await shot('4claim');console.log('4 첫 심사 화면 탭',taps);
console.log('담보 수',await p.locator('.slide.list .cov').count(),'서류탭',await p.locator('#files .file').count());
for(let i=0;i<12;i++){if(await p.locator('.stamp').count())break;const segs=p.locator('.slide.list .cov .seg');if(await segs.count()){const n=await segs.count();for(let k=0;k<n;k++){await segs.nth(k).locator('button').last().click().catch(()=>{});taps++}}await tap(p.locator('#go'),600);const pop=await p.locator('#gpop:not([hidden])').count();if(pop){await shot('5popup');const o=p.locator('#gpop [data-pv],#gpop [data-frv]').first();await o.click();await p.waitForTimeout(200);await o.click();taps+=2;await p.waitForTimeout(900)}}
await shot('6result');console.log('6 첫 판정 완료 탭',taps);console.log('결과 화면 텍스트:',(await txt()).slice(0,400));
await b.close();srv.close()})();
