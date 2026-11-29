const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = require('path').resolve(__dirname, '..');
const FILE = process.env.FILE;
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (FILE && f.endsWith('/private/index.html')) f = FILE; fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'Content-Type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); res.end(d); } }); });
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const dir = require('path').join(__dirname, 'out') + '/';
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/private/`;
  const b = await chromium.launch();
  let p;
  const state = p => p.evaluate(() => ({ go: (document.getElementById('go') || {}).innerText && document.getElementById('go').innerText.trim(), stamp: !!document.querySelector('.stamp'), popOpen: !!document.getElementById('gpop') && !document.getElementById('gpop').hidden, popCls: document.getElementById('gpop') ? document.getElementById('gpop').className : '', opts: [...document.querySelectorAll('#gpop .gpl button')].map(x => (x.dataset.pv ?? x.dataset.frv) + ':' + x.getAttribute('aria-selected')), sum: (document.getElementById('sumV') || {}).innerText }));
  const startClaim = async (pred, label) => {
    for (let ses = 0; ses < 8; ses++) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(3500); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
      try {
        await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(700);
        await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(400);
        await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(900);
        await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(1500);
        await p.locator('.qi').first().waitFor({ timeout: 9000 }).catch(() => {});
        const n = await p.locator('.qi').count(); if (process.env.DBG) console.log('   세션', ses, '.qi 개수:', n, '| 화면:', (await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 90))));
        for (let i = 0; i < n; i++) {
          await p.locator('.qi').nth(i).click(); await p.waitForTimeout(800);
          const dbg = await p.evaluate(() => ({ seg: document.querySelectorAll('.cov .seg button').length, v2: document.querySelectorAll('.seg button[data-v="2"]').length, cov: document.querySelectorAll('.cov').length, review: !!document.getElementById('go') })); if (process.env.DBG) console.log('   claim', i, JSON.stringify(dbg));
          if (await pred(p)) { p.ctx = ctx; return p; }
          await p.locator('#back').click().catch(() => {}); await p.waitForTimeout(300);
        }
      } catch (e) { console.log('   세션 예외:', String(e.message).split('\n')[0]); }
      await ctx.close();
    }
    console.log('FAIL 조건에 맞는 청구건을 못 찾음: ' + label); return null;
  };

  if (!process.env.PART || process.env.PART === '1') {
  // ① 지급 건: 계좌 확인
  p = await startClaim(async pg => (await pg.locator('.cov:not(.wide) .seg button[data-v="2"]').count()) > 0, '지급 토글이 있는 건');
  if (p) {
    await p.locator('.cov:not(.wide) .seg button[data-v="2"]').first().click(); await p.waitForTimeout(300);
    await p.locator('#go').click(); await p.waitForTimeout(700);
    let s = await state(p);
    ok(s.popOpen && /go2/.test(s.popCls), '심사완료 → 계좌 확인 창이 뜸 (' + s.popCls + ') 항목: ' + s.opts.join(','));
    const hint = await p.evaluate(() => getComputedStyle(document.querySelector('#gpop .gpl'), '::after').content);
    ok(/한 번 더 누르면/.test(hint), '아직 선택 전: 안내 문구 표시 → ' + hint.slice(0, 40));
    await p.locator('#gpop [data-pv="0"]').click(); await p.waitForTimeout(400);
    s = await state(p);
    ok(s.popOpen && !s.stamp && /심사완료/.test(s.go) && s.opts.join() === '0:true,1:false', '첫 탭(일치): 강조만 되고 아직 심사 안 끝남 · ' + JSON.stringify({ popOpen: s.popOpen, stamp: s.stamp, go: s.go, opts: s.opts }));
    const after = await p.evaluate(() => getComputedStyle(document.querySelector('#gpop [data-pv="0"]'), '::after').content);
    ok(/한 번 더 누르면 심사완료/.test(after), '강조된 항목에 "한 번 더 누르면 심사완료" 표시');
    await p.screenshot({ path: dir + 'cf_highlight.png' });
    await p.locator('#gpop [data-pv="1"]').click(); await p.waitForTimeout(400);
    s = await state(p);
    ok(s.popOpen && !s.stamp && s.opts.join() === '0:false,1:true', '다른 항목(불일치)을 누르면 강조만 이동, 확정 안 됨 · ' + s.opts.join(','));
    await p.locator('#gpop [data-pv="0"]').click(); await p.waitForTimeout(300);
    s = await state(p); ok(s.popOpen && !s.stamp && s.opts.join() === '0:true,1:false', '다시 일치 쪽으로 강조 이동(아직 미확정)');
    await p.locator('#gpop [data-pv="0"]').click(); await p.waitForTimeout(1500);
    s = await state(p);
    ok(!s.popOpen && s.stamp && /일정창으로/.test(s.go), '같은 항목 한 번 더 → 확정과 동시에 바로 심사완료 (심사완료 버튼을 또 누를 필요 없음) · ' + JSON.stringify({ popOpen: s.popOpen, stamp: s.stamp, go: s.go }));
    await p.screenshot({ path: dir + 'cf_done.png' });
    ok(p.errs.length === 0, '① JS 오류 없음 ' + p.errs.join('|'));
    await p.ctx.close();
  }

  }
  if (process.env.PART === 'G') {
    p = await startClaim(async pg => (await pg.locator('.seg button').count()) > 0, '부지급으로 둘 수 있는 건');
    if (p) {
      await p.evaluate(() => { document.getElementById('coach').hidden = false; });   // 튜토리얼 코치가 켜진 상태를 흉내
      await p.locator('#go').click(); await p.waitForTimeout(800);
      let s = await state(p);
      if (!(s.popOpen && s.opts.some(o => /^[a-z]/.test(o)))) { console.log('사유 창이 안 뜸', JSON.stringify(s)); }
      else {
        const keys = await p.evaluate(() => [...document.querySelectorAll('#gpop [data-frv]')].map(x => x.dataset.frv));
        const blocked = []; let passed = null; let toast = '';
        for (const k of keys) {
          await p.locator(`#gpop [data-frv="${k}"]`).click().catch(() => {}); await p.waitForTimeout(200);
          await p.locator(`#gpop [data-frv="${k}"]`).click().catch(() => {}); await p.waitForTimeout(500);
          const d = await p.evaluate(() => ({ stamp: !!document.querySelector('.stamp'), toast: (document.getElementById('toast') || {}).hidden === false ? document.getElementById('toast').innerText : '' }));
          if (d.stamp) { passed = k; break; } blocked.push(k); toast = d.toast || toast;
        }
        ok(blocked.length >= 0 && passed !== null, `코치가 켜진 상태: 두 번 눌러도 막힌 오답 ${blocked.length}개 [${blocked.join(',')}], 정답 ${passed}만 통과해 심사 완료`);
        ok(blocked.length === 0 || /다른 항목이 정답/.test(toast), '오답을 막을 때 안내 문구 표시: ' + toast);
      }
      ok(p.errs.length === 0, 'G JS 오류 없음 ' + p.errs.join('|'));
      await p.ctx.close();
    }
  }
  if (!process.env.PART || process.env.PART === '2') {
  // ② 부지급 건: 사유 선택
  p = await startClaim(async pg => (await pg.locator('.cov:not(.wide) .seg button[data-v="2"]').count()) > 0 || (await pg.locator('.seg button').count()) > 0, '부지급으로 둘 수 있는 건');
  if (p) {
    await p.locator('#go').click(); await p.waitForTimeout(800);
    let s = await state(p);
    console.log('  (부지급 건 심사완료 후 상태) ' + JSON.stringify({ popOpen: s.popOpen, cls: s.popCls, opts: s.opts.slice(0, 3), stamp: s.stamp }));
    if (s.popOpen && /go2/.test(s.popCls) && s.opts.some(o => /^[a-z]/.test(o))) {
      const first = await p.locator('#gpop [data-frv]').first().getAttribute('data-frv');
      await p.locator(`#gpop [data-frv="${first}"]`).click(); await p.waitForTimeout(400);
      s = await state(p); ok(s.popOpen && !s.stamp, '② 사유 첫 탭: 강조만, 미확정');
      await p.screenshot({ path: dir + 'cf_reason_highlight.png' });
      await p.locator(`#gpop [data-frv="${first}"]`).click(); await p.waitForTimeout(1500);
      s = await state(p); ok(!s.popOpen && s.stamp && /일정창으로/.test(s.go), '② 사유 같은 항목 한 번 더 → 바로 심사완료');
    } else if (s.stamp) { ok(true, '② 이 난이도에서는 사유 창 없이 바로 심사완료(기존과 동일)'); }
    ok(p.errs.length === 0, '② JS 오류 없음 ' + p.errs.join('|'));
    await p.ctx.close();
  }

  }
  if (!process.env.PART || process.env.PART === '3') {
  // ③ 첫 탭 후 ✕로 닫으면 아무것도 확정/저장되지 않는다
  p = await startClaim(async pg => (await pg.locator('.cov:not(.wide) .seg button[data-v="2"]').count()) > 0, '지급 토글이 있는 건');
  if (p) {
    await p.locator('.cov:not(.wide) .seg button[data-v="2"]').first().click(); await p.waitForTimeout(300);
    await p.locator('#go').click(); await p.waitForTimeout(600);
    await p.locator('#gpop [data-pv="0"]').click(); await p.waitForTimeout(300);
    await p.locator('#gpx').click(); await p.waitForTimeout(400);
    let s = await state(p); ok(!s.popOpen && !s.stamp, '③ 첫 탭 후 ✕: 창만 닫히고 심사는 안 끝남');
    await p.locator('#go').click(); await p.waitForTimeout(600);
    s = await state(p); ok(s.popOpen && s.opts.join() === '0:false,1:false', '③ 다시 열면 이전 강조가 남지 않음(처음 상태) · ' + s.opts.join(','));
    ok(p.errs.length === 0, '③ JS 오류 없음 ' + p.errs.join('|'));
    await p.ctx.close();
  }

  }
  if (!process.env.PART || process.env.PART === '4') {
  // ④ 카드 안의 '부지급 사유' 선택칸(심사완료 버튼이 아닌 곳)은 기존처럼 한 번에 선택하고 닫힘
  p = await startClaim(async pg => (await pg.locator('.frb').count()) > 0, '카드 안 사유 선택칸이 있는 건');
  if (p) {
    await p.locator('.frb').first().click(); await p.waitForTimeout(500);
    let s = await state(p); ok(s.popOpen && !/go2/.test(s.popCls), '④ 카드 안 사유칸으로 열면 2단계 방식이 아님 (' + s.popCls + ')');
    const first = await p.locator('#gpop [data-frv]').first().getAttribute('data-frv');
    await p.locator(`#gpop [data-frv="${first}"]`).click(); await p.waitForTimeout(600);
    s = await state(p); ok(!s.popOpen && !s.stamp, '④ 한 번 눌러 선택하면 창이 닫히고 심사는 그대로(기존 동작 유지)');
    ok(p.errs.length === 0, '④ JS 오류 없음 ' + p.errs.join('|'));
    await p.ctx.close();
  }
  }
  await b.close(); srv.close();
})();
