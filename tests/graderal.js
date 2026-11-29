const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = require('path').resolve(__dirname, '..');
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'Content-Type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); res.end(d); } }); });
(async () => {
  const dir = require('path').join(__dirname, 'out') + '/';
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/private/`;
  const W = +(process.env.W || 390);
  const b = await chromium.launch();
  let done = false, tries = 0;
  const seenKinds = new Set();
  for (let ses = 0; ses < +(process.env.S || 10) && !done; ses++) {
    const ctx = await b.newContext({ viewport: { width: W, height: 780 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(3500);
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(600);
      await p.locator('button', { hasText: '샌드박스 모드' }).first().click(); await p.waitForTimeout(400);
      await p.locator('button', { hasText: '매우 어려움' }).first().click().catch(() => {});
      await p.locator('button', { hasText: '폭주' }).first().click().catch(() => {});
      await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(2500);
      const n = await p.locator('.qi').count();
      for (let i = 0; i < Math.min(n, 8) && !done; i++) {
        tries++;
        await p.locator('.qi').nth(i).click().catch(() => {}); await p.waitForTimeout(700);
        (await p.evaluate(() => [...document.querySelectorAll('.slide.list .cov')].map(c => c.dataset.cov))).forEach(k => seenKinds.add(k));
        if (!(await p.locator('[data-gp]').count())) { await p.locator('#back').click().catch(() => {}); await p.waitForTimeout(300); continue; }
        done = true;
        const snap = () => p.evaluate(() => { const c = document.querySelector('.cov:has([data-gp])'), d = c.querySelector('[data-gp]'), nm = c.querySelector('.covName'); const r = e => e.getBoundingClientRect(); return { 담보: nm.innerText.trim(), 버튼글자: d.innerText.replace(/\s+/g, ' ').trim(), aria: d.getAttribute('aria-label'), 버튼폭: Math.round(r(d).width), 이름칸폭: Math.round(r(nm).width), 카드높이: Math.round(r(c).height), 합계: (document.getElementById('sumV') || {}).innerText }; });
        console.log('선택 전  ', JSON.stringify(await snap()));
        await p.locator('.cov:has([data-gp])').first().screenshot({ path: dir + `grade_before_${W}.png` });
        await p.locator('[data-gp]').first().click(); await p.waitForTimeout(600);
        const items = await p.evaluate(() => [...document.querySelectorAll('#gpop .gpl button')].map(b => b.innerText.replace(/\s+/g, ' ').trim() + '|' + b.getAttribute('aria-label')));
        console.log('선택 창 항목', items.length + '개:', items.slice(0, 6).join(' / '), '…');
        await p.screenshot({ path: dir + `grade_popup_${W}.png` });
        const pick = p.locator('#gpop .gpl button').nth(3); const pickText = await pick.innerText();
        await pick.click(); await p.waitForTimeout(600);
        console.log('선택(4번째 항목):', JSON.stringify(pickText.trim()));
        console.log('선택 후  ', JSON.stringify(await snap()));
        await p.locator('.cov:has([data-gp])').first().screenshot({ path: dir + `grade_after_${W}.png` });
        console.log('JS 오류:', errs.join('|') || '없음');
      }
    } catch (e) { console.log('세션 오류', String(e.message).split('\n')[0]); }
    await ctx.close();
  }
  if (!done) console.log(`등급 드롭다운 건 못 찾음 (열어 본 청구건 ${tries}개, 본 담보 종류: ${[...seenKinds].join(',')})`);
  await b.close(); srv.close();
})();
