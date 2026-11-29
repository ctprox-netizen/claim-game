const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
for(let ses=0;ses<10;ses++){const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(4000);
try{await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1200);
const n=await p.locator('.qi').count();
for(let q=0;q<Math.min(n,8);q++){await p.locator('.qi').nth(q).click();await p.waitForTimeout(800);
 const er=p.locator('.slide.list .cov[data-cov="er"]');
 if(await er.count()){await er.scrollIntoViewIfNeeded();
  for(let k=0;k<3;k++){await er.locator('.seg button').nth(k).tap?.().catch?.(()=>{});}
  const info=await p.evaluate(()=>{const c=document.querySelector('.slide.list .cov[data-cov="er"]');return c.outerHTML.slice(0,900)});console.log(info);
  const clip=await er.boundingBox();clip.y-=10;clip.height+=60;
  let i=0;for(const k of [1,2,0,2]){await er.locator('.seg button').nth(k).click({noWaitAfter:true});for(let t=0;t<4;t++){await p.screenshot({path:`${OUT}/er_${i}_${t}.png`,clip});await p.waitForTimeout(30)}i++;await p.waitForTimeout(400)}
  await b.close();srv.close();return}
 await p.locator('#back').click().catch(()=>{});await p.waitForTimeout(300)}}catch(e){}
await ctx.close()}
console.log('no er');await b.close();srv.close()})();
