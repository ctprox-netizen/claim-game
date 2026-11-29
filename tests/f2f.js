// 대면심사(beta): 창구 열림 → 고객 입장 → 서류 쏟아짐 → 서류 열기 → 도장 → 퇴장 → 두 번째 → 결과
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const W=+(process.env.W||390),H=+(process.env.H||780);
const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await ctx.newPage();p.setDefaultTimeout(8000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(base);await p.waitForTimeout(600);await p.locator('#f2fBeta').click();await p.waitForTimeout(400);await p.screenshot({path:OUT+'/f2f_0_closed.png'});
const win=await p.evaluate(()=>{const w=document.getElementById('f2w').getBoundingClientRect();return{h:Math.round(w.height),ratio:+(w.height/innerHeight).toFixed(2)}});console.log('창 높이',JSON.stringify(win));ok(win.ratio>=.36&&win.ratio<=.44,'사람 영역이 화면의 약 2/5');
await p.waitForTimeout(1500);await p.screenshot({path:OUT+'/f2f_1_enter.png'});
await p.waitForTimeout(1200);await p.screenshot({path:OUT+'/f2f_2_say.png'});
await p.waitForTimeout(1800);await p.screenshot({path:OUT+'/f2f_3_docs.png'});
const info=await p.evaluate(()=>({docs:[...document.querySelectorAll('.f2doc')].map(d=>d.className+' '+Math.round(d.getBoundingClientRect().top)),items:[...document.querySelectorAll('.f2n')].map(x=>x.textContent),say:document.getElementById('f2say').textContent,over:document.documentElement.scrollWidth>innerWidth}));console.log(JSON.stringify(info));
ok(info.docs.length===3&&info.docs.every(d=>/spill/.test(d)),'서류 3장이 책상에 펼쳐짐');ok(info.items.length>=1&&info.items.length<=3,'청구 담보 1~3개: '+info.items.join(' / '));
await p.locator('.f2doc').nth(2).click();await p.waitForTimeout(600);await p.screenshot({path:OUT+'/f2f_4_doc.png'});ok(await p.locator('.f2mod').count()===1,'서류를 누르면 크게 열림');await p.locator('.f2cl').click();
await p.locator('.f2r').first().click();await p.waitForTimeout(400);await p.screenshot({path:OUT+'/f2f_5_rule.png'});ok(await p.locator('.f2mod').count()===1,'규정 보기 열림');await p.locator('.f2cl').click();
const n=info.items.length;for(let j=0;j<n;j++){await p.locator('.f2st button').nth(j%2).click();await p.waitForTimeout(250)}
await p.screenshot({path:OUT+'/f2f_6_stamped.png'});ok(!(await p.locator('#f2ok').isDisabled()),'모두 도장 찍으면 심사 완료 활성화');
await p.locator('#f2ok').click();await p.waitForTimeout(500);await p.screenshot({path:OUT+'/f2f_7_react.png'});console.log('반응:',await p.evaluate(()=>document.getElementById('f2say').textContent));
await p.waitForTimeout(4200);ok(/창구 2 \/ 2/.test(await p.evaluate(()=>document.querySelector('.f2h').innerText)),'두 번째 고객으로 넘어감');
await p.waitForTimeout(3600);const n2=await p.locator('.f2i').count();for(let j=0;j<n2;j++){await p.locator('.f2st button').nth(0).click();await p.waitForTimeout(200)}
await p.locator('#f2ok').click();await p.waitForTimeout(4600);
await p.screenshot({path:OUT+'/f2f_8_result.png',fullPage:false});const t=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));console.log('결과:',t.slice(0,300));ok(/오늘의 심사 결과/.test(t)&&/후일담/.test(t),'결과 화면과 후일담 표시');
console.log('JS 오류:',errs.join('|')||'없음');await b.close();srv.close()})();
