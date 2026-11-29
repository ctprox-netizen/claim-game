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
  const report = [];
  for (const W of [320, 390]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    p.setDefaultTimeout(3000);
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    const audit = async (tag) => {
      const r = await p.evaluate(() => {
        const vw = innerWidth, out = { over: [], small: [] };
        out.docW = document.documentElement.scrollWidth;
        document.querySelectorAll('body *').forEach(e => {
          if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return;
          const r = e.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          if (r.right > vw + 1 && !e.closest('canvas,svg,.dsl,.snav,[style*="overflow"]')) {
            const cs = getComputedStyle(e);
            let p = e.parentElement, clipped = false;
            while (p && p !== document.body) { const o = getComputedStyle(p); if (/(hidden|auto|scroll|clip)/.test(o.overflowX)) { clipped = true; break; } p = p.parentElement }
            if (!clipped) out.over.push((e.className && String(e.className).slice(0, 30)) + '<' + e.tagName + '> r=' + Math.round(r.right));
          }
          if ((e.tagName === 'BUTTON' || e.getAttribute('role') === 'button') && r.height < 36 && r.width > 0 && getComputedStyle(e).visibility !== 'hidden') out.small.push((e.innerText || e.getAttribute('aria-label') || e.className || '').trim().slice(0, 14) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
        });
        out.over = [...new Set(out.over)].slice(0, 6); out.small = [...new Set(out.small)].slice(0, 8);
        return out;
      });
      report.push({ W, tag, docW: r.docW, over: r.over, small: r.small });
    };
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(1000);
    await audit('home');
    await p.screenshot({ path: dir + `w${W}_home.png` });
    await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(500);
    await audit('scn-pick');
    await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(1200);
    await audit('hub');
    await p.screenshot({ path: dir + `w${W}_hub.png`, fullPage: true });
    await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(1800);
    await audit('sched');
    await p.locator('button:visible, [role=button]:visible', { hasText: '2026-' }).first().click().catch(() => {}); await p.waitForTimeout(1500);
    await audit('review');
    await p.screenshot({ path: dir + `w${W}_review.png` });
    await p.locator('button:visible', { hasText: '서류보기' }).first().click().catch(() => {}); await p.waitForTimeout(1000);
    await audit('docs');
    await p.screenshot({ path: dir + `w${W}_docs.png` });
    if (errs.length) report.push({ W, errs });
    await ctx.close();
  }
  for (const r of report) console.log(JSON.stringify(r));
  await b.close(); srv.close();
})();
