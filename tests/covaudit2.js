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
  for (const W of [320, 360, 390]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 1100 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    p.setDefaultTimeout(3000);
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(900);
    await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(400);
    await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(1000);
    await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(1500);
    await p.locator('button:visible, [role=button]:visible', { hasText: '2026-' }).first().click().catch(() => {}); await p.waitForTimeout(1200);
    const rows = await p.evaluate(() => {
      const list = document.querySelector('.slide.list');
      const info = (document.querySelector('.cov .info') || {}).outerHTML || '';
      const seg = (labels) => `<div class="seg" role="group">${labels.map((t, i) => `<button data-i="9" data-v="${i}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>`;
      const sel = (t) => `<button class="sel selb"><span>${t}</span><i aria-hidden="true">▾</i></button>`;
      const card = (name, ctl) => `<div class="cov" style="background:#f3f7fb;border-color:#d9e5ef"><div><div class="nm"><span class="covName">${name}</span>${info}</div></div>${ctl}</div>`;
      const defs = [
        ['일수·부지급', '질병입원일당', sel('부지급 (0일)')],
        ['일수·최대', '질병입원일당', sel('30일 · 900,000원')],
        ['일수·긴이름', '질병입원일당(상급종합병원)', sel('10일 · 300,000원')],
        ['일수·긴이름2', '간호간병통합서비스 입원일당', sel('5일 · 150,000원')],
        ['급수', '자동차사고부상위로금(비운전자)', sel('14급 2만')],
        ['종', '질병 1~5종 수술비', sel('5종 200만')],
        ['토글', '골절진단비(치아파절 제외)', seg(['부지급', '지급'])],
        ['토글·긴', '질병입원일당(상급종합병원)', seg(['부지급', '지급'])],
      ];
      const holder = document.createElement('div'); holder.id = 'audit';
      holder.innerHTML = defs.map(d => card(d[1], d[2])).join('');
      list.appendChild(holder);
      return defs.map((d, i) => {
        const c = holder.children[i], nm = c.querySelector('.nm'), ctl = c.querySelector('.seg,.sel');
        const cr = c.getBoundingClientRect(), nr = nm.getBoundingClientRect(), tr = ctl.getBoundingClientRect();
        const btns = [...c.querySelectorAll('.seg button')].map(x => Math.round(x.getBoundingClientRect().width));
        const lh = parseFloat(getComputedStyle(c.querySelector('.covName')).lineHeight) || 18;
        const nmr = nm.getBoundingClientRect(), cn = c.querySelector('.covName').getBoundingClientRect(), inf = c.querySelector('.info').getBoundingClientRect();
        const lines = Math.round(cn.height / lh);
        const infoOnLastLine = inf.top >= cn.top - 6 && inf.bottom <= cn.bottom + 6 && inf.left >= cn.left;
        const ov = (() => { const n = c.querySelector('.covName'), i = c.querySelector('.info'); if (!n || !i) return null; const rs = [...n.getClientRects()], ir = i.getBoundingClientRect(); return rs.some(r => r.right > ir.left + 1 && r.left < ir.right - 1 && r.bottom > ir.top + 1 && r.top < ir.bottom - 1); })();
        const sp = c.querySelector('.sel>span'); const trunc = sp ? sp.scrollWidth > sp.clientWidth + 1 : false;
        return { t: d[0], trunc, lines, infoOK: infoOnLastLine, overlap: ov, card: Math.round(cr.width) + 'x' + Math.round(cr.height), name: Math.round(nr.width) + 'x' + Math.round(nr.height), ctl: Math.round(tr.width) + 'x' + Math.round(tr.height), btns, overflowR: Math.round(tr.right - cr.right), cols: getComputedStyle(c).gridTemplateColumns };
      });
    });
    console.log('== W', W);
    rows.forEach(r => console.log(JSON.stringify(r)));
    const box = await p.evaluate(() => { const a = document.getElementById('audit').getBoundingClientRect(); return { x: 0, y: Math.max(0, a.top - 6), width: innerWidth, height: Math.min(a.height + 12, 900) }; });
    await p.screenshot({ path: dir + `audit_${W}.png`, clip: box });
    await ctx.close();
  }
  await b.close(); srv.close();
})();
