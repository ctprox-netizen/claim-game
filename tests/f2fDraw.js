// 손님 중복 방지(5판 동안 10명이 겹치지 않음) + 서류가 책상 중앙에 불규칙하게 겹쳐 놓이는지
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/private/`);await p.waitForTimeout(300);
const seen=[];
for(let run=0;run<5;run++){await p.locator('#f2fBeta').click();await p.waitForTimeout(150);
 const o=await p.evaluate(()=>window.__f2f.order.slice(0,2));seen.push(...o);
 await p.evaluate(()=>document.querySelector('.f2x')?.click());await p.waitForTimeout(150);
 await p.evaluate(()=>{const e=document.querySelector('[data-f2="exit"]');if(e)e.click()});await p.waitForTimeout(300)}
console.log('5판 손님',seen.join(','));ok(new Set(seen).size===10,'5판 동안 같은 손님이 다시 나오지 않음(10명 모두 한 번씩)');
// 서류 배치
await p.locator('#f2fBeta').click();await p.waitForFunction(()=>window.__f2f.cur&&window.__f2f.cur.ready,null,{timeout:20000});
const r=await p.evaluate(()=>{const d=document.getElementById('f2d').getBoundingClientRect(),L=[...document.querySelectorAll('.f2doc')].map(e=>{const b=e.getBoundingClientRect();return{cx:(b.left+b.width/2-d.left)/d.width,cy:(b.top+b.height/2-d.top)/d.height,w:b.width,h:b.height,l:b.left,t:b.top}});let ov=0;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],c=L[j];if(a.l<c.l+c.w&&c.l<a.l+a.w&&a.t<c.t+c.h&&c.t<a.t+a.h)ov++}return{L,ov}});
console.log(JSON.stringify(r.L.map(x=>[+x.cx.toFixed(2),+x.cy.toFixed(2)])),'겹침 쌍',r.ov);
ok(r.L.every(x=>x.cx>.25&&x.cx<.75),'서류 중심이 책상 가운데 쪽에 모임');ok(r.ov>=1,'서류가 서로 겹쳐 있음');
await p.screenshot({path:OUT+'/f2f_spill_center.png'});console.log('JS 오류:',errs.join('|')||'없음');await b.close();srv.close()})();
