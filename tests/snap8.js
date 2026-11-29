const http = require('http'), fs = require('fs'), crypto = require('crypto');
const { chromium } = require('playwright');
const FILE = process.env.FILE;
const OUT = process.env.OUT;
fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/private/data/')) return fs.readFile('/home/user/claim-game' + u, (e, d) => { res.writeHead(e ? 404 : 200); res.end(d); });
  fs.readFile(FILE, (e, d) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(d); });
});
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/private/`;
  const b = await chromium.launch();
  const hashes = {};
  const shot = async (p, name) => { const buf = await p.screenshot({ fullPage: true, animations: 'disabled' }); fs.writeFileSync(`${OUT}/${name}.png`, buf); hashes[name] = crypto.createHash('md5').update(buf).digest('hex').slice(0, 10); };
  for (const W of [320, 390]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 780 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.setDefaultTimeout(3000);
    await p.addInitScript(() => { Math.random = () => 0.42; Date.now = () => 1796000000000; });
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(1200);
    await shot(p, `home_${W}`);
    await p.locator('button', { hasText: '튜토리얼 모드' }).first().click(); await p.waitForTimeout(600); await shot(p, `tutlist_${W}`);
    await p.locator('button', { hasText: '처음 화면' }).first().click().catch(() => {}); await p.waitForTimeout(500);
    await p.locator('button', { hasText: '샌드박스 모드' }).first().click(); await p.waitForTimeout(600); await shot(p, `sandbox_${W}`);
    await p.locator('button', { hasText: '처음 화면' }).first().click().catch(() => {}); await p.waitForTimeout(500);
    await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(600); await shot(p, `scnpick_${W}`);
    await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(1500); await shot(p, `hub_${W}`);
    await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(1800); await shot(p, `sched_${W}`);
    await p.locator('#setb').click().catch(() => {});
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(JSON.stringify(hashes));
})();
