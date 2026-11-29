// 대면심사(beta): 창구 → 서류 → 도장 → (두 번째 고객은 추가 청구) → 결과. 서류 구성이 정답 이유와 맞는지 반복 검증
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const W=+(process.env.W||390),H=+(process.env.H||780),RUNS=+(process.env.RUNS||1);let bad=0,seen=0;
for(let run=0;run<RUNS;run++){
const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:run?1:2});const p=await ctx.newPage();p.setDefaultTimeout(9000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(base);await p.waitForTimeout(500);await p.locator('#f2fBeta').click();await p.waitForTimeout(300);
const rec=[];
const claim=async(tag)=>{await p.waitForFunction(()=>document.querySelectorAll('.f2doc.spill').length>=3&&document.querySelectorAll('.f2doc.spill').length===document.querySelectorAll('.f2doc').length);await p.waitForTimeout(1500);
 const info=await p.evaluate(()=>({titles:[...document.querySelectorAll('.f2doc')].map(d=>d.querySelector('b').textContent),text:[...document.querySelectorAll('.f2doc')].map(d=>d.innerText.replace(/\s+/g,' ')).join(' | '),cov:document.querySelector('.f2n').textContent,say:document.getElementById('f2say').textContent,hd:document.getElementById('f2hd').textContent}));
 rec.push(info);
 if(run===0&&(tag==='c1'||tag==='c2a')){const h=await p.addStyleTag({content:'.f2eye{transform:scaleY(1)!important;animation:none!important}.f2mo{transform:scaleY(1)!important;animation:none!important}.f2say,.f2idle{display:none!important}'});await p.waitForTimeout(150);const w=await p.locator('#f2w').boundingBox();await p.screenshot({path:OUT+`/f2f_${tag}_face.png`,clip:{x:w.x,y:w.y,width:w.width,height:w.height}});await h.evaluate(e=>e.remove())}
 if(run===0){await p.screenshot({path:OUT+`/f2f_${tag}_docs.png`});await p.locator('.f2doc').nth(2).click();await p.waitForTimeout(500);ok(await p.locator('.f2mod').count()===1,'서류 열기');await p.locator('.f2cl').click();await p.locator('.f2r').click();await p.waitForTimeout(300);await p.screenshot({path:OUT+`/f2f_${tag}_rule.png`});await p.locator('.f2cl').click()}
 const center=async sel=>{const b=await p.locator(sel).boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
 const drag=async(from,to,steps=8)=>{await p.mouse.move(from.x,from.y);await p.mouse.down();await p.mouse.move((from.x+to.x)/2,(from.y+to.y)/2,{steps});await p.mouse.move(to.x,to.y,{steps});await p.mouse.up();await p.waitForTimeout(350)};
 if(run===0){const before=await p.evaluate(()=>{const d=document.querySelectorAll('.f2doc')[2];return[d.style.left,d.style.top]});const c=await center('.f2doc:nth-child(3)');await drag(c,{x:c.x+25,y:c.y-18});const after=await p.evaluate(()=>{const d=document.querySelectorAll('.f2doc')[2];return[d.style.left,d.style.top,!!document.querySelector('.f2mod')]});ok(before[0]!==after[0]||before[1]!==after[1],'서류를 끌어서 옮김 '+before+' → '+after);ok(!after[2],'끌고 난 뒤 서류가 열리지 않음')}
 // 청구서를 맨 위로 가져온 뒤 도장을 끌어서 찍기 (두 번 찍어 마지막 도장이 최종 결정인지)
 const claimPt=()=>p.evaluate(()=>{const d=document.querySelector('.f2doc[data-t="청구서"]'),b=d.getBoundingClientRect();let best=null;for(let i=1;i<9;i++)for(let j=1;j<9;j++){const x=b.left+b.width*i/9,y=b.top+b.height*j/9,t=document.elementFromPoint(x,y);if(t&&t.closest('.f2doc')===d){const dd=Math.hypot(x-(b.left+b.width/2),y-(b.top+b.height/2));if(!best||dd<best.dd)best={x,y,dd}}}return best});
 let cc=await claimPt();for(let t=0;t<4&&!cc;t++){const o=await p.evaluate(()=>{const d=document.querySelector('.f2doc[data-t="청구서"]'),b=d.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2}});const top=await p.evaluate(({x,y})=>{const t=document.elementFromPoint(x,y).closest('.f2doc');const r=t.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}},o);await drag(top,{x:top.x+90,y:top.y+50});cc=await claimPt()}
 await drag(cc,{x:cc.x+6,y:cc.y+6});cc=await claimPt();
 const first=Math.random()<.5?0:1,second=1-first;
 await drag(await center('.f2st button:nth-of-type('+(first+1)+')'),{x:cc.x,y:cc.y+34});
 let st1=await p.evaluate(()=>({mk:document.querySelectorAll('.f2mk').length,chip:document.getElementById('f2m0').textContent,dis:document.getElementById('f2ok').disabled}));
 if(run===0){ok(st1.mk===1&&!st1.dis,'도장 한 번 찍으면 자국이 생기고 심사 완료 활성화 '+JSON.stringify(st1));await p.screenshot({path:OUT+`/f2f_${tag}_stamp1.png`})}
 await drag(await center('.f2st button:nth-of-type('+(second+1)+')'),{x:cc.x-6,y:cc.y+40});
 const st2=await p.evaluate(()=>({mk:document.querySelectorAll('.f2mk').length,old:document.querySelectorAll('.f2mk.old').length,chip:document.getElementById('f2m0').textContent}));
 rec[rec.length-1].last=st2.chip;rec[rec.length-1].expect=second===0?'지급':'부지급';
 if(run===0){ok(st2.mk===2&&st2.old===1,'여러 번 찍을 수 있고 이전 도장은 흐려짐 '+JSON.stringify(st2));ok(st2.chip===(second===0?'지급':'부지급'),'마지막 도장이 결정: '+st2.chip);await p.screenshot({path:OUT+`/f2f_${tag}_stamp2.png`})}
 // 도장을 서류 밖에 놓으면 찍히지 않음
 if(run===0){const n0=st2.mk;await drag(await center('.f2st button:nth-of-type(1)'),{x:40,y:120});ok((await p.locator('.f2mk').count())===n0,'청구서 밖에 놓으면 도장이 찍히지 않음')}
 await p.locator('#f2ok').click()};
await claim('c1');
await p.waitForFunction(()=>/창구 2 \/ 2/.test(document.getElementById('f2hd')?.textContent||''),null,{timeout:15000});
await claim('c2a');
await p.waitForFunction(()=>/청구 2\/2/.test(document.getElementById('f2hd')?.textContent||''),null,{timeout:8000});if(run===0)ok(true,'첫 심사 뒤 추가 청구로 이어짐: '+await p.evaluate(()=>document.getElementById('f2say').textContent));
await claim('c2b');
await p.waitForFunction(()=>/오늘의 심사 결과/.test(document.body.innerText),null,{timeout:12000});
const res=await p.evaluate(()=>[...document.querySelectorAll('.f2row')].map(r=>r.querySelector('small').textContent));const resTxt=await p.evaluate(()=>[...document.querySelectorAll('.f2row')].map(r=>r.innerText.replace(/\s+/g,' ')));
if(run===0)await p.screenshot({path:OUT+'/f2f_result.png'});
rec.forEach((r,i)=>{seen++;const why=res[i]||'';let miss=null;
 if(/진단서가 없/.test(why)&&r.titles.includes('진단서'))miss='진단서가 없다는데 서류에 있음';
 if(/처방·투약을 확인할 서류가 없/.test(why)&&r.titles.includes('처방전'))miss='처방 서류가 없다는데 있음';
 if(/입퇴원확인서가 없/.test(why)&&r.titles.includes('입퇴원확인서'))miss='입퇴원확인서가 없다는데 있음';
 if(/양성 검사 소견이 없/.test(why)&&(r.titles.includes('검사결과서')||!/J11\.1/.test(r.text)))miss='J11.1 양성 없음 조건 불일치';
 if(/지급 대상이에요/.test(why)&&!r.titles.includes('진단서'))miss='지급인데 진단서가 없음';
 if(r.expect&&!(new RegExp('내 결정 '+r.expect).test(resTxt[i]||''))){miss='마지막 도장('+r.expect+')과 결과의 내 결정이 다름: '+resTxt[i]}
 if(miss){bad++;console.log('불일치:',miss,'|',r.cov,'|',r.titles.join(','),'|',why)}});
if(run===0){console.log('결과 사유:',JSON.stringify(res));ok(res.length===3,'결과에 담보 3건(고객1: 1건, 고객2: 2건)')}
if(errs.length)console.log('JS 오류:',errs.join('|'));await ctx.close()}
ok(bad===0,`서류 구성과 정답 이유 일치 (${seen}건 확인)`);await b.close();srv.close()})();
