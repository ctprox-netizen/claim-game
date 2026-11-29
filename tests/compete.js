// 챌린지·AI 대결: 심사 중엔 점수가 안 보이고, 종료 화면은 오판정 금액으로 나오는지
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
async function play(p,n){for(let i=0;i<n;i++){const c=await p.locator('.qi:not(.dn)').count();if(!c)break;await p.locator('.qi:not(.dn)').first().click();await p.waitForTimeout(500);
 const segs=p.locator('.slide.list .cov .seg');const m=await segs.count();for(let k=0;k<m;k++)await segs.nth(k).locator('button').first().click().catch(()=>{});
 await p.locator('#go').click();await p.waitForTimeout(400);
 if(await p.locator('#gpop:not([hidden]) [data-frv],#gpop:not([hidden]) [data-pv]').count()){const o=p.locator('#gpop [data-frv],#gpop [data-pv]').first();await o.click();await o.click()}
 await p.waitForTimeout(600);await p.locator('#go').click().catch(()=>{});await p.waitForTimeout(400)}}
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
for(const mode of ['challenge','vs']){
 const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(base);await p.waitForTimeout(600);
 if(mode==='challenge'){await p.locator('button',{hasText:'데일리 챌린지'}).first().click();await p.waitForTimeout(500);await p.locator('#chgo').click()}
 else{await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'AI 대결'}).first().click();await p.waitForTimeout(300);await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});await p.locator('button',{hasText:/출근하기|대결 시작/}).first().click()}
 await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1500);
 const hud=await p.evaluate(()=>({score:(()=>{const e=document.getElementById('score');return e&&e.offsetParent!==null})(),vs:(document.getElementById('vsb')||{}).innerText}));
 console.log(mode,'HUD',JSON.stringify(hud));ok(!hud.score,mode+': 상단 점수 칸이 안 보임');
 await play(p,4);
 await p.evaluate(()=>{window.__x=1});
 await p.locator('#quit').click().catch(()=>{});await p.waitForTimeout(500);await p.locator('button:has-text("종료"),button:has-text("확인"),button:has-text("네")').last().click().catch(()=>{});await p.waitForTimeout(1500);
 const t=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
 ok(/오판정 금액/.test(t),mode+': 종료 화면에 오판정 금액');ok(!/\d+점/.test(t.replace(/\d+건|정확도/g,'')),mode+': 종료 화면에 "N점" 없음');
 if(mode==='vs')console.log('  VS 결과:',(t.match(/(승리|패배|무승부)[^]{0,120}/)||[''])[0]);
 await p.screenshot({path:OUT+`/comp_${mode}.png`,fullPage:true});console.log(' JS 오류:',errs.join('|')||'없음');await ctx.close()}
await b.close();srv.close()})();
