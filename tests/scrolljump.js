// 담보 버튼 클릭 때 목록 스크롤/요소 교체로 화면이 깜빡이는지: 프레임별 scrollTop·카드 위치·DOM 교체 여부
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(4000);
await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor();await p.waitForTimeout(1200);
await p.locator('.qi').first().click();await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{const out=[];let e=document.querySelector('.slide.list');while(e&&e!==document.body){const cs=getComputedStyle(e);out.push(e.tagName+'.'+String(e.className).slice(0,30)+' oy='+cs.overflowY+' st='+e.scrollTop+' sh='+e.scrollHeight+' ch='+e.clientHeight);e=e.parentElement}return out.join('\n')}));
await p.evaluate(()=>{window.__m=[];const root=document.body;new MutationObserver(m=>window.__m.push(m.map(x=>x.type+':'+(x.target.className||x.target.tagName)).join(',').slice(0,120))).observe(root,{childList:true,subtree:true});window.__f=[];const l=()=>{const s=document.querySelector('.slide.list');const sc=s&&s.closest('.policy,.pbody,[class*=scroll]');const pf=document.querySelector('.pfoot'),pg=document.querySelector('.pgrip');window.__f.push([s?Math.round(s.getBoundingClientRect().top):'x',pf?Math.round(pf.getBoundingClientRect().top)+'/'+getComputedStyle(pf).paddingBottom+'/'+getComputedStyle(pf).borderTopWidth:'nopf',pg?'grip':'nogrip',document.querySelectorAll('.pfoot').length].join(' '));requestAnimationFrame(l)};l()});
await p.locator('.cov .seg button').first().click();await p.waitForTimeout(600);
console.log('mutations',await p.evaluate(()=>window.__m.length),(await p.evaluate(()=>window.__m)).slice(0,5));
console.log('slide top values',[...new Set(await p.evaluate(()=>window.__f))]);
await b.close();srv.close()})();
