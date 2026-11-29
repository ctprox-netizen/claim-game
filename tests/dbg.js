const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const p=await (await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true})).newPage();p.on('console',m=>{if(m.text().startsWith('ARR'))console.log(m.text())});
await p.goto(base);await p.waitForTimeout(600);await p.locator('button',{hasText:'시나리오 모드'}).first().click();await p.locator('button',{hasText:'시작하기'}).first().click();await p.waitForTimeout(700);
await p.locator('button',{hasText:'출근하기'}).first().click();await p.waitForTimeout(6000);await b.close();srv.close()})();
