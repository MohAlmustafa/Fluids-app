const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const D = require('../src/core.js');
const URL = process.env.APP_URL || ('file://' + path.resolve(__dirname, '../dist/index.html'));
const ORIGIN = URL.startsWith('http') ? new (require('url').URL)(URL).origin : null;
const outside = [];
let pass = 0, fail = 0;
const ok = (n, c, extra) => { if (c) pass++; else { fail++; console.log('FAIL', n, extra === undefined ? '' : extra); } };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (rq) => { const u = rq.url(); if (/^(file|blob|data|about):/.test(u)) return; if (ORIGIN && u.startsWith(ORIGIN)) return; outside.push(u); });
  await page.goto(URL); await page.waitForSelector('.app');
  ok('csp meta', (await page.getAttribute('meta[http-equiv="Content-Security-Policy"]', 'content')).includes("connect-src 'self'"));
  const text = async (sel) => (await page.textContent(sel || 'body')) || '';
  ok('title', (await text('h1')).includes('Job setup'));
  // Job screen
  await page.fill('#jobLabel', 'JOB-0417'); await page.fill('#f_V1', '500'); await page.fill('#f_pit', '700');
  ok('job bag fields', (await page.inputValue('#f_pack\\.hematite')) === '1.5' && (await page.inputValue('#f_pack\\.caco3')) === '1' && (await page.inputValue('#f_pack\\.barite')) === '1.5');
  // Mud math: weight-up
  await page.click('.rail [data-screen="mud"]');
  await page.fill('#f_W1', '12'); await page.fill('#f_W2', '14');
  let r = await text('#results');
  ok('wu lb/bbl', r.includes('139.9 lb/bbl'), r.slice(0, 200)); ok('wu bags', /Bags \(1\.5 MT barite bag\), rounded up\s*22/.test(r)); ok('wu final', r.includes('547.5 bbl')); ok('wu check', r.includes('14.00 ppg'));
  ok('wu safety', r.includes('not an approved procedure')); ok('wu solids warn', r.includes('Barite adds solids') || r.includes('adds solids'));
  // impossible target
  await page.fill('#f_W2', '36'); r = await text('#results'); ok('wu impossible', r.includes('must stay below the weighting agent density'));
  await page.fill('#f_W2', '14');
  await page.click('[data-act="save"]'); r = await text('#results'); ok('saved notice', r.includes('Saved to results as calc_0001'));

  // ---- weighting agent list: dry agents and salts
  const fmtN = (x, dp) => x.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  const opts = await page.$$eval('#agentSel option', (os) => os.map((o) => o.textContent));
  ok('agent list dry', ['Barite (API)', 'Hematite', 'Calcium carbonate (sized)', 'Other solid (enter SG)'].every((x) => opts.includes(x)), opts.join('|'));
  ok('agent list salts', ['Sodium chloride (NaCl)', 'Calcium chloride (CaCl2)', 'Potassium chloride (KCl)', 'Ammonium chloride (NH4Cl)', 'Potassium sulfate (K2SO4)'].every((x) => opts.includes(x)), opts.join('|'));
  ok('agent list hides inconsistent tables', !opts.some((x) => /Magnesium|acetate/.test(x)));
  await page.selectOption('#agentSel', 'hematite'); ok('hematite SG default', (await page.inputValue('#f_sg\\.hematite')) === '5');
  let ex = D.weightUpAdd({ V1: 500, W1: 12, W2: 14, sg: 5, pack: { size: 1.5, unit: 'MT' } }); r = await text('#results');
  ok('hematite bag label', r.includes('1.5 MT hematite bag') && !/barite/i.test(r), r.slice(0, 400));
  ok('hematite result', r.includes(fmtN(ex.r.lbPerBbl, 1) + ' lb/bbl') && r.includes('Total hematite') && r.includes(fmtN(ex.r.totalMass_MT, 2) + ' MT') && new RegExp('rounded up\\s*' + ex.r.pack.count).test(r), r.slice(0, 300));
  await page.selectOption('#agentSel', 'caco3'); ok('caco3 SG default', (await page.inputValue('#f_sg\\.caco3')) === '2.8');
  ex = D.weightUpAdd({ V1: 500, W1: 12, W2: 14, sg: 2.8, pack: { size: 1, unit: 'MT' } }); r = await text('#results'); ok('caco3 result', r.includes(fmtN(ex.r.lbPerBbl, 1) + ' lb/bbl') && r.includes('Total calcium carbonate'), r.slice(0, 200));
  ok('caco3 bag is 1 MT', r.includes('1 MT calcium carbonate bag') && new RegExp('rounded up\\s*' + ex.r.pack.count).test(r) && !r.includes('1.5 MT') && !/barite/i.test(r), r.slice(0, 400));
  ok('pack option follows agent', (await page.$eval('#packSel option', (o) => o.textContent)).startsWith('Calcium carbonate bag (1 MT)'));
  await page.selectOption('#packSel', 'sack'); r = await text('#results'); ok('caco3 sack', r.includes('25 kg sack'), r.slice(0, 300)); await page.selectOption('#packSel', 'none'); r = await text('#results'); ok('no pack row', !r.includes('rounded up')); await page.selectOption('#packSel', 'bag');
  await page.selectOption('#agentSel', 'other'); ok('other bag not set', (await page.$eval('#packSel option', (o) => o.textContent)).includes('size not set')); r = await text('#results'); ok('other needs SG', r.includes('Enter specific gravity of the agent') || r.includes('specific gravity'), r.slice(0, 200));
  ok('other bag field on screen, empty', (await page.inputValue('#f_pack\\.other')) === '');
  await page.fill('#f_pack\\.other', '2'); await page.waitForTimeout(150);
  ok('other bag follows user value', (await page.$eval('#packSel option', (o) => o.textContent)).includes('2 MT'), await page.$eval('#packSel option', (o) => o.textContent));
  await page.fill('#f_pack\\.other', ''); await page.waitForTimeout(150);
  ok('other bag clears to not set', (await page.$eval('#packSel option', (o) => o.textContent)).includes('size not set'));
  await page.fill('#f_sg\\.other', '4.5'); ex = D.weightUpAdd({ V1: 500, W1: 12, W2: 14, sg: 4.5 }); r = await text('#results'); ok('other result', r.includes(fmtN(ex.r.lbPerBbl, 1) + ' lb/bbl'));
  await page.selectOption('#agentSel', 'salt:NaCl'); await page.fill('#f_W1', '8.345'); await page.fill('#f_W2', String(1.071 * 8.345)); r = await text('#results');
  ok('salt weight-up NaCl', r.includes('8.82 MT') && r.includes('19,450 lb') && r.includes('518.7 bbl') && /rounded up\s*9/.test(r) && r.includes('10.00 % w/w') && r.includes('clear fluid'), r.slice(0, 500));
  ok('salt fields', (await page.$('#f_wu\\.purity')) !== null);
  await page.click('[data-act="save"]'); ok('salt saved', (await text('#results')).includes('Saved to results as calc_0002'));
  await page.selectOption('#agentSel', 'salt:KCl'); await page.fill('#f_W2', String(1.063 * 8.345)); r = await text('#results'); ok('salt weight-up KCl', r.includes('8.82 MT') && r.includes('522.5 bbl'), r.slice(0, 300));
  await page.fill('#f_W2', '10.5'); r = await text('#results'); ok('salt above table', r.includes('above the potassium chloride table range'), r.slice(0, 300));
  await page.fill('#f_W2', '9'); await page.selectOption('#agentSel', 'salt:CaCl2'); r = await text('#results'); ok('salt CaCl2 heat note', r.includes('dissolves with heat'));
  await page.click('[data-act="tab"][data-tab="dump"]'); const dopts = await page.$$eval('#agentSel option', (os) => os.map((o) => o.textContent)); ok('dump hides salts', dopts.length === 4 && !dopts.some((x) => /chloride|sulfate/i.test(x)), dopts.join('|'));
  await page.click('[data-act="tab"][data-tab="weightUp"]'); ok('agent reset after dump', (await page.inputValue('#agentSel')) === 'barite');
  await page.fill('#f_W1', '12'); await page.fill('#f_W2', '14');
  // dump
  await page.click('[data-act="tab"][data-tab="dump"]'); r = await text('#results');
  ok('dump', r.includes('43.4 bbl') && r.includes('456.6 bbl') && r.includes('28.97 MT'), r.slice(0, 300)); ok('dump bags', /rounded up\s*20/.test(r));
  // dilution
  await page.click('[data-act="tab"][data-tab="dilution"]'); await page.fill('#f_W1', '14'); await page.fill('#f_W2', '13'); r = await text('#results');
  ok('dilution', r.includes('107.4 bbl') && r.includes('607.4 bbl'), r.slice(0, 200));
  await page.fill('#f_W1', '12'); await page.fill('#f_W2', '14');
  // mix
  await page.click('[data-act="tab"][data-tab="mix"]');
  await page.fill('#f_mix\\.V1', '300'); await page.fill('#f_mix\\.W1', '11'); await page.fill('#f_mix\\.V2', '200'); await page.fill('#f_mix\\.W2', '13.5'); r = await text('#results');
  ok('mix', r.includes('12.00 ppg') && r.includes('500.0 bbl'), r.slice(0, 200));
  await page.click('[data-act="mixmode"][data-m="target"]'); await page.fill('#f_mix\\.Wt', '12'); r = await text('#results'); ok('mix target', r.includes('200.0 bbl'), r.slice(0, 200));
  // brine
  await page.click('[data-act="tab"][data-tab="brine"]');
  await page.fill('#f_brine\\.d', String(1.071 * 8.345)); await page.fill('#f_brine\\.V', '500'); r = await text('#results');
  ok('brine 5a', r.includes('8.50 MT') && r.includes('9') && r.includes('482.0 bbl') && !r.includes('interpolated'), r.slice(0, 400));
  await page.fill('#f_brine\\.d', String(1.075 * 8.345)); r = await text('#results'); ok('brine 5b', r.includes('9.02 MT') && r.includes('480.9 bbl') && r.includes('interpolated'), r.slice(0, 400));
  await page.fill('#f_brine\\.d', '11'); r = await text('#results'); ok('brine range', /outside the .* table range/.test(r));
  await page.selectOption('#brineSel', 'KCl'); await page.fill('#f_brine\\.d', String(1.063 * 8.345)); r = await text('#results'); ok('brine KCl', r.includes('37.2 lb/bbl') && r.includes('Table 13') === false && r.includes('10.00 % w/w'), r.slice(0, 300));
  await page.selectOption('#brineSel', 'K2SO4'); await page.fill('#f_brine\\.d', String(1.041 * 8.345)); r = await text('#results'); ok('brine K2SO4 sulfate', r.includes('Sulfate') && !r.includes('Chloride'), r.slice(0, 300));
  await page.selectOption('#brineSel', 'NaCl');
  // Sample screen
  await page.click('.rail [data-screen="sample"]');
  await page.fill('#f_s\\.MW', '16'); await page.fill('#f_s\\.oil', '5'); await page.fill('#f_s\\.water', '63'); await page.fill('#f_s\\.solids', '29'); await page.fill('#f_s\\.Cl', '50000'); await page.fill('#f_s\\.MBT', '25'); await page.fill('#f_s\\.temp', '120');
  let sw = await text('#sampleWarn'); ok('retort warn', sw.includes('Retort sum is 97%'), sw);
  await page.click('[data-act="savesample"]'); ok('sample saved', (await text('body')).includes('Sample 1 saved'));
  await page.click('[data-act="usesample"]');
  // Solids
  await page.click('[data-act="hgs"][data-m="override"]'); await page.fill('[data-reg="sol.rhoHGSo"]', '35'); await page.fill('#f_sol\\.cecDS', '19.5');
  r = await text('#results');
  ok('solids hgs', r.includes('25.34 % v/v') && r.includes('4.97 % v/v') && r.includes('30.31 % v/v'), r.slice(0, 900));
  ok('solids salt', r.includes('1.69 % v/v') && r.includes('7.81 % w/w') && r.includes('18.68 lb/bbl'));
  ok('solids gap', r.includes('29.00 % v/v') && r.includes('32.00 % v/v')); ok('solids retort warn', r.includes('Retort sum is 97%'));
  ok('solids bent', r.includes('16.3 lb/bbl') && r.includes('1.78'));
  await page.click('[data-act="save"][data-tab="solids"]');
  await page.click('[data-act="solsys"][data-s="oil"]'); r = await text('#results'); ok('solids oil no longer draft', !r.includes('DRAFT') && r.includes('Oil:water ratio') && r.includes('CaCl2 in water phase'), r.slice(0, 300));
  await page.click('[data-act="solsys"][data-s="water"]');
  // Version 2: Well and volumes screen (spec V2-1)
  await page.click('.rail [data-screen="well"]');
  ok('well title', (await text('h1')).includes('Well and volumes'));
  const addH = async (selVal, id, top, bottom, extra) => {
    await page.click('[data-wact="addhole"]'); const n = (await page.$$('[data-wsel^="holes."]')).length - 1;
    if (extra && extra.type) await page.selectOption('[data-wopt="holes.' + n + '.type"]', extra.type);
    await page.selectOption('[data-wsel="holes.' + n + '"]', selVal);
    if (id != null) await page.fill('[data-w="holes.' + n + '.id"]', id);
    await page.fill('[data-w="holes.' + n + '.top"]', top); await page.fill('[data-w="holes.' + n + '.bottom"]', bottom);
  };
  await addH('custom', '9.0012', '0', '8300', { type: 'casing' });
  await addH('custom', '6.456', '8300', '14500', { type: 'liner' });
  await addH('custom', '6.125', '14500', '17800', { type: 'open' });
  const addC = async (kind, id, od, idv, len) => { await page.click('[data-wact="addcomp"]'); const n = (await page.$$('[data-wsel^="string."]')).length - 1; await page.selectOption('[data-wopt="string.' + n + '.kind"]', kind); await page.selectOption('[data-wsel="string.' + n + '"]', 'custom'); await page.fill('[data-w="string.' + n + '.od"]', od); await page.fill('[data-w="string.' + n + '.id"]', idv); await page.fill('[data-w="string.' + n + '.len"]', len); };
  await addC('dp', 0, '5', '4.276', '8000'); await addC('dp', 1, '3.5', '2.764', '8800'); await addC('dc', 2, '4.75', '2.25', '1000');
  await page.click('[data-wact="pumpmode"][data-m="calc"]');
  await page.fill('[data-w="pump.liner"]', '6.5'); await page.fill('[data-w="pump.stroke"]', '12'); await page.fill('[data-w="pump.eff"]', '95'); await page.fill('[data-w="spm"]', '50');
  await page.click('[data-wact="surfmode"][data-m="pits"]');
  for (const lv of ['64', '64', '46']) { await page.click('[data-wact="addpit"]'); const n = (await page.$$('[data-w^="surface.pits."][data-w$=".L"]')).length - 1; await page.fill('[data-w="surface.pits.' + n + '.L"]', '31'); await page.fill('[data-w="surface.pits.' + n + '.W"]', '6'); await page.fill('[data-w="surface.pits.' + n + '.H"]', '7'); await page.fill('[data-w="surface.pits.' + n + '.level"]', lv); }
  let wr = await text('#wellResults');
  ok('well hole out', wr.includes('1,024.6 bbl'), wr.slice(0, 400)); ok('well cap', wr.includes('212.3 bbl')); ok('well ann', wr.includes('703.6 bbl') || wr.includes('703.7 bbl'));
  ok('well tcv', wr.includes('1,396.3 bbl')); ok('well flow', wr.includes('5.849 bbl/min')); ok('well circ', wr.includes('238.7 min, 11,937 stk'));
  ok('well velocity', wr.includes('107.5 ft/min') && wr.includes('402.6 ft/min')); ok('well tj label', wr.includes('Tool-joint correction: OFF, plain pipe'));
  ok('well gauge warn', wr.includes('gauge size')); ok('well safety', wr.includes('not an approved procedure')); ok('well residual', wr.includes('0.00 bbl'));
  // washout removes the gauge warning
  await page.fill('[data-w="holes.2.washout"]', '20'); wr = await text('#wellResults'); ok('well washout', !wr.includes('gauge size') && wr.includes('1,0')); await page.fill('[data-w="holes.2.washout"]', '');
  // trip and run operations
  await page.selectOption('[data-wopt="ops.pipe"]', 'casing:' + D.PIPE.casing.findIndex((r) => r[0] === 9.625 && r[1] === 47));
  await page.fill('[data-w="ops.len"]', '1000'); let tr = await text('#wellTrip'); ok('trip asks', tr.includes('Open end') === false && tr.length > 0);
  await page.selectOption('[data-wopt="ops.kind"]', 'runOpen'); tr = await text('#wellTrip'); ok('run open 16.8', tr.includes('16.8 bbl'), tr);
  await page.selectOption('[data-wopt="ops.kind"]', 'runClosed'); tr = await text('#wellTrip'); ok('run closed 90.0', tr.includes('90.0 bbl'), tr);
  await page.fill('[data-w="ops.from"]', '16800'); await page.fill('[data-w="ops.to"]', '17800'); let sp = await text('#wellSpot'); ok('spot pill', sp.includes('14.5 bbl') && sp.includes('197.8 bbl'), sp);
  // save, stale, persistence
  await page.click('[data-wact="save"]'); wr = await text('#wellResults'); ok('well saved', wr.includes('Saved to results'));
  await page.fill('[data-w="spm"]', '60'); await page.click('.rail [data-screen="results"]'); let rs = await text('#root'); ok('well stale', rs.includes('STALE') && rs.includes('Well volumes and circulation'));
  ok('well no recompute button', !rs.includes('Recompute Well volumes'));
  await page.click('.rail [data-screen="well"]'); await page.fill('[data-w="spm"]', '50');
  await page.reload(); await page.waitForSelector('.app'); await page.click('.rail [data-screen="well"]'); wr = await text('#wellResults'); ok('well persists', wr.includes('1,396.3 bbl'));
  // validation: pipe longer than hole
  await page.fill('[data-w="string.0.len"]', '20000'); wr = await text('#wellResults'); ok('well string too long', wr.includes('longer than the hole')); await page.fill('[data-w="string.0.len"]', '8000');
  // table selection fills OD and ID
  await page.click('[data-wact="addcomp"]'); const nn = (await page.$$('[data-wsel^="string."]')).length - 1; await page.selectOption('[data-wsel="string.' + nn + '"]', 't' + D.PIPE.drillPipe.findIndex((r) => r[0] === 5 && r[1] === 19.5)); ok('table fills id', (await page.inputValue('[data-w="string.' + nn + '.id"]')) === '4.276');
  await page.click('[data-wact="delcomp"][data-i="' + nn + '"]');
  await page.click('.rail [data-screen="mud"]');
  // Results: stale flow
  await page.click('.rail [data-screen="results"]');
  r = await text('.main'); ok('results list', r.includes('Weight-up with barite') && r.includes('Solids analysis') && r.includes('CURRENT'));
  // W1 changed after the weight-up was saved: mud screen W1 currently 12 -> set 12.3
  await page.click('.rail [data-screen="mud"]'); await page.click('[data-act="tab"][data-tab="weightUp"]'); await page.fill('#f_W1', '12.3'); await page.press('#f_W1', 'Tab');
  await page.click('.rail [data-screen="results"]'); r = await text('.main'); ok('stale', r.includes('STALE') && r.includes('changed after being calculated'), r.slice(0, 300));
  await page.click('[data-act="recompute"]'); r = await text('.main');
  ok('preview', r.includes('Recompute preview') && r.includes('118.9') && r.includes('139.9') && r.includes('26.96'), r.slice(0, 600));
  await page.click('[data-act="confirmrecompute"]'); r = await text('.main'); ok('recomputed', r.includes('118.9') && r.includes('1 calculation changed') && r.includes('Weight-up with barite'), r.slice(0,700));
  await page.screenshot({ path: '/tmp/ui_results.png' });
  // Export job file
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="exportjob"]')]);
  const f = await dl.path(); const obj = JSON.parse(fs.readFileSync(f, 'utf8'));
  ok('job file name', /^JOB-0417_\d{4}-\d\d-\d\d\.dfjob\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  ok('job checksum', (await D.verifyJob(obj)).ok === true); ok('job calcs', obj.calculations.length === 4 && obj.schema === 'dfjob/1');
  ok('job history', obj.calculations[0].history.length === 1);
  // XLSX
  const [dx] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="exportxlsx"]')]); fs.copyFileSync(await dx.path(), '/tmp/ui_export.xlsx'); ok('xlsx name', dx.suggestedFilename().endsWith('.xlsx'));
  // PDF sheet content
  await page.evaluate(() => { window.print = () => {}; }); await page.click('[data-act="exportpdf"]');
  const pa = await page.innerHTML('#printArea'); ok('print area', pa.includes('Calculation sheet') && pa.includes('JOB-0417') && pa.includes('not an approved procedure'));
  // Reload persistence
  await page.reload(); await page.waitForSelector('.app');
  await page.click('.rail [data-screen="results"]'); r = await text('.main'); ok('persisted calcs', r.includes('Weight-up with barite') && r.includes('Solids analysis'), r.slice(0,300));
  await page.click('.rail [data-screen="job"]'); ok('persisted label', (await page.inputValue('#jobLabel')) === 'JOB-0417', await page.inputValue('#jobLabel'));
  // Learning mode
  await page.click('[data-act="mode"][data-mode="learning"]'); ok('practice banner', (await text('.practice')).includes('PRACTICE MODE'));
  ok('separate store', (await page.inputValue('#jobLabel')) === 'PRACTICE-1');
  await page.selectOption('#practiceSel', 'p1'); await page.click('[data-act="loadpractice"]');
  r = await text('.main'); ok('learning working', r.includes('The working') && r.includes('139.9'), r.slice(0, 300));
  await page.fill('#ans', '141.2'); ok('wrong answer', (await text('#ansFb')).includes('Not within 0.5')); await page.fill('#ans', '139.9'); ok('right answer', (await text('#ansFb')).includes('Within 0.5'));
  await page.click('.rail [data-screen="results"]'); r = await text('.main'); ok('practice filename', r.includes('PRACTICE_PRACTICE-1_'));
  const [dp] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="exportjob"]')]); const pobj = JSON.parse(fs.readFileSync(await dp.path(), 'utf8'));
  ok('practice file', pobj.workspace === 'practice' && dp.suggestedFilename().startsWith('PRACTICE_'));
  // Import guards
  fs.writeFileSync('/tmp/real.dfjob.json', JSON.stringify(obj)); page.on('dialog', (d) => d.accept());
  await page.click('.rail [data-screen="job"]'); await page.setInputFiles('#importFile', '/tmp/real.dfjob.json'); await page.waitForTimeout(300);
  ok('import guard real->practice', (await text('.main')).includes('real job file'));
  await page.click('[data-act="mode"][data-mode="field"]'); const tam = JSON.parse(JSON.stringify(obj)); tam.label = 'TAMPERED'; fs.writeFileSync('/tmp/tam.dfjob.json', JSON.stringify(tam));
  await page.click('.rail [data-screen="job"]'); await page.setInputFiles('#importFile', '/tmp/tam.dfjob.json'); await page.waitForTimeout(300); ok('import tamper', (await text('.main')).includes('checksum does not match'));
  fs.writeFileSync('/tmp/practice.dfjob.json', JSON.stringify(pobj)); await page.setInputFiles('#importFile', '/tmp/practice.dfjob.json'); await page.waitForTimeout(300); ok('import guard practice->real', (await text('.main')).includes('Practice files cannot be imported'));
  await page.setInputFiles('#importFile', '/tmp/real.dfjob.json'); await page.waitForTimeout(400); ok('import ok', (await text('.main')).includes('imported and verified'));
  ok('no page errors', errors.length === 0, errors.join(' | '));
  ok('no requests outside the app origin', outside.length === 0, outside.join(' | '));
  // layouts
  await page.setViewportSize({ width: 390, height: 844 }); await page.click('.tabs [data-screen="mud"]'); await page.screenshot({ path: '/tmp/ui_phone_mud.png', fullPage: true });
  const hscroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); ok('phone no horizontal scroll', !hscroll);
  await page.click('.tabs [data-screen="solids"]'); await page.screenshot({ path: '/tmp/ui_phone_solids.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 900 }); await page.click('.rail [data-screen="solids"]'); await page.screenshot({ path: '/tmp/ui_laptop_solids.png', fullPage: true });
  // SHA-256 fallback when Web Crypto is missing (plain http on a LAN address, for example)
  const ctx2 = await browser.newContext({ acceptDownloads: true }); await ctx2.addInitScript(() => { Object.defineProperty(window.crypto, 'subtle', { get() { return undefined; } }); });
  const p2 = await ctx2.newPage(); await p2.goto(URL); await p2.waitForSelector('.app'); await p2.fill('#jobLabel', 'NOSUBTLE'); await p2.click('.rail [data-screen="results"]');
  ok('subtle really missing', (await p2.evaluate(() => typeof crypto.subtle)) === 'undefined');
  const [d2] = await Promise.all([p2.waitForEvent('download'), p2.click('[data-act="exportjob"]')]); const o2 = JSON.parse(fs.readFileSync(await d2.path(), 'utf8'));
  ok('fallback checksum verifies with Node crypto', (await D.verifyJob(o2)).ok === true); await ctx2.close();
  console.log(pass + ' passed, ' + fail + ' failed'); await browser.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('CRASH', e.message); process.exit(2); });
