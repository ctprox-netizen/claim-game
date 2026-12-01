// 풍선껌 대학생(p2): 얼굴 5프레임이 3초마다 전환되는지
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/private/`);await p.waitForTimeout(300);await p.evaluate(()=>{window.__f2f.force=['p2','p1']});await p.locator('#f2fBeta').click();
await p.waitForFunction(()=>document.getElementById('f2c')?.classList.contains('here'),null,{timeout:20000});
const idx=()=>p.evaluate(()=>[...document.querySelectorAll('.f2fr')].findIndex(x=>+getComputedStyle(x).opacity>.5));
const seq=[await idx()];const t0=Date.now();
for(let i=0;i<7;i++){await p.waitForTimeout(3000);seq.push(await idx());await p.screenshot({path:OUT+`/gum_${i}.png`,clip:{x:0,y:70,width:390,height:250}})}
console.log('프레임 순서',seq.join(','));ok((await p.evaluate(()=>document.querySelectorAll('.f2fr').length))===5,'얼굴 프레임 5장');
ok(new Set(seq).size>=4&&seq.slice(1).every((v,i)=>v===(seq[i]+1)%5),'3초마다 다음 프레임으로 순환');
ok(await p.evaluate(()=>window.__f2f.cur.who)==='p2','풍선껌 대학생 출현');
console.log('JS 오류:',errs.join('|')||'없음');await b.close();srv.close()})();
