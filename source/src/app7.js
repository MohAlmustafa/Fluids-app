/* Drilling Fluids App: UI part 7 (hole cleaning, on the Hydraulics and ECD screen). Data in job.hc, kept apart from job.hyd so that saved ECD results do not turn STALE. */
(function () {
'use strict';
const A = window.DFA;
const { S, esc, fmt, parseNum, touch } = A;
const { U, N, uL, show, store, eg, workNote } = A.U;
const badge = (t) => '<span class="b b-' + t + '">' + t + '</span>';
const num = (t) => { const n = parseNum(t); return Number.isFinite(n) ? n : undefined; };
const DEF = { rop: '', dc: '', th: '', sg: '2.6', r6: '', angle: '', kop: '', rpm: '' };
const D = () => Object.assign({}, DEF, S.job.hc);
const snap = () => { const h = S.job.hyd || {}, w = S.job.well || {}; return JSON.parse(JSON.stringify({ hc: D(), hyd: { mw: h.mw, q: h.q, r600: h.r600, r300: h.r300, r100: h.r100, r3: h.r3, bitDia: h.bitDia, ssFG: h.ssFG }, well: w })); };
const active = () => { const d = D(); return [d.rop, d.dc, d.th].some((x) => String(x).trim() !== ''); };
function inp(k, label, o) {
  o = o || {}; return '<div class="fld"><label class="lab">' + label + ' ' + badge(o.b || 'F') + '</label><input class="inp" data-hc="' + k + '"' + (o.q ? ' data-q="' + o.q + '"' : '') + ' value="' + esc(show(o.q, D()[k])) + '" inputmode="decimal" aria-label="' + esc(label) + '" placeholder="' + esc(o.ph || '') + '"></div>';
}
function card() {
  const has = S.job.samples && S.job.samples.length;
  return '<div class="card"><h2>Hole cleaning (optional)</h2><div class="note">Rates the cleaning Good, Fair or Poor. Uses the well, mud weight, flow rate and Fann readings above.</div><div class="two">' +
    inp('rop', 'ROP, ' + uL('rop'), { q: 'rop', ph: eg('rop', 60) }) + inp('angle', 'Max. angle, degrees', { ph: 'e.g. 5' }) + inp('dc', 'Cutting size, ' + uL('dia'), { q: 'dia', ph: eg('dia', 0.25) }) + inp('th', 'Thickness, ' + uL('dia'), { q: 'dia', ph: eg('dia', 0.125) }) +
    inp('sg', 'Cuttings SG', { b: 'TYPICAL' }) + inp('r6', 'R6 dial (optional)', { b: 'L', ph: 'e.g. 9' }) +
    inp('kop', 'Kick-off, ' + uL('length'), { q: 'length', ph: 'optional' }) + inp('rpm', 'Pipe RPM', { ph: 'optional' }) + '</div>' +
    (has ? '<div class="btns"><button class="btn btn-2 sm" data-hcact="r6">Fill R6 from latest sample</button></div>' : '') +
    '<div class="cap">Cutting size is the diameter. Measure the cuttings at the shaker and use the largest common size. Angle is the maximum inclination; above 10 degrees enter the kick-off depth (MD) and pipe RPM too. Drill cuttings range from about SG 2.0 to 2.8. R6 is used for the low-shear yield point.</div></div>';
}
function compute() {
  const d = D(), hy = A.hydCompute(), h = S.job.hyd || {};
  if (hy.well && hy.well.error) return { ok: false, errors: [hy.well.error], warnings: [] };
  return DF.holeCleaning(Object.assign({}, hy.input, { bitDia: hy.bitDia, ROP: num(d.rop), dc: num(d.dc), hc: num(d.th), SG: num(d.sg), R6: num(d.r6), angle: num(d.angle), kop: num(d.kop), rpm: num(d.rpm), fracGrad: num(h.ssFG) }));
}
const verdict = (x) => ({ good: 'Good', fair: 'Fair', poor: 'Poor' })[x.rating] + ' hole cleaning';
const pct = (v) => (v == null ? 'not lifted' : fmt(v, 2) + ' %');
function rows(x) {
  const o = [['Cuttings slip velocity (' + x.slipRegime + ' around the cutting)', U('vel', x.slip_fpm, 1)], ['Lowest transport ratio (guideline 50 % or more)', fmt(x.minCTR_pct, 1) + ' %'], ['Highest cuttings concentration (limit 5 %)', pct(x.maxConc_pct)]];
  if (x.inclined) { const b = x.segments.filter((s) => s.inclined).reduce((p, s) => (s.vel_fpm / s.Vcrit_fpm < p.vel_fpm / p.Vcrit_fpm ? s : p)); o.push(['Velocity needed to keep cuttings moving (inclined, ' + b.label + ')', U('vel', b.Vcrit_fpm, 1)], ['Velocity now in that interval', U('vel', b.vel_fpm, 1)], ['Estimated cuttings bed, part of the annulus area', x.maxBed_pct ? fmt(x.maxBed_pct, 0) + ' %' : 'none expected']); }
  o.push(['Flow rate needed (' + x.minQ_where + ')', U('flow', x.minQ_gpm, 0)], ['Maximum ROP at the present flow rate', U('rop', x.maxROP, 0)]);
  o.push(['ECD without cuttings', U('density', x.ECD_clean, 3)], ['ECD with cuttings', x.ECD_cuttings == null ? 'not available, cuttings not lifted' : U('density', x.ECD_cuttings, 3)]);
  if (x.ECD_atMinQ != null) o.push(['ECD with cuttings at the flow rate needed', U('density', x.ECD_atMinQ, 3)]);
  if (x.LSYP != null) o.push(['Low-shear yield point, 2 × R3 − R6 (guideline ' + fmt(x.LSYP_lo, 1) + ' to ' + fmt(x.LSYP_hi, 1) + ')', fmt(x.LSYP, 1)]);
  return o;
}
const segRows = (x) => x.segments.map((s) => ['Annulus ' + N('length', s.from, 0) + ' to ' + U('length', s.to, 0) + ', ' + s.label, 'velocity ' + U('vel', s.vel_fpm, 1) + ', transport ' + fmt(s.CTR_pct, 1) + ' %, cuttings ' + pct(s.conc_pct) + (s.inclined ? ', needed ' + U('vel', s.Vcrit_fpm, 1) + ', bed ' + (s.bed_pct ? fmt(s.bed_pct, 0) + ' %' : 'none') : '')]);
function work(x) {
  const s = x.segments[x.segments.length - 1], g = s.holeId * s.holeId - s.od * s.od;
  return 'Fp = 7.4 × √(' + fmt(x.hc, 3) + ' × (8.34 × ' + fmt(x.SG, 2) + ' − ' + fmt(x.MW, 2) + ')) = ' + fmt(x.Fp, 2) + ' (dial units)\nSpeed where the Fann curve reads Fp: Rp = ' + fmt(x.Rp, 1) + ' RPM; change to turbulent at Rc = 109 ÷ (' + fmt(x.dc, 3) + ' × √' + fmt(x.MW, 2) + ') = ' + fmt(x.Rc, 1) + ' RPM\n' +
    (x.slipRegime === 'laminar' ? 'Slip velocity = 1.7 × Fp × √(dc × Rp ÷ √W) = ' : 'Slip velocity = 17.72 × Fp ÷ √W = ') + fmt(x.slip_fpm, 1) + ' ft/min\nAt the bit (' + s.label + '):\nTransport ratio = 100 × (' + fmt(s.vel_fpm, 1) + ' − ' + fmt(x.slip_fpm, 1) + ') ÷ ' + fmt(s.vel_fpm, 1) + ' = ' + fmt(s.CTR_pct, 1) + ' %\nCuttings = 1.667 × ' + fmt(x.ROP, 1) + ' × ' + fmt(x.bitDia, 3) + '² ÷ (' + fmt(g, 2) + ' × ' + fmt(s.rise_fpm, 1) + ') = ' + pct(s.conc_pct) +
    (s.inclined ? '\nInclined hole (Larsen, 1997), ft/s:\nCuttings velocity = ROP × bit² ÷ (36 × (hole² − pipe²) × (0.01778 × ROP + 0.505)) = ' + fmt(s.Vcut_fpm / 60, 3) + '\nApparent viscosity = PV + 5 × YP × (hole − pipe) ÷ V = ' + fmt(s.mu_cP, 1) + ' cP\nFactors: angle ' + fmt(s.Cang, 3) + ', size ' + fmt(s.Csize, 3) + ', mud weight ' + fmt(s.Cmwt, 3) + '\nSlip = ' + (s.mu_cP < 53 ? '(0.00516 × viscosity + 3.006)' : '(0.02554 × (viscosity − 53) + 3.28)') + ' × factors = ' + fmt(s.Vslip_fpm / 60, 3) + '\nCritical velocity = ' + fmt(s.Vcrit_fpm / 60, 3) + ' ft/s = ' + fmt(s.Vcrit_fpm, 1) + ' ft/min; now ' + fmt(s.vel_fpm, 1) + ' ft/min\nBed = (1 − V ÷ Vcritical) × (0.97 − 0.00231 × viscosity) = ' + fmt(s.bed_pct, 1) + ' %' : '') + '\nVelocity needed = ' + fmt(s.needVel_fpm, 1) + ' ft/min = ' + fmt(s.needQ_gpm, 0) + ' gpm' + '\nECD with cuttings = ECD + (8.34 × SG − MW) × cuttings fraction, weighted by interval length';
}
function results() {
  if (!active()) return '';
  const q = compute(); let h = '<div class="card" id="hcResult"><h2>Hole cleaning</h2>';
  if (!q.ok) return h + q.errors.map((e) => '<div class="warn"><span class="ic">!</span><span>' + esc(e) + '</span></div>').join('') + '</div>';
  const x = q.r, learning = S.mode === 'learning', row = (r) => '<div class="res"><span>' + esc(r[0]) + '</span><span><b>' + esc(r[1]) + '</b> ' + badge('C') + '</span></div>';
  h += '<div class="' + (x.rating === 'good' ? 'okb' : 'warn') + '"><span class="ic">' + (x.rating === 'good' ? '✓' : '!') + '</span><span><b>' + esc(verdict(x)) + '</b></span></div><div>' + rows(x).map(row).join('') + '</div><div class="cap" style="margin-top:8px"><b>By interval</b></div>' + segRows(x).map((r, k) => '<div class="res"><span>' + esc(r[0]) + '<br><span class="cap">' + esc(r[1]) + '</span></span>' + '<b>' + x.segments[k].rating.toUpperCase() + '</b>' + '</div>').join('');
  q.warnings.forEach((t) => { h += '<div class="warn"><span class="ic">!</span><span>' + esc(t) + '</span></div>'; });
  h += '<div class="cap">Good: cuttings 5 % or less, transport ratio 50 % or more, and in inclined hole enough velocity to keep all cuttings moving. Fair: slow transport, or a small bed (up to 10 % of the annulus). Poor: cuttings above 5 %, not lifted, or a larger bed. The 10 % bed limit is a working limit of this app, not a standard.</div><div class="safe"><span class="ic">i</span><span>' + esc(q.safety) + '</span></div><div class="btns"><button class="btn" data-hcact="save">Save hole cleaning to results</button></div>';
  if (S.notice && S.notice.screen === 'hc') h += '<div class="okb"><span class="ic">✓</span><span>' + esc(S.notice.text) + '</span></div>';
  h += '</div>'; if (learning || S.showWorking) h += '<div class="card"><h2>Hole cleaning: the working</h2><div class="wk">' + esc(workNote() + work(x)) + '</div></div>';
  return h;
}
function save() {
  const q = compute(); if (!q.ok) return; const x = q.r, d = D(), h = S.job.hyd || {}, inputs = {};
  const add = (id, name, text, label) => { inputs[id] = { id, name, q: 'text', v: null, u: '', text, label: label || 'F', rev: 0 }; };
  add('hc.mw', 'Mud weight', U('density', x.MW, 2)); add('hc.q', 'Flow rate', U('flow', x.Q_gpm, 1), num(h.q) ? 'USER' : 'C'); add('hc.rop', 'ROP', U('rop', x.ROP, 1)); add('hc.bit', 'Bit diameter', U('dia', x.bitDia, 3));
  add('hc.cut', 'Cuttings', U('dia', x.dc, 3) + ' diameter, ' + U('dia', x.hc, 3) + ' thick, SG ' + fmt(x.SG, 2), 'F'); add('hc.fann', 'Fann readings', 'R600 ' + h.r600 + ', R300 ' + h.r300 + (h.r100 ? ', R100 ' + h.r100 : '') + (d.r6 ? ', R6 ' + d.r6 : '') + (h.r3 ? ', R3 ' + h.r3 : ''), 'L'); add('hc.ang', 'Maximum inclination', x.angle == null ? 'not entered, taken as vertical' : fmt(x.angle, 1) + ' degrees (' + x.range + ')'); if (x.kop != null) add('hc.kop', 'Kick-off depth', U('length', x.kop, 0)); if (x.rpm != null) add('hc.rpm', 'Pipe rotation', fmt(x.rpm, 0) + ' RPM');
  S.job.calculations.push({ id: 'calc_' + A.pad(++S.job.seq.calc, 4), t: new Date().toISOString(), status: 'current', history: [], tab: 'hyd', title: 'Hole cleaning', type: q.type, formulaVersion: '1.1', inputs, constants: Object.assign({}, S.job.constants, { cuttingsLimit_pct: 5, minTransport_pct: 50, fairBedLimit_pct: 10 }),
    tableVersions: { method: 'M-I Mud Manual Rev. A-0, Ch. 20B (Walker and Mayes)' + (x.inclined ? '; inclined: Larsen, Pilehvari and Azar (1997)' : '') }, flaggedRows: [], results: x, display: { head: { big: verdict(x), note: 'Hole cleaning' }, rows: [['Hole cleaning', verdict(x)]].concat(rows(x), segRows(x)) }, warnings: q.warnings, safety: q.safety, rounding: { note: 'Full precision stored; values are rounded only when shown.' }, hcSnapshot: snap() });
  const id = S.job.calculations[S.job.calculations.length - 1].id; S.selCalc = id; touch(); S.notice = { screen: 'hc', text: 'Saved to results as ' + id + '. If you change the inputs later, the saved result shows STALE: save it again to update.' };
}
document.addEventListener('input', (ev) => { const t = ev.target; if (!t.dataset || t.dataset.hc === undefined) return; S.job.hc = Object.assign(D(), { [t.dataset.hc]: store(t.dataset.q, t.value) }); touch(); A.hydRefresh(); });
document.addEventListener('click', (ev) => {
  const t = ev.target.closest ? ev.target.closest('[data-hcact]') : null; if (!t) return;
  if (t.dataset.hcact === 'save') { save(); A.persist(); }
  else { const s = S.job.samples[S.job.samples.length - 1], f = s && s.fields.r6; S.job.hc = Object.assign(D(), { r6: f && Number.isFinite(f.v) ? String(f.v) : '' }); touch(); }
  A.render();
});
A.hcCard = card; A.hcResults = results; A.hcSnap = snap; A.hcStale = (rec) => JSON.stringify(Object.assign({}, rec.hcSnapshot, { hc: Object.assign({}, DEF, rec.hcSnapshot.hc) })) !== JSON.stringify(snap()); A.hcCompute = compute;
})();
