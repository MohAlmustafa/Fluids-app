/* Drilling Fluids App: unit layer (US and Hybrid). Display and typing only.
   Everything is stored and calculated in canonical oilfield units, so switching units never changes a result or a saved job. */
(function () {
'use strict';
const A = window.DFA, { S, fmt, parseNum, FIELDS } = A;
/* Quantities the user can set: key, name, linked quantities that follow it, unit options as [stored key, metric twin for the links]. */
const QS = [
  ['length', 'Depth and length (ROP follows)', ['rop']], ['dia', 'Diameter (nozzle area follows)', ['area']], ['volume', 'Volume', []], ['density', 'Mud weight and density', []],
  ['pressure', 'Pressure', []], ['gradient', 'Pressure gradient', []], ['flow', 'Flow rate', []], ['vel', 'Velocity (jet velocity follows)', ['velj']],
  ['lincap', 'Pipe and annular capacity', []], ['pumpout', 'Pump output', []], ['conc', 'Concentration', []], ['mass', 'Total mass (shown beside MT)', []],
  ['temp', 'Temperature', []], ['yp', 'Yield point and gels', []], ['power', 'Power (forces and HSI follow)', ['force', 'pull', 'hsi']]];
const METRIC = { length: 'm', dia: 'mm', volume: 'm3', density: 'kg/m3', pressure: 'kPa', gradient: 'kPa/m', flow: 'L/min', vel: 'm/min', lincap: 'L/m', pumpout: 'L/stk', conc: 'kg/m3', mass: 'kg', temp: '°C', yp: 'Pa', power: 'kW' };
const LINK = { rop: ['length', 'm', 'm/hr'], area: ['dia', 'mm', 'mm²'], velj: ['vel', 'm/min', 'm/s'], force: ['power', 'kW', 'N'], hsi: ['power', 'kW', 'W/mm²'], pull: ['power', 'kW', 'kN'] };
const LABEL = { m3: 'm³', 'kg/m3': 'kg/m³', 'lb/ft3': 'lb/ft³', 'm3/min': 'm³/min', 'm3/m': 'm³/m', 'm3/stk': 'm³/stk' };
/* Decimals to add to the oilfield number of decimals so that no precision is lost on screen. */
const DP = { kN: 1, m: 1, 'm/hr': 1, mm: -2, m3: 1, L: -1, gal: 0, 'kg/m3': -2, 'kg/L': 1, 'lb/ft3': 0, kPa: 0, bar: 2, 'kPa/m': -1, 'L/min': 0, 'm3/min': 3, 'bbl/min': 2, 'm/min': 1, 'm/s': 1, 'L/m': -3, 'm3/m': 0, 'L/stk': -2, 'm3/stk': 1, 'mm²': -3, kW: 1, N: 0, 'W/mm²': 0, '°C': 0, Pa: 1, kg: 0 };
const canon = (q) => DF.UNITS[q].canon;
const cfg = () => { const p = S.prefs; if (!p.units || !p.units.h) p.units = { sys: 'us', h: {} }; return p.units; };
const hybrid = () => cfg().sys === 'hybrid';
function unitOf(q) {
  if (!hybrid()) return canon(q);
  if (LINK[q]) { const l = LINK[q]; return unitOf(l[0]) === l[1] ? l[2] : canon(q); }
  const u = cfg().h[q]; return u && u in DF.UNITS[q].u ? u : canon(q);
}
const label = (u) => LABEL[u] || u;
const uL = (q) => label(unitOf(q));
const conv = (q, v) => (unitOf(q) === canon(q) ? v : DF.fromCanon(q, v, unitOf(q)));
const dpOf = (q, dp) => { const u = unitOf(q); if (u === canon(q)) return dp; if (q === 'conc') return dp; return Math.max(0, Math.min(6, dp + (DP[u] || 0))); };
/* number only, and number with unit */
const N = (q, v, dp) => fmt(Number.isFinite(v) ? conv(q, v) : v, dpOf(q, dp));
const U = (q, v, dp) => N(q, v, dp) + ' ' + uL(q);
/* full-precision number for labels and engine messages */
const raw = (q, v) => (unitOf(q) === canon(q) ? String(v) : String(parseFloat(conv(q, v).toPrecision(6))));
const mass = (MT, lb) => fmt(MT, 2) + ' MT (' + U('mass', lb, 0) + ')';
/* typed text <-> canonical text kept in the job */
function show(q, text) { const n = parseNum(text); return !q || unitOf(q) === canon(q) || !Number.isFinite(n) ? (text == null ? '' : String(text)) : String(parseFloat(conv(q, n).toPrecision(8))); }
function store(q, text) { const n = parseNum(text); return !q || unitOf(q) === canon(q) || !Number.isFinite(n) ? text : String(parseFloat(DF.toCanon(q, n, unitOf(q)).toPrecision(12))); }
const eg = (q, v) => 'e.g. ' + raw(q, v);
DF.setUnitFormat((q, v, dp) => (unitOf(q) === canon(q) ? (dp == null ? String(v) : v.toFixed(dp)) : dp == null ? raw(q, v) : conv(q, v).toFixed(dpOf(q, dp))) + ' ' + uL(q));

/* Register fields keep their own unit chip. A change here moves every field of that quantity to the new unit; pack sizes keep theirs. */
const follows = (id) => !/^pack\./.test(id) && QS.some((x) => x[0] === FIELDS[id].q);
function apply(job) { if (!job || !job.register) return; Object.keys(job.register).forEach((id) => { if (FIELDS[id] && follows(id)) A.showIn(job.register[id], unitOf(FIELDS[id].q)); }); }
function applyAll() { [S.job, S.jobs.field, S.jobs.practice].concat(S.jobLists.field, S.jobLists.practice).forEach(apply); }
function setSystem(sys) { cfg().sys = sys === 'hybrid' ? 'hybrid' : 'us'; applyAll(); }
function setUnit(q, u) { if (DF.UNITS[q] && u in DF.UNITS[q].u) { cfg().h[q] = u; applyAll(); } }
function setAll(metric) { QS.forEach((x) => { cfg().h[x[0]] = metric ? METRIC[x[0]] : canon(x[0]); }); applyAll(); }
A.fieldUnit = (id) => (follows(id) ? unitOf(FIELDS[id].q) : FIELDS[id].u);

function unitsCard() {
  const hy = hybrid(), b = (on, act, v, t) => '<span class="' + (on ? 'on' : '') + '" data-act="' + act + '" data-v="' + v + '" role="button" tabindex="0">' + t + '</span>';
  let h = '<div class="card"><h2>Units</h2><div class="seg" style="align-self:flex-start" role="group" aria-label="Unit system">' + b(!hy, 'unitsys', 'us', 'US oilfield') + b(hy, 'unitsys', 'hybrid', 'Hybrid') + '</div>';
  if (hy) h += '<div class="note">Choose a unit for each quantity. The choice applies to every screen, result and export on this device.</div><div class="btns"><button class="btn btn-2 sm" data-act="unitall" data-v="metric">Set all to metric</button><button class="btn btn-2 sm" data-act="unitall" data-v="us">Set all to US</button></div><div class="two">' +
    QS.map((x) => '<div class="fld"><label class="lab" for="uq_' + x[0] + '">' + x[1] + '</label><select class="sel-lg" id="uq_' + x[0] + '" data-uq="' + x[0] + '">' + Object.keys(DF.UNITS[x[0]].u).filter((u) => !(x[0] === 'mass' && u === 'MT')).map((u) => '<option value="' + u + '"' + (unitOf(x[0]) === u ? ' selected' : '') + '>' + label(u) + '</option>').join('') + '</select></div>').join('') + '</div>';
  return h + '<div class="note">Values are stored in one fixed unit and converted only for display, so switching units never changes a result. Input fields with a unit chip can still be changed one at a time. Nozzles stay in 1/32 in.; pipe weights stay in lb/ft.</div></div>';
}
const workNote = () => (hybrid() ? 'Worked in oilfield units (bbl, ft, in., ppg, psi, gpm). The result is then converted to your units.\n\n' : '');
A.U = { N, U, uL, unitOf, hybrid, show, store, raw, eg, mass, conv, dpOf, label, apply, setSystem, setUnit, setAll, unitsCard, workNote, QS };
})();
