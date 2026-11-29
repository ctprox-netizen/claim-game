// 계산된 스타일 지문: 주요 화면의 모든 요소 위치/크기/색을 해시해 CSS 정리 전후를 비교한다.
// 사용: node tests/fingerprint.js [--update]   (기준: tests/fingerprint.json)
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(d); } }); });
const PROPS = ['display','position','width','height','color','backgroundColor','fontSize','fontWeight','padding','margin','borderRadius','border','boxShadow','gridTemplateColumns','flexDirection','overflow','opacity'];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/private/`;
  const b = await chromium.launch(); const out = {};
  for (const W of [320, 390, 1000]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 780 }, hasTouch: W < 700, isMobile: W < 700 });
    const p = await ctx.newPage(); p.setDefaultTimeout(4000);
    await p.addInitScript(() => { let s = 12345; Math.random = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; Date.now = () => 1.8e12; });
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(800);
    const snap = tag => p.evaluate(([PROPS]) => { const h = []; document.querySelectorAll('body *').forEach(e => { if (e.closest('script,style')) return; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return; const cs = getComputedStyle(e); h.push((e.id || e.className && String(e.className) || e.tagName) + '|' + Math.round(r.x) + ',' + Math.round(r.y) + ',' + Math.round(r.width) + ',' + Math.round(r.height) + '|' + PROPS.map(k => cs[k]).join('~')); }); return h.join('\n'); }, [PROPS]);
    const put = async tag => { const s = await snap(tag); out[`${W}:${tag}`] = crypto.createHash('md5').update(s).digest('hex'); };
    await put('home');
    try {
      await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(400); await put('scn-pick');
      await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(900); await put('hub');
      await p.locator('button', { hasText: '출근하기' }).first().click(); await p.locator('.qi').first().waitFor(); await p.waitForTimeout(1200); await put('sched');
      await p.locator('.qi').first().click(); await p.waitForTimeout(900); await put('review');
      await p.locator('#toolToggle').click().catch(() => {}); await p.waitForTimeout(500); await put('tools');
    } catch (e) { out[`${W}:err`] = String(e.message).split('\n')[0]; }
    await ctx.close();
  }
  await b.close(); srv.close();
  const F = path.join(__dirname, 'fingerprint.json');
  if (process.argv.includes('--update') || !fs.existsSync(F)) { fs.writeFileSync(F, JSON.stringify(out, null, 1)); console.log('기준 저장', Object.keys(out).length); return; }
  const base0 = JSON.parse(fs.readFileSync(F)); let bad = 0;
  for (const k of new Set([...Object.keys(base0), ...Object.keys(out)])) if (base0[k] !== out[k]) { bad++; console.log('DIFF', k); }
  console.log(bad ? `차이 ${bad}건` : '지문 동일'); process.exit(bad ? 1 : 0);
})();
