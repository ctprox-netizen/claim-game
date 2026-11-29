// 담보 버튼 클릭 직후 짧은 간격으로 캡처해, 최종 화면과 달라지는 '가로로 긴' 변화 행을 찾는다
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');const {execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
for(let ses=0;ses<6;ses++){const ctx=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:1,hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(4000);
try{await p.goto(base);await p.waitForTimeout(500);await p.locator('button',{hasText:'샌드박스 모드'}).first().click();await p.locator('button',{hasText:'폭주'}).first().click().catch(()=>{});await p.locator('button',{hasText:'출근하기'}).first().click();await p.locator('.qi').first().waitFor({timeout:9000});await p.waitForTimeout(1200);
const n=await p.locator('.qi').count();
for(let q=0;q<Math.min(n,4);q++){await p.locator('.qi').nth(q).click();await p.waitForTimeout(800);
 const segs=await p.locator('.slide.list .cov .seg').count();
 for(let s=0;s<segs;s++){const cov=p.locator('.slide.list .cov:has(.seg)').nth(s);const nm=(await cov.locator('.covName').innerText()).trim();const nb=await cov.locator('.seg button').count();
  for(let k=0;k<nb;k++){await cov.scrollIntoViewIfNeeded();const btn=p.locator('.slide.list .cov:has(.seg)').nth(s).locator('.seg button').nth(k);
   await btn.click({noWaitAfter:true});const shots=[];for(let t=0;t<5;t++){shots.push(await p.screenshot());await p.waitForTimeout(25)}
   await p.waitForTimeout(500);const fin=await p.screenshot();
   fs.writeFileSync(OUT+'/_fin.png',fin);const res=[];
   for(let t=0;t<shots.length;t++){fs.writeFileSync(OUT+'/_s.png',shots[t]);const o=execFileSync('python3',['-c',`
from PIL import Image,ImageChops
a=Image.open('${OUT}/_s.png').convert('L');b=Image.open('${OUT}/_fin.png').convert('L')
d=ImageChops.difference(a,b).point(lambda x:255 if x>10 else 0);px=d.load();w,h=d.size
rows=[y for y in range(h) if sum(1 for x in range(0,w,2) if px[x,y])>w*0.35/2]
print(len(rows),rows[:1],rows[-1:])`]).toString().trim();res.push(o)}
   if(res.some(r=>!r.startsWith('0 ')))console.log('가로 긴 변화',nm,'버튼',k,res.join(' / '));}}
 await p.locator('#back').click().catch(()=>{});await p.waitForTimeout(300)}}catch(e){console.log('err',String(e.message).split('\n')[0])}
await ctx.close()}
console.log('done');await b.close();srv.close()})();
