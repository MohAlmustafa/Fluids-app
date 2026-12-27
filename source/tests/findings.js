/* Version 0.9.0: the user's test findings. Values typed once: ECD takes mud weight and Fann readings from the Mud Test, and depth and casing shoe from Well. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os');
const URL_ = 'file://' + path.resolve(__dirname, '../../index.html');
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log('FAIL', n, x === undefined ? '' : String(x).slice(0, 400)); } };
const WELL = { tvd: '9000', holes: [{ type: 'casing', sel: 'custom', id: '8.681', top: '0', bottom: '9000', washout: '', caliper: '' }], string: [{ kind: 'dp', sel: 'custom', od: '5', id: '4.276', len: '9000', tj: {} }], pump: { mode: 'direct', output: '0.1', liner: '', stroke: '', eff: '95' }, spm: '95.238095', surface: { mode: 'direct', volume: '', pits: [] }, tjOn: false };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true }), p = await c.newPage(), errs = [];
  p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(URL_); await p.waitForSelector('.app');
  const go = (s) => p.evaluate((x) => { window.DFA.S.screen = x; window.DFA.render(); }, s), txt = (q) => p.innerText(q), has = async (q) => (await p.$(q)) !== null;
  const test = async (o) => { await go('sample'); await p.click('[data-act="clearsample"]'); for (const k in o) await p.fill('#f_s\\.' + k, String(o[k])); await p.click('[data-act="savesample"]'); await go('hyd'); };
  const stale = () => p.evaluate(() => window.DFA.S.job.calculations.map((x) => window.DFA.isStale(x)));

  /* empty job: hints, not errors */
  await go('hyd'); ok('hint to Mud Test', (await txt('.body')).includes('Save a Mud Test') && (await has('.body [data-act="nav"][data-screen="sample"]')));
  await p.evaluate((w) => { window.DFA.S.job.well = w; }, WELL);
  await test({ MW: 12, r600: 53, r300: 34, r100: 21, r6: 10, r3: 8 });
  let t = await txt('.body'); ok('ECD with nothing typed on the ECD tab', t.includes('12.428 ppg'), t.slice(0, 900));
  ok('nothing written into the ECD inputs', await p.evaluate(() => { const h = window.DFA.S.job.hyd || {}; return ['mw', 'r600', 'r300', 'r100', 'r3', 'shoeMD', 'shoeTVD'].every((k) => !h[k]); }));
  ok('no boxes to retype', !(await has('[data-h="mw"]')) && !(await has('[data-h="r600"]')) && !(await has('[data-h="tvd"]')) && t.includes('Mud Test 1'));
  await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  ok('shoe of a vertical well', (await p.textContent('#hydShoeMd')).includes('9,000') && (await p.textContent('#hydShoeTvd')).includes('9,000') && (await p.textContent('#hydShoeTvd')).includes('vertical'));
  await p.click('[data-hact="save"]'); ok('result is current', !(await stale())[0]);
  ok('result names its source', await p.evaluate(() => /Mud Test 1/.test(JSON.stringify(window.DFA.S.job.calculations[0].inputs))));
  await go('hole'); ok('stuck pipe uses the same mud weight', (await p.getAttribute('[data-st="mw"]', 'placeholder')) === 'auto: 12');
  await go('loss'); ok('losses use the same mud weight', (await p.getAttribute('[data-ls="mw"]', 'placeholder')) === 'auto: 12');

  /* typed values win and can be cleared again */
  await go('hyd'); await p.click('[data-hact="typetest"]'); ok('typing starts from the test', (await p.inputValue('[data-h="r600"]')) === '53'); await p.fill('[data-h="mw"]', '13');
  ok('typed value wins', !(await txt('#hydResults')).includes('12.428')); ok('typed value marks it stale', (await stale())[0]);
  await p.click('[data-hact="usetest"]'); ok('back to the test', (await txt('#hydResults')).includes('12.428') && !(await stale())[0]);
  /* clearing one typed Fann box must not swap in the test while typing */
  await p.click('[data-hact="typetest"]'); await p.fill('[data-h="r3"]', ''); ok('other typed readings stay', (await p.inputValue('[data-h="r600"]')) === '53'); await p.click('[data-hact="usetest"]');

  /* a new Mud Test makes the saved result old */
  await test({ MW: 12.5, PV: 19, YP: 15, g10s: 8 }); t = await txt('.body'); ok('new test used, estimated readings said so', t.includes('Mud Test 2') && t.includes('estimated from PV and YP') && t.includes('12.50 ppg'), t.slice(0, 700)); ok('new Mud Test marks the old ECD stale', (await stale())[0]);
  await test({ MW: 12.6 }); t = await txt('.body'); ok('test with no rheology asks for readings', t.includes('12.60 ppg') && (await has('[data-h="r600"]')));

  /* deviated well: the shoe TVD is asked for, never guessed */
  await p.evaluate(() => { window.DFA.S.job.well.tvd = '8500'; }); await go('hyd'); ok('shoe TVD not guessed', (await p.textContent('#hydShoeTvd')) === 'not set'); await go('well'); await p.fill('[data-w="shoeTVD"]', '8400'); await go('hyd'); ok('shoe TVD from Well', (await p.textContent('#hydShoeTvd')).includes('8,400'));
  await p.evaluate(() => { const w = window.DFA.S.job.well; w.tvd = '9000'; delete w.shoeTVD; });

  /* 0.9.1: PV and YP fill themselves from the 600 and 300 readings */
  await go('sample'); await p.click('[data-act="clearsample"]'); await p.fill('#f_s\\.MW', '12'); await p.locator('#f_s\\.r600').pressSequentially('53'); ok('PV waits for both readings', (await p.inputValue('#f_s\\.PV')) === ''); await p.locator('#f_s\\.r300').pressSequentially('34');
  ok('PV and YP filled while typing', (await p.inputValue('#f_s\\.PV')) === '19' && (await p.inputValue('#f_s\\.YP')) === '15', await p.inputValue('#f_s\\.PV')); ok('no fill button', !(await has('[data-act="fann2pvyp"]')));
  await p.fill('#f_s\\.r300', '30.5'); ok('PV and YP follow a correction', (await p.inputValue('#f_s\\.PV')) === '22.5' && (await p.inputValue('#f_s\\.YP')) === '8');
  await p.fill('#f_s\\.r300', '60'); ok('readings the wrong way round are warned', (await p.inputValue('#f_s\\.PV')) === '' && (await txt('#sampleFann')).includes('lower than the 300')); await p.fill('#f_s\\.r300', '20'); ok('YP below zero is warned', (await txt('#sampleFann')).includes('YP is below zero'));
  await p.fill('#f_s\\.r300', '34'); await p.click('[data-act="savesample"]'); ok('PV and YP are saved', await p.evaluate(() => { const f = window.DFA.S.job.samples.slice(-1)[0].fields; return f.PV.v === 19 && f.YP.v === 15; }));
  /* a test saved earlier with its own PV keeps it when it is opened */
  await p.evaluate(() => { const s = window.DFA.S.job.samples.slice(-1)[0]; s.fields.PV.v = 18; s.fields.YP.v = 16; }); await p.locator('[data-act="editsample"]').last().click(); ok('saved PV is not replaced', (await p.inputValue('#f_s\\.PV')) === '18' && (await p.inputValue('#f_s\\.YP')) === '16'); await p.click('[data-act="clearsample"]'); ok('clear empties PV', (await p.inputValue('#f_s\\.PV')) === '');
  await p.click('[data-act="clearsample"]'); await p.fill('#f_s\\.PV', '19'); await p.fill('#f_s\\.YP', '15'); ok('PV and YP can be typed without readings', (await p.inputValue('#f_s\\.PV')) === '19'); await p.click('[data-act="clearsample"]');

  /* 0.9.1: the flow rate is entered on Well only */
  await test({ MW: 12, r600: 53, r300: 34, r100: 21, r3: 8 });
  await go('well'); ok('Well shows the flow rate', Math.abs(Number(await p.inputValue('#wFlow')) - 400) < 0.01, await p.inputValue('#wFlow')); await p.fill('#wFlow', '420'); ok('strokes follow the flow rate', (await p.inputValue('[data-w="spm"]')) === '100'); await p.fill('[data-w="spm"]', '80'); ok('flow rate follows the strokes', (await p.inputValue('#wFlow')) === '336');
  await p.fill('[data-w="pump.output"]', '0.2'); ok('flow rate follows the pump output', (await p.inputValue('#wFlow')) === '672'); await p.fill('[data-w="pump.output"]', ''); ok('no output, no flow rate', (await p.inputValue('#wFlow')) === '' && (await txt('#wFlowNote')).includes('pump output first')); await p.fill('[data-w="pump.output"]', '0.1194'); await p.fill('#wFlow', '400'); await p.click('[data-wact="save"]'); await go('hyd');
  ok('ECD takes the flow rate from Well', (await txt('#hydQ')) === '400.0 gpm' && !(await has('[data-h="q"]'))); ok('ECD at that flow rate', (await txt('#hydResults')).includes('12.428 ppg'), await txt('#hydResults'));
  await p.click('[data-hact="typeq"]'); await p.fill('[data-h="q"]', '500'); ok('typed flow rate wins', !(await txt('#hydResults')).includes('12.428 ppg')); await p.click('[data-hact="useq"]'); ok('back to the Well flow rate', (await txt('#hydQ')) === '400.0 gpm' && (await txt('#hydResults')).includes('12.428 ppg'));
  await p.click('[data-hact="save"]'); await go('well'); await p.fill('#wFlow', '450'); ok('new flow rate marks ECD stale', (await stale()).pop() === true);

  /* wording, on every screen, tab and export */
  const bad = await p.evaluate(() => { const A = window.DFA, S = A.S, out = [], look = (n) => { const e = document.querySelector('.app'), x = e.textContent + ' ' + [...e.querySelectorAll('[title],[placeholder]')].map((q) => (q.title || '') + ' ' + (q.placeholder || '')).join(' ');
      const m = x.match(/.{0,40}(M-I\b|[Mm]anual\b|Table \d|Built-in tables|Offline ready|Saved on this device|Mud sample|Lab timer|Use a code, not|Learning mode|undefined|NaN).{0,40}/); if (m) out.push(n + ': ' + m[0]); if (e.querySelector('.b-C')) out.push(n + ': C badge'); };
    ['job', 'sample', 'well', 'hyd', 'solids', 'results', 'tools', 'hole', 'loss', 'kill', 'ref', 'learn'].forEach((s) => { S.screen = s; A.render(); look(s); });
    { const box = document.createElement('div'); A.learnData.LESSONS.forEach((l) => { const strip = (q) => { box.innerHTML = q; const m = box.textContent.match(/.{0,40}(M-I\b|[Mm]anual\b|Built-in tables|Mud sample|Learning mode|undefined|NaN).{0,40}/); if (m) out.push('learn ' + l.id + ': ' + m[0]); }; strip([l.name, l.about].concat(...l.pages.map((g) => [g.t, g.x || ''].concat(g.b, ...(g.tbl || []))), ...l.quiz.map((g) => [g.q, g.w].concat(g.o)), ...l.graphs.map((g) => [g.t, g.note || '', g.end || '', g.out(Object.assign({}, g.st))]), ...l.calcs.map((c) => [c.t, c.f].concat(...c.sets.map((v) => [c.ask(v)].concat(c.steps(v, c.get(v))))))).join(' | ')); }); }
    S.screen = 'ref'; A.render(); const sel = document.querySelector('#refSalt'); [...sel.options].map((o) => o.value).forEach((v) => { const q = document.querySelector('#refSalt'); q.value = v; q.dispatchEvent(new Event('change', { bubbles: true })); look('ref ' + v); });
    S.screen = 'mud'; ['weightUp', 'dump', 'dilution', 'mix', 'brine', 'slug', 'owr', 'contam', 'pilot'].forEach((tab) => { S.tab = tab; [false, true].forEach((w) => { S.showWorking = w; ['cement', 'gypsum', 'carbonate', 'magnesium', 'h2s'].forEach((ct) => { S.conType = ct; if (ct !== 'cement' && tab !== 'contam') return; A.render(); look(tab + ' ' + ct); }); }); });
    S.showWorking = false; return out; });
  ok('no removed wording left', !bad.length, bad.join(' | '));
  const src = ['core', 'app2', 'app3', 'app4', 'app5', 'app6', 'app7', 'app8', 'app9', 'app10', 'app11', 'app12', 'app13', 'app14', 'app15', 'app16'].map((f) => fs.readFileSync(path.resolve(__dirname, '../src/' + f + '.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '').replace(/tableVersions: \{[^}]*\}/g, '').replace("', not from the M-I manual'", '')).join('\n');
  { const m = src.match(/.{0,60}(M-I |\bmanual\b).{0,60}/); ok('no manual in any message in the code', !m, m && m[0]); }
  await go('results'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="exportpdf"]')]); const f = path.join(os.tmpdir(), 'dfa_findings.pdf'); await d.saveAs(f); const raw = fs.readFileSync(f, 'latin1'); ok('pdf: no manual, no [C]', !/M-I|\[C\\?\]/.test(raw) && raw.includes('not an approved procedure'));
  const [dx] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="exportxlsx"]')]); const g = path.join(os.tmpdir(), 'dfa_findings.xlsx'); await dx.saveAs(g); const xl = fs.readFileSync(g, 'latin1'); ok('excel: no manual', !/M-I Mud|Mud Manual/.test(xl));

  /* bottom tabs */
  const tabs = await p.$$eval('.tabs .tab', (e) => e.map((x) => x.textContent)); ok('bottom tabs', tabs.join() === 'Job,Mud Test,Well,ECD,Solids,Results,Other tools', tabs.join());
  await p.click('.tabs [data-screen="tools"]'); ok('other tools list', (await p.$$eval('.tool b', (e) => e.map((x) => x.textContent).join())) === 'Mud math,Stuck pipe,Lost circulation,Kill sheet,Reference & units,Learning');
  for (const s of ['mud', 'hole', 'loss', 'kill', 'ref']) { await p.click('.tabs [data-screen="tools"]'); await p.click('.tool[data-screen="' + s + '"]'); ok('opens ' + s + ', tab lit', (await p.evaluate(() => window.DFA.S.screen)) === s && (await p.getAttribute('.tabs [data-screen="tools"]', 'class')).includes('on')); }
  for (const w of [390, 360, 320]) { await p.setViewportSize({ width: w, height: 800 }); for (const s of ['tools', 'hyd', 'sample']) { await go(s); ok('fits ' + w + ' ' + s, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.tabs .tab')].every((e) => e.scrollWidth <= e.clientWidth + 1))); } } await p.setViewportSize({ width: 390, height: 844 });

  /* no blank gaps: every result holder is as tall as what is in it */
  for (const s of ['hole', 'loss']) { await go(s); const gap = await p.evaluate(() => [...document.querySelectorAll('[id^="st_"],[id^="ls_"]')].map((e) => { const k = [...e.children], end = k.length ? Math.max(...k.map((x) => x.getBoundingClientRect().bottom)) : e.getBoundingClientRect().top; return e.id + ':' + Math.round(e.getBoundingClientRect().bottom - end); }).filter((x) => Number(x.split(':')[1]) > 12)); ok('no blank gap ' + s, !gap.length, gap.join()); }

  /* the space above is empty in normal use, but a failed save is never silent */
  await go('job'); ok('status row takes no space', (await p.evaluate(() => document.querySelector('#chipSaved').offsetHeight)) === 0);
  await p.evaluate(() => { window.DFA.S.saved = false; window.DFA.render(); }); ok('failed save is shown', (await txt('#chipSaved')).includes('Not saved')); await p.evaluate(() => { window.DFA.S.saved = true; window.DFA.render(); });
  await go('results'); ok('backup reminder stays on Results', await has('#chipBackup'));
  ok('no page errors', !errs.length, errs.join('; ')); await b.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('CRASH', e.message); process.exit(2); });
