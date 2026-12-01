// 손님 10명을 한 명씩 불러 모습을 캡처 (창구 창 + 책상 위쪽). 점검용 __f2f.force 사용
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const errs=[];const ids=process.env.WHO?process.env.WHO.split(','):['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10'];
for(const id of ids){const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:1.5});const p=await ctx.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>errs.push(id+':'+e.message));
 await p.goto(base);await p.waitForTimeout(300);await p.evaluate(i=>{window.__f2f.force=[i,'p1']},id);await p.locator('#f2fBeta').click();
 await p.waitForFunction(()=>document.getElementById('f2c')?.classList.contains('walkin'));await p.waitForTimeout(900);await p.screenshot({path:OUT+`/cast_${id}_walk.png`,clip:{x:0,y:36,width:390,height:360}});
 await p.waitForFunction(()=>document.getElementById('f2c')?.classList.contains('here'),null,{timeout:20000});await p.waitForTimeout(2500);await p.screenshot({path:OUT+`/cast_${id}.png`,clip:{x:0,y:36,width:390,height:360}});
 await ctx.close()}
console.log('JS 오류:',errs.join('|')||'없음');await b.close();srv.close()})();
