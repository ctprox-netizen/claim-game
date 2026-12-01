// 대면심사 인물 연출: 걸어서 입장(어두운 곳에서 밝아지며 흔들림), 눈 깜빡임, 말할 때 입 움직임, 20~30초마다 혼잣말
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:1});const p=await ctx.newPage();p.setDefaultTimeout(9000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(base);await p.waitForTimeout(400);await p.locator('#f2fBeta').click();
await p.waitForFunction(()=>document.getElementById('f2c')&&document.getElementById('f2c').classList.contains('walkin'));
const samp=async()=>p.evaluate(()=>{const c=document.getElementById('f2c'),cs=getComputedStyle(c),b=getComputedStyle(c.querySelector('.f2cb'));return{op:+(+cs.opacity).toFixed(2),filter:cs.filter.slice(0,22),tr:cs.transform.slice(0,40),bob:b.transform.slice(0,40)}});
const frames=[];for(let i=0;i<5;i++){frames.push(await samp());if(i===1)await p.screenshot({path:OUT+'/f2f_walk.png'});await p.waitForTimeout(550)}
console.log(JSON.stringify(frames.map(f=>f.op+' '+f.filter)));
ok(frames[0].op<frames[4].op||frames[0].filter!==frames[4].filter,'걸어오는 동안 점점 밝아지고 또렷해짐');
ok(new Set(frames.map(f=>f.bob)).size<=1,'걸어오는 동안 몸이 흔들리지 않고 가만히 서 있음');
await p.waitForFunction(()=>!document.getElementById('f2say').hidden,null,{timeout:8000});
ok(await p.evaluate(()=>document.getElementById('f2c').classList.contains('talk')),'대사 중 입이 움직임(talk)');
await p.screenshot({path:OUT+'/f2f_talk.png'});
// 눈 깜빡임 감시
await p.evaluate(()=>{window.__bl=0;new MutationObserver(()=>{if(document.getElementById('f2c')?.classList.contains('blink'))window.__bl++}).observe(document.getElementById('f2c'),{attributes:true,attributeFilter:['class']})});
await p.waitForTimeout(8000);ok((await p.evaluate(()=>window.__bl))>=1,'눈 깜빡임 발생: '+await p.evaluate(()=>window.__bl)+'회');
// 혼잣말(20~30초)
const t0=Date.now();const before=await p.evaluate(()=>document.getElementById('f2say').textContent);await p.waitForFunction(b=>{const e=document.getElementById('f2say');return !e.hidden&&e.textContent!==b},before,{timeout:34000});const dt=(Date.now()-t0)/1000;
const txt=await p.evaluate(()=>document.getElementById('f2say').textContent);console.log('혼잣말:',txt,'(',Math.round(dt),'초 뒤 )');ok(true,'심사 중 혼잣말이 나옴');ok(await p.evaluate(()=>document.getElementById('f2c').classList.contains('talk')),'혼잣말 중 입이 움직임');await p.screenshot({path:OUT+'/f2f_idle.png'});
console.log('JS 오류:',errs.join('|')||'없음');await b.close();srv.close()})();
