const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = require('path').resolve(__dirname, '..');
const srv = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'Content-Type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); res.end(d); } });
});
(async () => {
  const dir = require('path').join(__dirname, 'out') + '/';
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/private/`;
  const b = await chromium.launch();
  const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
  const mk = async (init) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    if (init) await ctx.addInitScript(init.fn, init.arg);
    const p = await ctx.newPage(); p.setDefaultTimeout(3500);
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    p.errs = errs; p.ctx = ctx;
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(900);
    return p;
  };
  const toReview = async (p) => {
    await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(400);
    await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(1000);
    await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(1500);
    await p.locator('button:visible, [role=button]:visible', { hasText: '2026-' }).first().click(); await p.waitForTimeout(1300);
  };

  // 1) 설정 화면
  let p = await mk();
  await p.locator('#setb').click(); await p.waitForTimeout(500);
  const setTxt = await p.evaluate(() => document.getElementById('gmb').innerText);
  ok(!/버튼 부착|우측 탭|가장자리/.test(setTxt), '설정에 가장자리 버튼 항목 없음');
  ok(/서류 형식/.test(setTxt) && /효과음/.test(setTxt) && /기록/.test(setTxt), '설정의 나머지 항목(서류 형식·효과음·기록)은 유지');
  await p.screenshot({ path: dir + 'v8_settings.png' });
  ok(p.errs.length === 0, '설정 열기 JS 오류 없음 ' + p.errs.join('|'));
  await p.ctx.close();

  // 2) 심사 화면: 하단 버튼이 진짜 버튼
  p = await mk();
  await toReview(p);
  const st = await p.evaluate(() => ({ float: !!document.querySelector('.floatActions'), ids: ['dvb', 'go', 'toolToggle'].map(i => { const e = document.getElementById(i); return e ? (e.closest('.bottomActions') ? 'bottom' : 'other') : 'none'; }), txt: [...document.querySelectorAll('.bottomActions button')].map(b => b.innerText.trim()) }));
  ok(!st.float, '.floatActions 요소 없음');
  ok(st.ids.join() === 'bottom,bottom,bottom', '#dvb #go #toolToggle 이 모두 하단 버튼: ' + st.ids.join() + ' / ' + st.txt.join(' | '));
  await p.locator('#dvb').click(); await p.waitForTimeout(900);
  ok(await p.evaluate(() => { const o = document.getElementById('ov'); return !!o && !o.hidden; }), '서류보기 → 서류 뷰어 열림');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.evaluate(() => { const c = document.getElementById('ovx') || document.querySelector('#ov button[aria-label*="닫"]'); if (c) c.click(); }); await p.waitForTimeout(300);
  await p.locator('#toolToggle').click(); await p.waitForTimeout(900);
  ok(await p.evaluate(() => !!document.querySelector('.caseedi[open]')), '심사도구 → 도구 시트 열림');
  await p.mouse.click(195, 60); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !document.querySelector('.caseedi[open]')), '도구 시트 배경 탭으로 닫힘');
  const pays = p.locator('.seg button[data-v="2"]:visible');
  if (await pays.count()) await pays.first().click();
  await p.waitForTimeout(300);
  await p.locator('#go').click(); await p.waitForTimeout(800);
  // 새 방식: 선택 창에서 같은 항목을 두 번 누르면 확정과 동시에 심사완료 (심사완료 버튼을 또 누르지 않음)
  const kind = await p.evaluate(() => { const g = document.getElementById('gpop'); if (!g || g.hidden) return null; return g.querySelector('[data-pv]') ? 'pv' : g.querySelector('[data-frv]') ? 'frv' : null; });
  console.log('  선택 창 종류:', kind);
  if (kind) { const sel = kind === 'pv' ? '#gpop [data-pv="0"]' : '#gpop [data-frv]'; await p.locator(sel).first().click(); await p.waitForTimeout(300); await p.locator(sel).first().click(); await p.waitForTimeout(1800); }
  const goTxt = await p.evaluate(() => document.getElementById('go') ? document.getElementById('go').innerText.trim() : '(없음)');
  ok(/일정창으로/.test(goTxt), '심사완료 흐름 → 채점 후 버튼이 "일정창으로 돌아가기"로 바뀜: ' + goTxt);
  await p.screenshot({ path: dir + 'v8_result.png' });
  ok(p.errs.length === 0, '심사 흐름 JS 오류 없음 ' + p.errs.join('|'));
  await p.ctx.close();

  // 3) 길게 눌러도 버튼이 떨어지지 않는다
  p = await mk();
  await toReview(p);
  const box = await p.locator('#toolToggle').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.waitForTimeout(800);
  await p.mouse.move(box.x + box.width / 2 + 10, box.y + box.height / 2 - 120, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(500);
  const det = await p.evaluate(() => ({ detached: document.querySelectorAll('.bottomDetached,.bottomDragPlaceholder').length, moveCls: document.body.classList.contains('floatMoveMode'), pos: document.getElementById('toolToggle').style.position || '(없음)', stay: !!document.getElementById('toolToggle').closest('.bottomActions') }));
  ok(det.detached === 0 && !det.moveCls && det.stay, '길게 눌러 끌어도 버튼이 하단에 그대로 있음: ' + JSON.stringify(det));
  ok(p.errs.length === 0, '길게 누르기 JS 오류 없음 ' + p.errs.join('|'));
  await p.ctx.close();

  // 4) 예전에 저장된 위치값은 지워지고 아무 버튼도 떨어지지 않는다
  p = await mk({ fn: () => { try { localStorage.setItem('claimFloatButtonPositions_v2', JSON.stringify({ bottomGo: { x: 120, y: 520 } })); localStorage.setItem('claimFloatButtonPositions_v3', JSON.stringify({ go: { x: 100, y: 500 } })); } catch (e) {} } });
  await toReview(p);
  const mig = await p.evaluate(() => ({ detached: document.querySelectorAll('.bottomDetached').length, v2: localStorage.getItem('claimFloatButtonPositions_v2'), v3: localStorage.getItem('claimFloatButtonPositions_v3'), goInBottom: !!document.getElementById('go').closest('.bottomActions') }));
  ok(mig.detached === 0 && mig.goInBottom, '옛 저장 위치가 있어도 버튼은 하단에 있음');
  ok(mig.v2 === null && mig.v3 === null, '예전 저장 위치 값이 지워짐');
  ok(p.errs.length === 0, '저장값 정리 JS 오류 없음 ' + p.errs.join('|'));
  await p.ctx.close();

  await b.close(); srv.close();
})();
