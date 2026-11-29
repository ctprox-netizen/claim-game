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
  let done = false;
  for (let ses = 0; ses < 8 && !done; ses++) {
    const ctx = await b.newContext({ viewport: { width: W, height: 780 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(3500);
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(700);
      await p.locator('button', { hasText: '샌드박스 모드' }).first().click(); await p.waitForTimeout(400);
      await p.locator('button', { hasText: '폭주' }).first().click().catch(() => {});
      await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(2500);
      const n = await p.locator('.qi').count();
      for (let i = 0; i < Math.min(n, 5) && !done; i++) {
        await p.locator('.qi').nth(i).click().catch(() => {}); await p.waitForTimeout(800);
        if (!(await p.locator('.dayb').count())) { await p.locator('#back').click().catch(() => {}); await p.waitForTimeout(300); continue; }
        done = true;
        const card = p.locator('.cov:has(.dayb)').first();
        const snap = async (tag) => p.evaluate(() => { const c = document.querySelector('.cov:has(.dayb)'), d = c.querySelector('.dayb'), nm = c.querySelector('.covName'); const r = e => e.getBoundingClientRect(); return { 이름: nm.innerText.trim(), 버튼글자: d.innerText.trim(), 버튼폭: Math.round(r(d).width), 이름칸폭: Math.round(r(nm).width), 카드높이: Math.round(r(c).height), 합계: (document.getElementById('sumV') || {}).innerText }; });
        console.log('선택 전  ', JSON.stringify(await snap()));
        await p.screenshot({ path: dir + `day_before_${W}.png`, clip: await p.evaluate(() => { const q = document.querySelector('.cov:has(.dayb)').getBoundingClientRect(); return { x: Math.max(0, q.left - 6), y: q.top - 6, width: Math.min(innerWidth, q.width + 12), height: q.height + 12 }; }) });
        await p.locator('.dayb').first().click(); await p.waitForTimeout(700);
        const pop = await p.evaluate(() => { const g = document.getElementById('gpop'); const vis = g && !g.hidden; return { 열림: vis, 글자: vis ? g.innerText.replace(/\s+/g, ' ').slice(0, 80) : '' }; });
        console.log('선택 창  ', JSON.stringify(pop));
        const item = p.locator('#gpop >> text=/^3일$/').first();
        console.log('3일 항목 존재:', await item.count());
        await item.click({ force: true }).catch(e => console.log('항목 클릭 실패', String(e.message).split('\n')[0]));
        await p.waitForTimeout(500);
        await p.screenshot({ path: dir + `day_popup_${W}.png` });
        await p.keyboard.press('Escape'); await p.waitForTimeout(300);
        await p.mouse.click(195, 700); await p.waitForTimeout(500);   // 바깥 탭으로 닫기
        console.log('선택 후  ', JSON.stringify(await snap()));
        console.log('JS 오류:', errs.join('|') || '없음');
      }
    } catch (e) { console.log('세션 오류', String(e.message).split('\n')[0]); }
    await ctx.close();
  }
  if (!done) console.log('일당 담보 건 못 찾음');
  await b.close(); srv.close();
})();
