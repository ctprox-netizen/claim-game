const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
for(let run=0;run<15;run++){const ctx=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true});const p=await ctx.newPage();p.setDefaultTimeout(9000);
await p.goto(base);await p.waitForTimeout(400);await p.locator('#f2fBeta').click();
await p.waitForFunction(()=>document.querySelectorAll('.f2doc.spill').length>=3&&document.querySelectorAll('.f2doc.spill').length===document.querySelectorAll('.f2doc').length);await p.waitForTimeout(1500);
const center=async sel=>{const b=await p.locator(sel).boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
const drag=async(from,to)=>{await p.mouse.move(from.x,from.y);await p.mouse.down();await p.mouse.move((from.x+to.x)/2,(from.y+to.y)/2,{steps:8});await p.mouse.move(to.x,to.y,{steps:8});await p.mouse.up();await p.waitForTimeout(350)};
const claimPt=()=>p.evaluate(()=>{const d=document.querySelector('.f2doc[data-t="청구서"]'),b=d.getBoundingClientRect();let best=null;for(let i=1;i<9;i++)for(let j=1;j<9;j++){const x=b.left+b.width*i/9,y=b.top+b.height*j/9,t=document.elementFromPoint(x,y);if(t&&t.closest('.f2doc')===d){const dd=Math.hypot(x-(b.left+b.width/2),y-(b.top+b.height/2));if(!best||dd<best.dd)best={x,y,dd}}}return best});
let cc=await claimPt();for(let t=0;t<4&&!cc;t++){const o=await p.evaluate(()=>{const d=document.querySelector('.f2doc[data-t="청구서"]'),b=d.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2}});const top=await p.evaluate(({x,y})=>{const t=document.elementFromPoint(x,y).closest('.f2doc');const r=t.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}},o);await drag(top,{x:top.x+90,y:top.y+50});cc=await claimPt()}
await drag(cc,{x:cc.x+6,y:cc.y+6});cc=await claimPt();
await drag(await center('.f2sg'),{x:cc.x,y:cc.y+34});
const d1=await p.evaluate(()=>document.querySelectorAll('.f2mk').length);
const tgt={x:cc.x-6,y:cc.y+6};
const info=await p.evaluate(({x,y})=>{document.querySelectorAll('.f2stamp').forEach(s=>s.style.pointerEvents='none');const t=document.elementFromPoint(x,y);document.querySelectorAll('.f2stamp').forEach(s=>s.style.pointerEvents='');const sg=document.querySelector('.f2sg').getBoundingClientRect();return{hit:t&&(t.closest('.f2doc')||{}).dataset?.t,cls:t&&t.className,sg:[Math.round(sg.left),Math.round(sg.top)]}},tgt);
const sr=await center('.f2sr');await drag(sr,{x:cc.x-6,y:cc.y+40});
const d2=await p.evaluate(()=>document.querySelectorAll('.f2mk').length);
if(d1!==1||d2!==2){console.log('실패',run,JSON.stringify({d1,d2,cc,tgt,sr,info}));await p.screenshot({path:'out/dbg_fail.png'});break}
await ctx.close()}
console.log('끝');await b.close();srv.close()})();
