// 대면심사(beta): 창구 → 서류 → 도장 → (두 번째 고객은 추가 청구) → 결과. 서류 구성이 정답 이유와 맞는지 반복 검증
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const W=+(process.env.W||390),H=+(process.env.H||780),RUNS=+(process.env.RUNS||1);let bad=0,seen=0;
for(let run=0;run<RUNS;run++){
const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:run?1:2});const p=await ctx.newPage();p.setDefaultTimeout(9000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(base);await p.waitForTimeout(500);await p.locator('#f2fBeta').click();await p.waitForTimeout(300);
const rec=[];
const claim=async(tag)=>{await p.waitForFunction(()=>document.querySelectorAll('.f2doc.spill').length>=3&&document.querySelectorAll('.f2doc.spill').length===document.querySelectorAll('.f2doc').length);await p.waitForTimeout(1500);
 const info=await p.evaluate(()=>({titles:[...document.querySelectorAll('.f2doc')].map(d=>d.querySelector('b').textContent),text:[...document.querySelectorAll('.f2doc')].map(d=>d.innerText.replace(/\s+/g,' ')).join(' | '),cov:document.querySelector('.f2n').textContent,say:document.getElementById('f2say').textContent,hd:document.getElementById('f2hd').textContent}));
 rec.push(info);
 if(run===0){await p.screenshot({path:OUT+`/f2f_${tag}_docs.png`});await p.locator('.f2doc').nth(2).click();await p.waitForTimeout(500);ok(await p.locator('.f2mod').count()===1,'서류 열기');await p.locator('.f2cl').click();await p.locator('.f2r').click();await p.waitForTimeout(300);await p.screenshot({path:OUT+`/f2f_${tag}_rule.png`});await p.locator('.f2cl').click()}
 await p.locator('.f2st button').nth(Math.random()<.5?0:1).click();await p.waitForTimeout(200);await p.locator('#f2ok').click()};
await claim('c1');
await p.waitForFunction(()=>/창구 2 \/ 2/.test(document.getElementById('f2hd')?.textContent||''),null,{timeout:15000});
await claim('c2a');
await p.waitForFunction(()=>/청구 2\/2/.test(document.getElementById('f2hd')?.textContent||''),null,{timeout:8000});if(run===0)ok(true,'첫 심사 뒤 추가 청구로 이어짐: '+await p.evaluate(()=>document.getElementById('f2say').textContent));
await claim('c2b');
await p.waitForFunction(()=>/오늘의 심사 결과/.test(document.body.innerText),null,{timeout:12000});
const res=await p.evaluate(()=>[...document.querySelectorAll('.f2row')].map(r=>r.querySelector('small').textContent));
if(run===0)await p.screenshot({path:OUT+'/f2f_result.png'});
rec.forEach((r,i)=>{seen++;const why=res[i]||'';let miss=null;
 if(/진단서가 없/.test(why)&&r.titles.includes('진단서'))miss='진단서가 없다는데 서류에 있음';
 if(/처방·투약을 확인할 서류가 없/.test(why)&&r.titles.includes('처방전'))miss='처방 서류가 없다는데 있음';
 if(/입퇴원확인서가 없/.test(why)&&r.titles.includes('입퇴원확인서'))miss='입퇴원확인서가 없다는데 있음';
 if(/양성 검사 소견이 없/.test(why)&&(r.titles.includes('검사결과서')||!/J11\.1/.test(r.text)))miss='J11.1 양성 없음 조건 불일치';
 if(/지급 대상이에요/.test(why)&&!r.titles.includes('진단서'))miss='지급인데 진단서가 없음';
 if(miss){bad++;console.log('불일치:',miss,'|',r.cov,'|',r.titles.join(','),'|',why)}});
if(run===0){console.log('결과 사유:',JSON.stringify(res));ok(res.length===3,'결과에 담보 3건(고객1: 1건, 고객2: 2건)')}
if(errs.length)console.log('JS 오류:',errs.join('|'));await ctx.close()}
ok(bad===0,`서류 구성과 정답 이유 일치 (${seen}건 확인)`);await b.close();srv.close()})();
