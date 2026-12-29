const { chromium } = require('playwright');
const fs = require('fs'); const os = require('os'); const path = require('path'); const { pathToFileURL } = require('url');
const D = require('../src/core.js');
const TMP = os.tmpdir();
const rootIndex = path.resolve(__dirname, '../../index.html');
const distIndex = path.resolve(__dirname, '../dist/index.html');
const URL = process.env.APP_URL || pathToFileURL(fs.existsSync(rootIndex) ? rootIndex : distIndex).href;
const ORIGIN = URL.startsWith('http') ? new (require('url').URL)(URL).origin : null;
const outside = [];
let pass = 0, fail = 0;
const ok = (n, c, extra) => { if (c) pass++; else { fail++; console.log('FAIL', n, extra === undefined ? '' : extra); } };
const tool = async (p, k) => { await p.click('.tabs [data-screen="tools"]'); await p.click('.tool[data-screen="' + k + '"]'); };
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
  await page.click('[data-act="savesample"]'); ok('sample saved', (await text('body')).includes('Mud Test 1 saved'));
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
  await page.fill('[data-w="ops.from"]', '16800'); await page.fill('[data-w="ops.to"]', '17800'); let sp = await text('#wellSpot'); ok('spot pill', sp.includes('14.5 bbl') && sp.includes('212.3 bbl') && sp.includes('226.8 bbl'), sp);
  // save, stale, persistence
  await page.click('[data-wact="save"]'); wr = await text('#wellResults'); ok('well saved', wr.includes('Saved to results'));
  await page.fill('[data-w="spm"]', '60'); await page.click('.rail [data-screen="results"]'); let rs = await text('#root'); ok('well stale', rs.includes('STALE') && rs.includes('Well volumes and circulation'));
  ok('well no recompute button', !rs.includes('Recompute Well volumes'));
  await page.click('.rail [data-screen="well"]'); await page.fill('[data-w="spm"]', '50');
  await page.waitForTimeout(500); /* typed values are written 250 ms after the last key */
  await page.reload(); await page.waitForSelector('.app'); await page.click('.rail [data-screen="well"]'); wr = await text('#wellResults'); ok('well persists', wr.includes('1,396.3 bbl'));
  // validation: pipe longer than hole
  await page.fill('[data-w="string.0.len"]', '20000'); wr = await text('#wellResults'); ok('well string too long', wr.includes('longer than the hole')); await page.fill('[data-w="string.0.len"]', '8000');
  // table selection fills OD and ID
  await page.click('[data-wact="addcomp"]'); const nn = (await page.$$('[data-wsel^="string."]')).length - 1; await page.selectOption('[data-wsel="string.' + nn + '"]', 't' + D.PIPE.drillPipe.findIndex((r) => r[0] === 5 && r[1] === 19.5)); ok('table fills id', (await page.inputValue('[data-w="string.' + nn + '.id"]')) === '4.276');
  await page.click('[data-wact="delcomp"][data-i="' + nn + '"]');
  // Table 7a triplex pump cross-check (normal 12 in. vs flagged 9.5 in. stroke misprint)
  let pc = await text('#pumpCheck');
  ok('pump table7a 100%', pc.includes('0.1231 bbl/stk') && pc.includes('0.11697 bbl/stk') && !pc.includes('Check the stroke'), pc);
  await page.fill('[data-w="pump.stroke"]', '9.5');
  pc = await text('#pumpCheck'); wr = await text('#wellResults');
  ok('pump table7a 9.5 warn', pc.includes('9.25 in. stroke') && pc.includes('0.0949 bbl/stk') && pc.includes('0.0975 bbl/stk') && wr.includes('Check the stroke'), pc);
  await page.fill('[data-w="pump.stroke"]', '12');
  // [API] casing and open-hole additions
  const csgOpts = await page.$$eval('[data-wsel="holes.0"] option', (os) => os.map((o) => o.textContent));
  ok('api casing opts', csgOpts.some((x) => x.includes('7 in., 29 lb/ft, ID 6.184 [API]')), csgOpts.slice(-5).join('|'));
  const ohOpts = await page.$$eval('[data-wsel="holes.2"] option', (os) => os.map((o) => o.textContent));
  ok('api openhole opts', ohOpts.some((x) => x.includes('26 in. (26) [API]')), ohOpts.slice(-5).join('|'));
  await page.click('[data-wact="addhole"]'); const nh = (await page.$$('[data-wsel^="holes."]')).length - 1;
  await page.selectOption('[data-wopt="holes.' + nh + '.type"]', 'casing');
  await page.selectOption('[data-wsel="holes.' + nh + '"]', 't' + D.PIPE.casing.findIndex((r) => r[0] === 7 && r[1] === 29));
  ok('api casing fills id', (await page.inputValue('[data-w="holes.' + nh + '.id"]')) === '6.184');
  await page.click('[data-wact="delhole"][data-i="' + nh + '"]');
  // BHA tool components (MWD/LWD, Mud motor/RSS, Stabilizer/Jar/Sub)
  const kindOpts = await page.$$eval('[data-wopt="string.0.kind"] option', (os) => os.map((o) => o.textContent));
  ok('bha kind opts', ['MWD / LWD tool', 'Mud motor / RSS', 'Stabilizer / Jar / Sub'].every((x) => kindOpts.includes(x)), kindOpts.join('|'));
  await page.click('[data-wact="addcomp"]'); const nb = (await page.$$('[data-wsel^="string."]')).length - 1;
  await page.selectOption('[data-wopt="string.' + nb + '.kind"]', 'mwd');
  await page.selectOption('[data-wsel="string.' + nb + '"]', 't' + D.PIPE.bhaOds.indexOf(4.75));
  ok('bha od preset fills', (await page.inputValue('[data-w="string.' + nb + '.od"]')) === '4.75');
  await page.fill('[data-w="string.' + nb + '.id"]', '2.25');
  await page.fill('[data-w="string.' + nb + '.toolName"]', 'MWD + LWD');
  await page.fill('[data-w="string.' + nb + '.len"]', '100');
  await page.fill('[data-w="string.2.len"]', '900');
  wr = await text('#wellResults');
  ok('bha well note & name', (await text('.main')).includes('Internal ΔP across MWD/LWD sensors') && wr.includes('MWD + LWD (4 3/4 in.)'), wr.slice(-300));
  await page.click('[data-wact="delcomp"][data-i="' + nb + '"]');
  await page.fill('[data-w="string.2.len"]', '1000');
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
  await page.screenshot({ path: path.join(TMP, 'ui_results.png') });
  // Version 3: Hydraulics and ECD screen (blank pump + override + MD label refresh + MWD warning + V3-2..V3-5)
  await page.click('.rail [data-screen="well"]');
  await page.click('[data-wact="addcomp"]'); const nb2 = (await page.$$('[data-wsel^="string."]')).length - 1;
  await page.selectOption('[data-wopt="string.' + nb2 + '.kind"]', 'mwd');
  await page.selectOption('[data-wsel="string.' + nb2 + '"]', 't' + D.PIPE.bhaOds.indexOf(4.75));
  await page.fill('[data-w="string.' + nb2 + '.id"]', '2.25');
  await page.fill('[data-w="string.' + nb2 + '.toolName"]', 'MWD + LWD');
  await page.fill('[data-w="string.' + nb2 + '.len"]', '100');
  await page.fill('[data-w="string.2.len"]', '900');
  await page.fill('[data-w="pump.liner"]', '');
  await page.click('.rail [data-screen="hyd"]');
  ok('hyd title', (await text('h1')).includes('Hydraulics and ECD'));
  ok('hyd md shown with blank pump', (await text('#hydMdText')).includes('17,800 ft MD'), await text('#hydMdText'));
  let hr = await text('#hydResults');
  ok('hyd blank pump error + nav btn', hr.includes('Enter the liner ID and stroke length') && (await page.$('#hydResults [data-act="nav"][data-screen="well"]')) !== null, hr.slice(0, 300));
  ok('ecd takes MW from the Mud Test', (await text('#hydMw')).includes('16.00 ppg') && (await page.$('[data-h="mw"]')) === null && (await page.$('[data-h="tvd"]')) === null, await text('.body'));
  const setTvd = async (v) => { await page.click('.rail [data-screen="well"]'); await page.fill('[data-w="tvd"]', v); await page.click('.rail [data-screen="hyd"]'); };
  await setTvd('17800'); await page.click('[data-hact="typetest"]'); ok('typing starts from the Mud Test value', (await page.inputValue('[data-h="mw"]')) === '16');
  await page.fill('[data-h="q"]', '335'); await page.fill('[data-h="mw"]', '12.8');
  await page.fill('[data-h="r600"]', '53'); await page.fill('[data-h="r300"]', '34');
  hr = await text('#hydResults');
  ok('hyd override runs + md live', (await text('#hydMdText')).includes('17,800 ft MD') && (await text('[data-hbadge="q"]')) === 'USER' && /ECD at [\d,]+ ft TVD/.test(hr), hr.slice(0, 300));
  ok('hyd mwd vendor dp warn', hr.includes('String includes MWD/LWD or mud motor/RSS'), hr.slice(0, 500));
  await setTvd('19000'); hr = await text('#hydResults');
  ok('hyd tvd>md blocked', hr.includes('cannot be greater than measured depth MD'), hr.slice(0, 300));
  await page.click('[data-hact="usetest"]');
  ok('hyd back to the Mud Test', (await text('#hydMw')).includes('16.00 ppg'));
  // Set up exact V3-2 well using M-I + [API] table sizes
  await page.click('.rail [data-screen="well"]');
  while ((await page.$$('[data-wact="delhole"]')).length) await page.click('[data-wact="delhole"]');
  while ((await page.$$('[data-wact="delcomp"]')).length) await page.click('[data-wact="delcomp"]');
  await addH('t' + D.PIPE.casing.findIndex((r) => r[0] === 9.625 && r[1] === 40), null, '0', '10786', { type: 'casing' });
  await addH('t' + D.PIPE.openHole.indexOf(8.625), null, '10786', '12031', { type: 'open' });
  await page.click('[data-wact="addcomp"]');
  await page.selectOption('[data-wsel="string.0"]', 't' + D.PIPE.drillPipe.findIndex((r) => r[0] === 4.5 && r[1] === 16.6));
  await page.fill('[data-w="string.0.len"]', '11641');
  await page.click('[data-wact="addcomp"]');
  await page.selectOption('[data-wopt="string.1.kind"]', 'dc');
  await page.selectOption('[data-wsel="string.1"]', 't' + D.PIPE.collar.findIndex((r) => r[0] === 7 && r[1] === 117));
  await page.fill('[data-w="string.1.len"]', '390');
  await page.fill('[data-w="pump.liner"]', '6.5');
  await page.click('.rail [data-screen="hyd"]');
  ok('hyd v3-2 md', (await text('#hydMdText')).includes('12,031 ft MD'));
  await setTvd('12031'); if (await page.$('[data-hact="typetest"]')) await page.click('[data-hact="typetest"]'); await page.fill('[data-h="mw"]', '12.8'); await page.fill('[data-h="q"]', '335');
  await page.fill('[data-h="r600"]', '53'); await page.fill('[data-h="r300"]', '34'); await page.fill('[data-h="r100"]', '21'); await page.fill('[data-h="r3"]', '8');
  await page.selectOption('#surfCase', '3');
  await page.fill('[data-h="nozzles"]', '3x11'); await page.fill('[data-h="bitDia"]', '');
  await page.fill('[data-h="spp"]', '3000'); await page.fill('[data-h="targetDp"]', '1950');
  hr = await text('#hydResults');
  ok('hyd v3-2 hydro & losses', hr.includes('8,008 psi') && hr.includes('41.54 psi') && hr.includes('1,070.67 psi') && hr.includes('222.32 psi'), hr.slice(0, 700));
  ok('hyd v3-2 crit vel', hr.includes('Vc 228.0') && hr.includes('Qc 538 gpm') && hr.includes('Vc 266.6') && hr.includes('Qc 277 gpm'), hr);
  ok('hyd v3-5 ecd', hr.includes('13.155 ppg') && hr.includes('standard formula drops'), hr.slice(0, 300));
  ok('hyd v3-3 bit', hr.includes('0.2784 in²') && hr.includes('1,706.7 psi') && hr.includes('386.0 ft/s') && hr.includes('333.5 hp') && hr.includes('5.71 hp/in²') && hr.includes('857 lb'), hr.slice(0, 900));
  ok('hyd v3-4 tfareq', hr.includes('0.2605 in²'), hr.slice(0, 900));
  ok('hyd v4 nozzle opt list', hr.includes('Bit nozzle suggestions (3 jets)') && hr.includes('11, 11, 10') && hr.includes('0.2623 in²') && hr.includes('12, 10, 10'), hr);
  await page.click('[data-hact="usenozzles"][data-noz="11, 11, 10"]');
  ok('hyd v4 use nozzles', (await page.inputValue('[data-h="nozzles"]')) === '11, 11, 10' && (await text('#hydResults')).includes('1,922.7 psi'), (await text('#hydResults')).slice(0, 500));
  await page.selectOption('#nozGoal', 'imp50');
  ok('hyd v4 imp50 goal', (await text('#hydResults')).includes('50% of SPP (Max Impact)') && (await text('#hydResults')).includes('1,500 psi'));
  await page.selectOption('#nozGoal', 'target'); await page.fill('[data-h="nozzles"]', '3x11'); hr = await text('#hydResults');
  ok('hyd v3 advisories', hr.includes('above 5.0') && hr.includes('below 65%') && hr.includes('turbulent') && hr.includes('Quick estimate') && hr.includes('not an approved procedure'), hr);
  await page.click('[data-hact="working"]'); hr = await text('#hydResults');
  ok('hyd working shown', hr.includes('The working') && hr.includes('Hydrostatic = 0.052'));
  await page.click('[data-hact="working"]');
  await page.click('[data-hact="save"]'); hr = await text('#hydResults');
  ok('hyd saved', hr.includes('Saved to results as calc_0005'), hr.slice(0, 400));
  // Version 4.0: Swab and surge UI (open vs closed, margins, save, STALE)
  await page.fill('[data-h="ssSec"]', '45');
  ok('hyd v4 ss asks end', (await text('#hydResults')).includes('Choose open end or closed end'));
  await page.selectOption('#ssEnd', 'open'); hr = await text('#hydResults');
  ok('hyd v4 ss open', hr.includes('180.0 ft/min') && hr.includes('±137.0 psi') && hr.includes('±0.219 ppg') && hr.includes('12.581 ppg') && hr.includes('13.019 ppg'), hr.slice(-800));
  await page.selectOption('#ssEnd', 'closed'); await page.fill('[data-h="ssPP"]', '12.55'); await page.fill('[data-h="ssFG"]', '13.10');
  hr = await text('#hydResults');
  ok('hyd v4 ss closed + warn + safe', hr.includes('±184.1 psi') && hr.includes('12.506 ppg') && hr.includes('risk of swabbing') && hr.includes('Minimum safe trip time'), hr.slice(-900));
  await page.click('[data-hact="saveswab"]');
  ok('hyd v4 ss saved', (await text('#hydResults')).includes('Saved to results as calc_0006'));
  await page.fill('[data-h="q"]', '350');
  await page.click('.rail [data-screen="results"]'); rs = await text('#root');
  const swabRow = await page.$eval('.lst .li:first-child', (el) => el.textContent);
  ok('hyd stale but swab still current on q change', rs.includes('STALE') && rs.includes('Hydraulics and ECD (Power Law)') && swabRow.includes('Swab and surge') && swabRow.includes('CURRENT') && !rs.includes('Recompute Hydraulics'), swabRow);
  await page.click('.rail [data-screen="hyd"]'); await page.fill('[data-h="ssSec"]', '50');
  await page.click('.rail [data-screen="results"]');
  const swabRowStale = await page.$eval('.lst .li:first-child', (el) => el.textContent);
  ok('swab stale on trip speed change', swabRowStale.includes('Swab and surge') && swabRowStale.includes('STALE'), swabRowStale);
  await page.click('.rail [data-screen="hyd"]'); await page.fill('[data-h="q"]', '335'); await page.fill('[data-h="ssSec"]', '45');
  await page.click('.rail [data-screen="results"]');
  // Export job file
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="exportjob"]')]);
  const f = await dl.path(); const obj = JSON.parse(fs.readFileSync(f, 'utf8'));
  ok('job file name', /^JOB-0417_\d{4}-\d\d-\d\d\.dfjob\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  ok('job checksum', (await D.verifyJob(obj)).ok === true); ok('job calcs', obj.calculations.length === 6 && obj.schema === 'dfjob/1');
  ok('job has hyd + swab calcs', obj.calculations.some((c) => c.type === 'hydraulics.powerLaw') && obj.calculations.some((c) => c.type === 'hydraulics.swabSurge'));
  ok('job history', obj.calculations[0].history.length === 1);
  // XLSX
  const [dx] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="exportxlsx"]')]); fs.copyFileSync(await dx.path(), path.join(TMP, 'ui_export.xlsx')); ok('xlsx name', dx.suggestedFilename().endsWith('.xlsx'));
  // PDF sheet content
  // contamination, in its own page so the job above is untouched
  { const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } }), q = await c2.newPage(); q.on('pageerror', (e) => errors.push(e.message)); await q.goto(URL); await q.waitForSelector('.app'); const res = () => q.innerText('#results');
    await q.click('.tabs [data-screen="sample"]'); for (const [k, v] of [['s\\.MW', '10'], ['s\\.water', '85'], ['s\\.oil', '0'], ['s\\.solids', '15'], ['s\\.Pm', '1.2'], ['s\\.Pf', '0.6'], ['s\\.pH', '12']]) await q.fill('#f_' + k, v); await q.click('[data-act="savesample"]');
    await tool(q, 'mud'); await q.click('[data-act="tab"][data-tab="contam"]'); ok('con asks for data', /Enter .*active volume|Enter .*volume/.test(await res()), await res()); await q.fill('#f_V1', '1000'); await q.click('[data-act="consample"]');
    ok('con filled from sample', (await q.inputValue('#f_con\\.Pm')) === '1.2' && (await q.inputValue('#f_con\\.water')) === '85'); let t = await res(); ok('con cement bicarbonate', t.includes('0.203 lb/bbl') && t.includes('Do not use soda ash') && t.includes('for review'), t.slice(0, 300));
    await q.selectOption('#conReagent', 'sapp'); t = await res(); ok('con SAPP both factors', t.includes('0.269 lb/bbl') && t.includes('0.206 lb/bbl'), t.slice(0, 400)); await q.click('[data-act="save"]'); await q.selectOption('#conType', 'carbonate'); await q.fill('#f_con\\.CO3', '3000'); await q.fill('#f_con\\.pH', '9'); await q.press('#f_con\\.pH', 'Tab'); ok('con purity follows pH: lime', (await q.innerText('#conPurity')).includes('lime') && !(await q.innerText('#conPurity')).includes('gypsum'));
    await q.fill('#f_con\\.pH', '11'); await q.press('#f_con\\.pH', 'Tab'); ok('con purity follows pH: both', (await q.innerText('#conPurity')).includes('gypsum') && (await q.innerText('#conPurity')).includes('lime'));
    await q.selectOption('#conType', 'cement'); ok('con reagent remembered', (await q.inputValue('#conReagent')) === 'sapp'); await q.selectOption('#conReagent', 'bicarb'); await q.fill('#f_con\\.Pm', '2'); await q.press('#f_con\\.Pm', 'Tab'); await q.click('.tabs [data-screen="results"]'); ok('con stale', (await q.locator('.st-old').count()) === 1); await q.click('[data-act="recompute"]'); await q.click('[data-act="confirmrecompute"]'); t = await q.innerText('.main'); ok('con recompute keeps SAPP', t.includes('SAPP') && (await q.locator('.st-old').count()) === 0, t.slice(0, 400));
    await q.click('.tabs [data-screen="job"]'); await q.click('[data-act="mudtype"][data-t="oil"]'); await tool(q, 'mud'); ok('con refuses oil mud', (await res()).includes('water-based mud only')); ok('con no sideways scroll', (await q.evaluate(() => document.documentElement.scrollWidth)) <= 390); await c2.close(); }
  // hole cleaning
  { const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } }), q = await c2.newPage(); q.on('pageerror', (e) => errors.push(e.message)); await q.goto(URL); await q.waitForSelector('.app');
    await q.evaluate(() => { const S = window.DFA.S; S.job.well = { tvd: '10000', holes: [{ type: 'casing', sel: 'custom', id: '8.681', top: '0', bottom: '10000', washout: '', caliper: '' }], string: [{ kind: 'dp', sel: 'custom', od: '5', id: '4.276', len: '10000', tj: {} }], pump: { mode: 'direct', output: '0.1194', liner: '', stroke: '', eff: '96.5' }, spm: '80', surface: { mode: 'direct', volume: '', pits: [] }, tjOn: false }; S.screen = 'hyd'; window.DFA.render(); });
    for (const [k, v] of [['mw', '12'], ['r600', '53'], ['r300', '34'], ['r100', '20'], ['r3', '6'], ['bitDia', '8.5']]) await q.fill('[data-h="' + k + '"]', v); await q.click('[data-hact="save"]'); ok('hc hidden until used', (await q.locator('#hcResult').count()) === 0);
    await q.fill('[data-hc="rop"]', '60'); ok('hc asks for cuttings', (await q.innerText('#hcResult')).includes('cutting diameter')); await q.fill('[data-hc="dc"]', '0.25'); await q.fill('[data-hc="th"]', '0.125'); await q.fill('[data-hc="r6"]', '8'); let t = await q.innerText('#hcResult'); ok('hc result', t.includes('Good hole cleaning') && t.includes('9.4 ft/min') && t.includes('ECD with cuttings') && t.includes('for review'), t.slice(0, 500));
    await q.click('[data-hcact="save"]'); await q.fill('[data-hc="angle"]', '45'); t = await q.innerText('#hcResult'); ok('hc rated at 45', t.includes('Poor hole cleaning') && t.includes('cuttings bed') && !t.includes('Not judged'), t.slice(0, 400)); ok('hc no sideways scroll', (await q.evaluate(() => document.documentElement.scrollWidth)) <= 390);
    /* stuck pipe on the same well */
    await tool(q, 'hole'); ok('seven tabs fit', (await q.locator('.tabs .tab').count()) === 7 && (await q.evaluate(() => [...document.querySelectorAll('.tabs .tab')].every((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= 390.5) && document.documentElement.scrollWidth <= 390)));
    for (const w of [390, 360]) { await q.setViewportSize({ width: w, height: 844 }); ok('tab names fit at ' + w, await q.evaluate((w) => [...document.querySelectorAll('.tabs .tab')].every((e, i, a) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(), n = a[i + 1]; if (n) { r.selectNodeContents(n); if (r.getBoundingClientRect().left < b.right + 2) return false; } return b.left >= 0 && b.right <= w && b.height < 60; }) && document.documentElement.scrollWidth <= w, w)); } await q.setViewportSize({ width: 390, height: 844 });
    await q.click('[data-stact="go"][data-id="force"]'); ok('button jumps to pull needed', await q.evaluate(() => { const t = document.querySelector('#card_force').getBoundingClientRect().top; return t > -5 && t < 300; })); ok('every screen has a title', await q.evaluate(() => { const S = window.DFA.S, k = S.screen; const r = [...document.querySelectorAll('.tabs .tab, .rail .nav-i')].map((e) => e.dataset.screen).every((x) => { S.screen = x; window.DFA.render(); return !/undefined/.test(document.querySelector('h1.title').textContent + document.querySelector('.body').textContent); }); S.screen = k; window.DFA.render(); return r; })); ok('pull card name', (await q.innerText('#card_force h2')).startsWith('Pull needed'));
    for (const [k, v] of [['before', 'still'], ['move', 'no'], ['rotate', 'no'], ['circ', 'free']]) await q.selectOption('[data-st="' + k + '"]', v); ok('stuck cause', (await q.innerText('#st_mech')).includes('Most likely: differential sticking'));
    for (const [k, v] of [['load1', '200000'], ['load2', '250000'], ['s1', '30'], ['s2', '30.4']]) await q.fill('[data-st="' + k + '"]', v); ok('free point shown', (await q.innerText('#st_free')).includes('Free down to about 7,9'), await q.innerText('#st_free')); await q.click('[data-stact="usefree"]'); ok('free point used for pill', /^79\d\d$/.test(await q.inputValue('[data-st="top"]')));
    ok('pull card uses ECD screen mud weight', (await q.getAttribute('[data-st="mw"]', 'placeholder')) === 'auto: 12'); await q.selectOption('[data-st="mud"]', 'wbm'); for (const [k, v] of [['pp', '10'], ['tvd', '9800'], ['len', '30'], ['cake', '0.125']]) await q.fill('[data-st="' + k + '"]', v); ok('pull range', /About [\d,]+ to [\d,]+ lb/.test(await q.innerText('#st_force')), await q.innerText('#st_force'));
    await q.fill('[data-st="top"]', '9500'); await q.fill('[data-st="pw"]', '12'); ok('pill sized', /Mix \d+\.\d bbl/.test(await q.innerText('#st_pill'))); for (const n of ['mech', 'free', 'force', 'pill']) await q.click('#st_' + n + ' [data-stact="save"]'); const sv = await q.evaluate(() => window.DFA.S.job.calculations.slice(-4).map((c) => c.title + '|' + window.DFA.isStale(c) + '|' + Object.keys(c.inputs).length)); ok('stuck saved, current', sv.length === 4 && sv.every((x) => /^Stuck pipe: .*\|false\|[4-9]/.test(x)), sv.join(' ; '));
    await q.fill('[data-st="pw"]', '8'); ok('stuck stale after a change', await q.evaluate(() => window.DFA.isStale(window.DFA.S.job.calculations.slice(-1)[0]))); ok('light pill stops', (await q.innerText('#st_pill')).includes('STOP') === false && (await q.innerText('#st_pill')).includes('migrates')); await q.fill('[data-st="pp"]', '11.9'); { const z = await q.innerText('#st_pill'); ok('light pill below formation pressure: STOP', z.includes('STOP') && !z.includes('—'), z); } ok('no blank value on the screen', !(await q.innerText('.body')).includes('— ')); await q.evaluate(() => { window.DFA.S.job.calculations.splice(-4); });
    ok('old turbulent ECD is stale', await q.evaluate(() => { const c = JSON.parse(JSON.stringify(window.DFA.S.job.calculations[0])); const a = window.DFA.isStale(c); c.formulaVersion = '1.0'; const b = window.DFA.isStale(c); c.results.annSegments[0].regime = 'turbulent'; return !a && !b && window.DFA.isStale(c); }));
    /* sample time and stuck pipe must not share data */
    { const keep = await q.evaluate(() => { window.__n = window.DFA.S.job.samples.length; return JSON.stringify(window.DFA.S.job.stuck); }); await q.selectOption('[data-st="circ"]', 'no'); await q.selectOption('[data-st="circ"]', 'free'); await q.fill('[data-st="tvd"]', '12'); ok('stuck pipe leaves the sample time alone', (await q.evaluate(() => window.DFA.S.sampleTime)) === '');
      await q.evaluate((k) => { const A = window.DFA; A.S.job.stuck = JSON.parse(k); A.render(); }, keep); await q.click('#st_mech [data-stact="save"]'); await q.click('.tabs [data-screen="sample"]'); await q.fill('#sTime', '2026-12-22T10:00'); ok('sample time leaves stuck pipe alone', await q.evaluate(() => !('1' in window.DFA.S.job.stuck) && !window.DFA.isStale(window.DFA.S.job.calculations.slice(-1)[0]))); ok('old mixed data does not make a result stale', await q.evaluate(() => { const A = window.DFA, j = A.S.job; j.stuck['1'] = '2026-12-22T10:00'; const r = !A.isStale(j.calculations.slice(-1)[0]); delete j.stuck['1']; return r; }));
      await q.evaluate(() => { window.DFA.S.sampleTime = 'free'; }); await q.fill('[data-reg="s.MW"]', '12'); await q.click('[data-act="savesample"]'); ok('bad sample time is refused, no crash', (await q.innerText('.body')).includes('valid test time') && (await q.evaluate(() => window.DFA.S.job.samples.length === window.__n))); await q.evaluate(() => { const A = window.DFA; A.S.sampleTime = ''; A.S.job.calculations.pop(); A.S.notice = null; }); }
    { const src = ['app3', 'app4', 'app5', 'app6', 'app7', 'app8', 'app9', 'app10', 'app11', 'app12', 'app13', 'app14', 'app15', 'app16'].map((f) => fs.readFileSync(path.resolve(__dirname, '../src/' + f + '.js'), 'utf8')), own = src.map((s) => new Set([...s.matchAll(/<(?:input|select)[^>]*? data-([a-z]+)="/g)].map((m) => m[1]).concat([...s.matchAll(/ data-(st|ls|hc|h|w|stime|jl|reg|la|rng|g|cur|ks|ksact)="/g)].map((m) => m[1]))));
      const shared = ['q']; let clash = ''; own.forEach((a, i) => own.slice(i + 1).forEach((b) => a.forEach((k) => { if (b.has(k) && !shared.includes(k)) clash += k + ' '; }))); ok('no two screens share an input tag', clash === '', clash); }
    /* losses on the same well */
    await q.evaluate(() => { const h = window.DFA.S.job.hyd; window.__keep = JSON.stringify(h); h.ssPP = ''; h.ssFG = ''; }); await tool(q, 'loss');
    await q.selectOption('[data-ls="returns"]', 'some'); await q.selectOption('[data-ls="mud"]', 'wbm'); for (const [k, v] of [['vol', '20'], ['min', '30']]) await q.fill('[data-ls="' + k + '"]', v); ok('loss class', (await q.innerText('#ls_sev')).includes('Partial loss, 40.0 bbl/hr')); ok('pill LCM filled from the class', (await q.getAttribute('[data-ls="conc"]', 'placeholder')) === 'auto: 15');
    for (const [k, v] of [['tvd', '9000'], ['pp', '9']]) await q.fill('[data-ls="' + k + '"]', v); await q.locator('#lcard_zone [data-ls="level"]').fill('600'); ok('static level on both cards', (await q.inputValue('#lcard_sev [data-ls="level"]')) === '600'); ok('zone mud weight', (await q.innerText('#ls_zone')).includes('About 11.20 ppg'), await q.innerText('#ls_zone')); ok('squeeze', (await q.innerText('#ls_sq')).includes('Not above 500 psi')); await q.fill('[data-ls="pp"]', '11.5'); { const n = await q.innerText('#lcard_zone'); ok('losses: clear names', n.includes('Current MW, ppg') && n.includes('Pore pressure, ppg') && !/Formation, |(^|\n)Mud weight, /.test(n)); } ok('losses: STOP shown', (await q.innerText('#ls_zone')).includes('STOP'));
    for (const [k, v] of [['top', '9000'], ['bottom', '9100'], ['sack', '50'], ['gunk', '69.5']]) await q.fill('[data-ls="' + k + '"]', v); ok('pill result', (await q.innerText('#ls_pill')).includes('100 bbl with 15.0 lb/bbl') && (await q.innerText('#ls_pill')).includes('15 sacks')); ok('gunk result', (await q.innerText('#ls_gunk')).includes('200 sacks of 100 lb')); { await q.fill('[data-ls="top"]', ''); await q.fill('[data-ls="vol"]', ''); const g = async (k) => q.getAttribute('[data-ls="' + k + '"]', 'placeholder'); ok('auto hints clear with their source', (await g('conc')) === 'e.g. 20' && (await g('place')) === 'zone top', await g('conc') + '|' + await g('place')); await q.fill('[data-ls="top"]', '9000'); await q.fill('[data-ls="vol"]', '20'); } ok('losses: no blank value', !/— |NaN|undefined/.test(await q.innerText('.body')));
    for (const n of ['sev', 'zone', 'pill', 'gunk', 'sq']) await q.click('#ls_' + n + ' [data-lsact="save"]'); const lv = await q.evaluate(() => window.DFA.S.job.calculations.slice(-5).map((c) => c.title + '|' + window.DFA.isStale(c) + '|' + Object.keys(c.inputs).length)); ok('losses saved, current', lv.every((x) => /^Losses: .*\|false\|[2-9]/.test(x)) && lv.includes('Losses: LCM pill|false|7'), lv.join(' ; ')); await q.selectOption('[data-ls="method"]', 'light'); await q.fill('[data-ls="lvol"]', '30'); await q.fill('[data-ls="light"]', '8.4'); ok('light weight box named', (await q.innerText('#lcard_zone')).includes('Light weight, ppg')); ok('light fluid method', (await q.innerText('#ls_zone')).includes('Height of the light fluid')); { const st = (await q.evaluate(() => window.DFA.S.job.calculations.slice(-5).map((c) => window.DFA.isStale(c)))).join(); ok('losses: only the changed card is stale', st === 'false,true,false,false,false', st); } ok('losses fit the phone', (await q.evaluate(() => document.documentElement.scrollWidth)) <= 390); await q.evaluate(() => { window.DFA.S.job.calculations.splice(-5); window.DFA.S.job.hyd = JSON.parse(window.__keep); });
    const st = await q.evaluate(() => window.DFA.S.job.calculations.map((c) => c.title + ':' + window.DFA.isStale(c))); ok('hc edit does not make ECD stale', st[0].endsWith(':false') && st[1].endsWith(':true'), st.join('|')); await q.click('.tabs [data-screen="results"]'); ok('hc no recompute button', (await q.locator('[data-act="recompute"]').count()) === 0); await c2.close(); }
  // PDF is a real file made by the app; the print service is never called
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  { const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="exportpdf"]')]); const f = path.join(TMP, 'sheet.pdf'); await dl.saveAs(f); const raw = fs.readFileSync(f, 'latin1');
    ok('pdf name', /^JOB-0417_\d{4}-\d\d-\d\d\.pdf$/.test(dl.suggestedFilename()), dl.suggestedFilename()); ok('pdf file', raw.startsWith('%PDF-1.4') && raw.trim().endsWith('%%EOF'));
    ok('pdf content', raw.includes('Calculation sheet') && raw.includes('JOB-0417') && raw.includes('not an approved procedure') && raw.includes('Weight-up with barite')); ok('no print service', (await page.evaluate(() => window.__printed)) === 0); }
  // Reload persistence
  await page.reload(); await page.waitForSelector('.app');
  await page.click('.rail [data-screen="results"]'); r = await text('.main'); ok('persisted calcs', r.includes('Weight-up with barite') && r.includes('Solids analysis'), r.slice(0,300));
  await page.click('.rail [data-screen="job"]'); ok('persisted label', (await page.inputValue('#jobLabel')) === 'JOB-0417', await page.inputValue('#jobLabel'));
  // Learning screens are gone until the new section is built; a practice file must still never enter a real job
  ok('no learning switch', (await page.$('[data-act="mode"]')) === null && !/Practice|PRACTICE/.test(await text('.app')));
  const pobj = await D.sealJob(Object.assign(JSON.parse(JSON.stringify(obj)), { workspace: 'practice', label: 'PRACTICE-1' }));
  // Import guards
  const realPath = path.join(TMP, 'real.dfjob.json'), tamPath = path.join(TMP, 'tam.dfjob.json'), pracPath = path.join(TMP, 'practice.dfjob.json');
  fs.writeFileSync(realPath, JSON.stringify(obj)); page.on('dialog', (d) => d.accept());
  const tam = JSON.parse(JSON.stringify(obj)); tam.label = 'TAMPERED'; fs.writeFileSync(tamPath, JSON.stringify(tam));
  await page.click('.rail [data-screen="job"]'); await page.setInputFiles('#importFile', tamPath); await page.waitForTimeout(300); ok('import tamper', (await text('.main')).includes('checksum does not match'));
  fs.writeFileSync(pracPath, JSON.stringify(pobj)); await page.setInputFiles('#importFile', pracPath); await page.waitForTimeout(300); ok('import guard practice->real', (await text('.main')).includes('Practice files cannot be imported'));
  await page.setInputFiles('#importFile', realPath); await page.waitForTimeout(400); ok('import ok', (await text('.main')).includes('imported and verified'));
  // Version 4.1: Dark mode, Multi-Job manager, Reference & Unit Converter, Tier-0 fixes
  await page.click('[data-act="theme"][data-th="dark"]');
  ok('v4.1 dark mode set', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark');
  await page.click('[data-act="theme"][data-th="light"]');
  ok('v4.1 light mode restored', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'light');
  await page.click('.rail [data-screen="ref"]');
  ok('v4.1 ref title', (await text('h1')).includes('Reference & units'));
  await page.fill('#refVal', '12.8');
  let rc = await text('#refConvOut');
  ok('v4.1 conv density', rc.includes('1.5339') && rc.includes('0.6656'), rc);
  await page.fill('#refPipeQ', '6.184');
  let rp = await text('#refPipeOut');
  ok('v4.1 pipe search api', rp.includes('6.184') && rp.includes('29') && rp.includes('API'), rp);
  await page.selectOption('#refSalt', 'CaCl2');
  ok('v4.1 salt table CaCl2', (await text('#refSaltOut')).includes('CaCl2)') && (await text('#refSaltOut')).includes('CaCl2'));
  await page.click('.rail [data-screen="job"]');
  await page.click('[data-act="clonejob"]');
  ok('v4.1 multi-job clone', (await page.inputValue('#jobLabel')).includes('(copy)') && (await text('.main')).includes('Saved jobs (2)'));
  await page.click('[data-act="switchjob"]');
  ok('v4.1 multi-job switch back', (await page.inputValue('#jobLabel')) === 'JOB-0417');
  await page.click('[data-act="deljob"]');
  ok('v4.1 multi-job delete', (await text('.main')).includes('Saved jobs (1)'));
  // Version 5.0: Pipe Slugging, OWR Adjust, Pilot Test, 6-Speed Fann Sample + Timers, Shoe TVD & SVG visuals
  await page.click('.rail [data-screen="mud"]');
  await page.click('[data-act="tab"][data-tab="slug"]');
  await page.fill('#f_W1', '12'); await page.fill('#f_slug\\.Ws', '14'); await page.fill('#f_slug\\.Ldry', '200'); await page.fill('#f_slug\\.pipeId', '3.826');
  r = await text('#results');
  ok('v5 slug ui', r.includes('17.1 bbl') && r.includes('1,200 ft') && r.includes('2.8 bbl') && (await text('.main')).includes('Weighting material SG (for building slug)'), r.slice(0, 400));
  await page.selectOption('#agentSel', 'caco3'); r = await text('#results');
  ok('v5.1 slug caco3', r.includes('calcium carbonate (SG 2.80)') && r.includes('1 MT calcium carbonate bag'), r.slice(0, 500));
  await page.selectOption('#agentSel', 'barite');
  await page.click('[data-act="tab"][data-tab="owr"]');
  await page.fill('#f_V1', '500'); await page.fill('#f_owr\\.oil', '56'); await page.fill('#f_owr\\.water', '24'); await page.fill('#f_owr\\.target', '80');
  r = await text('#results');
  ok('v5 owr ui', r.includes('200.0 bbl') && r.includes('700.0 bbl') && r.includes('80.0:20.0'), r.slice(0, 400));
  await page.click('[data-act="tab"][data-tab="pilot"]');
  await page.fill('#f_pilot\\.amt', '2.5'); r = await text('#results');
  ok('v5 pilot dry ui', r.includes('2.50 lb/bbl') && r.includes('7.13 kg/m³') && r.includes('23'), r.slice(0, 400));
  await page.click('[data-act="pilotmode"][data-m="liquid"]'); await page.fill('#f_pilot\\.amt', '5'); r = await text('#results');
  ok('v5 pilot liq ui', r.includes('0.600 gal/bbl') && r.includes('300.0 gal') && r.includes('6'), r.slice(0, 400));
  await page.click('.rail [data-screen="sample"]');
  await page.fill('#f_s\\.r600', '53'); await page.fill('#f_s\\.r300', '34'); await page.fill('#f_s\\.r100', '21'); await page.fill('#f_s\\.r6', '10'); await page.fill('#f_s\\.r3', '8');
  ok('v5 sample 6-speed derived', (await text('#sampleFann')).includes('PV 19.0 cP') && (await text('#sampleFann')).includes('YP 15.0') && (await text('#sampleFann')).includes('LSYP'));
  await page.fill('#f_s\\.Pm', '2.5'); await page.fill('#f_s\\.Pf', '0.5'); await page.fill('#f_s\\.water', '60');
  ok('v5 sample excess lime', (await text('#sampleLime')).includes('0.57 lb/bbl'));
  ok('lab timers are gone', (await page.$('[data-act="ltimer"]')) === null && !/timer/i.test(await text('.main')));
  await page.click('.rail [data-screen="well"]');
  ok('v5 well svg schematic', (await page.$('#wellResults svg')) !== null);
  await page.click('.rail [data-screen="hyd"]');
  ok('shoe comes from Well', (await page.$('[data-h="shoeMD"]')) === null && /ft/.test(await text('#hydShoeMd')), await text('#hydShoeMd')); if ((await text('#hydShoeTvd')) === 'not set') { await page.click('.rail [data-screen="well"]'); await page.fill('[data-w="shoeTVD"]', '10786'); await page.click('.rail [data-screen="hyd"]'); }
  await page.fill('[data-h="shoeFG"]', '13.05');
  ok('v5 hyd shoe + mw window svg', (await text('#hydResults')).includes('ECD at casing shoe') && (await text('#hydResults')).includes('shoe fracture gradient') && (await page.$('#hydResults svg')) !== null);
  ok('no page errors', errors.length === 0, errors.join(' | '));
  ok('no requests outside the app origin', outside.length === 0, outside.join(' | '));
  // layouts
  await page.setViewportSize({ width: 390, height: 844 }); await tool(page, 'mud'); await page.screenshot({ path: path.join(TMP, 'ui_phone_mud.png'), fullPage: true });
  const hscroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); ok('phone no horizontal scroll', !hscroll);
  await page.click('.tabs [data-screen="hyd"]');
  const hscrollHyd = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); ok('phone hyd no horizontal scroll', !hscrollHyd);
  await tool(page, 'ref');
  const hscrollRef = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1); ok('phone ref no horizontal scroll', !hscrollRef);
  await page.click('.tabs [data-screen="solids"]'); await page.screenshot({ path: path.join(TMP, 'ui_phone_solids.png'), fullPage: true });
  await page.setViewportSize({ width: 1280, height: 900 }); await page.click('.rail [data-screen="solids"]'); await page.screenshot({ path: path.join(TMP, 'ui_laptop_solids.png'), fullPage: true });
  // SHA-256 fallback when Web Crypto is missing (plain http on a LAN address, for example)
  const ctx2 = await browser.newContext({ acceptDownloads: true }); await ctx2.addInitScript(() => { Object.defineProperty(window.crypto, 'subtle', { get() { return undefined; } }); });
  const p2 = await ctx2.newPage(); await p2.goto(URL); await p2.waitForSelector('.app'); await p2.fill('#jobLabel', 'NOSUBTLE'); await p2.click('.rail [data-screen="results"]');
  ok('subtle really missing', (await p2.evaluate(() => typeof crypto.subtle)) === 'undefined');
  const [d2] = await Promise.all([p2.waitForEvent('download'), p2.click('[data-act="exportjob"]')]); const o2 = JSON.parse(fs.readFileSync(await d2.path(), 'utf8'));
  ok('fallback checksum verifies with Node crypto', (await D.verifyJob(o2)).ok === true); await ctx2.close();
  console.log(pass + ' passed, ' + fail + ' failed'); await browser.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('CRASH', e.message); process.exit(2); });
