/* Unit tests for v0.6.0: every number on every screen, US against all-metric. Run: node tests/units.js */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { pathToFileURL } = require('url');
const D = require('../src/core.js');
const URL_ = process.env.APP_URL || pathToFileURL(path.resolve(__dirname, '../../index.html')).href;
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL', n, x === undefined ? '' : x); } };
for (const q of Object.keys(D.UNITS)) for (const u of Object.keys(D.UNITS[q].u)) for (const v of [0.01, 1, 123.456, 12031]) ok('round trip ' + q + ' ' + u, Math.abs(D.fromCanon(q, D.toCanon(q, v, u), u) - v) <= 1e-9 * Math.max(1, v));
/* independent factors (NIST SP 811), not taken from the app */
const near = (n, a, b, t) => ok(n, Math.abs(a - b) <= (t || 1e-5) * Math.abs(b), a + ' vs ' + b);
near('psi kPa', D.fromCanon('pressure', 1000, 'kPa'), 6894.757); near('psi bar', D.fromCanon('pressure', 1000, 'bar'), 68.94757); near('psi/ft', D.fromCanon('gradient', 1, 'kPa/m'), 22.62059); near('gpm', D.fromCanon('flow', 100, 'L/min'), 378.5412);
near('bbl/min', D.fromCanon('flow', 420, 'bbl/min'), 10); near('bbl/ft', D.fromCanon('lincap', 1, 'L/m'), 521.6119); near('bbl/stk', D.fromCanon('pumpout', 0.1194, 'L/stk'), 18.98308); near('in2', D.fromCanon('area', 1, 'mm²'), 645.16);
near('hp', D.fromCanon('power', 1, 'kW'), 0.7456999); near('lbf', D.fromCanon('force', 1, 'N'), 4.448222); near('hsi', D.fromCanon('hsi', 1, 'W/mm²'), 1.155837); near('yp', D.fromCanon('yp', 1, 'Pa'), 0.4788026); near('conc', D.fromCanon('conc', 1, 'kg/m3'), 2.853010); near('degC', D.fromCanon('temp', 212, '°C'), 100);
const SEED = () => {
  const A = window.DFA, S = A.S;
  const set = { V1: 500, W1: 12, W2: 14, pit: 520, 'mix.V1': 300, 'mix.W1': 12, 'mix.V2': 200, 'mix.W2': 10, 'mix.Wt': 11, 'brine.d': 9.6, 'brine.V': 400, 'brine.T': 100, 'slug.Ws': 14, 'slug.vol': 25, 'slug.Ldry': 200, 'slug.pipeId': 3.826, 'owr.oil': 60, 'owr.water': 25, 'pilot.amt': 5, 'sol.MW': 16, 'sol.Cl': 50000, 'sol.oil': 5, 'sol.water': 63, 'sol.solids': 32, 'sol.MBT': 25, 'sol.cecDS': 19.5, 's.temp': 120, 's.MW': 12.8, 's.r600': 53, 's.r300': 34, 's.r6': 10, 's.r3': 8, 's.Pm': 2, 's.Pf': 1, 's.water': 80, 's.oil': 0, 's.solids': 20, 's.g10s': 8, 's.g10m': 14, 's.depth': 12031, 'con.water': 80, 'con.Pm': 3, 'con.Pf': 0.6, 'con.pH': 10.7, 'con.Ca': 600, 'con.CO3': 3000, 'con.HCO3': 200, 'con.Mg': 300, 'con.S': 50 };
  Object.keys(set).forEach((k) => A.setValue(k, set[k], A.FIELDS[k].u));
  S.job.well = { tvd: '12031', holes: [{ type: 'casing', sel: 'custom', id: '8.835', top: '0', bottom: '10786', washout: '', caliper: '' }, { type: 'open', sel: 'custom', id: '8.625', top: '10786', bottom: '12031', washout: '', caliper: '' }],
    string: [{ kind: 'dp', sel: 'custom', od: '4.5', id: '3.826', len: '11641', tj: {} }, { kind: 'dc', sel: 'custom', od: '7', id: '2.5', len: '390', tj: {} }], pump: { mode: 'calc', output: '0.1194', liner: '6', stroke: '12', eff: '95' }, spm: '70',
    surface: { mode: 'pits', volume: '', pits: [{ L: '30', W: '10', H: '10', level: '96' }] }, tjOn: false, ops: { pipe: 's:0', od: '', id: '', len: '1000', kind: 'pullWet', from: '11000', to: '11500', excess: '10' } };
  S.job.hyd = { mw: '12.8', q: '335', r600: '53', r300: '34', r100: '21.33', r3: '8', surfaceCase: '3', nozzles: '11, 11, 11', bitDia: '', cd: '0.95', spp: '3000', targetDp: '1500', srcNote: '', nozCount: '3', nozGoal: 'target', shoeMD: '10786', shoeTVD: '10786', shoeFG: '14.5', ssStand: '90', ssSec: '45', ssEnd: 'closed', ssPP: '12.5', ssFG: '14.8' };
  S.job.hc = { rop: '60', dc: '0.25', th: '0.125', sg: '2.6', r6: '10', angle: '60', kop: '3000', rpm: '100' };
  S.job.loss = { returns: 'some', mud: 'wbm', cause: 'pores', vol: '20', min: '30', level: '600', reserve: '300', method: 'level', tvd: '9000', pp: '9', top: '11000', bottom: '11100', place: '10900', pill: '100', conc: '20', gran: '3', sack: '50', perm: '900', gunk: '70', fg: '14.8' };
  S.job.kill = { sidpp: '300', sicp: '450', scr: '500', spm: '30', gain: '10', mw: '12.8', tvd: '12031', stvd: '10786', fg: '16', surf: '400', sg: '4.2' };
  S.job.stuck = { before: 'up', move: 'no', rotate: 'restricted', circ: 'no', load1: '160000', load2: '200000', s1: '30', s2: '31', limit: '300000', tvd: '11000', pp: '11.5', len: '40', cake: '0.125', mud: 'wbm', margin: '50000', top: '11600', wash: '10', reserve: '25', pw: '10', dose: '1', each: '1', every: '30' };
};
const VIEWS = [['well'], ['hyd'], ['hole'], ['loss'], ['kill'], ['ref'], ['sample'], ['solids'], ['mud', { tab: 'weightUp' }], ['mud', { tab: 'weightUp', agent: 'salt:CaCl2' }], ['mud', { tab: 'dump' }], ['mud', { tab: 'dilution' }], ['mud', { tab: 'mix' }], ['mud', { tab: 'mix', mixMode: 'target' }], ['mud', { tab: 'brine' }], ['mud', { tab: 'brine', brineSalt: 'CaBr2' }], ['mud', { tab: 'brine', brineSalt: 'KCOOH' }], ['mud', { tab: 'weightUp', agent: 'salt:NaBr' }], ['mud', { tab: 'slug' }], ['mud', { tab: 'slug', slugMode: 'dryPipe' }], ['mud', { tab: 'owr' }], ['mud', { tab: 'contam' }], ['mud', { tab: 'contam', conType: 'gypsum' }], ['mud', { tab: 'contam', conType: 'carbonate' }], ['mud', { tab: 'contam', conType: 'magnesium' }], ['mud', { tab: 'contam', conType: 'h2s' }], ['mud', { tab: 'pilot' }], ['mud', { tab: 'pilot', pilotMode: 'liquid' }]];
const GRAB = (v) => {
  const A = window.DFA, S = A.S; Object.assign(S, { agent: 'barite', brineSalt: 'NaCl', conType: 'cement', mixMode: 'final', slugMode: 'volume', pilotMode: 'dry', showWorking: false, notice: null }, v[1] || {}); S.screen = v[0]; if (v[1] && v[1].tab === 'dilution') { A.setValue('W1', 14, 'ppg'); A.setValue('W2', 13, 'ppg'); } else if (v[1]) { A.setValue('W1', v[1].agent ? 9 : 12, 'ppg'); A.setValue('W2', v[1].agent ? 10 : 14, 'ppg'); }
  A.render(); const out = []; const w = document.createTreeWalker(document.querySelector('.body'), NodeFilter.SHOW_ELEMENT);
  while (w.nextNode()) { const e = w.currentNode; if (e.closest('.wk,select')) { if (e.tagName === 'SELECT' && e.dataset.unit) out.push('UNIT ' + e.value); else if (e.tagName === 'SELECT' && !e.dataset.uq) out.push('SEL ' + [...e.selectedOptions].map((o) => o.textContent)); continue; }
    if (e.tagName === 'INPUT') { out.push('IN ' + e.value + ' | ' + e.placeholder); continue; } const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ').trim(); if (t) out.push(t); }
  return out;
};
const PAIR = { m: ['ft', 0.3048], mm: ['in.', 25.4], 'm³': ['bbl', 0.158987295], 'kg/m³': [null], kPa: ['psi', 6.894757], 'kPa/m': ['psi/ft', 22.62059], 'L/min': ['gpm', 3.785412], 'm/min': ['ft/min', 0.3048], 'm/s': ['ft/s', 0.3048], 'm/hr': ['ft/hr', 0.3048], 'L/m': ['bbl/ft', 521.6119], 'L/stk': ['bbl/stk', 158.987295], 'mm²': ['in²', 645.16], N: ['lb', 4.448222], kN: ['lb', 0.004448222], kW: ['hp', 0.7456999], 'W/mm²': ['hp/in²', 1.155837], Pa: ['lb/100 ft²', 0.478803], '°C': ['°F'] };
const TOK = /([+−-]?\d[\d,]*\.?\d*)(?:\s*(ft\/min|ft\/hr|ft\/s|ft|in²|in\.|bbl\/stk|bbl\/ft|bbl|ppg|psi\/ft|psi|gpm|lb\/bbl|lb\/100 ft²|lb|hp\/in²|hp|°F|m\/min|m\/hr|m\/s|mm²|mm|m³|m|kg\/m³|kPa\/m|kPa|L\/min|L\/m|L\/stk|kN|N|kW|W\/mm²|Pa|°C|kg)(?![\w/²³]))?/g;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL_); await p.waitForSelector('.app'); await p.evaluate(SEED);
  const canonOf = () => p.evaluate(() => { const S = window.DFA.S, r = {}; Object.keys(S.job.register).forEach((k) => { r[k] = [S.job.register[k].v, S.job.register[k].rev]; }); return JSON.stringify([r, S.job.well, S.job.hyd]); });
  const us = []; for (const v of VIEWS) us.push(await p.evaluate(GRAB, v));
  if (process.env.DUMP) { fs.writeFileSync(process.env.DUMP, JSON.stringify(us, null, 1)); await b.close(); return; }
  const before = await canonOf(); const res0 = await p.evaluate(() => JSON.stringify([window.DFA.wellCompute().res.r, window.DFA.hydCompute().res.r]));
  await p.evaluate(() => { const U = window.DFA.U; U.setSystem('hybrid'); U.setAll(true); });
  ok('stored values unchanged by metric', (await canonOf()) === before);
  ok('results identical', (await p.evaluate(() => JSON.stringify([window.DFA.wellCompute().res.r, window.DFA.hydCompute().res.r]))) === res0);
  let numbers = 0, pairs = 0; const same = new Set();
  for (let i = 0; i < VIEWS.length; i++) {
    const m = await p.evaluate(GRAB, VIEWS[i]), a = us[i], name = VIEWS[i][0] + ' ' + JSON.stringify(VIEWS[i][1] || '');
    ok('same layout ' + name, m.length === a.length, m.length + ' vs ' + a.length); ok('no overflow ' + name, (await p.evaluate(() => document.documentElement.scrollWidth)) <= 390);
    let unitUs = null;
    for (let k = 0; k < Math.min(a.length, m.length); k++) {
      if (/^UNIT|^Stretch \d|kg\/m³ \(.*lb\/bbl\)|lb\/bbl field dosage|^psi\/ft \(0\.052\)|^Filter wt%|^Formula|unweighted freshwater|Salt and water per bbl come from|20 °C \(68 °F\)|^0\.\d{4} m³$/.test(m[k])) continue;
      if (/bbl\/min \(/.test(a[k])) a[k] = a[k].replace(/^.*\(([^)]*)\)$/, '$1'); m[k] = m[k].replace(/^\/32 in\. \(.* mm\)$/, '/32 in.');
      if (name.startsWith('loss')) { a[k] = a[k].replace(/ bbl\/(hr|min)/g, ' bbl'); m[k] = m[k].replace(/ m³\/(hr|min)/g, ' m³'); }
      const x = [...a[k].matchAll(TOK)], y = [...m[k].matchAll(TOK)];
      const left = (m[k].replace(/8\.345 lb\/gal per kg\/l|[\d \/]+ in\.|1\/32 in\.|lb\/ft/g, '').match(/(^|[\s(])(ppg|psi|bbl|gpm|ft|°F|bbl\/ft|bbl\/stk|psi\/ft|hp)(?=[\s,.);]|$)/) || [])[2]; if (left && !/Drums|Cross-check|gal \(/.test(m[k])) ok('oilfield unit left on ' + name, false, m[k].slice(0, 150));
      if (x.length !== y.length) { ok('token count ' + name, false, a[k].slice(0, 120) + ' => ' + m[k].slice(0, 120)); continue; }
      for (let t = 0; t < x.length; t++) {
        const nu = Number(x[t][1].replace(/,/g, '').replace('−', '-')), nm = Number(y[t][1].replace(/,/g, '').replace('−', '-')), uu = x[t][2], um = y[t][2]; if (!uu && !um && nu !== 0 && !/^IN|^SEL|MT|:/.test(a[k])) { const nx = y.slice(t + 1).findIndex((z) => z[2]), ux = nx < 0 ? null : y[t + 1 + nx][2], u0 = nx < 0 ? null : x[t + 1 + nx][2]; if (nu !== nm) { const f = ux === 'kg/m³' ? (u0 === 'ppg' ? 1000 / 8.345 : 2.85301) : ux && PAIR[ux] ? PAIR[ux][1] : NaN; const prev = y.slice(0, t).reverse().find((z) => z[2]), f2 = prev && PAIR[prev[2]] ? PAIR[prev[2]][1] : NaN; const dm = 0.6 * Math.pow(10, -(y[t][1].split('.')[1] || '').length), du = 0.6 * Math.pow(10, -(x[t][1].split('.')[1] || '').length); pairs++; const cell = x.length === 1 && a[k].trim() === x[0][0].trim(); if (/HSI [\d.]+$/.test(a[k])) continue; ok('unlabelled value ' + name, (cell ? [1000 / 8.345, 25.4, 521.6119, 2.85301] : [f, f2]).some((g) => Math.abs(nm - nu * g) <= dm + du * g) || (cell && Math.abs(nm - (nu - 32) / 1.8) <= dm + du), a[k].slice(0, 100) + ' => ' + m[k].slice(0, 100)); } else if (ux && u0 && ux !== u0) same.add(m[k].slice(0, 130)); continue; }
        if (!uu || !um || uu === um || !PAIR[um] && um !== 'kg') continue; numbers++;
        let f = PAIR[um] ? PAIR[um][1] : null, want; if (um === 'kg/m³') f = uu === 'ppg' ? 1000 / 8.345 : 2.85301; if (um === '°C') want = (nu - 32) / 1.8; else if (um === 'kg') { want = nu * 0.45359237; } else { if (PAIR[um][0] && PAIR[um][0] !== uu) { ok('unit pair ' + name, false, uu + ' => ' + um + ': ' + m[k].slice(0, 100)); continue; } want = nu * f; }
        const dU = (x[t][1].split('.')[1] || '').length, dM = (y[t][1].split('.')[1] || '').length; const tol = 0.51 * Math.pow(10, -dU) * (f || 1) + 0.51 * Math.pow(10, -dM);
        ok('value ' + name, Math.abs(nm - want) <= tol + 1e-9, a[k].slice(0, 100) + ' => ' + m[k].slice(0, 100) + ' want ' + want);
      }
    }
    if (process.env.SHOW) console.log('\n## ' + name + '\n' + m.join('\n'));
  }
  ok('enough numbers compared', numbers > 180 && pairs > 10, numbers + ' ' + pairs); console.log('numbers compared', numbers, '+', pairs, 'without own unit'); if (process.env.SAME) console.log([...same].join('\n'));
  /* every input box shows the converted stored value */
  for (const sc of ['well', 'hyd', 'hole', 'loss', 'kill']) { await p.evaluate((x) => { window.DFA.S.screen = x; window.DFA.render(); }, sc);
    const bad = await p.evaluate(() => { const U = window.DFA.U, get = (o, k) => k.split('.').reduce((a, b) => (a == null ? a : a[b]), o), out = []; let n = 0;
      document.querySelectorAll('[data-q]').forEach((e) => { const st = e.dataset.wflow !== undefined ? window.DFA.wellCompute().res.r.gpm : e.dataset.w !== undefined ? get(window.DFA.S.job.well, e.dataset.w) : e.dataset.ls !== undefined ? window.DFA.S.job.loss[e.dataset.ls] : e.dataset.st !== undefined ? window.DFA.S.job.stuck[e.dataset.st] : e.dataset.ks !== undefined ? window.DFA.S.job.kill[e.dataset.ks] : e.dataset.hc !== undefined ? window.DFA.S.job.hc[e.dataset.hc] : e.dataset.h === 'tvd' ? window.DFA.S.job.well.tvd : window.DFA.S.job.hyd[e.dataset.h]; if (st == null || st === '') { if (e.value !== '') out.push(e.outerHTML); return; } n++; if (Math.abs(DF.toCanon(e.dataset.q, Number(e.value), U.unitOf(e.dataset.q)) - Number(st)) > (e.dataset.wflow !== undefined ? 1e-4 : 1e-6) * Math.max(1, Number(st))) out.push(e.outerHTML); });
      const unq = [...document.querySelectorAll('.fld .lab')].map((e) => e.textContent).filter((t) => /, (ppg|psi|bbl|gpm|ft|in\.)/.test(t) && !/1\/32/.test(t)); return { n, out, unq }; });
    ok('inputs converted ' + sc, bad.n > 8 && !bad.out.length, JSON.stringify(bad.out)); ok('no oilfield label left ' + sc, !bad.unq.length, bad.unq.join('|')); }
  /* typing in metric */
  await p.evaluate(() => { window.DFA.S.screen = 'well'; window.DFA.render(); }); await p.fill('[data-w="holes.1.bottom"]', '3700');
  ok('typed m stored as ft', Math.abs((await p.evaluate(() => Number(window.DFA.S.job.well.holes[1].bottom))) - 12139.1076) < 0.001); await p.evaluate(() => window.DFA.render()); ok('typed value comes back', (await p.inputValue('[data-w="holes.1.bottom"]')) === '3700');
  await p.fill('[data-w="holes.1.bottom"]', ''); ok('blank stays blank', (await p.evaluate(() => window.DFA.S.job.well.holes[1].bottom)) === ''); await p.fill('[data-w="holes.1.bottom"]', '3667.0488');
  await p.evaluate(() => { window.DFA.S.screen = 'hyd'; window.DFA.render(); }); await p.fill('[data-h="mw"]', '1500'); ok('typed kg/m3 stored as ppg', Math.abs((await p.evaluate(() => Number(window.DFA.S.job.hyd.mw))) - 12.5175) < 1e-6);
  ok('ecd shown in kg/m3', /kg\/m³/.test(await p.textContent('#hydResults .hero-v')));
  /* saved result keeps the units it was saved in and is not made stale by a unit switch */
  await p.click('[data-hact="save"]'); const rec = await p.evaluate(() => { const c = window.DFA.S.job.calculations.slice(-1)[0]; return JSON.stringify(c.display.rows); });
  await p.evaluate(() => window.DFA.U.setSystem('us')); ok('saved rows keep units', /kPa/.test(rec) && rec === (await p.evaluate(() => JSON.stringify(window.DFA.S.job.calculations.slice(-1)[0].display.rows)))); ok('not stale after switch', (await p.evaluate(() => window.DFA.isStale(window.DFA.S.job.calculations.slice(-1)[0]))) === false);
  /* choice is remembered after a reload, through the real buttons */
  await p.click('.tabs [data-screen="job"]'); await p.click('[data-act="unitsys"][data-v="hybrid"]'); await p.selectOption('[data-uq="pressure"]', 'bar'); await p.selectOption('[data-uq="density"]', 'ppg'); await p.waitForTimeout(500);
  await p.reload(); await p.waitForSelector('.app'); ok('hybrid remembered', await p.evaluate(() => { const U = window.DFA.U; return U.hybrid() && U.unitOf('pressure') === 'bar' && U.unitOf('density') === 'ppg' && U.unitOf('length') === 'm'; }));
  /* a field created for the first time uses the right unit */
  await p.evaluate(() => { const A = window.DFA; A.U.setAll(true); A.S.screen = 'mud'; A.S.tab = 'weightUp'; A.setValue('V1', 500, 'bbl'); A.render(); });
  ok('V1 500 bbl in m3', Math.abs(Number(await p.inputValue('#f_V1')) - 79.493647) < 1e-4, await p.inputValue('#f_V1')); ok('no page errors', errs.length === 0, errs.join('; '));
  await b.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
