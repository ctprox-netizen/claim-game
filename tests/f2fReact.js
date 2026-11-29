// 대면심사: 지급 결과(전액/일부/미지급)에 따라 손님 대사가 바뀌고 하단 말풍선(#f2say)에 나오는지
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const fin=async(p,v)=>{await p.waitForFunction(()=>window.__f2f.cur&&window.__f2f.cur.ready&&!window.__f2f.cur.done,null,{timeout:25000});await p.evaluate(v=>{const c=window.__f2f.cur;c.claims[c.ci].pick=v;const o=document.getElementById('f2ok');o.disabled=false;o.click()},v);await p.waitForTimeout(1500)};
for(const [who,first,picks,tier] of [['p3',[2],null,'지급'],['p3',[0],null,'부지급'],['p7',[2],[2,0],'일부'],['p7',[0],[0,0],'미지급']]){
 const p=await(await b.newContext({viewport:{width:390,height:780},hasTouch:true})).newPage();await p.goto(base);await p.waitForTimeout(400);
 await p.evaluate(w=>{window.__f2f.force=[w,w]},who);await p.locator('#f2fBeta').click();
 if(!picks){await fin(p,first[0]);await p.waitForTimeout(300)}
 else{await fin(p,first[0]);await p.waitForFunction(()=>window.__f2f.n===1&&window.__f2f.cur&&window.__f2f.cur.ready,null,{timeout:30000});for(const v of picks)await fin(p,v)}
 const t=await p.evaluate(()=>document.getElementById('f2say').textContent);
 const pos=await p.evaluate(()=>{const s=document.getElementById('f2say').getBoundingClientRect(),w=document.getElementById('f2w').getBoundingClientRect();return s.bottom>w.bottom-20});
 console.log(who,tier,'→',t);ok(pos,'하단 말풍선에 표시');await p.screenshot({path:OUT+`/f2f_react_${who}_${tier}.png`});await p.close()}
await b.close();srv.close()})();
