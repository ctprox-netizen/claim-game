// 1일차 허브(방 접힘/방 보기) + 일정창 압박 시각화(시간 막대·대기 도트·오래 대기 표시). 가짜 시계로 시간을 빨리 감는다
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:1,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__skew=0;const D=Date.now.bind(Date);Date.now=()=>D()+window.__skew});await p.goto(base);await p.waitForTimeout(800);
await p.locator('button',{hasText:'시나리오 모드'}).first().click();await p.locator('button',{hasText:'시작하기'}).first().click();await p.waitForTimeout(900);
const hid=()=>p.evaluate(()=>{const r=document.querySelector('.hbroom');return r?r.hidden:null});
ok(await hid()===true,'1일차 허브: 방·컨디션·햄스터가 접혀 있음');await p.screenshot({path:OUT+'/hub_fold.png'});
const vis=await p.evaluate(()=>({go:!!document.getElementById('scnGo')&&document.getElementById('scnGo').offsetParent!==null,tg:!!document.getElementById('roomTg')}));ok(vis.go&&vis.tg,'출근하기·방 보기 버튼 표시 '+JSON.stringify(vis));
await p.locator('#roomTg').click();await p.waitForTimeout(300);ok(await hid()===false,'방 보기 → 펼쳐짐');await p.screenshot({path:OUT+'/hub_open.png'});
await p.locator('#roomTg').click();await p.waitForTimeout(200);ok(await hid()===true,'다시 누르면 접힘');
await p.locator('#scnGo').click();await p.waitForTimeout(2200);await p.locator('.qi').first().waitFor({timeout:5000}).catch(()=>{});
const s0=await p.evaluate(()=>({l:document.getElementById('prs')&&document.getElementById('prs').dataset.l,w:document.getElementById('prsI')&&document.getElementById('prsI').style.width,d:(document.getElementById('prsD')||{}).innerText}));
ok(!!s0.w,'일정창 시간 막대 표시 '+JSON.stringify(s0));
await p.screenshot({path:OUT+'/prs_0.png'});
// 시간 감기: 하루 900초 중 약 60%·75%·92%
for(const [sec,tag] of [[250,'mid'],[45,'amber'],[67,'red']]){await p.evaluate(v=>{window.__skew+=v},sec*1000);await p.waitForTimeout(1500);
 const s=await p.evaluate(()=>({l:document.getElementById('prs')?document.getElementById('prs').dataset.l:null,w:document.getElementById('prsI')?document.getElementById('prsI').style.width:null,qw:[...document.querySelectorAll('.qi')].map(q=>q.dataset.w),qt:[...document.querySelectorAll('.qi .qt')].map(x=>x.textContent).slice(0,2),bar:document.getElementById('barI')&&document.getElementById('barI').dataset.l}));
 console.log(tag,JSON.stringify(s));await p.screenshot({path:OUT+`/prs_${tag}.png`})}
console.log('JS 오류:',errs.join('|')||'없음');await b.close();srv.close()})();
