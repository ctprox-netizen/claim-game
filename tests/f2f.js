// 대면심사(beta): 창구 → 서류(자유 이동) → 도장(자유 이동, 청구서에 놓으면 찍힘) → (두 번째 고객은 추가 청구) → 결과
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(__dirname,'out');
const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(d)}})});
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${srv.address().port}/private/`;const b=await chromium.launch();
const W=+(process.env.W||390),H=+(process.env.H||780),RUNS=+(process.env.RUNS||1);let bad=0,seen=0;const kinds={};
for(let run=0;run<RUNS;run++){
const ctx=await b.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:run?1:2});const p=await ctx.newPage();p.setDefaultTimeout(9000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(base);await p.waitForTimeout(500);await p.locator('#f2fBeta').click();await p.waitForTimeout(300);
const rec=[];
const center=async sel=>{const b=await p.locator(sel).boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
const drag=async(from,to,steps=8)=>{await p.mouse.move(from.x,from.y);await p.mouse.down();await p.mouse.move((from.x+to.x)/2,(from.y+to.y)/2,{steps});await p.mouse.move(to.x,to.y,{steps});await p.mouse.up();await p.waitForTimeout(350)};
const claimPt=()=>p.evaluate(()=>{const d=document.querySelector('.f2doc[data-t="청구서"]'),b=d.getBoundingClientRect();let best=null;for(let i=1;i<9;i++)for(let j=1;j<9;j++){const x=b.left+b.width*i/9,y=b.top+b.height*j/9,t=document.elementFromPoint(x,y);if(t&&t.closest('.f2doc')===d){const dd=Math.hypot(x-(b.left+b.width/2),y-(b.top+b.height/2));if(!best||dd<best.dd)best={x,y,dd}}}return best});
const lastMark=()=>p.evaluate(()=>([...document.querySelectorAll('.f2mk')].pop()||{textContent:'미정'}).textContent);
const claim=async(tag)=>{await p.waitForFunction(()=>document.querySelectorAll('.f2doc.spill').length>=3&&document.querySelectorAll('.f2doc.spill').length===document.querySelectorAll('.f2doc').length);await p.waitForTimeout(1500);
 {const r=await p.evaluate(()=>[...document.querySelectorAll('.f2doc')].map(d=>({rolled:d.classList.contains('rolled'),h:d.offsetHeight,vis:[...d.querySelectorAll('.f2in>*')].filter(x=>getComputedStyle(x).display!=='none').length})));
  if(run===0)ok(r.every(x=>x.rolled&&x.vis===1&&x.h<70),'서류가 처음에는 말려 있어 이름만 보임 (높이 '+r.map(x=>x.h).join('/')+'px)');
  const q=await p.evaluate(()=>{const d=document.querySelector('.f2doc'),b=d.getBoundingClientRect();for(let i=1;i<10;i++){const t=document.elementFromPoint(b.left+b.width*i/10,b.top+b.height/2);if(t&&t.closest('.f2doc')===d)return{x:b.left+b.width*i/10,y:b.top+b.height/2}}});
  const h0=await p.evaluate(()=>document.querySelector('.f2doc').offsetHeight);await p.mouse.click(q.x,q.y);await p.waitForTimeout(700);
  const st=await p.evaluate(()=>({r:document.querySelector('.f2doc').classList.contains('rolled'),h:document.querySelector('.f2doc').offsetHeight,big:document.querySelectorAll('.f2doc.big').length}));
  if(run===0)ok(!st.r&&st.h>h0+20&&st.big===0,'한 번 터치하면 펼쳐지고(높이 '+h0+'→'+st.h+'px) 확대되지는 않음');
  await p.evaluate(()=>document.querySelectorAll('.f2doc.rolled').forEach(d=>d.click()));await p.waitForTimeout(600)}
 const info=await p.evaluate(()=>({titles:[...document.querySelectorAll('.f2doc')].map(d=>d.dataset.t),text:[...document.querySelectorAll('.f2doc')].map(d=>d.innerText.replace(/\s+/g,' ')).join(' | '),cov:(()=>{const ps=[...document.querySelector('.f2doc[data-t="청구서"] .f2in').querySelectorAll('p')].map(p=>p.textContent.trim());const i=ps.findIndex(x=>x.startsWith('청구 담보'));return(ps[i+1]||'').trim()})(),pol:(()=>{const d=[...document.querySelectorAll('.f2doc')].find(x=>x.dataset.t==='증권');return d?d.innerText.replace(/\s+/g,' '):''})(),hasHint:!!document.querySelector('.f2hint'),chip:!!document.querySelector('.f2it,.f2m')}));
 rec.push(info);
 if(run===0&&tag==='c1'){ok(!info.hasHint&&!info.chip,'도장 설명 문구와 담보 이름·규정·미정 창이 없음');await p.screenshot({path:OUT+`/f2f_${tag}_docs.png`})}
 // 서류를 책상 아래쪽까지 옮길 수 있는지 (책상 아래 60% 이하 구역으로)
 if(run===0){const dk=await p.locator('#f2d').boundingBox(),c=await center('.f2doc:nth-child(3)');await drag(c,{x:dk.x+dk.width*.45,y:dk.y+dk.height*.8});const nb=await p.locator('.f2doc:nth-child(3)').boundingBox();ok(nb.y+nb.height/2>dk.y+dk.height*.7,'서류를 책상 아래쪽까지 끌어 옮김 (서류 중심 '+Math.round((nb.y+nb.height/2-dk.y)/dk.height*100)+'% 지점)');ok(!(await p.locator('.f2mod').count()),'끌고 난 뒤 서류가 열리지 않음');const d3=p.locator('.f2doc:nth-child(3)');await p.waitForTimeout(450);const hit=()=>p.evaluate(()=>{const d=document.querySelector('.f2doc:nth-child(3)'),b=d.getBoundingClientRect();for(let i=1;i<10;i++)for(let j=1;j<10;j++){const x=b.left+b.width*i/10,y=b.top+b.height*j/10,t=document.elementFromPoint(x,y);if(t&&t.closest('.f2doc')===d&&!t.closest('.f2lens'))return{x,y}}});{const h=await hit();await p.mouse.click(h.x,h.y)}await p.waitForTimeout(700);const bb=await d3.boundingBox();ok((await p.locator('.f2doc.big').count())===1&&!(await p.locator('.f2mod').count()),'서류를 누르면 팝업 없이 제자리에서 커지며 펼쳐짐 (폭 '+Math.round(bb.width)+'px)');await p.screenshot({path:OUT+`/f2f_${tag}_bigdoc.png`});{const h=await hit();await p.mouse.click(h.x,h.y)}await p.waitForTimeout(600);const bb2=await d3.boundingBox();ok((await p.locator('.f2doc.big').count())===0&&bb2.width<bb.width*.7,'한 번 더 누르면 원래 크기로 돌아옴 (폭 '+Math.round(bb2.width)+'px)')}
 // 청구서를 맨 위로 가져온 뒤 도장을 끌어서 찍기
 let cc=await claimPt();for(let t=0;t<4&&!cc;t++){const o=await p.evaluate(()=>{const d=document.querySelector('.f2doc[data-t="청구서"]'),b=d.getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2}});const top=await p.evaluate(({x,y})=>{const t=document.elementFromPoint(x,y).closest('.f2doc');const r=t.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}},o);await drag(top,{x:top.x+90,y:top.y+50});cc=await claimPt()}
 await drag(cc,{x:cc.x+6,y:cc.y+6});cc=await claimPt();
 if(run===0&&tag==='c1'){await p.locator('.f2doc[data-t="청구서"] .f2lens').evaluate(e=>e.click());await p.waitForTimeout(300);ok(await p.locator('#f2rm').count()===1,'청구서의 담보 이름 옆 돋보기로 규정 열림: '+await p.evaluate(()=>document.querySelector('#f2rm h4').textContent));const rl=await p.evaluate(()=>[...document.querySelectorAll('#f2rm li')].map(x=>x.textContent));console.log('규정:',JSON.stringify(rl));ok(rl.length<=4&&rl.every(x=>x.length<=20),'규정이 짧고 핵심만');await p.screenshot({path:OUT+`/f2f_${tag}_rule.png`});await p.locator('#f2rm .f2cl').click();
  // 청구서를 펼친 채 돋보기를 눌러도 서류가 접히지 않음
  {const q=await claimPt();await p.mouse.click(q.x,q.y)}await p.waitForTimeout(700);ok((await p.locator('.f2doc[data-t="청구서"].big').count())===1,'청구서를 눌러 펼침');
  await p.locator('.f2doc[data-t="청구서"] .f2lens').evaluate(e=>e.click());await p.waitForTimeout(300);ok((await p.locator('.f2doc[data-t="청구서"].big').count())===1&&(await p.locator('#f2rm').count())===1,'펼친 상태에서 돋보기를 눌러도 청구서가 접히지 않음');await p.screenshot({path:OUT+`/f2f_${tag}_rule_over_doc.png`});await p.locator('#f2rm .f2cl').click();ok((await p.locator('.f2doc[data-t="청구서"].big').count())===1,'규정을 닫으면 청구서가 그대로 펼쳐져 있음');{const q=await claimPt();await p.mouse.click(q.x,q.y)}await p.waitForTimeout(600)}
 const first=Math.random()<.5?0:1,second=1-first,SEL=['.f2sg','.f2sr'];
 const s0=await p.locator(SEL[first]).boundingBox();
 await drag(await center(SEL[first]),{x:cc.x-40,y:cc.y});
 const dropMk=await p.locator('.f2mk').count();if(run===0)ok(dropMk===0,'청구서 위로 옮기기만 하면 바로 찍히지 않음');
 const s1=await p.locator(SEL[first]).boundingBox();
 const tap=async sel=>{const c=await center(sel);await p.mouse.click(c.x,c.y);await p.waitForTimeout(300)};
 await tap(SEL[first]);
 if(run===0)ok(Math.abs(s1.x-s0.x)>20||Math.abs(s1.y-s0.y)>20,'도장이 놓은 자리에 그대로 있음(제자리로 돌아가지 않음)');
 const st1=await p.evaluate(()=>({mk:document.querySelectorAll('.f2mk').length,dis:document.getElementById('f2ok').disabled}));
 if(run===0){ok(st1.mk===1&&!st1.dis,'도장 한 번 찍으면 자국이 생기고 심사 완료 활성화 '+JSON.stringify(st1));await p.screenshot({path:OUT+`/f2f_${tag}_stamp1.png`})}
 await drag(await center(SEL[second]),{x:cc.x+40,y:cc.y+4});await tap(SEL[second]);
 const st2=await p.evaluate(()=>({mk:document.querySelectorAll('.f2mk').length,old:document.querySelectorAll('.f2mk.old').length}));const lm=await lastMark();
 rec[rec.length-1].expect=second===0?'지급':'부지급';
 if(st2.mk!==2){const dbg=await p.evaluate(({cx,cy})=>{document.querySelectorAll('.f2stamp').forEach(s=>s.style.pointerEvents='none');const t=document.elementFromPoint(cx,cy);document.querySelectorAll('.f2stamp').forEach(s=>s.style.pointerEvents='');return{hit:t&&t.className+'|'+((t.closest('.f2doc')||{}).dataset||{}).t,stamps:[...document.querySelectorAll('.f2stamp')].map(x=>{const r=x.getBoundingClientRect();return[x.className,Math.round(r.left),Math.round(r.top)]}),docs:[...document.querySelectorAll('.f2doc')].map(d=>{const r=d.getBoundingClientRect();return[d.dataset.t,Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height),d.style.zIndex]})}},{cx:cc.x-6,cy:cc.y+6});console.log('2번째 도장 실패',tag,JSON.stringify({cc,first,second,dbg}));await p.screenshot({path:OUT+'/dbg_fail.png'})}
 if(run===0){ok(st2.mk===2&&st2.old===1,'여러 번 찍을 수 있고 이전 도장은 흐려짐 '+JSON.stringify(st2));ok(lm===(second===0?'지급':'부지급'),'마지막 도장이 결정: '+lm);await p.screenshot({path:OUT+`/f2f_${tag}_stamp2.png`})}
 if(run===0){const n0=st2.mk,dk=await p.locator('#f2d').boundingBox(),sb0=await center(SEL[second]),TOPSEL=await p.evaluate(({x,y})=>{const t=document.elementFromPoint(x,y);const st=t&&t.closest('.f2stamp');return st?(st.classList.contains('f2sg')?'.f2sg':'.f2sr'):null},sb0)||SEL[second],sb=await center(TOPSEL);const free=await p.evaluate(()=>{document.querySelectorAll('.f2stamp').forEach(x=>x.style.pointerEvents='none');const d=document.getElementById('f2d').getBoundingClientRect();let r=null;for(let y=d.bottom-110;y>d.top+20&&!r;y-=14)for(let x=d.left+30;x<d.right-30;x+=14){const t=document.elementFromPoint(x,y);if(t&&!t.closest('.f2doc')&&!t.closest('.f2ok')&&!t.closest('.f2stamp')){r={x,y};break}}document.querySelectorAll('.f2stamp').forEach(x=>x.style.pointerEvents='');return r});await drag(sb,free||{x:dk.x+30,y:dk.y+dk.height*.55});await tap(TOPSEL);ok((await p.locator('.f2mk').count())===n0,'청구서 밖에 놓으면 도장이 찍히지 않고, 책상 어디든 놓을 수 있음');ok(!(await p.getByText('도장을 청구서').count()),'도장 안내 팝업 없음')}
 await p.locator('#f2ok').click()};
await claim('c1');
await p.waitForFunction(()=>/창구 2 \/ 2/.test(document.getElementById('f2hd')?.textContent||''),null,{timeout:20000});
await claim('c2a');
await p.waitForFunction(()=>/청구 2\/2/.test(document.getElementById('f2hd')?.textContent||''),null,{timeout:8000});if(run===0)ok(true,'첫 심사 뒤 추가 청구로 이어짐: '+await p.evaluate(()=>document.getElementById('f2say').textContent));
await claim('c2b');
await p.waitForFunction(()=>/오늘의 심사 결과/.test(document.body.innerText),null,{timeout:14000});
const res=await p.evaluate(()=>[...document.querySelectorAll('.f2row')].map(r=>r.querySelector('small').textContent));const resTxt=await p.evaluate(()=>[...document.querySelectorAll('.f2row')].map(r=>r.innerText.replace(/\s+/g,' ')));
if(run===0)await p.screenshot({path:OUT+'/f2f_result.png'});
rec.forEach((r,i)=>{seen++;const why=res[i]||'';let miss=null;const v=/가입하지 않은/.test(why)?'nopol':/진단서가 없/.test(why)?'nodoc':/처방·투약을 확인할 서류가 없/.test(why)?'norx':/입퇴원확인서가 없/.test(why)?'nohos':/양성 검사 소견이 없/.test(why)?'nopos':/지급 대상이에요|문제가 없어요/.test(why)?'pay':'other';kinds[v]=(kinds[v]||0)+1;
 if(v==='nopol'&&r.pol.includes(r.cov))miss='미가입인데 증권에 담보가 있음';
 if(v!=='nopol'&&r.cov&&!r.pol.includes(r.cov))miss='가입 담보인데 증권에 없음';
 if(v==='nodoc'&&r.titles.includes('진단서'))miss='진단서가 없다는데 서류에 있음';
 if(v==='norx'&&r.titles.includes('처방전'))miss='처방 서류가 없다는데 있음';
 if(v==='nohos'&&r.titles.includes('입퇴원확인서'))miss='입퇴원확인서가 없다는데 있음';
 if(v==='nopos'&&(r.titles.includes('검사결과서')||!/J11\.1/.test(r.text)))miss='J11.1 양성 없음 조건 불일치';
 if(v==='pay'&&!r.titles.includes('진단서'))miss='지급인데 진단서가 없음';
 if(r.expect&&!(new RegExp('내 결정 '+r.expect).test(resTxt[i]||'')))miss='마지막 도장('+r.expect+')과 결과의 내 결정이 다름: '+resTxt[i];
 if(miss){bad++;console.log('불일치:',miss,'|',r.cov,'|',r.titles.join(','),'|',why)}});
if(run===0){console.log('결과 사유:',JSON.stringify(res));ok(res.length===3,'결과에 담보 3건(고객1: 1건, 고객2: 2건)')}
if(errs.length)console.log('JS 오류:',errs.join('|'));await ctx.close()}
console.log('유형 분포',JSON.stringify(kinds));ok(bad===0,`서류 구성과 정답 이유 일치 (${seen}건 확인)`);await b.close();srv.close()})();
