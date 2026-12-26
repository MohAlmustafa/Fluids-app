/* Upgrade test: make and save a job in each older release, then open the current build on the same device storage.
   Nothing the user entered or saved may be lost or changed. Needs the git history. Run: node source/tests/upgrade.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const CURRENT = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let pass = 0, fail = 0;
const ok = (n, c, extra) => { if (c) pass++; else { fail++; console.log('FAIL', n, extra === undefined ? '' : extra); } };

/* newest commit of each old release */
const releases = [], seen = new Set();
for (const h of git('rev-list', 'HEAD').trim().split('\n')) {
  let html; try { html = git('show', h + ':index.html'); } catch (e) { continue; }
  const v = (html.match(/APP_VERSION = '([^']+)'/) || [])[1];
  if (v && !seen.has(v) && html !== CURRENT) { seen.add(v); releases.push({ v, html }); }
}

/* every value in a must still be in b; b may have new keys */
function lost(a, b, p, out) {
  if (a !== null && typeof a === 'object') {
    if (b === null || typeof b !== 'object') { out.push(p + ' missing'); return out; }
    if (Array.isArray(a) && a.length !== b.length) out.push(p + ' length ' + a.length + ' -> ' + b.length);
    for (const k of Object.keys(a)) lost(a[k], b[k], p + '.' + k, out);
  } else if (a !== b) out.push(p + ': ' + a + ' -> ' + b);
  return out;
}
const readJob = (page) => page.evaluate(() => new Promise((res, rej) => {
  const r = indexedDB.open('dfapp', 1); r.onerror = () => rej(r.error);
  r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('job:field'); q.onsuccess = () => { r.result.close(); res(q.result); }; q.onerror = () => rej(q.error); };
}));
const go = (page, s) => page.click('.rail [data-screen="' + s + '"]');

(async () => {
  let html = CURRENT;
  const server = http.createServer((q, s) => {
    if (q.url === '/') { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); s.end(html); } else { s.writeHead(404); s.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  for (const rel of releases) {
    const t = 'v' + rel.v + ' ';
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    try {
      html = rel.html; await page.goto(url); await page.waitForSelector('.app');
      await page.fill('#jobLabel', 'JOB-0417'); await page.fill('#f_V1', '500');
      await go(page, 'mud'); await page.fill('#f_W1', '12'); await page.fill('#f_W2', '14'); await page.click('[data-act="save"]');
      const hasWell = await page.$('.rail [data-screen="well"]'), hasHyd = await page.$('.rail [data-screen="hyd"]');
      if (hasWell) {
        await go(page, 'well');
        await page.click('[data-wact="addhole"]'); await page.selectOption('[data-wopt="holes.0.type"]', 'casing'); await page.selectOption('[data-wsel="holes.0"]', 'custom');
        for (const [k, v] of [['holes.0.id', '8.681'], ['holes.0.top', '0'], ['holes.0.bottom', '9000']]) await page.fill('[data-w="' + k + '"]', v);
        await page.click('[data-wact="addcomp"]'); await page.selectOption('[data-wsel="string.0"]', 'custom');
        for (const [k, v] of [['string.0.od', '5'], ['string.0.id', '4.276'], ['string.0.len', '9000'], ['spm', '60']]) await page.fill('[data-w="' + k + '"]', v);
        await page.click('[data-wact="save"]');
      }
      if (hasHyd) {
        await go(page, 'hyd');
        for (const [k, v] of [['mw', '12'], ['tvd', '9000'], ['q', '400'], ['r600', '53'], ['r300', '34'], ['r100', '21'], ['r3', '8']]) await page.fill('[data-h="' + k + '"]', v);
        await page.click('[data-hact="save"]');
      }
      await page.waitForTimeout(500);
      const before = await readJob(page), want = 1 + (hasWell ? 1 : 0) + (hasHyd ? 1 : 0);
      ok(t + 'old build saved the job', before && before.calculations.length === want, before && before.calculations.length);

      html = CURRENT; await page.goto(url); await page.waitForSelector('.app');
      ok(t + 'label kept', (await page.inputValue('#jobLabel')) === 'JOB-0417');
      await go(page, 'mud'); const mud = await page.innerText('#results');
      ok(t + 'weight-up result', mud.includes('139.9 lb/bbl') && mud.includes('547.5 bbl'), mud.slice(0, 200));
      if (hasWell) { await go(page, 'well'); ok(t + 'well kept', (await page.inputValue('[data-w="string.0.len"]')) === '9000' && (await page.inputValue('[data-w="holes.0.id"]')) === '8.681'); }
      if (hasHyd) { await go(page, 'hyd'); ok(t + 'hydraulics kept', (await page.inputValue('[data-h="mw"]')) === '12' && (await page.inputValue('[data-h="q"]')) === '400' && (await page.innerText('#hydResults')).includes('Equivalent circulating density')); }
      for (const s of await page.$$eval('.rail [data-screen]', (e) => e.map((x) => x.dataset.screen))) { await go(page, s); ok(t + s + ' opens', (await page.innerText('.main .body')).length > 50); }
      await go(page, 'job'); await page.fill('#f_pit', '700'); await page.waitForTimeout(500);
      const after = await readJob(page), strip = (j) => { const c = JSON.parse(JSON.stringify(j)); delete c.modified; delete c.appVersion; delete c.register.pit; return c; };
      const d = lost(strip(before), strip(after), 'job', []);
      ok(t + 'nothing lost or changed', d.length === 0, d.slice(0, 8));
      ok(t + 'no script errors', errors.length === 0, errors.slice(0, 3));
    } catch (e) { ok(t + 'run', false, e.message.slice(0, 400)); }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log('releases tested', releases.map((r) => r.v).join(', ')); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
