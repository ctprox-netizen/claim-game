// 11대 감염병 카드 레이아웃 덤프(여러 폭). 정리 전후 비교용
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
for(const W of [320,390]){let res=null;
 for(let ses=0;ses<30&&!res;ses++){const ctx=await b.newContext({viewport:{width:W,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(3500);
 try{await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});await p.locator('button',{hasText:'실손 포함'}).first().click().catch(()=>{});await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1200);
 const n=await p.locator('.qi').count();
 for(let i=0;i<Math.min(n,14)&&!res;i++){await p.locator('.qi').nth(i).click();await p.waitForTimeout(500);
  res=await p.evaluate(()=>{const c=document.querySelector('.slide.list .cov[data-cov="infect"]');if(!c)return null;const o={};[['card',c],['nm',c.querySelector('.nm')],['name',c.querySelector('.covName')],['info',c.querySelector('.info')]].forEach(([k,e])=>{if(!e)return;const r=e.getBoundingClientRect();o[k]=[r.x,r.y,r.width,r.height].map(Math.round).join(',')+' '+getComputedStyle(e).display});return o});
  if(!res)await p.locator('#back').click().catch(()=>{})}}catch(e){}
 await ctx.close()}
 console.log(W,JSON.stringify(res))}
await b.close();srv.close()})();
