/* Upgrade test: make and save a job in each older release, then open the current build on the same device storage.
   Nothing the user entered or saved may be lost or changed. Needs the git history. Run: node source/tests/upgrade.js */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const CURRENT = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let pass = 0, fail = 0, judged = 0;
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
  const server = http.createServer((q, s) => {
    const old = releases.find((x) => q.url === '/old/' + x.v), html = q.url === '/' ? CURRENT : old && old.html;
    if (html) { s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); s.end(html); } else { s.writeHead(404); s.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const queue = releases.slice(), worker = async () => { for (let rel; (rel = queue.shift());) {
    const t = 'v' + rel.v + ' ';
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.goto(url + 'old/' + rel.v); await page.waitForSelector('.app');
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
      /* a saved sample with another mud weight: values typed on the ECD screen must still win after the upgrade */
      const hasSample = await page.$('.rail [data-screen="sample"]');
      if (hasSample) { await go(page, 'sample'); await page.fill('#f_s\\.MW', '16'); await page.click('[data-act="savesample"]'); }
      if (hasHyd) {
        await go(page, 'hyd');
        if (!(await page.$('[data-h="tvd"]'))) { await go(page, 'well'); await page.fill('[data-w="tvd"]', '9000'); await go(page, 'hyd'); } /* since 0.9.0 */
        for (const b of ['typetest', 'typeq']) if (await page.$('[data-hact="' + b + '"]')) await page.click('[data-hact="' + b + '"]');
        for (const [k, v] of [['mw', '12'], ['tvd', '9000'], ['q', '400'], ['r600', '53'], ['r300', '34'], ['r100', '21'], ['r3', '8']]) if (k !== 'tvd' || await page.$('[data-h="tvd"]')) await page.fill('[data-h="' + k + '"]', v);
        await page.click('[data-hact="save"]');
      }
      await page.waitForTimeout(500);
      /* the old release's own verdict on each saved result (null where it did not mark results) */
      const was = await page.evaluate(() => { const A = window.DFA; return A.S.job.calculations.map((c) => (A.isStale ? !!A.isStale(c) : null)); }); if (was[0] !== null) judged++;
      const before = await readJob(page), want = 1 + (hasWell ? 1 : 0) + (hasHyd ? 1 : 0);
      ok(t + 'old build saved the job', before && before.calculations.length === want, before && before.calculations.length);

      await page.goto(url); await page.waitForSelector('.app');
      ok(t + 'label kept', (await page.inputValue('#jobLabel')) === 'JOB-0417');
      await go(page, 'mud'); const mud = await page.innerText('#results');
      ok(t + 'weight-up result', mud.includes('139.9 lb/bbl') && mud.includes('547.5 bbl'), mud.slice(0, 200));
      if (hasWell) { await go(page, 'well'); ok(t + 'well kept', (await page.inputValue('[data-w="string.0.len"]')) === '9000' && (await page.inputValue('[data-w="holes.0.id"]')) === '8.681'); }
      if (hasHyd) { await go(page, 'hyd'); ok(t + 'hydraulics kept', (await page.inputValue('[data-h="mw"]')) === '12' && (await page.inputValue('[data-h="q"]')) === '400' && (await page.innerText('#hydResults')).includes('ECD at 9,000 ft TVD')); }
      if (hasSample) { await go(page, 'sample'); ok(t + 'sample is now Mud Test 1', (await page.innerText('.body')).includes('Mud Test 1')); }
      { const now = await page.evaluate(() => window.DFA.S.job.calculations.map((c) => ({ type: c.type, stale: !!window.DFA.isStale(c), oldEcd: !!window.DFA.oldEcd(c) }))); const bad = now.filter((c, i) => was[i] !== null && c.stale !== was[i] && !c.oldEcd && !(c.type === 'hydraulics.powerLaw' && /^0\.[34]\./.test(rel.v)) /* marked STALE since 0.5.0, not new */); ok(t + 'saved results keep their mark', now.length === was.length && !bad.length, bad.map((c) => c.type)); }
      for (const s of await page.$$eval('.rail [data-screen]', (e) => e.map((x) => x.dataset.screen))) { await go(page, s); ok(t + s + ' opens', (await page.innerText('.main .body')).length > 50); }
      await go(page, 'job'); await page.fill('#f_pit', '700'); await page.waitForTimeout(500);
      const after = await readJob(page), strip = (j) => { const c = JSON.parse(JSON.stringify(j)); delete c.modified; delete c.appVersion; delete c.register.pit; return c; };
      /* since 0.10.2 the Mud Test form is emptied when it only repeats a saved test: allowed only for a box whose value is safe in a saved test */
      const same = strip(before); Object.keys(same.register).filter((k) => k.startsWith('s.')).forEach((k) => { const o = same.register[k], n = after.register[k], f = k.slice(2); if (o.v !== null && n && n.v === null && n.text === '' && after.samples.some((x) => x.fields[f] && x.fields[f].v === o.v)) { o.v = null; o.text = ''; } });
      const d = lost(same, strip(after), 'job', []);
      ok(t + 'nothing lost or changed', d.length === 0, d.slice(0, 8));
      ok(t + 'no script errors', errors.length === 0, errors.slice(0, 3));
    } catch (e) { ok(t + 'run', false, e.message.slice(0, 400)); }
    await ctx.close();
  } };
  await Promise.all([worker(), worker(), worker()]); /* each release has its own browser storage */
  await browser.close(); server.close();
  ok('marks compared in most releases', judged >= releases.length - 3, judged);
  console.log('marks compared in', judged, 'releases'); console.log('releases tested', releases.map((r) => r.v).join(', ')); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
