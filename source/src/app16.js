/* Drilling Fluids App: UI part 16 (Kill sheet, Wait and Weight). Data in job.kill. */
(function () {
'use strict';
const A = window.DFA;
const { S, esc, fmt, parseNum, touch } = A;
const { U, uL, show, store, eg, raw, workNote } = A.U;
const badge = (t) => '<span class="b b-' + t + '">' + t + '</span>';
const num = (t) => { const n = parseNum(t); return Number.isFinite(n) ? n : undefined; };
const DEF = { sidpp: '', sicp: '', gain: '', scr: '', spm: '', mw: '', tvd: '', stvd: '', fg: '', surf: '', sg: '4.2' };
const D = () => Object.assign({}, DEF, S.job.kill);
/* Blank boxes take the value already entered on another screen. */
function auto() {
  const w = A.wellForTools(), h = A.hydIn();
  return { w, mw: num(A.toolMw().v), tvd: S.job.well ? num(S.job.well.tvd) : undefined, stvd: num(h.shoeTVD), fg: num((S.job.hyd || {}).shoeFG), surf: w && w.surfaceVolume > 0 ? w.surfaceVolume : undefined };
}
const pick = (k, a) => { const n = num(D()[k]); return n === undefined && String(D()[k]).trim() === '' ? a[k] : n; };
function input() {
  const d = D(), a = auto(), w = a.w;
  return { MW: pick('mw', a), TVD: pick('tvd', a), shoeTVD: pick('stvd', a), shoeFG: pick('fg', a), surface: pick('surf', a), SIDPP: num(d.sidpp), SICP: num(d.sicp), gain: num(d.gain), SCR: num(d.scr), spm: num(d.spm), sg: num(d.sg),
    TD: w ? w.TD : undefined, bit: w ? w.bitDepth : undefined, stringCap: w ? w.stringCapacity : undefined, annVol: w ? w.annularVolume : undefined, below: w ? w.belowBitVolume : undefined, vstk: w && !w.noPump ? w.vstk : undefined, segments: w ? w.segments.map((s) => ({ from: s.from, to: s.to, annCap: s.annCap })) : [] };
}
const up = (x) => x.drop100 < -1e-6; /* the final pressure is the higher one */
const active = () => ['sidpp', 'sicp', 'scr', 'gain'].some((k) => String(D()[k]).trim() !== '');
function inp(k, label, o) {
  const a = o.a; return '<div class="fld"><label class="lab">' + label + ' ' + badge(o.b || 'F') + '</label><input class="inp" data-ks="' + k + '"' + (o.q ? ' data-q="' + o.q + '"' : '') + ' value="' + esc(show(o.q, D()[k])) + '" inputmode="decimal" aria-label="' + esc(label) + '" placeholder="' + esc(a && a[k] !== undefined ? 'auto: ' + raw(o.q, parseFloat(a[k].toPrecision(6))) : o.ph || '') + '"></div>';
}
const P = (v) => U('pressure', v, 0), stk = (n, m) => fmt(n, 0) + ' stk' + (m == null ? '' : ' (' + fmt(m, 0) + ' min)');
const KIND = { gas: 'probably gas', mix: 'oil, or gas with oil or water', water: 'probably water' };
function rows(x) {
  const o = [['Kill mud weight, rounded up', U('density', x.KMW, 1)], ['Kill mud weight before rounding', U('density', x.KMW_exact, 2)], ['Initial circulating pressure', P(x.ICP)], ['Final circulating pressure', P(x.FCP)]];
  if (x.MAASP != null) o.push(['Highest casing pressure now (MAASP)', x.MAASP > 0 ? P(x.MAASP) : 'none, the mud is at the fracture gradient']);
  if (x.MAASP_kill != null && x.KMW > x.MW) o.push(['MAASP with kill mud in the hole', x.MAASP_kill > 0 ? P(x.MAASP_kill) : 'none']);
  o.push(['Strokes, surface to bit', stk(x.bitStrokes, x.bitMin)], ['Strokes, bit to surface', stk(x.annStrokes, x.annMin)], ['Strokes, total', stk(x.totalStrokes, x.bitMin == null ? null : x.bitMin + x.annMin)]);
  if (x.drop100 != null) o.push(['Pressure ' + (up(x) ? 'rise' : 'drop') + ' for every 100 strokes', U('pressure', Math.abs(x.drop100), 1)]);
  o.push(['Mud to weight up', U('volume', x.volume, 1)], ['Barite', U('mass', x.barite_lb, 0) + ' (' + fmt(x.barite_lb * 0.45359237 / 1000, 1) + ' MT)'], ['Barite per volume of mud', U('conc', x.lbPerBbl, 1)]);
  if (x.kick) o.push(['Kick height, estimate', U('length', x.kick.height_ft, 0)], ['Kick gradient, estimate', U('gradient', x.kick.gradient, 3) + ' (' + KIND[x.kick.kind] + ')']);
  return o;
}
const work = (x) => 'Kill mud = ' + fmt(x.MW, 2) + ' + ' + fmt(x.SIDPP, 0) + ' ÷ (0.052 × ' + fmt(x.TVD, 0) + ') = ' + fmt(x.KMW_exact, 3) + ', used: ' + fmt(x.KMW, 2) + ' ppg\nInitial pressure = ' + fmt(x.SCR, 0) + ' + ' + fmt(x.SIDPP, 0) + ' = ' + fmt(x.ICP, 0) + ' psi\nFinal pressure = ' + fmt(x.SCR, 0) + ' × ' + fmt(x.KMW, 2) + ' ÷ ' + fmt(x.MW, 2) + ' = ' + fmt(x.FCP, 0) + ' psi' +
  (x.MAASP == null ? '' : '\nHighest casing pressure = (' + fmt(x.shoeFG, 2) + ' − ' + fmt(x.MW, 2) + ') × 0.052 × ' + fmt(x.shoeTVD, 0) + ' = ' + fmt(x.MAASP, 0) + ' psi') + '\nStrokes to bit = ' + fmt(x.stringCap, 1) + ' ÷ ' + fmt(x.vstk, 4) + ' = ' + fmt(x.bitStrokes, 0) + '\nStrokes bit to surface = ' + fmt(x.annVol, 1) + ' ÷ ' + fmt(x.vstk, 4) + ' = ' + fmt(x.annStrokes, 0) + (x.drop100 == null ? '' : '\n' + (up(x) ? 'Rise' : 'Drop') + ' per 100 strokes = (' + fmt(up(x) ? x.FCP : x.ICP, 0) + ' − ' + fmt(up(x) ? x.ICP : x.FCP, 0) + ') ÷ ' + fmt(x.bitStrokes / 100, 2) + ' = ' + fmt(Math.abs(x.drop100), 1) + ' psi') +
  '\nBarite = ' + fmt(x.lbPerBbl, 2) + ' lb/bbl × ' + fmt(x.volume, 1) + ' bbl = ' + fmt(x.barite_lb, 0) + ' lb';
const source = () => A.mwSource(num(D().mw), 'this card');
const box = (t) => '<div class="' + (/^STOP/.test(t) ? 'stop' : 'warn') + '"><span class="ic">!</span><span>' + esc(t) + A.why(t) + '</span></div>';
const safe = '<div class="safe"><span class="ic">i</span><span>For planning and checking only. It does not replace the rig\'s approved kill sheet or the well-control procedure.</span></div>';
const wellWarns = () => { const wc = S.job.well && S.job.well.holes && S.job.well.holes.length ? A.wellCompute({ ignorePump: true }).res : null; return wc && wc.ok ? wc.warnings.filter((t) => /^Gap of|^Hole intervals/.test(t)) : []; };
function result() {
  if (!active()) return '';
  const q = DF.killSheet(input()); if (!q.ok) return '<div class="card"><h2>Result</h2>' + q.errors.map(box).join('') + '</div>';
  const x = q.r, src = source(), w = q.warnings.concat(src.warns, wellWarns()), stop = w.filter((t) => /^STOP/.test(t));
  return '<div class="card"><h2>Result</h2>' + stop.map(box).join('') + '<div class="big" style="font-size:22px;font-weight:700">Kill mud ' + U('density', x.KMW, 1) + '</div><div>' + rows(x).slice(1).map((r) => '<div class="res"><span>' + esc(r[0]) + '</span><span><b>' + esc(r[1]) + '</b></span></div>').join('') + '</div>' + (src.text ? '<div class="cap">' + esc(src.text) + '</div>' : '') + w.filter((t) => !/^STOP/.test(t)).map(box).join('') + (S.showWorking ? '<div class="wk">' + esc(workNote() + work(x)) + '</div>' : '') +
    '<div class="btns"><button class="btn" data-ksact="save">Save to results</button>' + A.shareBtn('kill') + '<button class="btn btn-2" data-ksact="work">' + (S.showWorking ? 'Hide the working' : 'Show the working') + '</button></div>' + (S.notice && S.notice.screen === 'kill' ? '<div class="okb"><span class="ic">✓</span><span>' + esc(S.notice.text) + '</span></div>' : '') + '</div>' +
    (x.schedule.length ? '<div class="card" id="killTable"><h2>Drill pipe pressure while pumping</h2><div class="note">Kill mud from surface to the bit, at the slow pump rate. After the bit, hold the final pressure until kill mud is back at surface.</div><div class="tbl-wrap"><table class="ref-tbl"><thead><tr><th>Strokes</th><th>Pressure</th></tr></thead><tbody>' + x.schedule.map((r) => '<tr><td>' + fmt(r[0], 0) + '</td><td>' + P(r[1]) + '</td></tr>').join('') + '</tbody></table></div></div>' : '');
}
function screen() {
  const a = auto(), p = { q: 'pressure' }, f = (q, ph, b) => ({ q, a, ph, b });
  return '<div class="col"><div class="card"><h2>Kill sheet</h2>' + safe + '<div class="note">Wait and Weight method, bit on bottom. SIDPP is the shut-in drill pipe pressure. SICP is the shut-in casing pressure. Read both after they settle.</div><div class="two">' +
    inp('sidpp', 'SIDPP, ' + uL('pressure'), Object.assign({ ph: eg('pressure', 300) }, p)) + inp('sicp', 'SICP, ' + uL('pressure'), Object.assign({ ph: eg('pressure', 450) }, p)) + inp('scr', 'Slow pump, ' + uL('pressure'), Object.assign({ ph: eg('pressure', 500) }, p)) + inp('spm', 'At strokes/min', { ph: 'e.g. 30' }) + inp('gain', 'Pit gain, ' + uL('volume'), { q: 'volume', ph: 'optional' }) + inp('surf', 'Surface mud, ' + uL('volume'), f('volume', eg('volume', 400))) + '</div><div class="cap">Slow pump is the pressure measured before the kick, at the slow rate, with the current mud. Surface mud is the volume in the pits that will be weighted up.</div></div>' +
    '<div class="card"><h2>From the other screens</h2><div class="note">Filled for you. Type a value only to change it here.</div><div class="two">' + inp('mw', 'Current MW, ' + uL('density'), f('density', eg('density', 12))) + inp('tvd', 'TVD, ' + uL('length'), f('length', eg('length', 10000))) + inp('stvd', 'Shoe TVD, ' + uL('length'), f('length', eg('length', 8000))) + inp('fg', 'Shoe FG, ' + uL('density'), f('density', eg('density', 14.5), 'USER')) + inp('sg', 'Barite SG', { b: 'TYPICAL' }) + '</div><div class="cap">FG is the fracture gradient, written as a mud weight. Volumes, depths and pump output come from Well and volumes. Use the pump that will do the kill.</div></div></div><div class="col" id="ksOut">' + result() + '</div>';
}
const NAME = { sidpp: ['Shut-in drill pipe pressure', 'pressure', 0], sicp: ['Shut-in casing pressure', 'pressure', 0], scr: ['Slow pump pressure', 'pressure', 0], spm: ['Slow pump rate, strokes per minute', null, 0], gain: ['Pit gain', 'volume', 1], surf: ['Surface mud volume', 'volume', 1], mw: ['Current mud weight', 'density', 2], tvd: ['TVD', 'length', 0], stvd: ['Casing shoe TVD', 'length', 0], fg: ['Shoe fracture gradient', 'density', 2], sg: ['Barite SG', null, 2] };
function save() {
  const i = input(), q = DF.killSheet(i); if (!q.ok) return; const x = q.r, a = auto(), inputs = {};
  const add = (k, name, text, label) => { inputs['ks.' + k] = { id: 'ks.' + k, name, q: 'text', v: null, u: '', text, label, rev: 0 }; };
  Object.keys(NAME).forEach((k) => { const f = NAME[k], v = pick(k, a); if (Number.isFinite(v)) add(k, f[0], f[1] ? U(f[1], v, f[2]) : fmt(v, f[2]), k === 'sg' ? 'TYPICAL' : k === 'fg' ? 'USER' : 'F'); });
  add('string', 'Drill string volume', U('volume', x.stringCap, 1), 'C'); add('ann', 'Annular volume', U('volume', x.annVol, 1), 'C'); add('pump', 'Pump output', U('pumpout', x.vstk, 4), 'C');
  S.job.calculations.push(A.mark({ id: 'calc_' + A.pad(++S.job.seq.calc, 4), t: new Date().toISOString(), status: 'current', history: [], tab: 'kill', title: 'Kill sheet', type: q.type, formulaVersion: '1.0', inputs, constants: Object.assign({}, S.job.constants), tableVersions: { method: 'Wait and Weight' }, flaggedRows: [], results: x, display: { head: { big: U('density', x.KMW, 1), note: 'Kill mud weight' }, rows: rows(x).concat(x.schedule.map((r) => ['Drill pipe pressure at ' + fmt(r[0], 0) + ' stk', P(r[1])])) }, warnings: q.warnings.concat(source().warns, wellWarns()), safety: q.safety, rounding: { note: 'Full precision stored; values are rounded only when shown.' }, killSnapshot: JSON.parse(JSON.stringify(i)) }));
  const id = S.job.calculations[S.job.calculations.length - 1].id; S.selCalc = id; touch(); S.notice = { screen: 'kill', text: 'Saved to results as ' + id + '.' };
}
document.addEventListener('input', (ev) => { const t = ev.target; if (!t.dataset || t.dataset.ks === undefined) return; S.job.kill = Object.assign(D(), { [t.dataset.ks]: store(t.dataset.q, t.value) }); S.notice = null; touch(); const e = document.getElementById('ksOut'); if (e) e.innerHTML = result(); });
document.addEventListener('click', (ev) => { const t = ev.target.closest ? ev.target.closest('[data-ksact]') : null; if (!t) return; if (t.dataset.ksact === 'work') S.showWorking = !S.showWorking; else { save(); A.persist(); } A.render(); });
/* STALE when any number that goes into the sheet has changed, also on another screen */
A.killStale = (rec) => JSON.stringify(rec.killSnapshot) !== JSON.stringify(input());
A.killScreen = screen; A.killInput = input; A.savers.kill = save;
})();
