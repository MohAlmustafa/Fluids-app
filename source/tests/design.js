/* Version 0.10.0 design: main result card, icons, light and dark. The numbers on the card must be the same as in the list below it. */
const { chromium } = require('playwright'), path = require('path');
const URL_ = 'file://' + path.resolve(__dirname, '../../index.html');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL', n, x === undefined ? '' : String(x).slice(0, 500)); } };
const SCREENS = ['job', 'sample', 'well', 'hyd', 'solids', 'results', 'tools', 'mud', 'hole', 'loss', 'kill', 'ref', 'learn'];
/* smallest contrast of any text against the nearest filled background */
const { CONTRAST } = require('./helper.js');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(URL_); await p.waitForSelector('.app');
  const go = (s) => p.evaluate((x) => { window.DFA.S.screen = x; window.DFA.render(); window.scrollTo(0, 0); }, s);
  await go('sample'); for (const [k, v] of [['MW', 12], ['r600', 53], ['r300', 34], ['r100', 21], ['r3', 8]]) await p.fill('#f_s\\.' + k, String(v)); await p.click('[data-act="savesample"]');
  await p.evaluate(() => { const A = window.DFA; A.S.job.well = { tvd: '9000', holes: [{ type: 'casing', sel: 'custom', id: '8.681', top: '0', bottom: '9000' }], string: [{ kind: 'dp', sel: 'custom', od: '5', id: '4.276', len: '9000', tj: {} }], pump: { mode: 'direct', output: '0.1', liner: '', stroke: '', eff: '95' }, spm: '95.238095', surface: { mode: 'direct', volume: '', pits: [] }, tjOn: false }; A.setValue('V1', 500, 'bbl'); A.setValue('W1', 12, 'ppg'); A.setValue('W2', 14, 'ppg'); });

  await go('hyd'); let h = await p.innerText('.hero'); ok('ECD card', ['12.428 ppg', '5,616 psi', '200.28 psi', '5,816.3 psi', 'Quick estimate', 'ECD at 9,000 ft TVD'].every((x) => h.includes(x)), h);
  ok('card comes first on a phone', await p.evaluate(() => { const t = document.querySelector('.hero').getBoundingClientRect(); return t.bottom < 400 && [...document.querySelectorAll('.card')].every((e) => e.getBoundingClientRect().top >= t.bottom); }));
  await p.click('[data-hact="save"]'); await go('mud'); h = await p.innerText('.hero'); ok('weight-up card', ['139.9 lb/bbl', '31.72 MT', '22', '547.5 bbl'].every((x) => h.includes(x)), h);
  /* every calculation, both unit systems: the card repeats the list, it never has its own numbers */
  const diff = await p.evaluate(() => { const A = window.DFA, S = A.S, out = []; [false, true].forEach((m) => { A.U.setSystem(m ? 'hybrid' : 'us'); if (m) A.U.setAll(true); ['weightUp', 'dump', 'dilution', 'mix', 'brine', 'slug', 'owr', 'contam', 'pilot'].forEach((t) => { if (t === 'dilution') { A.setValue('W1', 14, 'ppg'); A.setValue('W2', 13, 'ppg'); } else { A.setValue('W1', 12, 'ppg'); A.setValue('W2', 14, 'ppg'); } S.screen = 'mud'; S.tab = t; A.render(); const e = document.querySelector('.hero'); if (!e) return; const list = [...document.querySelectorAll('#results .card .res b')].map((x) => x.textContent); e.querySelectorAll('.hero-k b').forEach((x) => { if (!list.some((l) => l === x.textContent || l.startsWith(x.textContent + ' ('))) out.push(t + ': ' + x.textContent); });
      const n = document.querySelectorAll('#results .card:not(.x) .warn').length, w = e.querySelector('.hero-w'); if ((w ? parseInt(w.textContent.replace('!', ''), 10) : 0) !== n) out.push(t + ' warnings ' + n); }); }); A.U.setSystem('us'); A.setValue('W1', 12, 'ppg'); A.setValue('W2', 14, 'ppg'); S.tab = 'weightUp'; A.render(); return out; });
  ok('card and list agree', !diff.length, diff.join(' | '));
  /* a warning far below is announced on the card and one tap away */
  await go('mud'); ok('warning is announced', (await p.innerText('.hero-w')).includes('warning')); await p.click('.hero-w'); ok('tap goes to the warning', await p.evaluate(() => { const r = document.querySelector('#results .card .warn').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }));
  /* typing: the box must not jump when the card appears */
  await go('mud'); await p.fill('#f_W2', ''); await p.evaluate(() => document.querySelector('#f_W2').scrollIntoView({ block: 'center' })); const y0 = await p.evaluate(() => document.querySelector('#f_W2').getBoundingClientRect().top); ok('no card without a result', (await p.$('.hero')) === null); await p.locator('#f_W2').pressSequentially('14'); const y1 = await p.evaluate(() => document.querySelector('#f_W2').getBoundingClientRect().top); ok('box stays in place while typing', (await p.$('.hero')) !== null && Math.abs(y1 - y0) < 2, y0 + ' ' + y1);

  /* light and dark: button, memory, readable text everywhere */
  const saved = await p.evaluate(() => JSON.stringify([window.DFA.S.job.calculations, window.DFA.S.job.samples, window.DFA.S.job.well]));
  for (const th of ['dark', 'light']) { if ((await p.evaluate(() => document.documentElement.dataset.theme)) !== th) await p.click('.hb'); ok(th + ' set with one tap', (await p.evaluate(() => document.documentElement.dataset.theme)) === th);
    for (const s of SCREENS) { await go(s); await p.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); }); const c = await p.evaluate(CONTRAST); ok('readable ' + th + ' ' + s, !c.length, c.join(' | ')); ok('fits ' + th + ' ' + s, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); } }
  await p.click('.hb'); await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('.app'); ok('dark is remembered', (await p.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  ok('colours change no saved data', (await p.evaluate(() => JSON.stringify([window.DFA.S.job.calculations, window.DFA.S.job.samples, window.DFA.S.job.well]))) === saved);
  await go('job'); await p.emulateMedia({ colorScheme: 'light' }); await p.click('[data-act="theme"][data-th="auto"]'); ok('auto follows the phone', (await p.evaluate(() => document.documentElement.dataset.theme)) === 'light'); await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(100); ok('auto follows a change', (await p.evaluate(() => document.documentElement.dataset.theme)) === 'dark' && (await p.getAttribute('.hb', 'data-th')) === 'light');
  ok('every tab and menu line has an icon', await p.evaluate(() => [...document.querySelectorAll('.tab,.nav-i')].every((e) => e.querySelector('svg path').getAttribute('d').length > 10)));
  await p.setViewportSize({ width: 1280, height: 800 }); await go('hyd'); ok('laptop: card on top of the results column', await p.evaluate(() => { const t = document.querySelector('.hero').getBoundingClientRect(), c = document.querySelector('#hydResults').getBoundingClientRect(); return Math.abs(t.top - c.top) < 2 && t.left > 640; }));
  ok('no page errors', !errs.length, errs.join('; ')); await b.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('CRASH', e.message); process.exit(2); });
