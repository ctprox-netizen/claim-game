const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
for(let run=0;run<12;run++){const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(9000);
await p.goto(base);await p.waitForTimeout(400);await p.locator('#f2fBeta').click();
await p.waitForFunction(()=>document.querySelectorAll('.f2doc.spill').length>=3&&document.querySelectorAll('.f2doc.spill').length===document.querySelectorAll('.f2doc').length);await p.waitForTimeout(1500);
const center=async sel=>{const b=await p.locator(sel).boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
const drag=async(from,to)=>{await p.mouse.move(from.x,from.y);await p.mouse.down();await p.mouse.move((from.x+to.x)/2,(from.y+to.y)/2,{steps:8});await p.mouse.move(to.x,to.y,{steps:8});await p.mouse.up();await p.waitForTimeout(350)};
let cc=await center('.f2doc[data-t="청구서"]');await drag(cc,{x:cc.x+8,y:cc.y+8});cc=await center('.f2doc[data-t="청구서"]');
const info0=await p.evaluate(({x,y})=>{const t=document.elementFromPoint(x,y);return{hit:t&&(t.className+'|'+(t.closest('.f2doc')||{}).dataset?.t),docs:[...document.querySelectorAll('.f2doc')].map(d=>d.dataset.t+':'+d.className.split(' ').filter(c=>/^v\d$/.test(c))[0]+':z'+d.style.zIndex+':'+Math.round(d.getBoundingClientRect().left)+','+Math.round(d.getBoundingClientRect().top)+','+d.offsetWidth+'x'+d.offsetHeight)}},{x:cc.x,y:cc.y+34});
await drag(await center('.f2st button:nth-of-type(1)'),{x:cc.x,y:cc.y+34});
const mk=await p.locator('.f2mk').count();
if(!mk){console.log('실패',run,JSON.stringify(cc),JSON.stringify(info0));await p.screenshot({path:'out/dbg_fail.png'});break}
await ctx.close()}
console.log('끝');await b.close();srv.close()})();
