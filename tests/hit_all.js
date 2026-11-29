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
  const MODE = process.env.MODE || 'synthetic';
  let summary = [];
  for (const W of [320, 360, 390]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 1100 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(3500);
    await p.goto(base, { waitUntil: 'load' }); await p.waitForTimeout(800);
    await p.locator('button', { hasText: '시나리오 모드' }).first().click(); await p.waitForTimeout(400);
    await p.locator('button', { hasText: '시작하기' }).first().click(); await p.waitForTimeout(900);
    await p.locator('button', { hasText: '출근하기' }).first().click(); await p.waitForTimeout(1400);
    await p.locator('button:visible, [role=button]:visible', { hasText: '2026-' }).first().click(); await p.waitForTimeout(1200);
    await p.evaluate(() => {
      const list = document.querySelector('.slide.list');
      const info = (document.querySelector('.cov .info') || {}).outerHTML || '';
      const calc = info.replace('class="info"', 'class="info calcb"');
      const seg = n => `<div class="seg" role="group">${(n === 3 ? ['부지급', '비응급 2만', '응급 10만'] : ['부지급', '지급']).map((t, i) => `<button data-i="9" data-v="${i}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>`;
      const sel = t => `<button class="sel selb"><span>${t}</span><i aria-hidden="true">▾</i></button>`;
      const card = (cov, name, ctl) => `<div class="cov" data-cov="${cov}" style="background:#f3f7fb;border-color:#d9e5ef"><div><div class="nm"><span class="covName">${name}</span><span class="tg">가입</span>${info}</div></div>${ctl}</div>`;
      const sil = `<div class="cov wide" style="background:#f5f7f1"><div><div class="nm"><span class="covName">실손의료비</span><span class="tg">가입</span>${info}${calc}</div><div class="am">영수증 기준 지급액 입력</div></div><div class="silin"><button class="silv calcb">1,234,567</button><span>원</span></div></div>`;
      const h = document.createElement('div'); h.id = 'audit';
      h.innerHTML = card('infect', '11대 특정감염병진단비', seg(2)) + card('stone', '요로결석진단비', seg(2)) + card('er', '응급실내원비', seg(3)) + card('dHosp', '질병입원일당', sel('30일 · 900,000원')) + card('dHospS', '질병입원일당(상급종합병원)', sel('부지급 (0일)')) + card('carNon', '자동차사고부상위로금(비운전자)', sel('14급 2만')) + card('dGrade', '질병 1~5종 수술비', sel('5종 200만')) + sil + card('infect', '11대 특정감염병진단비', sel('부지급 (0일)'));
      list.insertBefore(h, list.firstChild);
    });
    const r = await p.evaluate(HIT);
    // 목록을 맨 아래까지 스크롤한 상태에서 한 번 더 (손잡이와 마지막 카드가 맞닿는 위치)
    await p.evaluate(() => { const s = document.getElementById('slides'); s.scrollTop = s.scrollHeight; });
    await p.waitForTimeout(300);
    const r2 = await p.evaluate(HIT);
    r.checked += r2.checked; r.bad.push(...r2.bad);
    summary.push(`${W}px: 눌러 본 지점 ${r.checked}개, 가로채인 컨트롤 ${r.bad.length}개`);
    r.bad.slice(0, 8).forEach(x => summary.push('   ✗ ' + JSON.stringify(x)));
    await ctx.close();
  }
  console.log(summary.join('\n'));
  await b.close(); srv.close();
})();
