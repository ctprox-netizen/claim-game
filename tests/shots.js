// 주요 화면 스크린샷 + DOM에 남은 이모지 목록. TAG=before|after
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out'),TAG=process.env.TAG||'now';
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const EM=/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B06}\u{2705}\u{274C}]️?/gu;
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(4000);
await p.addInitScript(()=>{let s=777;Math.random=()=>(s=(s*1664525+1013904223)%4294967296)/4294967296});
const found={};const scan=async tag=>{const r=await p.evaluate(()=>{const o=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const e=n.parentElement;if(!e||e.closest('script,style')||!e.getClientRects().length)continue;o.push(n.nodeValue.trim())}return o});r.forEach(t=>{const m=t.match(EM);if(m)(found[tag]=found[tag]||[]).push(m.join('')+' ← '+t.slice(0,30))})};
const shot=async n=>{await p.waitForTimeout(500);await scan(n);await p.screenshot({path:`${OUT}/${TAG}_${n}.png`})};
await p.goto(base);await p.waitForTimeout(800);await shot('home');
await p.locator('button',{hasText:'시나리오 모드'}).first().click();await shot('scn');
await p.locator('button',{hasText:'시작하기'}).first().click();await p.waitForTimeout(600);await shot('hub');
await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor();await p.waitForTimeout(1200);await shot('sched');
await p.locator('.qi').first().click();await p.waitForTimeout(900);await shot('review');
await p.locator('#go').click().catch(()=>{});await shot('goPopup');
console.log(JSON.stringify(found,null,1));await b.close();srv.close()})();
