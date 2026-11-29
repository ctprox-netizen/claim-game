const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = require('path').resolve(__dirname, '..');
const FILE = process.env.FILE;
const srv = http.createServer((req, res) => { let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (FILE && f.endsWith('/private/index.html')) f = FILE; fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'Content-Type': f.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' }); res.end(d); } }); });

// 페이지 안에서 실행: 화면의 모든 .cov 카드에서 컨트롤을 눌러 보고 가로채는 요소를 찾는다
const HIT = () => {
  const bad = []; let checked = 0;
  document.querySelectorAll('.slide.list .cov').forEach(c => {
    const label = (c.querySelector('.covName') || {}).innerText || c.dataset.cov || '?';
    c.querySelectorAll('.seg button, .sel, .silv, .nm .info').forEach(ctl => {
      const r = ctl.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
      const pts = [[.5, .5], [.15, .2], [.85, .2], [.15, .8], [.85, .8]];
      for (const [fx, fy] of pts) {
        const x = r.left + r.width * fx, y = r.top + r.height * fy;
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
        const sv = document.getElementById('slides'); if (sv) { const sr = sv.getBoundingClientRect(); if (y < sr.top + 1 || y > sr.bottom - 1) continue; }   // 스크롤 영역 밖(잘려서 안 보이는 부분)은 제외
        const t = document.elementFromPoint(x, y); checked++;
        if (!t || !(ctl === t || ctl.contains(t))) { bad.push({ card: label.trim().slice(0, 14), cov: c.dataset.cov || (c.classList.contains('wide') ? 'wide' : ''), control: ctl.className.toString().slice(0, 18) || ctl.tagName, stolenBy: t ? (t.tagName + '.' + String(t.className).slice(0, 16) + (t.closest('.info') ? '[돋보기]' : '')) : 'none', at: Math.round(fx * 100) + ',' + Math.round(fy * 100) }); break; }
      }
    });
  });
  return { checked, bad };
};

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/private/`;
  const b = await chromium.launch();
  const MODE = 'real';
  const HITSRC = HIT.toString();
  const summary = []; let totalChecked = 0, totalBad = [], claims = 0, kinds = new Set(), sawInfect = false;
  const W = +(process.env.W || 390);
  for (let ses = 0; ses < +(process.env.S || 6); ses++) {
    const ctx = await b.newContext({ viewport: { width: W, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(3500);
    try {
      await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(700);
      await p.locator('button', { hasText: '샌드박스 모드' }).first().click(); await p.waitForTimeout(400);
      await p.locator('button', { hasText: '실손 포함' }).first().click().catch(() => {});
      await p.locator('button', { hasText: '폭주' }).first().click().catch(() => {});
      await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(2500);
      const n = await p.locator('.qi').count();
      for (let i = 0; i < Math.min(n, 4); i++) {
        await p.locator('.qi').nth(i).click().catch(() => {}); await p.waitForTimeout(800);
        const r = await p.evaluate(HIT); claims++;
        const cv = await p.evaluate(() => [...document.querySelectorAll('.slide.list .cov')].map(c => (c.dataset.cov || 'wide')));
        cv.forEach(k => kinds.add(k)); if (cv.includes('infect')) sawInfect = true;
        totalChecked += r.checked; totalBad.push(...r.bad);
        await p.evaluate(() => { const s = document.getElementById('slides'); if (s) s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(200);
        const r2 = await p.evaluate(HIT); totalChecked += r2.checked; totalBad.push(...r2.bad);
        await p.locator('#back').click().catch(() => {}); await p.waitForTimeout(350);
      }
    } catch (e) { summary.push('세션 오류 ' + String(e.message).split('\n')[0]); }
    await ctx.close();
    if (sawInfect && kinds.size >= 10) break;
  }
  summary.push(`${W}px 실제 청구건 ${claims}개, 담보 종류 ${kinds.size}종(${[...kinds].join(',')}), 눌러 본 지점 ${totalChecked}개, 가로채인 컨트롤 ${totalBad.length}개, 11대 감염병 담보 포함: ${sawInfect}`);
  totalBad.slice(0, 6).forEach(x => summary.push('   ✗ ' + JSON.stringify(x)));
  console.log(summary.join('\n'));
  await b.close(); srv.close();
})();
