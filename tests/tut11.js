const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = '/home/user/claim-game';
const srv = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'Content-Type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); res.end(d); } });
});
(async () => {
  const dir = require('path').join(__dirname,'out')+'/';
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/private/`;
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('claimCareer1', JSON.stringify({ stv: 3, story: { 1: 'A', 2: 'A', 3: 'A', 4: 'A', 5: 'A', 6: 'A', 7: 'A' } })); } catch (e) {} });
  const p = await ctx.newPage(); p.setDefaultTimeout(3000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(900);
  await p.locator('button', { hasText: '튜토리얼 모드' }).first().click(); await p.waitForTimeout(500);
  await p.locator(`[data-sto="${process.env.CH || 3}"]`).first().click(); await p.waitForTimeout(500);
  for (let i = 0; i < 40; i++) {            // 도입 대사 넘기기
    const nb = p.locator('button:visible', { hasText: /^(다음|출근하기)/ }).first();
    if (!(await nb.count())) break; await nb.click().catch(() => {}); await p.waitForTimeout(300);
  }
  await p.waitForTimeout(700);
  console.log('인트로 후 화면:', (await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 160))), '| 버튼:', JSON.stringify(await p.$$eval('button', els => els.filter(e => e.offsetParent).map(e => e.innerText.trim().replace(/\n/g, ' ').slice(0, 14)).filter(Boolean))));
  await p.screenshot({ path: '/tmp/claude-0/-home-user-claim-game/e514ee2a-0ebd-55f8-8f7c-4fbdb6abad50/scratchpad/ch_start.png' });
  const seenPop = new Set(); const seen = new Set(); let last = '', same = 0, reachedBottom = [];
  for (let i = 0; i < 160; i++) {
    const info = await p.evaluate(() => {
      const c = document.getElementById('coach');
      if (!c || c.hidden) return null;
      const body = c.querySelector('.chb'); const hl = document.querySelector('.chl');
      const btn = [...c.querySelectorAll('button')].find(x => x.offsetParent && /›$/.test(x.innerText.trim()) && x.id !== 'chx');
      return { t: (body ? body.innerText : '').replace(/\s+/g, ' ').slice(0, 70), hl: hl ? (hl.id || String(hl.className).split(' ')[0] || hl.tagName) : '', hasBtn: !!btn, btnId: btn ? btn.id : '' };
    });
    if (!info) {
      global.__idle = (global.__idle || 0) + 1;
      if (global.__idle === 2) { await p.locator('.qi').first().click({ timeout: 1500 }).catch(() => {}); }
      if (global.__idle < 25) { await p.waitForTimeout(500); continue; }
      console.log('[끝] 안내 종료 또는 숨김', JSON.stringify(await p.evaluate(() => ({ coachHidden: document.getElementById('coach') ? document.getElementById('coach').hidden : 'none', scr: document.body.className, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200) }))));
      await p.screenshot({ path: '/tmp/claude-0/-home-user-claim-game/e514ee2a-0ebd-55f8-8f7c-4fbdb6abad50/scratchpad/ch_end.png' }); break;
    }
    global.__idle = 0;
    const key = info.t + '|' + info.hl;
    if (key === last) same++; else { same = 0; last = key; if (!seen.has(key)) { seen.add(key); console.log(`[${i}] ${info.t}${info.hl ? '  ◀ ' + info.hl : ''}`); } }
    if (['dvb', 'go', 'toolToggle'].includes(info.hl)) reachedBottom.push(info.hl);
    if (same >= 4) { console.log('>> 같은 단계에서 진행 안 됨'); await p.screenshot({ path: dir + 't8_stuck.png' }); break; }
    const gp = await p.evaluate(() => { const g = document.getElementById('gpop'); return g && !g.hidden ? { cls: g.className, pv: !!g.querySelector('[data-pv]'), frv: !!g.querySelector('[data-frv]') } : null; });
    if (gp) {
      if (!seenPop.has(gp.cls)) { seenPop.add(gp.cls); console.log('   [튜토리얼] 선택 창 열림:', gp.cls, gp.pv ? '(계좌 확인)' : gp.frv ? '(부지급 사유)' : ''); }
      if (gp.pv && !global.__wrongDone) {
        global.__wrongDone = true;
        const st = () => p.evaluate(() => ({ stamp: !!document.querySelector('.stamp'), open: !document.getElementById('gpop').hidden, sel: [...document.querySelectorAll('#gpop [data-pv]')].map(x => x.getAttribute('aria-selected')).join(','), toast: (document.getElementById('toast') || {}).hidden === false ? document.getElementById('toast').innerText : '' }));
        console.log('   [튜토리얼] 창 클래스:', gp.cls);
        await p.locator('#gpop [data-pv="1"]').click(); await p.waitForTimeout(250);
        console.log('   틀린 항목(불일치) 1번째 탭:', JSON.stringify(await st()));
        await p.locator('#gpop [data-pv="1"]').click(); await p.waitForTimeout(400);
        const w = await st();
        console.log('   틀린 항목 2번째 탭 → 심사 안 끝나야 함:', JSON.stringify(w), w.stamp ? 'FAIL(끝나 버림)' : 'PASS(보호됨)');
      }
      if (gp.frv && !global.__frDone) {
        global.__frDone = true;
        const keys = await p.evaluate(() => [...document.querySelectorAll('#gpop [data-frv]')].map(x => x.dataset.frv));
        console.log('   [사유 창] 클래스:', gp.cls, '| 항목:', keys.join(','));
        let passed = null; const blocked = [];
        for (const k of keys) {
          await p.locator(`#gpop [data-frv="${k}"]`).click().catch(() => {}); await p.waitForTimeout(200);
          await p.locator(`#gpop [data-frv="${k}"]`).click().catch(() => {}); await p.waitForTimeout(500);
          const done = await p.evaluate(() => ({ stamp: !!document.querySelector('.stamp'), open: !document.getElementById('gpop').hidden }));
          if (done.stamp) { passed = k; break; } else blocked.push(k);
        }
        console.log('   [사유 창] 두 번 눌러도 막힌 항목(오답):', blocked.join(',') || '없음', '| 통과(정답)해서 심사 끝난 항목:', passed);
      }
      const sel = gp.pv ? '#gpop [data-pv="0"]' : gp.frv ? '#gpop [data-frv]' : '#gpop button';
      await p.locator(sel).first().click({ timeout: 1500 }).catch(() => {});
    } else if (info.hasBtn) await p.locator('#coach button:visible', { hasText: /›$/ }).first().click().catch(() => {});
    else if (info.hl === 'ov') {
      const nx = p.locator('#ov button:visible', { hasText: /^›$/ }).first();
      if (await nx.count() && !(await nx.isDisabled().catch(() => true))) await nx.click().catch(() => {});
      else await p.locator('#ov button:visible', { hasText: /✕|닫기/ }).first().click().catch(() => {});
    }
    else if (info.hl) await p.locator('.chl').first().click({ timeout: 1500 }).catch(() => {});
    else await p.waitForTimeout(300);
    await p.waitForTimeout(450);
    const go = await p.evaluate(() => { const g = document.getElementById('go'); return g && !g.disabled ? 1 : 0; });
    // 심사 결정 단계: 지급 버튼이 강조될 때는 위의 .chl 클릭으로 처리됨
  }
  const uniq = [...new Set(reachedBottom)];
  console.log('안내가 강조한 하단 버튼:', uniq.join(', ') || '(없음)');
  await p.screenshot({ path: dir + 't8_end.png' });
  console.log('JS 오류:', errs.join(' | ') || '없음');
  await b.close(); srv.close();
})();
