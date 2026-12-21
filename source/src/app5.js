/* Drilling Fluids App: UI part 5 (Version 3: hydrostatic pressure, ECD, bit hydraulics, Power Law pressure losses). */
(function () {
'use strict';
const A = window.DFA;
const { S, esc, fmt, parseNum, touch } = A;
const SAFE = DF.SAFETY;
const badge = (t) => '<span class="b b-' + t + '">' + t + '</span>';
const num = (t) => { const n = parseNum(t); return Number.isFinite(n) ? n : undefined; };
const row = (a, b, lab) => '<div class="res"><span>' + esc(a) + '</span><span><b>' + esc(b) + '</b> ' + badge(lab || 'C') + '</span></div>';

function defaultHyd() {
  return { mw: '', q: '', r600: '', r300: '', r100: '', r3: '', surfaceCase: '0', nozzles: '', bitDia: '', cd: '0.95', spp: '', targetDp: '', srcNote: '' };
}
function H() {
  const j = S.job;
  if (!j.hyd) j.hyd = defaultHyd();
  return j.hyd;
}
function W() {
  const j = S.job;
  if (!j.well) return null;
  return j.well;
}
function hydInp(path, v, label, extra) {
  extra = extra || {};
  return '<div class="fld"><label class="lab">' + label + (extra.badge ? ' ' + extra.badge : '') + '</label>' +
    '<input class="inp" data-h="' + path + '" value="' + esc(v == null ? '' : v) + '" inputmode="' + (extra.text ? 'text' : 'decimal') + '"' +
    ' aria-label="' + esc(label.replace(/<[^>]*>/g, '')) + '"' + (extra.ph ? ' placeholder="' + esc(extra.ph) + '"' : '') + '></div>';
}

function getWellInfo() {
  const w = W();
  if (!A.wellCompute || !w) return { error: 'Add at least one hole interval and one drill string component on Well and volumes.' };
  if (!w.holes || !w.holes.length) return { error: 'No hole interval entered yet. Add at least one casing, liner or open hole interval on Well and volumes.' };
  if (!w.string || !w.string.length) return { error: 'No drill string component entered yet. Add at least one pipe, collar or MWD/LWD component on Well and volumes.' };
  const hasQOverride = Number.isFinite(num(H().q));
  const { res } = A.wellCompute({ ignorePump: hasQOverride });
  return res.ok ? res.r : { error: res.errors[0] || 'Check incomplete fields on Well and volumes.' };
}
function effectiveQ(h, well) {
  const q = num(h.q);
  if (Number.isFinite(q)) return { q, fromWell: false };
  if (well && Number.isFinite(well.gpm)) return { q: well.gpm, fromWell: true };
  return { q: undefined, fromWell: false };
}
function effectiveBitDia(h, well) {
  const d = num(h.bitDia);
  if (Number.isFinite(d)) return { d, auto: false };
  if (well && well.segments && well.segments.length) return { d: well.segments[well.segments.length - 1].holeId, auto: true };
  return { d: undefined, auto: false };
}
function computeHyd() {
  const h = H(), w = W(), well = getWellInfo();
  const tvd = w ? num(w.tvd) : undefined;
  const mw = num(h.mw);
  const { q, fromWell } = effectiveQ(h, well && !well.error ? well : null);
  const { d: bitDia, auto: bitAuto } = effectiveBitDia(h, well && !well.error ? well : null);
  const cd = num(h.cd);
  const res = DF.hydraulicsPowerLaw({
    MW: mw, TVD: tvd, MD: well && !well.error ? well.TD : undefined,
    Q_gpm: q, R600: num(h.r600), R300: num(h.r300), R100: num(h.r100), R3: num(h.r3),
    surfaceCase: Number(h.surfaceCase || 0),
    segments: well && !well.error ? well.segments : [],
    components: well && !well.error ? well.components : [],
    nozzles: h.nozzles, bitDia, Cd: Number.isFinite(cd) ? cd : 0.95,
    spp: num(h.spp), targetDp: num(h.targetDp)
  });
  return { res, well, tvd, mw, q, fromWell, bitDia, bitAuto, cd: Number.isFinite(cd) ? cd : 0.95 };
}

function inputsCard() {
  const h = H(), w = W(), well = getWellInfo();
  const tvdStr = w && w.tvd != null ? w.tvd : '';
  const mdText = well && !well.error ? fmt(well.TD, 0) + ' ft MD' : 'not set (enter on Well and volumes)';
  const wellQ = well && !well.error && Number.isFinite(well.gpm) ? fmt(well.gpm, 1) + ' gpm from pump rate' : 'enter gpm or set pump rate on Well screen';
  const bitPh = well && !well.error && well.segments.length ? 'auto: ' + well.segments[well.segments.length - 1].holeId + ' in.' : 'e.g. 8.5';
  const cdStd = !Number.isFinite(num(h.cd)) || Math.abs(num(h.cd) - 0.95) < 1e-9;
  const hasSamples = S.job.samples && S.job.samples.length > 0;

  return '<div class="card"><h2>Hydrostatic, TVD and flow</h2>' +
    (hasSamples ? '<div class="btns"><button class="btn btn-2 sm" data-hact="fillsample">Fill MW and rheology from latest sample</button></div>' : '') +
    (h.srcNote ? '<div class="cap">' + esc(h.srcNote) + '</div>' : '') +
    '<div class="two">' +
      hydInp('mw', h.mw, 'Mud weight, ppg', { badge: badge('F'), ph: 'e.g. 12.0' }) +
      hydInp('tvd', tvdStr, 'TVD at TD, ft', { badge: badge('F'), ph: 'shared with Well screen' }) +
    '</div>' +
    '<div class="res"><span>Measured depth (from Well screen)</span><b>' + esc(mdText) + '</b></div>' +
    hydInp('q', h.q, 'Flow rate override, gpm', { badge: num(h.q) ? badge('USER') : badge('C'), ph: wellQ }) +
    '<div class="cap">Hydrostatic pressure and ECD always use TVD, never MD. TVD above MD stops the calculation.</div></div>' +
    '<div class="card"><h2>Rheology (Power Law — M-I Ch. 5 / API RP 13D)</h2>' +
      '<div class="note">Power Law only (no Bingham). Enter Fann dial readings R600 and R300; add R100 and R3 (or initial gel for R3) for the low-shear annular fit.</div>' +
      '<div class="two">' +
        hydInp('r600', h.r600, 'R600 dial', { badge: badge('L'), ph: 'e.g. 53' }) +
        hydInp('r300', h.r300, 'R300 dial', { badge: badge('L'), ph: 'e.g. 34' }) +
        hydInp('r100', h.r100, 'R100 dial (optional)', { badge: badge('L'), ph: 'e.g. 21' }) +
        hydInp('r3', h.r3, 'R3 or initial gel (optional)', { badge: badge('L'), ph: 'e.g. 8' }) +
      '</div></div>' +
    '<div class="card"><h2>Surface equipment (optional)</h2>' +
      '<div class="fld"><label class="lab" for="surfCase">Surface connection case ' + badge('STANDARD') + '</label>' +
      '<select class="sel-lg" id="surfCase" data-hsel="surfaceCase">' +
        [['0', 'None (exclude surface equipment)'], ['1', 'Case 1 (2,600 ft eq. of 3.826 in.)'], ['2', 'Case 2 (946 ft eq. of 3.826 in.)'], ['3', 'Case 3 (610 ft eq. of 3.826 in.)'], ['4', 'Case 4 (424 ft eq. of 3.826 in.)']].map((o) => '<option value="' + o[0] + '"' + (String(h.surfaceCase || '0') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') +
      '</select></div><div class="cap">Equivalent lengths from M-I manual p. 5.24 (pending page-image check).</div></div>' +
    '<div class="card"><h2>Bit hydraulics (optional)</h2>' +
      hydInp('nozzles', h.nozzles, 'Nozzles, 1/32 in.', { badge: badge('F'), text: true, ph: 'e.g. 12, 12, 12 or 3x12' }) +
      '<div class="two">' +
        hydInp('bitDia', h.bitDia, 'Bit diameter, in.', { badge: num(h.bitDia) ? badge('F') : badge('C'), ph: bitPh }) +
        hydInp('cd', h.cd, 'Discharge coefficient Cd', { badge: cdStd ? badge('STANDARD') : badge('USER'), ph: '0.95' }) +
        hydInp('spp', h.spp, 'Surface SPP, psi (optional)', { badge: badge('F'), ph: 'for %HHP at bit' }) +
        hydInp('targetDp', h.targetDp, 'Target ΔP bit, psi (optional)', { badge: badge('TARGET'), ph: 'for required TFA' }) +
      '</div></div>';
}

function summaryRows(x) {
  const rows = [
    ['Hydrostatic gradient', fmt(x.gradient_psiFt, 4) + ' psi/ft'],
    ['Hydrostatic pressure (at TVD)', fmt(x.hydrostatic_psi, 0) + ' psi'],
    ['Surface equipment loss', fmt(x.surfaceLoss_psi, 2) + ' psi'],
    ['Drill-string pipe loss (Power Law)', fmt(x.totalPipe_psi, 2) + ' psi'],
    ['Annular pressure loss (Power Law)', fmt(x.totalAnn_psi, 2) + ' psi'],
    ['ECD (at TD)', fmt(x.ECD_ppg, 3) + ' ppg'],
    ['Circulating bottomhole pressure', fmt(x.BHP_circ_psi, 1) + ' psi']
  ];
  if (x.bit) {
    rows.push(['Bit TFA (' + x.bit.nozzleCount + ' jets)', fmt(x.bit.TFA_in2, 4) + ' in²']);
    rows.push(['Nozzle jet velocity', fmt(x.bit.jetVelocity_fps, 1) + ' ft/s']);
    rows.push(['Bit pressure drop (Cd ' + fmt(x.bit.Cd, 2) + ')', fmt(x.bit.dPbit_psi, 1) + ' psi']);
    rows.push(['Bit hydraulic horsepower', fmt(x.bit.HHP_bit, 1) + ' hp']);
    if (x.bit.HSI != null) rows.push(['HSI (bit ' + fmt(x.bit.bitDia_in, 3) + ' in.)', fmt(x.bit.HSI, 2) + ' hp/in²']);
    rows.push(['Jet impact force', fmt(x.bit.impactForce_lbf, 0) + ' lb' + (x.bit.impactForce_psi != null ? ' (' + fmt(x.bit.impactForce_psi, 1) + ' psi)' : '')]);
    if (x.pctHHP_ofEst != null) rows.push(['% of estimated total at bit', fmt(x.pctHHP_ofEst, 1) + ' %']);
    if (x.bit.pctHHP_bit != null) rows.push(['% of entered SPP at bit', fmt(x.bit.pctHHP_bit, 1) + ' %']);
    if (x.bit.TFA_req_in2 != null) rows.push(['Required TFA (for ' + fmt(x.bit.targetDp_psi, 0) + ' psi)', fmt(x.bit.TFA_req_in2, 4) + ' in²']);
  }
  rows.push(['Estimated total system pressure', fmt(x.totalEstLoss_psi, 1) + ' psi']);
  return rows;
}
function workingText(x) {
  const r = x.rheology;
  let s = 'Hydrostatic = 0.052 × ' + fmt(x.MW, 2) + ' ppg × ' + fmt(x.TVD, 0) + ' ft TVD = ' + fmt(x.hydrostatic_psi, 0) + ' psi\n' +
    'Pipe Power Law: np = 3.32·log10(' + fmt(r.R600, 1) + '/' + fmt(r.R300, 1) + ') = ' + fmt(r.np, 3) + ', Kp = ' + fmt(r.Kp_poise, 3) + ' poise (' + fmt(r.Kp_cP, 1) + ' eq.cP)\n' +
    'Annular Power Law (' + r.annSource + '): na = ' + fmt(r.na, 3) + ', Ka = ' + fmt(r.Ka_poise, 2) + ' poise (' + fmt(r.Ka_cP, 1) + ' eq.cP)\n' +
    'Losses: surface ' + fmt(x.surfaceLoss_psi, 2) + ' + drillstring ' + fmt(x.totalPipe_psi, 2) + ' + annulus ' + fmt(x.totalAnn_psi, 2) + (x.bit ? ' + bit ' + fmt(x.bit.dPbit_psi, 1) : '') + ' = ' + fmt(x.totalEstLoss_psi, 1) + ' psi\n' +
    'ECD = ' + fmt(x.MW, 2) + ' + ' + fmt(x.totalAnn_psi, 2) + ' ÷ (0.052 × ' + fmt(x.TVD, 0) + ') = ' + fmt(x.ECD_ppg, 3) + ' ppg';
  if (x.bit) {
    s += '\nBit: Pbit = ' + fmt(x.MW, 2) + ' × ' + fmt(x.Q_gpm, 1) + '² ÷ (12,031 × ' + fmt(x.bit.Cd, 2) + '² × ' + fmt(x.bit.TFA_in2, 4) + '²) = ' + fmt(x.bit.dPbit_psi, 1) + ' psi\n' +
      'hp = ' + fmt(x.Q_gpm, 1) + ' × ' + fmt(x.bit.dPbit_psi, 1) + ' ÷ 1,714.3 = ' + fmt(x.bit.HHP_bit, 1) + ' hp';
  }
  return s;
}
function regimeBadge(reg) {
  const cls = reg === 'laminar' ? 'b-STANDARD' : (reg === 'turbulent' ? 'b-TYPICAL' : 'b-USER');
  return '<span class="b ' + cls + '">' + esc(reg) + '</span>';
}

function resultsHTML() {
  const { res, well } = computeHyd();
  const learning = S.mode === 'learning';
  if (well && well.error) {
    return '<div class="card"><h2>Result</h2><div class="stop"><span class="ic">!</span><span>' + esc(well.error) + '</span></div>' +
      '<div class="btns"><button class="btn btn-2" data-act="nav" data-screen="well">Go to Well and volumes</button></div></div>';
  }
  if (!res.ok) {
    return '<div class="card"><h2>Result</h2>' + res.errors.map((e) => '<div class="stop"><span class="ic">!</span><span>' + esc(e) + '</span></div>').join('') +
      '<div class="note">Enter well geometry on <b>Well and volumes</b>, then enter mud weight, TVD, flow rate and R600/R300.</div></div>';
  }
  const x = res.r;
  const hasMwdOrMotor = (x.pipeComponents || []).some((c) => /mwd|lwd|motor|rss/i.test(c.name || '')) || (W() && W().string && W().string.some((c) => c.kind === 'mwd' || c.kind === 'motor'));
  let h = '<div class="card"><h2>Hydrostatic and ECD</h2>' +
    '<div><div class="big">' + fmt(x.ECD_ppg, 3) + ' ppg</div><div class="note">Equivalent circulating density at ' + fmt(x.TVD, 0) + ' ft TVD ' + badge('C') + ' <span class="b b-TYPICAL">QUICK ESTIMATE</span></div></div>' +
    '<div>' + summaryRows(x).map((r) => row(r[0], r[1])).join('') + '</div>';
  if (hasMwdOrMotor) h += '<div class="warn"><span class="ic">!</span><span>String includes MWD/LWD or mud motor/RSS: internal tool pressure drop is not modelled by pipe-friction formulas — add vendor ΔP separately to estimate surface SPP.</span></div>';
  res.warnings.forEach((t) => { h += '<div class="warn"><span class="ic">!</span><span>' + esc(t) + '</span></div>'; });
  h += '<div class="safe"><span class="ic">i</span><span>' + esc(SAFE) + '</span></div>' +
    '<div class="btns"><button class="btn" data-hact="save">Save to results</button><button class="btn btn-2" data-hact="working">' + ((learning || S.showWorking) ? 'Hide the working' : 'Show the working') + '</button></div>';
  if (S.notice && S.notice.screen === 'hyd') h += '<div class="okb"><span class="ic">✓</span><span>' + esc(S.notice.text) + '</span></div>';
  h += '</div>';

  h += '<div class="card"><h2>Annular loss breakdown</h2>' +
    x.annSegments.map((s) => '<div class="res"><span>' + esc(fmt(s.from, 0) + '–' + fmt(s.to, 0) + ' ft, ' + s.label) + ' ' + regimeBadge(s.regime) + '<br><span class="cap">' + fmt(s.vel_fpm, 1) + ' ft/min, μe ' + fmt(s.mu_cP, 1) + ' cP, Re ' + fmt(s.Re, 0) + '</span></span><b>' + fmt(s.dP_psi, 1) + ' psi</b></div>').join('') +
    '<div class="res"><b>Total annular loss</b><b>' + fmt(x.totalAnn_psi, 1) + ' psi</b></div></div>';

  if (x.pipeComponents.length) {
    h += '<div class="card"><h2>Drill-string loss breakdown</h2>' +
      x.pipeComponents.map((c) => '<div class="res"><span>' + esc(c.name) + ' ' + regimeBadge(c.regime) + '<br><span class="cap">' + fmt(c.len, 0) + ' ft, ' + fmt(c.vel_fpm, 1) + ' ft/min, μe ' + fmt(c.mu_cP, 1) + ' cP, Re ' + fmt(c.Re, 0) + '</span></span><b>' + fmt(c.dP_psi, 1) + ' psi</b></div>').join('') +
      '<div class="res"><b>Total pipe loss</b><b>' + fmt(x.totalPipe_psi, 1) + ' psi</b></div></div>';
  }
  if (learning || S.showWorking) {
    h += '<div class="card"><h2>The working</h2><div class="wk">' + esc(workingText(x)) + '</div>' +
      (learning ? '<div class="why">Power Law constants use API RP 13D / M-I Ch. 5. Pipe uses R600/R300; annulus uses R100/R3 when entered.</div>' : '') + '</div>';
  }
  return h;
}

function hydScreen() {
  return '<div class="col">' + inputsCard() + '</div><div class="col" id="hydResults">' + resultsHTML() + '</div>';
}
function refresh() {
  const el = document.getElementById('hydResults');
  if (el) el.innerHTML = resultsHTML();
}

function saveHyd() {
  const { res } = computeHyd(); if (!res.ok) return;
  const x = res.r, h = H(), inputs = {};
  const add = (id, name, text, label) => { inputs[id] = { id, name, q: 'text', v: null, u: '', text, label: label || 'F', rev: 0 }; };
  add('h.mw', 'Mud weight', fmt(x.MW, 2) + ' ppg', 'F');
  add('h.tvd', 'TVD at TD', fmt(x.TVD, 0) + ' ft', 'F');
  if (x.MD) add('h.md', 'MD at TD', fmt(x.MD, 0) + ' ft', 'F');
  add('h.q', 'Flow rate', fmt(x.Q_gpm, 1) + ' gpm', num(h.q) ? 'USER' : 'C');
  add('h.rheo', 'Power Law rheology', 'R600 ' + x.rheology.R600 + ', R300 ' + x.rheology.R300 + (x.rheology.R100 ? ', R100 ' + x.rheology.R100 + ', R3 ' + x.rheology.R3 : ' (annulus uses R600/R300)'), 'L');
  if (x.bit) add('h.bit', 'Bit nozzles', x.bit.nozzles.join(', ') + '/32 in., Cd ' + fmt(x.bit.Cd, 2), Math.abs(x.bit.Cd - 0.95) < 1e-9 ? 'STANDARD' : 'USER');
  const rec = {
    id: 'calc_' + A.pad(++S.job.seq.calc, 4), t: new Date().toISOString(), status: 'current', history: [],
    tab: 'hyd', title: 'Hydraulics and ECD (Power Law)', type: 'hydraulics.powerLaw', formulaVersion: '1.0',
    inputs, constants: Object.assign({}, S.job.constants, { hydroK: 0.052, bitK: 12031, cd: x.bit ? x.bit.Cd : 0.95 }),
    tableVersions: { pipe: 'M-I Mud Manual Rev. A-0, Tables 2 to 6', hydraulics: 'API RP 13D / M-I Ch. 5 (Power Law)' },
    flaggedRows: [], results: x, display: { head: { big: fmt(x.ECD_ppg, 3) + ' ppg', note: 'ECD at ' + fmt(x.TVD, 0) + ' ft TVD (quick estimate)' }, rows: summaryRows(x) },
    warnings: res.warnings, safety: SAFE, rounding: { note: 'Full precision stored; values are rounded only when shown.' },
    hydSnapshot: JSON.parse(JSON.stringify({ hyd: h, well: S.job.well || {} }))
  };
  S.job.calculations.push(rec); S.selCalc = rec.id; touch();
  S.notice = { screen: 'hyd', text: 'Saved to results as ' + rec.id + '. If you change the well, TVD or hydraulics inputs later, the saved result shows STALE: save it again to update.' };
}

function fillFromSample() {
  const samples = S.job.samples;
  if (!samples || !samples.length) return;
  const s = samples[samples.length - 1], h = H();
  const f = s.fields || {};
  if (f.MW && Number.isFinite(f.MW.v)) h.mw = String(parseFloat(f.MW.v.toPrecision(6)));
  if (f.PV && Number.isFinite(f.PV.v) && f.YP && Number.isFinite(f.YP.v)) {
    const pv = f.PV.v, yp = f.YP.v, t300 = pv + yp, t600 = t300 + pv, t100 = t300 - (2 / 3) * pv;
    h.r300 = String(parseFloat(t300.toPrecision(6)));
    h.r600 = String(parseFloat(t600.toPrecision(6)));
    h.r100 = t100 > 0 ? String(parseFloat(t100.toPrecision(6))) : '';
    if (f.g10s && Number.isFinite(f.g10s.v)) h.r3 = String(parseFloat(f.g10s.v.toPrecision(6)));
    h.srcNote = 'Loaded MW, Θ300 (PV+YP), Θ600 (Θ300+PV), estimated Θ100 (Θ300−⅔·PV)' + (f.g10s ? ' and initial gel as Θ3' : '') + ' from Sample ' + s.n + '. Replace with measured dial readings when available.';
  } else {
    h.srcNote = 'Loaded MW from Sample ' + s.n + '. Enter R600 and R300 manually (sample had no PV/YP).';
  }
  touch(); A.render();
}

function onInput(ev) {
  const t = ev.target; if (!t.dataset || t.dataset.h === undefined) return;
  const k = t.dataset.h;
  if (k === 'tvd') { if (!S.job.well) S.job.well = { tvd: '', holes: [], string: [], pump: { mode: 'direct', output: '0.1194', liner: '', stroke: '', eff: '96.5' }, spm: '', surface: { mode: 'direct', volume: '', pits: [] }, tjOn: false, ops: {} }; S.job.well.tvd = t.value; }
  else { H()[k] = t.value; if (k === 'mw' || k === 'r600' || k === 'r300') H().srcNote = ''; }
  touch(); refresh();
}
function onClick(ev) {
  const t = ev.target.closest ? ev.target.closest('[data-hact]') : null; if (!t) return;
  const a = t.dataset.hact;
  if (a === 'save') { saveHyd(); A.persist(); A.render(); }
  else if (a === 'working') { S.showWorking = !S.showWorking; A.render(); }
  else if (a === 'fillsample') fillFromSample();
}
function onChange(ev) {
  const t = ev.target; if (!t.dataset || t.dataset.hsel === undefined) return;
  H()[t.dataset.hsel] = t.value; touch(); refresh();
}
document.addEventListener('input', onInput);
document.addEventListener('change', onChange);
document.addEventListener('click', onClick);
A.hydScreen = hydScreen; A.hydRefresh = refresh; A.hydCompute = computeHyd;
})();
