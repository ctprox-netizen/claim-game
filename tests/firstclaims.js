// 시나리오 1일차: 1번째·3번째 접수건이 '부지급이 정답'인 함정인지, 판정 연출에 점수 숫자가 없는지
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const N=+(process.env.N||4);let hit1=0,hit3=0;
for(let ses=0;ses<N;ses++){const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:1,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
try{await p.goto(base);await p.waitForTimeout(600);await p.locator('button',{hasText:'시나리오 모드'}).first().click();await p.locator('button',{hasText:'시작하기'}).first().click();await p.waitForTimeout(700);
await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1500);
// 접수 순서대로(번호순) 처음 3건: 모두 부지급 처리 → 정답 여부 확인
const ids=await p.evaluate(()=>[...document.querySelectorAll('.qi')].map(q=>q.innerText.trim().slice(0,16)));
const res=[];let rs='';
for(let i=0;i<3;i++){const qi=p.locator('.qi').nth(i);if(!(await qi.count()))break;await qi.click();await p.waitForTimeout(700);
 const segs=p.locator('.slide.list .cov .seg');const n=await segs.count();for(let k=0;k<n;k++)await segs.nth(k).locator('button').first().click().catch(()=>{});
 await p.locator('#go').click();await p.waitForTimeout(600);
 if(await p.locator('#gpop:not([hidden]) [data-frv]').count()){const all=await p.locator('#gpop [data-frv]').allInnerTexts();const re=i===0?/면책기간/:i===2?/계약 전/:/./;let ix=all.findIndex(t=>re.test(t));if(ix<0)ix=0;rs='사유 '+all[ix].trim().slice(0,8);const o=p.locator('#gpop [data-frv]').nth(ix);await o.click();await o.click()}
 await p.waitForTimeout(900);const fx=await p.evaluate(()=>{const f=document.querySelector('.fxo');return f?f.innerText.replace(/\s+/g,' '):''});
 if(i===0)await p.screenshot({path:OUT+'/fx_first.png'});
 await p.waitForTimeout(1600);
 const ok=await p.locator('.res .mk.ok').count(),bad=await p.locator('.res .mk.bad').count();res.push(`#${i+1} ${rs||'사유창없음'} → ${ok&&!bad?'정답':'오답'} / ${fx.slice(0,40)}`);rs='';
 await p.locator('#go').click().catch(()=>{});await p.waitForTimeout(500)}
console.log('세션',ses,res.join('  //  '),errs.length?'JS오류:'+errs.join('|'):'');}catch(e){console.log('세션',ses,'오류',String(e.message).split('\n')[0])}
await ctx.close()}
await b.close();srv.close()})();
