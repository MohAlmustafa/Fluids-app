/* Drilling Fluids App: UI part 8 (Hole problems: stuck pipe, M-I Chapter 15). Data in job.stuck. */
(function () {
'use strict';
const A = window.DFA;
const { S, esc, fmt, parseNum, touch } = A;
const { U, uL, show, store, eg, raw, workNote } = A.U;
const badge = (t) => '<span class="b b-' + t + '">' + t + '</span>';
const num = (t) => { const n = parseNum(t); return Number.isFinite(n) ? n : undefined; };
const DEF = { before: '', move: '', rotate: '', circ: '', load1: '', load2: '', limit: '', s1: '', s2: '', s3: '', mw: '', tvd: '', pp: '', len: '', hole: '', od: '', cake: '', width: '', mud: '', margin: '', top: '', wash: '10', reserve: '25', pw: '', dose: '', each: '', every: '' };
const clean = (o) => { const r = Object.assign({}, DEF); Object.keys(DEF).forEach((k) => { if (o && o[k] !== undefined) r[k] = o[k]; }); return r; }; /* known fields only: 0.7.0 to 0.8.1 could store the sample time here */
const D = () => clean(S.job.stuck);
const J = () => S.job.hyd || {};
const snap = () => JSON.parse(JSON.stringify({ st: D(), mw: J().mw, pp: J().ssPP, well: S.job.well || {} }));
const verLt = (a, b) => { if (!a) return true; const x = String(a).split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); } return false; };
/* True when any depth from surface to the bit has no hole interval; a gap only below the bit returns false. */
const gapAboveBit = (w) => {
  const hs = w && Array.isArray(w.holes) ? w.holes : [], st = w && Array.isArray(w.string) ? w.string : [];
  const bit = st.reduce((s, c) => s + (num(c && c.len) || 0), 0); if (!(bit > 0) || !hs.length) return false;
  const ivs = hs.map((h) => [num(h && h.top), num(h && h.bottom)]).filter((a) => a[0] !== undefined && a[1] !== undefined && a[1] > a[0]).sort((a, b) => a[0] - b[0]);
  let cov = 0;
  for (const [a, b] of ivs) { if (a > bit - 1e-6) break; if (a > cov + 1e-6) return true; if (b > cov) cov = b; if (cov >= bit - 1e-6) return false; }
  return cov < bit - 1e-6;
};
const PIPE_MAP = { dp: 'drillPipe', hwdp: 'hwdp', dc: 'collar', tubing: 'tubing' };
const editedPipe = (w, onlyHwdp) => ((w && w.string) || []).some((c) => {
  if (!c || !c.sel || c.sel[0] !== 't') return false;
  if (onlyHwdp && c.kind !== 'hwdp') return false;
  const tbl = PIPE_MAP[c.kind] && DF.PIPE[PIPE_MAP[c.kind]]; if (!tbl) return false;
  const r = tbl[Number(c.sel.slice(1))]; if (!r) return false;
  const od = num(c.od), id = num(c.id);
  return !(od !== undefined && id !== undefined && Math.abs(r[0] - od) < 0.0006 && Math.abs(r[2] - id) < 0.0006);
});
const OLD_LCM = { seep: [10, 20], partial: [15, 15], induced: [15, 30], complete: [20, 30], severe: [20, 30] };
const lcmAutoChanged = (ls) => {
  if (!ls || String(ls.conc == null ? '' : ls.conc).trim() !== '') return false;
  const inp = { returns: ls.returns, mud: ls.mud, cause: ls.cause, vol: num(ls.vol), min: num(ls.min), level: num(ls.level), reserve: num(ls.reserve) };
  const now = DF.lossSeverity(inp); if (!now.ok) return false;
  const none = inp.returns === 'none', rate = inp.vol > 0 && inp.min > 0 ? inp.vol / inp.min * 60 : null;
  let oldK = none ? (inp.cause === 'cavern' || inp.level >= 500 ? 'severe' : 'complete') : rate <= 10 + 1e-6 ? 'seep' : rate <= 500 + 1e-6 ? 'partial' : 'complete';
  if (inp.cause === 'induced' && (oldK === 'partial' || oldK === 'complete')) oldK = 'induced';
  const oldC = (OLD_LCM[oldK][0] + OLD_LCM[oldK][1]) / 2, newC = (now.r.lcm[0] + now.r.lcm[1]) / 2;
  return Math.abs(newC - oldC) > 1e-6;
};
/* Records saved by an older version whose result would be different now. Gives the reason in words, or false. The saved numbers never change. */
const oldEcd = (rec) => {
  const s = (rec.results && (rec.results.annSegments || rec.results.segments)) || [], v = rec.formulaVersion, r = rec.results || {}, flow = rec.hcSnapshot || rec.hydSnapshot || rec.swabSnapshot;
  const wSnap = rec.wellSnapshot || ['hydSnapshot', 'swabSnapshot', 'hcSnapshot', 'stuckSnapshot', 'lossSnapshot'].map((k) => rec[k] && rec[k].well).find(Boolean) || null;
  const usesWell = !['stuck.mechanism', 'loss.severity', 'loss.squeeze'].includes(rec.type);
  if (flow) {
    if (v < (rec.hcSnapshot ? '1.2' : '1.1') && s.some((x) => x.regime && x.regime !== 'laminar')) return 'Saved before 0.7.0, with the lower ECD of the printed formula. Open Hydraulics and ECD and save it again to get the safer value.';
    if (v < (rec.hcSnapshot ? '1.3' : '1.2')) {
      if (((flow.well && flow.well.holes) || []).some((h) => h.type === 'open' && (num(h.caliper) > 0 || num(h.washout) > 0))) return 'Saved before 0.15.0, with the gauge hole size in the annulus. The caliper or washout is used now. Open Hydraulics and ECD and save it again.';
      if (rec.swabSnapshot && r.shoe && r.shoe.FG_ppg != null) return 'Saved before 0.15.0: the safe trip time did not check the casing shoe. Open Hydraulics and ECD and save it again.';
    }
  }
  if (!rec.app) { /* saved before 0.23.0 */
    if (usesWell) {
      const hs = ['wellSnapshot', 'hydSnapshot', 'swabSnapshot', 'hcSnapshot', 'stuckSnapshot', 'lossSnapshot', 'killSnapshot'].map((k) => rec[k] && (rec[k].holes || (rec[k].well && rec[k].well.holes))).find(Array.isArray), P = (hs || []).map((h) => [num(h.top), num(h.bottom)]);
      if (P.some((a, i) => P.some((b, k) => k > i && Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 1e-6))) return 'Saved before 0.23.0, with overlapping hole intervals counted twice. Save it again to get the right volume.';
    }
    if (rec.swabSnapshot && r.MD && s.length && r.MD - Math.max(...s.map((x) => x.to)) > 1) return 'Saved before 0.23.0 with the bit off bottom: swab and surge at the bit were not shown. Save it again.';
    if (/^(brine|weightUp\.salt)\.(K2SO4|NH4Cl)$/.test(rec.type) && r.anion_mgL != null) return 'Saved before 0.23.0: the ' + (/K2SO4/.test(rec.type) ? 'sulfate' : 'chloride') + ' value came from a wrong table column. The salt and the water are right. Recompute it.';
  }
  if (verLt(rec.app, '0.23.1')) {
    if (rec.type === 'loss.severity' && r.returns === 'some' && (((r.level >= 500 || r.cause === 'cavern') && r.cls !== 'severe') || (r.level >= 200 && (r.cls === 'seep' || r.cls === 'partial')))) return 'Saved before 0.23.1: static level and cavern cause did not upgrade the class while returns remained. Save it again.';
    if (rec.type === 'loss.lcmPill' && rec.lossSnapshot && lcmAutoChanged(rec.lossSnapshot.ls)) return 'Saved before 0.23.1: the automatic LCM concentration from the loss class has changed. Save it again.';
    if (rec.wellSnapshot && wSnap && gapAboveBit(wSnap)) return 'Saved before 0.23.1 on a well with a gap between hole intervals above the bit. Close the gap on Well and volumes and save it again.';
    if ((rec.wellSnapshot || rec.swabSnapshot) && wSnap && editedPipe(wSnap, true)) return 'Saved before 0.23.1: an edited heavy-weight drill pipe row still used the table displacement. Save it again.';
    if (rec.type === 'stuck.freePoint' && wSnap && editedPipe(wSnap, false)) return 'Saved before 0.23.1: an edited drill string row still used the table nominal weight. Save it again.';
  }
  if (verLt(rec.app, '0.23.2') && ((rec.killSnapshot && Array.isArray(rec.killSnapshot.segments) && rec.killSnapshot.segments.length && DF.hasAnnulusGap(rec.killSnapshot.segments, rec.killSnapshot.bit)) || (!rec.wellSnapshot && wSnap && (rec.hydSnapshot || rec.swabSnapshot || rec.hcSnapshot || rec.type === 'stuck.soakPill' || rec.type === 'loss.lcmPill' || (rec.type === 'loss.zone' && (r.method === 'light' || r.fill_bbl != null))) && gapAboveBit(wSnap)))) return 'Saved before 0.23.2 on a well with a gap between hole intervals above the bit. Close the gap on Well and volumes and save it again.';
  if (verLt(rec.app, '0.23.3') && rec.type === 'loss.lcmPill' && wSnap && Array.isArray(wSnap.holes) && Number.isFinite(r.a) && Number.isFinite(r.b) && DF.holeUncovered(wSnap.holes.map((h) => ({ top: num(h && h.top), bottom: num(h && h.bottom) })).filter((h) => h.bottom > h.top), r.a, r.b)) return 'Saved before 0.23.3: part of the hole to cover has no hole interval, so the volume to cover was too small. Close the gap on Well and volumes and save it again.';
  if (verLt(rec.app, '0.23.4')) {
    if (rec.type === 'loss.zone' && r.method === 'level' && r.fill_bbl != null && wSnap && r.L > (wSnap.string || []).reduce((t, c) => t + (num(c && c.len) || 0), 0) + 1e-6) return 'Saved before 0.23.4 with the static level below the bit: the mud to fill the hole left out the hole below the bit, so it was too small. Save it again.';
    if (r.rheology && (r.rheology.np >= 1.5 || r.rheology.na >= 1.5)) return 'Saved before 0.23.4 with Fann readings that no drilling fluid gives. Check the readings and save it again.';
    if (usesWell && wSnap && wSnap.tjOn && wSnap.holes && wSnap.string && wSnap.pump && wSnap.surface) { const q = A.wellCompute({ ignorePump: true, well: wSnap }).res; if (!q.ok && q.errors.some((t) => /connection ID must|tool-joint length|connection OD does not fit/.test(t))) return 'Saved before 0.23.4 with tool-joint sizes that are not possible, so the volumes were wrong. Correct them on Well and volumes and save it again.'; }
  }
  if (v < '1.1' && /^(brine|weightUp\.salt)\.(CaCl2|MgCl2|CaBr2)$/.test(rec.type) && r.purity < 1) return 'Saved before 0.15.0: the water that comes with the salt was not taken off. Recompute it.';
  return false;
};
const well = () => { const w = S.job.well; if (!w || !w.holes || !w.holes.length || !w.string || !w.string.length) return null; const { res } = A.wellCompute(); if (res.ok) return res.r; const q = A.wellCompute({ ignorePump: true }).res; return q.ok ? Object.assign({}, q.r, { noPump: true }) : null; };
/* Blank boxes take the value already entered on another screen. */
function auto() { const w = well(), h = J(), s = w && w.segments[w.segments.length - 1]; return { w, mw: num(A.toolMw().v), pp: num(h.ssPP), hole: s ? s.holeId : undefined, od: s ? s.od : undefined, wellTVD: S.job.well ? num(S.job.well.tvd) : undefined }; }
const pick = (k, a) => { const n = num(D()[k]); return n === undefined && String(D()[k]).trim() === '' ? a : n; };
function inp(k, label, o) {
  o = o || {}; return '<div class="fld"><label class="lab">' + label + ' ' + badge(o.b || 'F') + '</label><input class="inp" data-st="' + k + '"' + (o.q ? ' data-q="' + o.q + '"' : '') + ' value="' + esc(show(o.q, D()[k])) + '" inputmode="decimal" aria-label="' + esc(label) + '" placeholder="' + esc(o.auto !== undefined ? 'auto: ' + (o.q ? raw(o.q, o.auto) : o.auto) : o.ph || '') + '"></div>';
}
function sel(k, label, opts) { const v = D()[k]; return '<div class="fld"><label class="lab">' + label + '</label><select class="sel-lg" data-st="' + k + '" aria-label="' + esc(label) + '"><option value="">Choose…</option>' + opts.map((o) => '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>'; }
const BEFORE = [['up', 'Moving up'], ['rotUp', 'Rotating and moving up'], ['down', 'Moving down'], ['rotDown', 'Rotating and moving down'], ['still', 'Not moving']], LVL = [['free', 'Free'], ['restricted', 'Restricted'], ['no', 'Impossible']];
const kilo = (v) => Math.round(v / 1000) * 1000; /* rough estimate: show the pull to the nearest 1,000 lb */
const any = (ks) => ks.some((k) => String(D()[k]).trim() !== '');
const PARTS = [
  { id: 'mech', title: 'Likely cause', active: () => any(['before', 'move', 'rotate', 'circ']),
    run() { const d = D(); return DF.stuckMechanism(d); },
    head: (x) => 'Most likely: ' + x.top.map((t) => NAME[t]).join(' or '),
    rows: (x) => [['Packoff or bridge, score', String(x.packoff)], ['Differential sticking, score', String(x.differential)], ['Hole geometry (key seat, undergauge, ledge), score', String(x.geometry)]],
    extra: (x) => (x.top.length > 1 ? '' : '<div class="cap"><b>First actions, for the driller and supervisor to decide</b></div><ul class="cap" style="margin:0;padding-left:18px">' + action(x).map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>'),
    work: (x) => 'Scores from the four answers are added for each cause:\npackoff ' + x.packoff + ', differential ' + x.differential + ', geometry ' + x.geometry },
  { id: 'free', title: 'Free point from pipe stretch', active: () => any(['load1', 'load2', 's1', 's2', 's3']),
    run() { const d = D(), a = auto(); return DF.freePoint({ stretch: [d.s1, d.s2, d.s3].filter((x) => String(x).trim() !== '').map((x) => { const n = num(x); return n === undefined ? NaN : n; }), load1: num(d.load1), load2: num(d.load2), limit: num(d.limit), components: a.w ? a.w.components : [], TVD: a.wellTVD, TD: a.w ? a.w.TD : undefined }); },
    head: (x) => 'Free down to about ' + U('length', x.depth_ft, 0),
    rows: (x) => [['Free point, from the pipe steel area', U('length', x.depth_ft, 0)], ['Free point from the nominal weight', x.depthNominal_ft == null ? 'not available (no nominal weight)' : U('length', x.depthNominal_ft, 0)], ['Average stretch', U('dia', x.stretch_in, 2) + ' from ' + x.readings + (x.readings === 1 ? ' reading' : ' readings')], ['Extra pull', U('pull', x.pull_lb, 0)], ['Bit depth', U('length', x.bitDepth, 0)]],
    extra: () => '<div class="btns"><button class="btn btn-2 sm" data-stact="usefree">Use as top of the pill</button></div>',
    work: (x) => 'Depth = 735,300 × weight × stretch ÷ pull\nSteel weight of the first pipe = 3.4 × π/4 × (' + fmt(x.first.od, 3) + '² − ' + fmt(x.first.id, 3) + '²) = ' + fmt(x.first.wt, 2) + ' lb/ft' + (x.first.nominal ? ' (nominal, with tool joints: ' + x.first.nominal + ')' : '') + '\nPull = ' + fmt(x.load2, 0) + ' − ' + fmt(x.load1, 0) + ' = ' + fmt(x.pull_lb, 0) + ' lb; average stretch ' + fmt(x.stretch_in, 2) + ' in.\n' + (x.depth_ft <= x.first.len ? 'Depth = 735,300 × ' + fmt(x.first.wt, 2) + ' × ' + fmt(x.stretch_in, 2) + ' ÷ ' + fmt(x.pull_lb, 0) : 'The first pipe takes part of the stretch; the rest is worked out in the next pipe. Depth') + ' = ' + fmt(x.depth_ft, 0) + ' ft' },
  { id: 'force', title: 'Pull needed (differential sticking)', active: () => any(['tvd', 'pp', 'len', 'cake', 'width', 'mud', 'margin']),
    run() { const a = auto(); return DF.stickingForce({ MW: pick('mw', a.mw), PP: pick('pp', a.pp), TVD: num(D().tvd), len: num(D().len), hole: pick('hole', a.hole), od: pick('od', a.od), cake: num(D().cake), width: num(D().width), mud: D().mud, margin: num(D().margin), wellTVD: a.wellTVD }); },
    head: (x) => 'About ' + A.U.N('pull', kilo(x.pullLow_lb), 0) + ' to ' + U('pull', kilo(x.pullHigh_lb), 0),
    rows: (x) => [['Pull to free the pipe, low friction ' + x.mu[0], U('pull', kilo(x.pullLow_lb), 0)], ['Pull to free the pipe, high friction ' + x.mu[1], U('pull', kilo(x.pullHigh_lb), 0)], ['Overbalance at the stuck zone', U('pressure', x.dP_psi, 0)], ['Contact width' + (x.widthEntered ? ', entered' : ', from the cake thickness'), U('dia', x.width_in, 2)], ['Force holding the pipe to the wall', U('pull', kilo(x.force_lb), 0)]],
    work: (x) => 'Overbalance = 0.052 × (' + fmt(x.MW, 2) + ' − ' + fmt(x.PP, 2) + ') × ' + fmt(x.TVD, 0) + ' = ' + fmt(x.dP_psi, 0) + ' psi\n' + (x.widthEntered ? '' : 'Contact width = part of the pipe circle inside a ' + fmt(x.cake, 3) + ' in. cake, ' + fmt(x.od, 3) + ' in. pipe in ' + fmt(x.hole, 3) + ' in. hole = ' + fmt(x.width_in, 2) + ' in.\n') + 'Force = ' + fmt(x.dP_psi, 0) + ' × ' + fmt(x.width_in, 2) + ' × ' + fmt(x.len, 0) + ' × 12 = ' + fmt(x.force_lb, 0) + ' lb\nPull = force × friction (' + x.mu[0] + ' to ' + x.mu[1] + ') = ' + fmt(x.pullLow_lb, 0) + ' to ' + fmt(x.pullHigh_lb, 0) + ' lb' },
  { id: 'pill', title: 'Soak pill', active: () => any(['top', 'pw', 'dose', 'each', 'every']),
    run() { const a = auto(), d = D(); if (a.w && a.w.noPump) return { ok: false, errors: ['Enter the pump output on Well and volumes.'], warnings: [] }; return DF.soakPill({ segments: a.w ? a.w.segments : [], components: a.w ? a.w.components : [], bitDepth: a.w ? a.w.bitDepth : undefined, TD: a.w ? a.w.TD : undefined, stringCap: a.w ? a.w.stringCapacity : undefined, vstk: a.w ? a.w.vstk : undefined, TVD: a.wellTVD, top: num(d.top), wash: num(d.wash), reserve: num(d.reserve), MW: pick('mw', a.mw), PW: num(d.pw), PP: pick('pp', a.pp), dose: num(d.dose), each: num(d.each), every: num(d.every) }); },
    head: (x) => 'Mix ' + U('volume', x.pill_bbl, 1),
    rows: (x) => { const o = [['Pill to mix and pump', U('volume', x.pill_bbl, 1) + ' (' + fmt(x.pillStrokes, 0) + ' stk)'], ['Then mud behind the pill', U('volume', x.behind_bbl, 1) + ' (' + fmt(x.behindStrokes, 0) + ' stk)'], ['Total, then stop the pump', fmt(x.totalStrokes, 0) + ' stk'], ['Annulus from the bit to the top of the zone', U('volume', x.cover_bbl, 1)], ['Pill in the annulus, with ' + fmt(x.wash, 0) + ' % extra', U('volume', x.out_bbl, 1)], ['Reserve left in the string', U('volume', x.reserve_bbl, 1)], ['Top of the pill if the hole is not enlarged', U('length', x.gaugeTop, 0)], [x.drop_psi >= 0 ? 'Lower pressure at the bit with the pill in the annulus, up to' : 'Higher pressure at the bit with the pill in the annulus, up to', U('pressure', Math.abs(x.drop_psi), 0)]];
      if (x.emw_ppg != null) o.push(['Equivalent mud weight at the bit then', U('density', x.emw_ppg, 2)]); if (x.back_psi > 0.5) o.push(['Pressure on the drill pipe when the light pill is inside, up to', U('pressure', x.back_psi, 0)]);
      if (x.additive_gal != null) o.push(['Spotting additive', U('volume', x.additive_gal / 42, 1) + ' (' + fmt(x.drums, 0) + ' drums of 55 gal, rounded up)']); if (x.soak_hr != null) o.push(['Soak time the reserve can serve', fmt(x.soak_hr, 1) + ' hr']); return o; },
    work: (x) => 'Annulus ' + fmt(x.top, 0) + ' to ' + fmt(x.bit, 0) + ' ft = ' + fmt(x.cover_bbl, 1) + ' bbl\nPill = ' + fmt(x.cover_bbl, 1) + ' × (1 + ' + fmt(x.wash, 0) + ' ÷ 100) + ' + fmt(x.reserve_bbl, 1) + ' = ' + fmt(x.pill_bbl, 1) + ' bbl\nMud behind = string capacity − reserve = ' + fmt(x.stringCap, 1) + ' − ' + fmt(x.reserve_bbl, 1) + ' = ' + fmt(x.behind_bbl, 1) + ' bbl\nStrokes = volume ÷ ' + fmt(x.vstk, 4) + ' bbl/stk, rounded to the nearest stroke\nPressure change = 0.052 × (' + fmt(x.MW, 2) + ' − ' + fmt(x.PW, 2) + ') × pill height, taken as vertical = ' + fmt(x.drop_psi, 0) + ' psi' }
];
const NAME = { packoff: 'packoff or bridge', differential: 'differential sticking', geometry: 'hole geometry' };
function action(x) {
  if (x.top[0] === 'differential') return ['Circulate at normal rate, then reduce the pump to minimum.', 'Work torque down to the stuck depth and hold it, slack off and jar down. Stay within the string and rig limits.', 'If it is not free after 5 to 10 blows, keep jarring while the soak pill is prepared. Delay lowers the chance of success.'];
  if (x.top[0] === 'packoff') return x.goingDown ? ['Apply low pump pressure, ' + A.U.N('pressure', 200, 0) + ' to ' + U('pressure', 400, 0) + ', and hold it if there is some circulation.', 'Do not jar down. Apply torque and jar up.', 'When circulation returns, raise the pump rate slowly and clean the hole.'] : ['Apply low pump pressure, ' + A.U.N('pressure', 200, 0) + ' to ' + U('pressure', 400, 0) + ', and hold it if there is some circulation.', 'Do not jar up. Apply torque, slack off and jar down.', 'When circulation returns, raise the pump rate slowly and clean the hole.'];
  return (x.goingDown ? ['Stuck while moving down: do not apply torque, jar up.'] : ['Stuck while moving up: apply torque and jar down.']).concat(['Stop or reduce the pump when cocking the jar and when jarring down.', 'Second step: acid in limestone or chalk, fresh water in mobile salt. Both need an approved plan.']);
}
function inputs(id) {
  const a = auto(), two = (h) => '<div class="two">' + h + '</div>';
  if (id === 'mech') return '<div class="note">Answer four questions.</div>' + sel('before', 'Before sticking, the pipe was', BEFORE) + sel('move', 'Moving down now is', LVL) + sel('rotate', 'Rotation now is', LVL) + sel('circ', 'Circulation now is', LVL);
  if (id === 'free') return '<div class="note">Vertical wells only. Pull to mark A, pull more to mark B, and measure the stretch between them. Repeat two or three times. Uses the drill string from Well and volumes.</div>' + two(inp('load1', 'Hook load A, ' + uL('pull'), { q: 'pull', ph: eg('pull', 160000) }) + inp('load2', 'Hook load B, ' + uL('pull'), { q: 'pull', ph: eg('pull', 200000) }) + inp('s1', 'Stretch 1, ' + uL('dia'), { q: 'dia', ph: eg('dia', 36) }) + inp('s2', 'Stretch 2, ' + uL('dia'), { q: 'dia', ph: 'optional' }) + inp('s3', 'Stretch 3, ' + uL('dia'), { q: 'dia', ph: 'optional' }) + inp('limit', 'Safe limit, ' + uL('pull'), { q: 'pull', ph: 'optional', b: 'USER' }));
  if (id === 'force') return '<div class="note">Estimates how hard differential pressure holds the pipe.</div>' + sel('mud', 'Mud type', [['wbm', 'Water-based (friction 0.20 to 0.35)'], ['obm', 'Oil or synthetic (friction 0.10 to 0.20)']]) + two(inp('mw', 'Current MW, ' + uL('density'), { q: 'density', auto: a.mw, ph: eg('density', 12) }) + inp('pp', 'Pore pressure, ' + uL('density'), { q: 'density', auto: a.pp, ph: eg('density', 9.5), b: 'USER' }) + inp('tvd', 'Zone TVD, ' + uL('length'), { q: 'length', ph: eg('length', 9800) }) + inp('len', 'Contact, ' + uL('length'), { q: 'length', ph: eg('length', 50), b: 'USER' }) + inp('hole', 'Hole size, ' + uL('dia'), { q: 'dia', auto: a.hole }) + inp('od', 'Pipe OD, ' + uL('dia'), { q: 'dia', auto: a.od }) + inp('cake', 'Cake, ' + uL('dia'), { q: 'dia', ph: eg('dia', 0.125), b: 'L' }) + inp('width', 'Or width, ' + uL('dia'), { q: 'dia', ph: 'optional', b: 'USER' }) + inp('margin', 'Overpull, ' + uL('pull'), { q: 'pull', ph: 'optional', b: 'USER' })) + '<div class="cap">Current MW is the mud in the hole now. Pore pressure is the pressure of the stuck zone, written as a mud weight. Contact is the length of pipe against the permeable zone. Cake 4/32 in. = 0.125 in. Overpull is what the string and rig allow above the hook load.</div>';
  return '<div class="note">Covers the annulus from the bit up to the top of the stuck zone and leaves a reserve in the string. Uses the well, string and pump from Well and volumes.</div>' + two(inp('top', 'Top of zone MD, ' + uL('length'), { q: 'length', ph: eg('length', 9500) }) + inp('pw', 'Pill weight, ' + uL('density'), { q: 'density', ph: eg('density', 12) }) + inp('wash', 'Extra, %', { b: 'TYPICAL' }) + inp('reserve', 'Reserve, ' + uL('volume'), { q: 'volume', b: 'TYPICAL' }) + inp('each', 'Each time, ' + uL('volume'), { q: 'volume', ph: eg('volume', 1), b: 'USER' }) + inp('every', 'Every, minutes', { ph: 'e.g. 30', b: 'USER' }) + inp('dose', 'Additive, gal/bbl', { ph: 'from the PDS', b: 'USER' })) + '<div class="cap">Extra covers washout. 10 % and ' + U('volume', 25, 0) + ' are the usual minimums for one ready-mixed pill. For oil pills around collars it gives a total extra of 50 to 200 %. Mud weight and pore pressure come from the Pull needed card. If they are blank there, the latest Mud Test and the pore pressure on Hydraulics and ECD are used. To cover a zone away from the bit, use Spot a pill on the Well screen. For the weighting material, use Weight-up in Mud math.</div>';
}
/* the mud weight and pore pressure a card used, shown on the card and saved with the result */
const usesMw = (id) => id === 'force' || id === 'pill';
function source(id) {
  if (!usesMw(id)) return { text: '', warns: [] };
  const o = A.mwSource(num(D().mw), 'the Pull needed card'), a = auto(), p = pick('pp', a.pp);
  if (p !== undefined) o.text += ' Pore pressure used: ' + U('density', p, 2) + (num(D().pp) !== undefined ? ', typed on the Pull needed card.' : ', from Hydraulics and ECD.');
  return o;
}
function result(p) {
  if (!p.active()) return '';
  const q = p.run(); if (!q.ok) return q.errors.map((e) => '<div class="warn"><span class="ic">!</span><span>' + esc(e) + '</span></div>').join('');
  const src = source(p.id), x = q.r; return '<div class="big" style="font-size:22px;font-weight:700">' + esc(p.head(x)) + '</div><div>' + p.rows(x).map((r) => '<div class="res"><span>' + esc(r[0]) + '</span><span><b>' + esc(r[1]) + '</b> ' + '</span></div>').join('') + '</div>' + (p.extra ? p.extra(x) : '') + (src.text ? '<div class="cap" data-src="' + p.id + '">' + esc(src.text) + '</div>' : '') + q.warnings.concat(src.warns).map((t) => '<div class="' + (/^STOP/.test(t) ? 'stop' : 'warn') + '"><span class="ic">!</span><span>' + esc(t) + A.why(t) + '</span></div>').join('') + '<div class="safe"><span class="ic">i</span><span>' + esc(q.safety) + '</span></div>' + (S.showWorking ? '<div class="wk">' + esc(workNote() + p.work(x)) + '</div>' : '') + '<div class="btns"><button class="btn" data-stact="save" data-id="' + p.id + '">Save to results</button>' + A.shareBtn('stuck', p.id) + '</div>' + (S.notice && S.notice.screen === 'stuck' && S.notice.tab === p.id ? '<div class="okb"><span class="ic">✓</span><span>' + esc(S.notice.text) + '</span></div>' : '');
}
function screen() {
  const c = (id) => { const p = PARTS.find((x) => x.id === id); return '<div class="card" id="card_' + id + '"><h2>' + p.title + '</h2>' + inputs(id) + '<div class="col" style="flex:none;gap:12px;margin-top:4px" id="st_' + id + '">' + result(p) + '</div></div>'; };
  return '<div class="col"><div class="card"><h2>Stuck pipe</h2><div class="note">Four separate tools. Fill only the ones you need. Act on the approved stuck-pipe procedure first: time matters.</div><div class="btns">' + [['mech', 'Likely cause'], ['free', 'Free point'], ['force', 'Pull needed'], ['pill', 'Soak pill']].map((x) => '<button class="btn btn-2 sm" data-stact="go" data-id="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><div class="btns"><button class="btn btn-2 sm" data-stact="work">' + (S.showWorking ? 'Hide the working' : 'Show the working') + '</button></div></div>' + c('mech') + c('free') + '</div><div class="col">' + c('force') + c('pill') + '</div>';
}
function refresh() { PARTS.forEach((p) => { const e = document.getElementById('st_' + p.id); if (e) e.innerHTML = result(p); }); }
const FIELD = { load1: ['Hook load A', 'pull', 0, 'F'], load2: ['Hook load B', 'pull', 0, 'F'], limit: ['Safe limit', 'pull', 0, 'USER'], s1: ['Stretch 1', 'dia', 2, 'F'], s2: ['Stretch 2', 'dia', 2, 'F'], s3: ['Stretch 3', 'dia', 2, 'F'], mw: ['Current mud weight', 'density', 2, 'F'], pp: ['Pore pressure, equivalent mud weight', 'density', 2, 'USER'], tvd: ['Zone TVD', 'length', 0, 'F'], len: ['Contact length', 'length', 0, 'USER'], hole: ['Hole size', 'dia', 3, 'F'], od: ['Pipe OD', 'dia', 3, 'F'], cake: ['Filter cake', 'dia', 3, 'L'], width: ['Contact width', 'dia', 2, 'USER'], margin: ['Available overpull', 'pull', 0, 'USER'], top: ['Top of zone MD', 'length', 0, 'F'], pw: ['Pill weight', 'density', 2, 'USER'], wash: ['Extra for washout, %', null, 0, 'TYPICAL'], reserve: ['Reserve in the string', 'volume', 1, 'TYPICAL'], each: ['Pumped each time', 'volume', 1, 'USER'], every: ['Every, minutes', null, 0, 'USER'], dose: ['Additive, gal/bbl', null, 2, 'USER'] };
const USES = { mech: ['before', 'move', 'rotate', 'circ'], free: ['load1', 'load2', 's1', 's2', 's3', 'limit'], force: ['mw', 'pp', 'tvd', 'len', 'hole', 'od', 'cake', 'width', 'margin'], pill: ['top', 'mw', 'pp', 'pw', 'wash', 'reserve', 'each', 'every', 'dose'] };
function save(id) {
  const p = PARTS.find((x) => x.id === id), q = p.run(); if (!q.ok) return; const x = q.r, d = D(), a = auto(), inputs = {};
  const add = (k, name, text, label) => { inputs['st.' + k] = { id: 'st.' + k, name, q: 'text', v: null, u: '', text, label, rev: 0 }; };
  USES[id].forEach((k) => {
    if (id === 'mech') { const o = { before: ['Before sticking', BEFORE], move: ['Moving down', LVL], rotate: ['Rotation', LVL], circ: ['Circulation', LVL] }[k]; add(k, o[0], o[1].find((z) => z[0] === d[k])[1], 'F'); return; }
    const f = FIELD[k], v = k in a ? pick(k, a[k]) : num(d[k]); if (Number.isFinite(v)) add(k, f[0], f[1] ? U(f[1], v, f[2]) : fmt(v, f[2]), f[3]);
  });
  if (id === 'force') add('mud', 'Mud type', d.mud === 'wbm' ? 'Water-based' : 'Oil or synthetic', 'F');
  if (id === 'free' || id === 'pill') add('string', 'Drill string, top to bottom', a.w.components.map((c) => c.name + ' ' + U('length', c.len, 0)).join('; '), 'F');
  const title = 'Stuck pipe: ' + p.title.charAt(0).toLowerCase() + p.title.slice(1), head = { big: p.head(x), note: p.title };
  S.job.calculations.push(A.mark({ id: 'calc_' + A.pad(++S.job.seq.calc, 4), t: new Date().toISOString(), status: 'current', history: [], tab: 'hole', title, type: q.type, formulaVersion: '1.0', inputs, constants: Object.assign({}, S.job.constants), tableVersions: { method: 'M-I Mud Manual Rev. A-0, Ch. 15' }, flaggedRows: [], results: x, display: { head, rows: [[p.title, p.head(x)]].concat(p.rows(x)) }, warnings: q.warnings.concat(source(id).warns), safety: q.safety, rounding: { note: 'Full precision stored; values are rounded only when shown.' }, linked: A.linked(usesMw(id) && String(d.mw).trim() === '' ? ['toolMw'] : []), stuckSnapshot: snap() }));
  const cid = S.job.calculations[S.job.calculations.length - 1].id; S.selCalc = cid; touch(); S.notice = { screen: 'stuck', tab: id, text: 'Saved to results as ' + cid + '.' };
}
const onType = (ev) => { const t = ev.target; if (!t.dataset || t.dataset.st === undefined || (ev.type === 'change' && (t.tagName !== 'SELECT' || D()[t.dataset.st] === t.value))) return; S.job.stuck = Object.assign(D(), { [t.dataset.st]: t.tagName === 'SELECT' ? t.value : store(t.dataset.q, t.value) }); S.notice = null; touch(); refresh(); };
document.addEventListener('input', onType); document.addEventListener('change', onType);
document.addEventListener('click', (ev) => {
  const t = ev.target.closest ? ev.target.closest('[data-stact]') : null; if (!t) return; const k = t.dataset.stact;
  if (k === 'go') { document.getElementById('card_' + t.dataset.id).scrollIntoView({ block: 'start' }); return; }
  if (k === 'work') S.showWorking = !S.showWorking;
  else if (k === 'save') { save(t.dataset.id); A.persist(); }
  else { const q = PARTS[1].run(); if (q.ok) { S.job.stuck = Object.assign(D(), { top: String(Math.floor(q.r.depth_ft)) }); touch(); } }
  A.render();
});
A.wellForTools = well; A.holeScreen = screen; A.stuckSnap = snap; /* STALE only when something this card uses has changed. Records since 0.9.0 carry their mud weight in linked. */
const PART = { 'stuck.mechanism': 'mech', 'stuck.freePoint': 'free', 'stuck.force': 'force', 'stuck.soakPill': 'pill' };
A.stuckStale = (rec) => {
  const id = PART[rec.type], a = Object.assign({}, rec.stuckSnapshot, { st: clean(rec.stuckSnapshot.st) }), b = snap(), press = id === 'force' || id === 'pill';
  const cut = (x) => ({ st: USES[id].concat(id === 'force' ? ['mud'] : []).map((k) => x.st[k]), mw: press && !rec.linked ? x.mw : 0, pp: press && String(x.st.pp).trim() === '' ? x.pp || '' : 0, well: id === 'mech' ? 0 : x.well });
  return JSON.stringify(id ? cut(a) : a) !== JSON.stringify(id ? cut(b) : b);
}; A.oldEcd = oldEcd; A.stuckPart = (id) => PARTS.find((p) => p.id === id).run();
A.saversOf8 = { stuck: save };
})();
