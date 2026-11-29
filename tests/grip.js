const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = require('path').resolve(__dirname, '..');
const srv = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'Content-Type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); res.end(d); } });
});
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const dir = require('path').join(__dirname, 'out') + '/';
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/private/`;
  const b = await chromium.launch();
  const open = async (ctx) => {
    const p = await ctx.newPage(); p.setDefaultTimeout(4000);
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(800);
    await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(400);
    await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(900);
    await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(1400);
    await p.locator('button:visible, [role=button]:visible', { hasText: '2026-' }).first().click(); await p.waitForTimeout(1200);
    return p;
  };
  const geo = (p) => p.evaluate(() => { const r = e => e.getBoundingClientRect(); const f = document.querySelector('.pfoot'), s = document.getElementById('slides'), g = document.getElementById('pgrip'), a = document.querySelector('.bottomActions'), t = document.querySelector('.total');
    return { lineY: Math.round(r(f).top), slidesH: Math.round(r(s).height), pad: getComputedStyle(f).paddingBottom, goTop: Math.round(r(a).top), totalTop: Math.round(r(t).top), gripY: Math.round(r(g).top + r(g).height / 2), gripH: Math.round(r(g).height) }; });

  // ---- 모바일 (마우스 끌기)
  let ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  let p = await open(ctx);
  const g0 = await geo(p);
  console.log('기준:', JSON.stringify(g0));
  ok(g0.pad === '24px', '기본 아래 여백 24px');
  const hit = await p.evaluate(() => { const g = document.getElementById('pgrip').getBoundingClientRect(); const t = document.elementFromPoint(g.left + g.width / 2, g.top + g.height / 2); return t && t.id; });
  ok(hit === 'pgrip', '손잡이 위치를 누르면 손잡이가 눌림(다른 요소가 가리지 않음): ' + hit);
  await p.screenshot({ path: dir + 'grip_default.png' });

  const mouseDrag = async (dy) => { const g = await geo(p); const x = 195; await p.mouse.move(x, g.gripY); await p.mouse.down(); await p.mouse.move(x, g.gripY + dy / 2, { steps: 4 }); await p.mouse.move(x, g.gripY + dy, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(250); return geo(p); };
  let g1 = await mouseDrag(-60);
  console.log('위로 60 끌기:', JSON.stringify(g1));
  ok(Math.abs((g0.lineY - g1.lineY) - 60) <= 2, `선이 약 60px 위로 이동 (${g0.lineY} → ${g1.lineY})`);
  ok(g0.slidesH - g1.slidesH >= 58, `담보 목록 영역은 그만큼 줄어듦 (${g0.slidesH} → ${g1.slidesH})`);
  ok(Math.abs((g0.goTop - g1.goTop) + 60) <= 2 || Math.abs((g1.goTop - g0.goTop) + 60) <= 2, `합계·버튼도 선을 따라 올라감 (버튼 ${g0.goTop} → ${g1.goTop})`);
  await p.screenshot({ path: dir + 'grip_up60.png' });

  let g2 = await mouseDrag(+500);
  console.log('아래로 크게 끌기:', JSON.stringify(g2));
  ok(g2.pad === '0px', '아래쪽 한계: 아래 여백 0px에서 멈춤');
  ok(g2.lineY > g1.lineY, `선이 아래로 내려감 (${g1.lineY} → ${g2.lineY})`);
  await p.screenshot({ path: dir + 'grip_down.png' });

  let g3 = await mouseDrag(-900);
  console.log('위로 크게 끌기:', JSON.stringify(g3));
  ok(g3.slidesH >= 118 && g3.slidesH <= 124, `위쪽 한계: 담보 목록이 최소 120px 남음 (${g3.slidesH})`);
  await p.screenshot({ path: dir + 'grip_up_max.png' });

  // ---- 저장: 새로고침 후에도 유지
  const savedPad = await p.evaluate(() => localStorage.getItem('claimFootPad'));
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(800);
  await p.locator('button', { hasText: '시나리오 모드' }).first().click().catch(() => {}); await p.waitForTimeout(400);
  const after = await p.evaluate(() => document.documentElement.style.getPropertyValue('--footpad'));
  ok(savedPad !== null && after === savedPad + 'px', `새로고침 후에도 값 유지 (저장 ${savedPad} → 적용 ${after})`);
  ok(p.errs.length === 0, '마우스 끌기 JS 오류 없음 ' + p.errs.join('|'));
  await ctx.close();

  // ---- 실제 터치 끌기 (CDP)
  ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  p = await open(ctx);
  const t0 = await geo(p);
  const cdp = await ctx.newCDPSession(p);
  const tx = 195;
  const send = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: tx, y, id: 1 }] });
  await send('touchStart', t0.gripY);
  for (let i = 1; i <= 8; i++) { await send('touchMove', t0.gripY - i * 8); await p.waitForTimeout(16); }
  await send('touchEnd', 0); await p.waitForTimeout(300);
  const t1 = await geo(p);
  console.log('터치 위로 64 끌기:', JSON.stringify(t1));
  ok(Math.abs((t0.lineY - t1.lineY) - 64) <= 3, `터치로도 선이 약 64px 위로 이동 (${t0.lineY} → ${t1.lineY})`);
  ok(await p.evaluate(() => window.scrollY === 0), '끄는 동안 페이지가 스크롤되지 않음');

  // ---- 키보드
  await p.focus('#pgrip');
  await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp');
  const k1 = await geo(p);
  ok(Math.abs((t1.lineY - k1.lineY) - 32) <= 2, `방향키 ↑ 두 번 = 32px 위로 (${t1.lineY} → ${k1.lineY})`);
  await p.keyboard.press('ArrowDown');
  const k2 = await geo(p);
  ok(Math.abs((k2.lineY - k1.lineY) - 16) <= 2, `방향키 ↓ 한 번 = 16px 아래로 (${k1.lineY} → ${k2.lineY})`);

  // ---- 다른 청구건/채점 후에도 유지 + 버튼 동작
  const padBefore = await p.evaluate(() => document.documentElement.style.getPropertyValue('--footpad'));
  const pays = p.locator('.seg button[data-v="2"]:visible'); if (await pays.count()) await pays.first().click();
  await p.waitForTimeout(400);
  const padAfterClick = await p.evaluate(() => document.documentElement.style.getPropertyValue('--footpad'));
  ok(padBefore === padAfterClick, '담보를 눌러 화면이 다시 그려져도 조절한 높이 유지');
  await p.locator('#go').click(); await p.waitForTimeout(700);
  ok(await p.evaluate(() => !!document.querySelector('.gmod, #gmo:not([hidden]), .gpop:not([hidden])')), '조절한 상태에서도 심사완료 버튼이 정상 동작(확인 창이 뜸)');
  ok(p.errs.length === 0, '터치·키보드 JS 오류 없음 ' + p.errs.join('|'));
  await ctx.close();

  // ---- PC 화면: 손잡이 숨김, 레이아웃 불변
  ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  p = await ctx.newPage(); p.setDefaultTimeout(4000);
  await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(800);
  await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(400);
  await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(900);
  await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(1400);
  await p.locator('button:visible, [role=button]:visible', { hasText: '2026-' }).first().click().catch(() => {}); await p.waitForTimeout(1200);
  const desk = await p.evaluate(() => { const g = document.getElementById('pgrip'); return g ? getComputedStyle(g).display : 'no-el'; });
  ok(desk === 'none', 'PC 화면에서는 손잡이가 숨겨짐: ' + desk);
  await ctx.close();
  await b.close(); srv.close();
})();
