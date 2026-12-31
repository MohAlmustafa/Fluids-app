/* Drilling Fluids App core: units, calculations, job file helpers, XLSX writer.
   Pure functions, no DOM. Canonical units: bbl, ft, in, ppg, lb, psi, lb/bbl, mg/l, % v/v, degrees F. */
(function (root) {
'use strict';
const TABLES = (typeof SALT_TABLES !== 'undefined') ? SALT_TABLES : require('./brines.js');
const C = { PPG_PER_SG: 8.345, GAL_PER_BBL: 42, KG_PER_LB: 0.45359237, M3_PER_BBL: 0.158987294928 };

/* ---------- units ---------- */
const KGM3_TO_LBBBL = (1 / C.KG_PER_LB) * C.M3_PER_BBL; // 1 kg/m3 in lb/bbl
const UNITS = {
  volume:  { canon: 'bbl', u: { bbl: 1, m3: 1 / C.M3_PER_BBL, L: 1 / (C.M3_PER_BBL * 1000), gal: 1 / 42 } },
  density: { canon: 'ppg', u: { ppg: 1, 'kg/L': C.PPG_PER_SG, 'kg/m3': C.PPG_PER_SG / 1000, 'lb/ft3': 1 / 7.48052 } },
  sg:      { canon: 'SG', u: { SG: 1 } },
  mass:    { canon: 'lb', u: { lb: 1, kg: 1 / C.KG_PER_LB, MT: 1000 / C.KG_PER_LB } },
  conc:    { canon: 'lb/bbl', u: { 'lb/bbl': 1, 'kg/m3': KGM3_TO_LBBBL } },
  chloride:{ canon: 'mg/l', u: { 'mg/l': 1, 'g/l': 1000 } },
  pctv:    { canon: '% v/v', u: { '% v/v': 1 } },
  temp:    { canon: '°F', u: { '°F': 1, '°C': 1 } },
  visc:    { canon: 'cP', u: { cP: 1 } },
  yp:      { canon: 'lb/100 ft²', u: { 'lb/100 ft²': 1, Pa: 2.088543 } },
  cec:     { canon: 'meq/100 g', u: { 'meq/100 g': 1 } },
  hours:   { canon: 'hr', u: { hr: 1, min: 1 / 60 } },
  length:  { canon: 'ft', u: { ft: 1, m: 1 / 0.3048 } },
  dia:     { canon: 'in.', u: { 'in.': 1, mm: 1 / 25.4 } },
  pct:     { canon: '%', u: { '%': 1 } },
  volt:    { canon: 'V', u: { V: 1 } },
  pressure:{ canon: 'psi', u: { psi: 1, kPa: 1 / 6.894757293, bar: 14.503773773 } },
  gradient:{ canon: 'psi/ft', u: { 'psi/ft': 1, 'kPa/m': 0.3048 / 6.894757293 } },
  flow:    { canon: 'gpm', u: { gpm: 1, 'L/min': 1 / 3.785411784, 'm3/min': 1000 / 3.785411784, 'bbl/min': 42 } },
  vel:     { canon: 'ft/min', u: { 'ft/min': 1, 'm/min': 1 / 0.3048 } },
  velj:    { canon: 'ft/s', u: { 'ft/s': 1, 'm/s': 1 / 0.3048 } },
  rop:     { canon: 'ft/hr', u: { 'ft/hr': 1, 'm/hr': 1 / 0.3048 } },
  lincap:  { canon: 'bbl/ft', u: { 'bbl/ft': 1, 'L/m': 0.3048 / (C.M3_PER_BBL * 1000), 'm3/m': 0.3048 / C.M3_PER_BBL } },
  pumpout: { canon: 'bbl/stk', u: { 'bbl/stk': 1, 'L/stk': 1 / (C.M3_PER_BBL * 1000), 'm3/stk': 1 / C.M3_PER_BBL } },
  area:    { canon: 'in²', u: { 'in²': 1, 'mm²': 1 / 645.16 } },
  power:   { canon: 'hp', u: { hp: 1, kW: 1 / 0.745699872 } },
  force:   { canon: 'lb', u: { lb: 1, N: 1 / 4.4482216153 } },
  pull:    { canon: 'lb', u: { lb: 1, kN: 1 / 0.0044482216153 } },
  hsi:     { canon: 'hp/in²', u: { 'hp/in²': 1, 'W/mm²': 645.16 / 745.699872 } },
  none:    { canon: '', u: { '': 1 } }
};
function toCanon(q, v, u) {
  if (q === 'temp') return u === '°C' ? v * 9 / 5 + 32 : v;
  if (q === 'none') return v;
  const d = UNITS[q]; if (!d || !(u in d.u)) throw new Error('unknown unit ' + q + ':' + u);
  return v * d.u[u];
}
function fromCanon(q, v, u) {
  if (q === 'temp') return u === '°C' ? (v - 32) * 5 / 9 : v;
  if (q === 'none') return v;
  const d = UNITS[q]; if (!d || !(u in d.u)) throw new Error('unknown unit ' + q + ':' + u);
  return v / d.u[u];
}
/* Unit text inside engine messages. The default is oilfield units; the UI may install a formatter. Never used in a calculation. */
const defaultUF = (q, v, dp) => (dp == null ? String(v) : v.toFixed(dp)) + ' ' + UNITS[q].canon;
let UF = defaultUF;
function setUnitFormat(fn) { UF = typeof fn === 'function' ? fn : defaultUF; }
function convert(q, v, from, to) { return fromCanon(q, toCanon(q, v, from), to); }
function unitList(q) { return Object.keys(UNITS[q].u); }

/* ---------- helpers ---------- */
const ceilPacks = (x) => Math.ceil(x - 1e-9);
function result(errors, warnings, extra) {
  return Object.assign({ ok: errors.length === 0, errors, warnings }, extra || {});
}
const pos = (x) => typeof x === 'number' && isFinite(x) && x > 0;
function packOf(totalKg, pack) {
  if (!pack || !pos(pack.size)) return null;
  const sizeKg = toCanon('mass', pack.size, pack.unit) * C.KG_PER_LB;
  const exact = totalKg / sizeKg;
  return { size: pack.size, unit: pack.unit, countExact: exact, count: ceilPacks(exact) };
}
const SOLIDS_NOTE = 'Adding weighting agent adds solids. Recheck PV, YP, gels and sag risk after the treatment.';
const SAFETY = 'Engineering calculation for review, not an approved procedure. This changes hydrostatic pressure: check it against the approved program.';
const SAFETY_LAB = 'Engineering calculation for review, not an approved procedure.';

/* ---------- mud math ---------- */
function weightUpAdd(i) {
  const e = [], w = [];
  if (!pos(i.V1)) e.push('Initial volume must be greater than 0.');
  if (!pos(i.W1)) e.push('Initial mud weight must be greater than 0.');
  if (!pos(i.W2)) e.push('Target mud weight must be greater than 0.');
  if (!pos(i.sg)) e.push('Weighting agent specific gravity must be greater than 0.');
  if (e.length) return result(e, w);
  const rho = i.sg * C.PPG_PER_SG;
  if (i.W2 < i.W1) e.push('The target is below the initial weight. Use dilution or weight reduction.');
  else if (i.W2 === i.W1) e.push('The target equals the initial weight. Nothing to add.');
  if (i.W2 >= rho) e.push('The target must stay below the weighting agent density (' + UF('density', rho, 3) + '). No amount of agent can reach it.');
  if (e.length) return result(e, w);
  const lbPerBbl = C.GAL_PER_BBL * rho * (i.W2 - i.W1) / (rho - i.W2);
  const totalLb = lbPerBbl * i.V1, totalKg = totalLb * C.KG_PER_LB, totalMT = totalKg / 1000;
  const volAdded = totalLb / (C.GAL_PER_BBL * rho), finalVolume = i.V1 + volAdded;
  const Wcalc = (i.V1 * C.GAL_PER_BBL * i.W1 + totalLb) / (finalVolume * C.GAL_PER_BBL);
  if (pos(i.pit) && finalVolume > i.pit) w.push('Final volume ' + UF('volume', finalVolume, 1) + ' is above the pit capacity ' + UF('volume', i.pit) + '. Use dump and weight.');
  w.push(SOLIDS_NOTE);
  return result(e, w, { type: 'weightUp.addMaterial', safety: SAFETY, r: {
    agentDensity_ppg: rho, lbPerBbl, totalMass_lb: totalLb, totalMass_kg: totalKg, totalMass_MT: totalMT,
    volumeAdded_bbl: volAdded, finalVolume_bbl: finalVolume, massBalanceResidual_ppg: Wcalc - i.W2, pack: packOf(totalKg, i.pack) } });
}
function dumpAndWeight(i) {
  const e = [], w = [];
  if (!pos(i.V1) || !pos(i.W1) || !pos(i.W2) || !pos(i.sg)) e.push('Volume, weights and specific gravity must all be greater than 0.');
  if (e.length) return result(e, w);
  const rho = i.sg * C.PPG_PER_SG;
  if (i.W2 <= i.W1) e.push('The target must be above the initial weight.');
  if (i.W2 >= rho) e.push('The target must stay below the weighting agent density (' + UF('density', rho, 3) + ').');
  if (e.length) return result(e, w);
  const Vb = i.V1 * (i.W2 - i.W1) / (rho - i.W1), keep = i.V1 - Vb;
  const totalLb = C.GAL_PER_BBL * rho * Vb, totalKg = totalLb * C.KG_PER_LB;
  const Wcalc = (keep * i.W1 + Vb * rho) / i.V1;
  if (pos(i.minKeep) && keep < i.minKeep) w.push('The mud kept (' + UF('volume', keep, 1) + ') is below the minimum the pits must keep.');
  w.push('The dumped mud is a cost and a disposal volume.'); w.push(SOLIDS_NOTE);
  return result(e, w, { type: 'weightUp.dumpAndWeight', safety: SAFETY, r: {
    agentDensity_ppg: rho, volumeDumped_bbl: Vb, volumeKept_bbl: keep, totalMass_lb: totalLb, totalMass_kg: totalKg,
    totalMass_MT: totalKg / 1000, massBalanceResidual_ppg: Wcalc - i.W2, pack: packOf(totalKg, i.pack) } });
}
function dilution(i) {
  const e = [], w = [];
  if (!pos(i.V1) || !pos(i.W1) || !pos(i.W2) || !pos(i.Wd)) e.push('Volume and all weights must be greater than 0.');
  if (e.length) return result(e, w);
  if (!(i.W1 > i.W2)) e.push('The target must be below the initial weight. Use weight-up to raise it.');
  if (!(i.W2 > i.Wd)) e.push('The diluent density must be below the target, otherwise the target cannot be reached.');
  if (e.length) return result(e, w);
  const Vd = i.V1 * (i.W1 - i.W2) / (i.W2 - i.Wd), Vf = i.V1 + Vd;
  const Wcalc = (i.V1 * i.W1 + Vd * i.Wd) / Vf;
  w.push('Valid only when the fluids mix without volume change. Not valid for brines or fluids of different salinity.');
  w.push('Dilution also dilutes chemicals and solids. Restore polymer, emulsifier, lime or salt as the system requires.');
  if (i.oilBased) w.push('Diluting oil-based or synthetic mud changes the oil/water ratio and water-phase salinity: run a retort and chloride check.');
  return result(e, w, { type: 'dilution', safety: SAFETY, r: { diluentVolume_bbl: Vd, finalVolume_bbl: Vf, massBalanceResidual_ppg: Wcalc - i.W2 } });
}
function mixTwo(i) {
  const e = [], w = [];
  const dV = i.dV || 0;
  if (i.mode === 'target') {
    if (!pos(i.V1) || !pos(i.W1) || !pos(i.W2) || !pos(i.Wt)) e.push('Volume and all weights must be greater than 0.');
    else if (!((i.Wt > Math.min(i.W1, i.W2)) && (i.Wt < Math.max(i.W1, i.W2)))) e.push('The target must lie between the two mud weights.');
    if (e.length) return result(e, w);
    const V2 = i.V1 * (i.Wt - i.W1) / (i.W2 - i.Wt);
    w.push('Assumes the muds mix without volume change.');
    return result(e, w, { type: 'mix.target', safety: SAFETY, r: { volumeOfSecond_bbl: V2, finalVolume_bbl: i.V1 + V2, finalWeight_ppg: (i.V1 * i.W1 + V2 * i.W2) / (i.V1 + V2) } });
  }
  if (!pos(i.V1) || !pos(i.W1) || !pos(i.V2) || !pos(i.W2)) e.push('Volumes and weights must be greater than 0.');
  if (i.oilBasedMix) e.push('Mixing an oil-based mud with a water-based mud is blocked.');
  if (e.length) return result(e, w);
  const Vf = i.V1 + i.V2 - dV, Wf = (i.V1 * i.W1 + i.V2 * i.W2) / Vf;
  if (!(Vf > 0)) return result(['The volume contraction is larger than the total volume.'], w);
  if (dV === 0) w.push('Assumes the muds mix without volume change (contraction set to 0). Not valid for brines or muds of different salinity.');
  if (pos(i.pit) && Vf > i.pit) w.push('Final volume is above the pit capacity.');
  return result(e, w, { type: 'mix.two', safety: SAFETY, r: { finalVolume_bbl: Vf, finalWeight_ppg: Wf } });
}

/* ---------- salts and brines (M-I Mud Manual tables, 20 C, 100% purity) ---------- */
function saltInfo(key) { return TABLES.meta.find((m) => m.key === key) || null; }
function tableRows(salt) { return TABLES[salt]; }
const FRESH_WATER = [0, 1.0, C.PPG_PER_SG, 0, 0, 0, 1.0, 32, null];
function interpolateSalt(salt, kgL) {
  const rows = tableRows(salt), lo = rows[0], hi = rows[rows.length - 1];
  if (kgL < lo[1] - 1e-9 || kgL > hi[1] + 1e-9) return null;
  for (let k = 0; k < rows.length; k++) {
    if (Math.abs(rows[k][1] - kgL) < 1e-9) return { row: rows[k], interpolated: false, f: 0 };
    if (k < rows.length - 1 && kgL > rows[k][1] && kgL < rows[k + 1][1]) {
      const a = rows[k], b = rows[k + 1], f = (kgL - a[1]) / (b[1] - a[1]);
      return { row: a.map((x, j) => (x == null || b[j] == null ? null : x + f * (b[j] - x))), interpolated: true, f };
    }
  }
  return null;
}
// Like interpolateSalt, but fresh water (1.000 kg/l, no salt) is the lower end, so a start from water works.
function saltProps(salt, kgL) {
  const rows = tableRows(salt);
  if (kgL < 1.0 - 1e-9) return null;
  if (Math.abs(kgL - 1.0) < 1e-9) return { row: FRESH_WATER.slice(), interpolated: false, fromWater: true, f: 0 };
  if (kgL < rows[0][1] - 1e-9) {
    const f = (kgL - 1.0) / (rows[0][1] - 1.0);
    return { row: FRESH_WATER.map((x, j) => (x == null || rows[0][j] == null ? null : x + f * (rows[0][j] - x))), interpolated: true, fromWater: true, f };
  }
  return interpolateSalt(salt, kgL);
}
/* The lowest or highest row typed as printed (NaCl 8.38 lb/gal for 1.005 kg/l) means that row. */
function rowEnd(salt, ppg) {
  const rows = tableRows(salt), k = ppg / C.PPG_PER_SG, lo = rows[0], hi = rows[rows.length - 1];
  return k < lo[1] && ppg >= lo[2] - 0.0051 ? lo[1] : k > hi[1] && ppg <= hi[2] + 0.0051 ? hi[1] : k;
}
const anionName = (salt) => (salt === 'K2SO4' ? 'Sulfate' : /Br/.test(salt) ? 'Bromide' : /COOH$/.test(salt) ? 'Formate' : 'Chloride');
const saltSource = (salt) => { const m = saltInfo(salt); return m && m.supplement ? m.source : TABLES.source; };
const saltRef = (salt) => { const m = saltInfo(salt); return m && m.supplement ? 'the supplementary salt table' : 'the built-in salt table'; };
/* Extra warnings for the supplementary tables. pct is the highest concentration used. */
function supplementWarn(info, pct, tct, limit, w) {
  if (!info.supplement) return;
  if (info.typicalFrom != null && pct >= info.typicalFrom) w.push('TYPICAL density: this part of the ' + info.name.toLowerCase() + ' table rests on one source. Confirm the density with a hydrometer or the supplier table.');
  if (tct == null) w.push('No crystallization point is available for ' + info.name.toLowerCase() + '. Get it from the supplier certificate or a lab test.');
  else w.push('The crystallization point is a TYPICAL value' + (limit ? ' and an upper limit' : '') + '. ' + (info.tctRange ? 'At ' + UF('density', info.tctRange[0], 1) + ' published values run from about ' + UF('temp', info.tctRange[1], 0) + ' to ' + UF('temp', info.tctRange[2], 0) + '. ' : '') + 'Confirm it with the supplier certificate or a lab test (API RP 13J) before any cold exposure.');
}
/* Published crystallization points that are warmer than the built-in table, or that fill its empty rows: [% w/w, deg F]. Used for a warning only, never for a result. */
const TCT_OTHER = { KCl: [[19, 13.5], [20, 24.8], [21, 32], [22, 39.2], [23, 46.4], [24, 55.4]],
  NH4Cl: [[13, 14.5], [14, 12.9], [15, 11.3], [16, 10.4], [17, 9.5], [18, 8.6], [19, 7.6], [20, 9.3], [21, 17.2], [22, 25], [23, 33], [24, 42.8]] };
/* The other value, when it is more than 2 deg F warmer than the table or the table has none; otherwise null. */
function tctOther(salt, pct, tct) {
  const t = TCT_OTHER[salt]; if (!t || pct < t[0][0] || pct > t[t.length - 1][0] + 1e-9) return null;
  let k = 0; while (k < t.length - 2 && pct > t[k + 1][0]) k++;
  const F = t[k][1] + (pct - t[k][0]) / (t[k + 1][0] - t[k][0]) * (t[k + 1][1] - t[k][1]);
  return tct == null || F - tct > 2 ? F : null;
}
function tctWarn(salt, pct, tct, w) {
  const F = tctOther(salt, pct, tct); if (F == null) return;
  w.push('Crystallization point: ' + (tct == null ? 'the salt table has no value at this strength. Another published table gives about ' + UF('temp', F, 0) + '. Plan with this value' : 'published values differ at this strength. The salt table gives ' + UF('temp', tct, 0) + ', another published table gives about ' + UF('temp', F, 0) + '. Plan with the warmer value') + ' and confirm it with a lab test (API RP 13J) before any cold exposure.');
}
function saltCheck(salt, e) {
  const info = saltInfo(salt);
  if (!info) e.push('Unknown salt.');
  else if (!info.available) e.push(info.name + ' is not offered: ' + info.reason);
  return info;
}
/* Salts sold with water in them (77 % flake, 94 % pellet and so on): what is not salt is counted as water that comes with the product. For the other salts the rest is taken as inert. */
const HYDRATED = { CaCl2: 1, MgCl2: 1, CaBr2: 1 }, WATER_LB_BBL = C.PPG_PER_SG * C.GAL_PER_BBL;
const waterIn = (salt, purity) => (HYDRATED[salt] && purity < 1 ? (1 / purity - 1) / WATER_LB_BBL : 0); /* bbl of water for each lb of pure salt */
const restNote = (salt, purity) => (purity >= 1 ? [] : HYDRATED[salt] ? ['Product at ' + (purity * 100).toFixed(1).replace(/\.0$/, '') + ' % purity: the rest is counted as water in the salt, and the water to add is reduced by that amount. If the supplier sheet says that the rest is another salt or solids, check the density on a pilot sample.'] : ['The rest of the product is taken as inert: it adds nothing to the density or to the water. Check the density on a pilot sample.']);
function brineSalt(i) {
  const e = [], w = [];
  const info = saltCheck(i.salt || 'NaCl', e);
  if (!pos(i.density_ppg)) e.push('Target density must be greater than 0.');
  if (!pos(i.volume_bbl)) e.push('Volume required must be greater than 0.');
  const purity = i.purity == null ? 1 : i.purity;
  if (!(purity > 0 && purity <= 1)) e.push('Salt purity must be above 0 and at most 100%.');
  if (e.length) return result(e, w);
  const salt = info.key, kgL = rowEnd(info.key, i.density_ppg);
  const hit = interpolateSalt(salt, kgL);
  if (!hit) {
    const rows = tableRows(salt);
    return result(['The density is outside the ' + info.name.toLowerCase() + ' table range (' + UF('density', rows[0][2]) + ' to ' + UF('density', rows[rows.length - 1][2]) + ', ' + rows[0][0] + ' to ' + rows[rows.length - 1][0] + ' % w/w). The app does not extrapolate.'], w);
  }
  const r = hit.row, saltPerBbl = r[5], waterPerBbl = r[6];
  const saltLb = i.volume_bbl * saltPerBbl / purity, saltKg = saltLb * C.KG_PER_LB;
  const saltWater = i.volume_bbl * saltPerBbl * waterIn(salt, purity), addWater = i.volume_bbl * waterPerBbl - saltWater;
  if (addWater < 0) return result(['This product brings more water than the brine needs: ' + UF('volume', saltWater, 1) + ' in the salt against ' + UF('volume', i.volume_bbl * waterPerBbl, 1) + ' in the brine. This density cannot be reached with it. Use a drier product.'], w);
  w.push(...restNote(salt, purity));
  if (hit.interpolated) w.push('Interpolated between two table rows (' + (hit.f * 100).toFixed(1) + '% of the way). Result is marked interpolated.');
  if (i.temp_F != null && Math.abs(i.temp_F - 68) > 5) w.push('The table is at 20 °C (68 °F). Density changes with temperature.');
  if (info.note) w.push(info.note);
  supplementWarn(info, r[0], r[7], r[9] > 0, w);
  tctWarn(salt, r[0], r[7], w);
  w.push('Density is not additive in volume: quantities come from the table, not from adding salt and water volumes.');
  return result(e, w, { type: 'brine.' + salt, salt, interpolated: hit.interpolated, safety: SAFETY, r: {
    weightPct: r[0], density_kgL: r[1], density_ppg_table: r[2], anion_mgL: r[3], cation_mgL: r[4], chloride_mgL: anionName(salt) === 'Chloride' ? r[3] : null,
    saltPerBbl_lb: saltPerBbl, waterPerBbl_bbl: waterPerBbl, crystallization_F: r[7], crystallizationLimit: r[9] > 0,
    totalSalt_lb: saltLb, totalSalt_kg: saltKg, totalSalt_MT: saltKg / 1000, totalWater_bbl: addWater, saltWater_bbl: saltWater,
    pack: packOf(saltKg, i.pack), purity } });
}
const brineNaCl = (i) => brineSalt(Object.assign({}, i, { salt: 'NaCl' }));
// Weight-up of a clear fluid with a soluble salt: the water is conserved and the table gives salt and water per bbl at each density.
function weightUpSalt(i) {
  const e = [], w = [];
  const info = saltCheck(i.salt, e);
  if (!pos(i.V1)) e.push('Initial volume must be greater than 0.');
  if (!pos(i.W1)) e.push('Initial density must be greater than 0.');
  if (!pos(i.W2)) e.push('Target density must be greater than 0.');
  const purity = i.purity == null ? 1 : i.purity;
  if (!(purity > 0 && purity <= 1)) e.push('Salt purity must be above 0 and at most 100%.');
  if (e.length) return result(e, w);
  const salt = info.key, rows = tableRows(salt), top = rows[rows.length - 1];
  if (i.W1 < C.PPG_PER_SG - 1e-9) e.push('The initial density is below fresh water (' + UF('density', 8.345, 3) + ').');
  if (i.W2 <= i.W1) e.push(i.W2 < i.W1 ? 'The target is below the initial density. Use dilution to lower it.' : 'The target equals the initial density. Nothing to add.');
  const p1 = e.length ? null : saltProps(salt, i.W1 / C.PPG_PER_SG), p2 = e.length ? null : saltProps(salt, i.W2 / C.PPG_PER_SG > top[1] ? rowEnd(salt, i.W2) : i.W2 / C.PPG_PER_SG);
  if (!e.length && !p1) e.push('The initial density is above the ' + info.name.toLowerCase() + ' table range (up to ' + UF('density', top[2]) + ').');
  if (!e.length && !p2) e.push('The target is above the ' + info.name.toLowerCase() + ' table range (up to ' + UF('density', top[2]) + ', ' + top[0] + ' % w/w). The app does not extrapolate.');
  if (e.length) return result(e, w);
  const a = p1.row, b = p2.row;
  const k = waterIn(salt, purity), room = b[6] - k * b[5];
  if (room <= 1e-6 || a[6] - k * a[5] <= 1e-6) return result(['This product brings so much water that ' + UF('density', i.W2) + ' cannot be reached with it. Use a drier product or a lower target.'], w);
  const Vf = i.V1 * (a[6] - k * a[5]) / room; /* water in the fluid plus water in the salt = water in the final brine */
  const pureLb = Vf * b[5] - i.V1 * a[5], saltLb = pureLb / purity, saltKg = saltLb * C.KG_PER_LB;
  const KG_BBL = C.M3_PER_BBL * 1000;
  const mFinal = Vf * b[1] * KG_BBL, saltWater = pureLb * k, mCalc = i.V1 * a[1] * KG_BBL + (pureLb + saltWater * WATER_LB_BBL) * C.KG_PER_LB;
  if (p1.interpolated || p2.interpolated) w.push('Interpolated between table rows' + (p1.fromWater ? ' (including fresh water)' : '') + '. The result is marked interpolated.');
  w.push(...restNote(salt, purity));
  w.push('Valid for a clear fluid. In a mud with solids or polymers the water phase changes and the final density differs: apply it to the water phase using the retort water.');
  w.push('The table is at 20 °C (68 °F). Density changes with temperature.');
  if (info.note) w.push(info.note);
  supplementWarn(info, b[0], b[7], b[9] > 0, w);
  tctWarn(salt, b[0], b[7], w);
  return result(e, w, { type: 'weightUp.salt.' + salt, salt, interpolated: p1.interpolated || p2.interpolated, safety: SAFETY, r: {
    initialWeightPct: a[0], finalWeightPct: b[0], finalDensity_kgL: b[1], finalCrystallization_F: b[7], crystallizationLimit: b[9] > 0,
    totalSalt_lb: saltLb, totalSalt_kg: saltKg, totalSalt_MT: saltKg / 1000, saltPerBblInitial_lb: saltLb / i.V1,
    finalVolume_bbl: Vf, volumeIncrease_bbl: Vf - i.V1, saltWater_bbl: saltWater, massBalanceResidual_pct: (mCalc - mFinal) / mFinal * 100, pack: packOf(saltKg, i.pack), purity } });
}

/* ---------- solids analysis, water-based mud (M-I method, Chapter 9) ---------- */
function solidsWBM(i) {
  const e = [], w = [];
  const need = ['MW', 'Cl', 'oil', 'water', 'rhoOil', 'rhoHGS', 'rhoLGS'];
  for (const k of need) if (!(typeof i[k] === 'number' && isFinite(i[k]))) e.push('Missing input: ' + k + '.');
  if (e.length) return result(e, w);
  if (!(i.rhoHGS > i.rhoLGS)) e.push('The weighting agent density must be above the low-gravity solids density.');
  if (i.Cl < 0 || i.Cl > 190000) e.push('Chloride is outside the range of the saltwater curve (0 to 190,000 mg/l).');
  if (i.oil < 0 || i.water < 0 || i.oil + i.water >= 100) e.push('Retort oil and water must be positive and add to less than 100%.');
  if (e.length) return result(e, w);
  const Cl = i.Cl, rw = C.PPG_PER_SG;
  const SGsw = 1 + 1.166e-6 * Cl - 8.375e-13 * Cl * Cl + 1.338e-18 * Cl * Cl * Cl;
  const rhoSW = SGsw * rw, wtPct = Cl * 1.65 / (SGsw * 10000);
  const Vsalt = i.water * (1 / (SGsw * (100 - wtPct) / 100) - 1);
  const naclLbBbl = (i.water + Vsalt) * Cl * 1.65 / 10000 * 3.5 / 100;
  const VHGS = (100 * i.MW - (100 - i.water - Vsalt - i.oil) * i.rhoLGS - (Vsalt + i.water) * rhoSW - i.rhoOil * i.oil) / (i.rhoHGS - i.rhoLGS);
  const VLGS = 100 - i.water - Vsalt - i.oil - VHGS;
  if (VLGS < -0.05 || VHGS < -0.05) w.push('A negative solids volume came out. Check mud weight, chloride, oil and water.');
  const HGSlb = VHGS / 100 * i.rhoHGS * 42, LGSlb = VLGS / 100 * i.rhoLGS * 42;
  const r = { saltwaterSG: SGsw, saltwaterDensity_ppg: rhoSW, naclWeightPct: wtPct, saltVol_pct: Vsalt, naclLbPerBbl: naclLbBbl,
    HGS_pct: VHGS, HGS_lbPerBbl: HGSlb, LGS_pct: VLGS, LGS_lbPerBbl: LGSlb, suspendedSolids_pct: VHGS + VLGS,
    impliedRetortSolids_pct: 100 - i.oil - i.water };
  if (typeof i.retortSolids === 'number' && isFinite(i.retortSolids)) {
    const sum = i.oil + i.water + i.retortSolids; r.retortSum_pct = sum; r.retortSolids_pct = i.retortSolids;
    r.retortSolidsGap_pct = i.retortSolids - r.impliedRetortSolids_pct;
    if (Math.abs(sum - 100) > 2) w.push('Retort sum is ' + sum.toFixed(0) + '% (oil ' + i.oil + ', water ' + i.water + ', solids ' + i.retortSolids + '). The tolerance is 2%. Recheck the readings: these results depend on oil and water.');
  }
  if (typeof i.MBT === 'number' && typeof i.cecDS === 'number' && typeof i.cecBent === 'number' && isFinite(i.MBT + i.cecDS + i.cecBent)) {
    const F = i.cecBent > 0 ? i.cecDS / i.cecBent : NaN;
    if (!(F >= 0 && F < 1)) {
      w.push('Bentonite and drill solids not calculated: the CEC of the drill solids must be at least 0 and below the CEC of commercial bentonite (' + i.cecBent + ' meq/100 g).');
    } else {
      const bent = (i.MBT - F * LGSlb) / (1 - F);
      if (bent < -1e-9) {
        w.push('Bentonite came out negative (' + UF('conc', bent, 1) + '). Check the MBT against the CEC of the drill solids and the low-gravity solids result.');
      } else {
        const bentPos = Math.max(bent, 0), Vb = bentPos / (i.rhoLGS * 0.42); // lb/bbl per % v/v = density (ppg) x 42 / 100
        r.bentonite_lbPerBbl = bentPos; r.bentonite_pct = Vb; r.drillSolids_pct = VLGS - Vb; r.drillSolids_lbPerBbl = LGSlb - bentPos;
        if (r.drillSolids_pct < -0.05) w.push('Drill solids came out negative. Check the MBT and the low-gravity solids result.');
        if (bentPos > 1e-9) r.dsBentRatio = (VLGS - Vb) / Vb;
        else { r.dsBentRatio = null; w.push('No bentonite (MBT equals the equivalent of the low-gravity solids): the drill solids to bentonite ratio is not defined.'); }
      }
    }
  }
  w.push('Method: NaCl saltwater curve. The API RP 13B-1 method is still to be added; check results against it before relying on them.');
  return result(e, w, { type: 'solids.waterBased', safety: null, r });
}
function unweightedLGS(i) {
  const e = [];
  if (!pos(i.MW) || !pos(i.rhoLGS)) e.push('Mud weight and low-gravity solids density must be greater than 0.');
  else if (i.MW < C.PPG_PER_SG) e.push('The mud weight is below the density of fresh water.');
  else if (i.rhoLGS <= C.PPG_PER_SG) e.push('The solids density must be above the water density.');
  if (e.length) return result(e, []);
  return result(e, ['For an unweighted freshwater mud this is more accurate than a retort.'], { type: 'solids.unweighted', r: { LGS_pct: 100 * (i.MW - C.PPG_PER_SG) / (i.rhoLGS - C.PPG_PER_SG) } });
}
function solidsOilBased(i) {
  const e = [], w = [];
  if (!i) return result(['Missing inputs.'], w);
  for (const k of ['MW', 'Cl', 'oil', 'water', 'rhoOil', 'rhoHGS', 'rhoLGS']) if (!(typeof i[k] === 'number' && isFinite(i[k]))) e.push('Missing input: ' + k + '.');
  if (e.length) return result(e, w);
  if (!(i.rhoHGS > i.rhoLGS)) e.push('The weighting agent density must be above the low-gravity solids density.');
  if (!(i.water > 0)) e.push('Retort water must be greater than 0 for the water-phase salinity.');
  if (!(i.Cl > 0)) e.push('Whole-mud chloride must be greater than 0.');
  if (i.oil < 0 || i.water < 0 || i.oil + i.water >= 100) e.push('Retort oil and water must be positive and add to less than 100%.');
  if (e.length) return result(e, w);
  const Ag = i.Cl / 10000, rw = C.PPG_PER_SG; // 1 ml of 0.282 N AgNO3 = 10 mg chloride
  const wt = Ag * 1.565 / (Ag * 1.565 + i.water) * 100;
  if (wt >= 40) return result(['The CaCl2 in the water phase calculates to ' + wt.toFixed(1) + ' % w/w, above the 40 % limit of the CaCl2 equations. Recheck the chloride titration and the retort water.'], w);
  const SGbr = 1.000318525 + 8.0899459e-3 * wt + 4.0944872e-5 * wt * wt + 1.4220309e-7 * wt * wt * wt;
  const rhoBr = SGbr * rw;
  const brineVol = i.water * 100 / (SGbr * (100 - wt));
  const Vsalt = brineVol - i.water;
  const cor = 100 - i.water - i.oil - Vsalt;
  const VHGS = (100 * i.MW - cor * i.rhoLGS - brineVol * rhoBr - i.rhoOil * i.oil) / (i.rhoHGS - i.rhoLGS);
  const VLGS = cor - VHGS;
  if (VLGS < -0.05 || VHGS < -0.05) w.push('A negative solids volume came out. Check mud weight, chloride, oil and water.');
  const r = { ag: Ag, saltWeightPct: wt, saltLbPerBbl: Ag * 5.4775, brineSG: SGbr, brineDensity_ppg: rhoBr, saltMgPerL: 10000 * wt * SGbr, waterPhaseChloride_mgl: wt * SGbr * 6393,
    OWR_oil: 100 * i.oil / (i.oil + i.water), saltVol_pct: Vsalt, correctedSolids_pct: cor,
    HGS_pct: VHGS, HGS_lbPerBbl: VHGS / 100 * i.rhoHGS * 42, LGS_pct: VLGS, LGS_lbPerBbl: VLGS / 100 * i.rhoLGS * 42, suspendedSolids_pct: VHGS + VLGS,
    impliedRetortSolids_pct: 100 - i.oil - i.water };
  r.OWR_water = 100 - r.OWR_oil;
  if (typeof i.retortSolids === 'number' && isFinite(i.retortSolids)) {
    const sum = i.oil + i.water + i.retortSolids; r.retortSum_pct = sum; r.retortSolids_pct = i.retortSolids; r.retortSolidsGap_pct = i.retortSolids - r.impliedRetortSolids_pct;
    if (Math.abs(sum - 100) > 2) w.push('Retort sum is ' + sum.toFixed(0) + '% (oil ' + i.oil + ', water ' + i.water + ', solids ' + i.retortSolids + '). The tolerance is 2%. Recheck the readings: these results depend on oil and water.');
  }
  if (r.OWR_oil < 50) w.push('The oil fraction is below 50 % of the liquid phase. Check the retort reading.');
  w.push('Assumes all the chloride is CaCl2. If NaCl is also present, this overstates the CaCl2 and the results change. Use the two-salt method with a calcium titration in that case.');
  w.push('Method: CaCl2 equations, brine and solids balance. The API RP 13B-2 method differs in some cases and is still to be added; check results against it before relying on them.');
  return result(e, w, { type: 'solids.oilBased', safety: null, r });
}


/* ---------- Version 2: well volumes, pump, circulation, displacement ---------- */
const K1029 = 1029.4, PUMP_K = 4117.66, DUPLEX_K = 6176.5, FT3_PER_BBL = 5.6146;
const PIPE = (typeof PIPE_TABLES !== 'undefined') ? PIPE_TABLES : require('./pipes.js');
const finite = (x) => typeof x === 'number' && isFinite(x);
function pumpOutput(p) {
  if (!p) return { ok: false, errors: ['Pump data is missing.'] };
  if (p.mode === 'direct') {
    if (!pos(p.output)) return { ok: false, errors: ['Enter the pump output per stroke.'] };
    return { ok: true, vstk: p.output, source: 'entered output (taken as final, efficiency already included)' };
  }
  if (!pos(p.liner) || !pos(p.stroke)) return { ok: false, errors: ['Enter the liner ID and stroke length.'] };
  if (p.mode === 'duplex' && !pos(p.rod)) return { ok: false, errors: ['Enter the rod diameter of the duplex pump.'] };
  if (p.mode === 'duplex' && p.rod >= p.liner) return { ok: false, errors: ['The rod must be smaller than the liner.'] };
  if (!(p.eff > 0 && p.eff <= 100)) return { ok: false, errors: ['Pump efficiency must be above 0 and not above 100 %.'] };
  /* duplex, double acting: both sides of two pistons, one stroke = forward and back */
  if (p.mode === 'duplex') { const d100 = (2 * p.liner * p.liner - p.rod * p.rod) * p.stroke / DUPLEX_K; return { ok: true, vstk: d100 * p.eff / 100, v100: d100, source: 'calculated, duplex, ' + p.eff + ' % efficiency' }; }
  const v100 = p.liner * p.liner * p.stroke / PUMP_K;
  return { ok: true, vstk: v100 * p.eff / 100, v100, source: 'calculated, triplex, ' + p.eff + ' % efficiency' };
}
function pumpTable7aCheck(liner, stroke, eff) {
  if (!pos(liner) || !pos(stroke)) return result(['Enter the liner ID and stroke length.'], []);
  const v100 = liner * liner * stroke / PUMP_K;
  const v100ManualDiv = liner * liner * stroke / 4116;
  const isStroke95Flag = Math.abs(stroke - 9.5) < 1e-6;
  const v100_925 = isStroke95Flag ? liner * liner * 9.25 / PUMP_K : null;
  const pctDiff925 = isStroke95Flag ? (v100_925 - v100) / v100 * 100 : 0;
  const effOk = pos(eff) && eff <= 100;
  const vstk = effOk ? v100 * eff / 100 : null;
  const w = [];
  if (isStroke95Flag) {
    w.push('Check the stroke: some printed pump tables show values for a 9.5 in. stroke that are about 2.6% low and match a 9.25 in. stroke (' + UF('pumpout', v100_925, 4) + ' at 100% vs ' + UF('pumpout', v100, 4) + ' for 9.5 in.). Confirm the actual pump stroke length.');
  }
  return result([], w, { type: 'pump.table7a', r: { liner, stroke, eff: effOk ? eff : null, v100, v100ManualDiv, vstk, isStroke95Flag, v100_925, pctDiff925 } });
}
/* round tank: D and L in ft, level in inches from the bottom. Lying tanks have flat ends. */
function roundTank(p) {
  if (!pos(p.D) || !finite(p.level) || p.level < 0) return 0;
  const r = p.D / 2, h = p.level / 12;
  if (p.shape === 'vert') return Math.PI * r * r * h / FT3_PER_BBL;
  if (!pos(p.L)) return 0; const y = Math.min(h, p.D);
  return p.L * (r * r * Math.acos(Math.max(-1, Math.min(1, (r - y) / r))) - (r - y) * Math.sqrt(Math.max(0, 2 * r * y - y * y))) / FT3_PER_BBL;
}
function pitVolume(pits) {
  return (pits || []).reduce((s, p) => s + (p.shape === 'vert' || p.shape === 'horiz' ? roundTank(p) : pos(p.L) && pos(p.W) && finite(p.level) && p.level >= 0 ? p.L * p.W * (p.level / 12) / FT3_PER_BBL : 0), 0);
}
function stringProps(c, tjOn) {
  const cap0 = c.id * c.id / K1029, plainDisp = (c.od * c.od - c.id * c.id) / K1029;
  let cap = cap0, disp = (c.kind === 'hwdp' && finite(c.dispPrinted)) ? c.dispPrinted : plainDisp, annAdj = 0, corrected = false;
  if (tjOn && c.kind === 'dp' && c.tj && pos(c.tj.od) && pos(c.tj.id) && pos(c.tj.len) && pos(c.tj.joint)) {
    const f = c.tj.len / c.tj.joint;
    cap += f * (c.tj.id * c.tj.id - c.id * c.id) / K1029;
    disp += f * ((c.tj.od * c.tj.od - c.tj.id * c.tj.id) - (c.od * c.od - c.id * c.id)) / K1029;
    annAdj = f * (c.tj.od * c.tj.od - c.od * c.od) / K1029; corrected = true;
  }
  return { cap, disp, annAdj, corrected, plainCap: cap0, plainDisp };
}
/* One hole at each depth. Where intervals overlap, the mud is inside the inner one: casing or liner before open hole, then the smaller ID. */
function innerHoles(H) {
  const cut = Array.from(new Set(H.flatMap((h) => [h.top, h.bottom]))).sort((a, b) => a - b), o = [];
  for (let k = 0; k < cut.length - 1; k++) {
    const a = cut[k], b = cut[k + 1], c = H.filter((h) => h.top < b - 1e-9 && h.bottom > a + 1e-9); if (b - a < 1e-9 || !c.length) continue;
    const h = c.reduce((p, q) => ((p.type === 'open') !== (q.type === 'open') ? (q.type === 'open' ? p : q) : q.id < p.id ? q : p)), last = o[o.length - 1];
    if (last && last.src === h && Math.abs(last.bottom - a) < 1e-9) last.bottom = b; else o.push(Object.assign({}, h, { top: a, bottom: b, src: h }));
  }
  o.forEach((h) => { delete h.src; }); return o;
}
function wellVolumes(i) {
  const e = [], w = [];
  const holes = (i.holes || []).slice().sort((a, b) => a.top - b.top), str = i.string || [];
  if (!holes.length) e.push('Enter at least one hole interval (casing, liner or open hole).');
  if (!str.length) e.push('Enter at least one string component.');
  if (e.length) return result(e, w);
  holes.forEach((h, n) => {
    if (!(finite(h.top) && finite(h.bottom) && h.bottom > h.top && h.top >= 0)) e.push('Hole interval ' + (n + 1) + ': enter a top and a bottom MD, with the bottom below the top.');
    if (!pos(h.id)) e.push('Hole interval ' + (n + 1) + ': enter the inside diameter.'); else if (h.id > 100) e.push('Hole interval ' + (n + 1) + ': the inside diameter (' + UF('dia', h.id) + ') is too large. Use a point for decimals.');
  });
  str.forEach((c, n) => {
    if (!(pos(c.od) && pos(c.id) && pos(c.len))) e.push('String component ' + (n + 1) + ': enter OD, ID and length.');
    else if (c.id >= c.od) e.push('String component ' + (n + 1) + ': the ID must be smaller than the OD.');
    else if (i.tjOn && c.kind === 'dp' && c.tj && pos(c.tj.od) && pos(c.tj.id) && pos(c.tj.len) && pos(c.tj.joint)) {
      if (c.tj.id >= c.tj.od) e.push('String component ' + (n + 1) + ': the connection ID must be smaller than the connection OD.');
      if (c.tj.len >= c.tj.joint) e.push('String component ' + (n + 1) + ': the tool-joint length (' + UF('length', c.tj.len) + ') must be shorter than the average joint length (' + UF('length', c.tj.joint) + '). Check that the two are not swapped.');
    }
  });
  if (e.length) return result(e, w);
  const pump = pumpOutput(i.pump); if (!pump.ok) return result(pump.errors, w);
  if (i.mdTvdTrap) e.push('Volumes use measured depth (MD). Enter MD, not TVD.');
  const TD = Math.max(...holes.map((h) => h.bottom)), bit = str.reduce((s, c) => s + c.len, 0);
  if (bit > TD + 1e-9) e.push('The string (' + UF('length', bit, 0) + ') is longer than the hole (' + UF('length', TD, 0) + ' MD). Check the lengths.');
  if (holes[0].top > 1e-9) w.push('The first hole interval starts at ' + UF('length', holes[0].top) + ', not at surface.');
  { let end = holes[0].bottom, at = 1; for (let n = 1; n < holes.length; n++) { const h = holes[n], g = h.top - end; if (g > 1e-6) w.push('Gap of ' + UF('length', g, 0) + ' between hole intervals ' + at + ' and ' + (n + 1) + '.'); else if (g < -1e-6) w.push('Hole intervals ' + at + ' and ' + (n + 1) + ' overlap by ' + UF('length', Math.min(-g, h.bottom - h.top), 0) + '. The overlap is counted once, with the inner one: casing or liner before open hole, then the smaller ID.'); if (h.bottom > end) { end = h.bottom; at = n + 1; } } }
  if (e.length) return result(e, w);
  // effective hole capacity (bbl/ft) per interval
  let gauge = false;
  const H = innerHoles(holes).map((h) => {
    let cap = h.id * h.id / K1029, basis = 'cased';
    if (h.type === 'open') {
      if (finite(h.caliper) && h.caliper > 0) { cap = h.caliper * h.caliper / K1029; basis = 'caliper'; }
      else if (finite(h.washout) && h.washout > 0) { cap *= 1 + h.washout / 100; basis = 'washout'; }
      else { basis = 'gauge'; gauge = true; }
    }
    const eff = basis === 'caliper' ? h.caliper : basis === 'washout' ? h.id * Math.sqrt(1 + h.washout / 100) : h.id; /* the diameter that gives this capacity */
    return Object.assign({}, h, { cap, basis, eff, gaugeCap: h.id * h.id / K1029 });
  });
  if (gauge) w.push('Open hole is taken at gauge size: this is an estimate. Enter a washout or caliper if the hole is enlarged.');
  // string components with cumulative depths
  let z = 0;
  const S = str.map((c) => { const p = stringProps(c, i.tjOn); const o = Object.assign({}, c, p, { from: z, to: z + c.len }); z += c.len; return o; });
  if (i.tjOn) S.filter((c) => c.kind === 'dp' && !c.corrected).forEach((c) => w.push('Tool-joint correction is ON but drill pipe "' + (c.name || c.od + ' in.') + '" has no complete connection data. It stays plain pipe.'));
  // validation: pipe OD against hole ID at the same depth
  const holeAt = (d) => H.find((h) => d >= h.top - 1e-9 && d <= h.bottom + 1e-9);
  // breakpoints
  const bp = new Set([0, bit]); H.forEach((h) => { if (h.top < bit) bp.add(h.top); if (h.bottom < bit) bp.add(h.bottom); }); S.forEach((c) => bp.add(c.to));
  const pts = Array.from(bp).filter((x) => x >= 0 && x <= bit + 1e-9).sort((a, b) => a - b);
  const segs = [];
  for (let n = 0; n < pts.length - 1; n++) {
    const a = pts[n], b = pts[n + 1], mid = (a + b) / 2; if (b - a < 1e-9) continue;
    const h = holeAt(mid); if (!h) continue; /* do not invent annular volume inside a gap between hole intervals */
    const c = S.find((x) => mid >= x.from && mid < x.to) || S[S.length - 1];
    const dMin = Math.min(h.id, h.eff); if (c.od >= dMin - 1e-9) { e.push('The ' + UF('dia', c.od) + ' string component does not fit inside the ' + UF('dia', dMin) + ' hole at ' + UF('length', a, 0) + ' to ' + UF('length', b, 0) + '.'); continue; }
    if (c.corrected && c.tj.od >= dMin - 1e-9) { e.push('The ' + UF('dia', c.tj.od) + ' connection OD does not fit inside the ' + UF('dia', dMin) + ' hole at ' + UF('length', a, 0) + ' to ' + UF('length', b, 0) + '.'); continue; }
    const ac = h.cap - c.od * c.od / K1029 - c.annAdj;
    segs.push({ from: a, to: b, len: b - a, hole: h, comp: c, annCap: ac, annVol: ac * (b - a), id: h.id });
  }
  if (!e.length && !segs.length) e.push('No hole interval covers the drill string. Check the top and bottom depths.');
  if (e.length) return result(e, w);
  // hole below the bit
  let below = 0, holeTotal = 0;
  H.forEach((h) => { const len = Math.max(0, h.bottom - Math.max(h.top, 0)); holeTotal += h.cap * len; below += h.cap * Math.max(0, h.bottom - Math.max(h.top, bit)); });
  const annVol = segs.reduce((s, x) => s + x.annVol, 0);
  const stringCap = S.reduce((s, c) => s + c.cap * c.len, 0), disp = S.reduce((s, c) => s + c.disp * c.len, 0);
  const holeIn = annVol + stringCap + below, residual = holeTotal - disp - holeIn;
  const surface = finite(i.surfaceVolume) && i.surfaceVolume >= 0 ? i.surfaceVolume : pitVolume(i.pits);
  const tcv = holeIn + surface;
  const vstk = pump.vstk, Q = vstk * (i.spm || 0), hasRate = pos(i.spm);
  const circ = (vol, round) => ({ vol, strokes: round === 'up' ? Math.ceil(vol / vstk - 1e-9) : Math.round(vol / vstk), minutes: hasRate ? vol / Q : null });
  const hwdp = S.some((c) => c.kind === 'hwdp');
  const notes = [];
  if (hwdp || i.tjOn) notes.push('Residual in the cross-check: ' + (Math.abs(residual) < 0.05 ? 'closes to ' + UF('volume', 0, 1) + '.' : 'not zero. Heavy-weight pipe printed displacement includes tool joints and does not follow from OD and ID.'));
  if (!i.tjOn) w.push('Tool-joint correction: OFF, plain pipe. Capacity, displacement and annular volume are body-only values.');
  else w.push('Tool-joint correction: ON, includes tool joints for the drill pipe components with connection data.');
  if (i.pump && i.pump.mode !== 'direct' && i.pump.eff >= 100) w.push('Pump efficiency of 100 % is rarely achieved. Confirm it.');
  if (i.pump && i.pump.mode === 'calc') {
    const t7 = pumpTable7aCheck(i.pump.liner, i.pump.stroke, i.pump.eff);
    if (t7.ok && t7.warnings.length) w.push(...t7.warnings);
  }
  const r = { TD, holes: H.map((h) => ({ top: h.top, bottom: h.bottom, cap: h.cap, type: h.type })), bitDepth: bit, onBottom: Math.abs(bit - TD) < 1e-6, holeVolumeStringOut: holeTotal, stringCapacity: stringCap, annularVolume: annVol, belowBitVolume: below,
    holeVolumeStringIn: holeIn, displacement: disp, residual, surfaceVolume: surface, totalCirculating: tcv, vstk, pumpSource: pump.source, flow_bblmin: hasRate ? Q : null, gpm: hasRate ? Q * 42 : null,
    totalCirc: circ(tcv), holeCycle: circ(holeIn), bottomsUp: circ(annVol), surfaceToBit: circ(stringCap), gauge, tjOn: !!i.tjOn,
    segments: segs.map((x) => ({ from: x.from, to: x.to, hole: x.hole.type, holeId: x.hole.id, holeEff: x.hole.eff, holeBasis: x.hole.basis, pipe: x.comp.name || (x.comp.od + ' in.'), od: x.comp.od, id: x.comp.id, disp: x.comp.disp, cap: x.comp.cap, annCap: x.annCap, annVol: x.annVol, velocity: hasRate ? Q / x.annCap : null })),
    components: S.map((c) => ({ name: c.name || (c.od + ' in. ' + c.kind), kind: c.kind, od: c.od, id: c.id, len: c.len, wt: c.wt, cap: c.cap, disp: c.disp, capVol: c.cap * c.len, dispVol: c.disp * c.len, corrected: c.corrected, source: c.source || 'table' })),
    notes };
  return result(e, w, { type: 'volumes', r });
}
const GAP_MSG = 'Part of the hole above the bit has no hole interval. Close the gap on Well and volumes before running this calculation.';
/* True when any depth from surface to targetDepth (or to the last segment end when targetDepth is omitted) has no hole interval. */
function hasAnnulusGap(segments, targetDepth) {
  const segs = (segments || []).slice().sort((a, b) => a.from - b.from);
  if (!segs.length) return true;
  if (segs[0].from > 1e-6) return true;
  for (let k = 1; k < segs.length; k++) if (segs[k].from - segs[k - 1].to > 1e-6) return true;
  if (pos(targetDepth) && targetDepth - segs[segs.length - 1].to > 1e-6) return true;
  return false;
}
function annulusVolume(segments, a, b) {
  return segments.reduce((s, x) => { const lo = Math.max(a, x.from), hi = Math.min(b, x.to); return s + (hi > lo ? x.annCap * (hi - lo) : 0); }, 0);
}
/* Kill sheet, Wait and Weight, bit on bottom. The kill mud weight is rounded up to 0.1 ppg. */
const KILL_SAFETY = "Engineering calculation for review, not an approved procedure. It does not replace the rig's approved kill sheet or the well-control procedure.";
function killSheet(i) {
  const e = [], w = [], nn = (v) => finite(v) && v >= 0;
  if (!pos(i.MW)) e.push('Enter the current mud weight.'); if (!pos(i.TVD)) e.push('Enter the TVD.');
  if (!nn(i.SIDPP)) e.push('Enter the shut-in drill pipe pressure.'); if (!nn(i.SICP)) e.push('Enter the shut-in casing pressure.');
  if (!pos(i.SCR)) e.push('Enter the slow pump pressure.');
  if (!pos(i.stringCap) || !pos(i.annVol)) e.push('Fill in Well and volumes: hole intervals and drill string.');
  else if (!pos(i.vstk)) e.push('Enter the pump output on Well and volumes.');
  else if (Array.isArray(i.segments) && i.segments.length && hasAnnulusGap(i.segments, i.bit)) e.push(GAP_MSG);
  if (pos(i.TVD) && pos(i.TD) && i.TVD > i.TD + 0.5) e.push('The TVD is deeper than the measured depth. Check the depths.');
  if (pos(i.shoeTVD) && pos(i.TVD) && i.shoeTVD > i.TVD + 0.5) e.push('The casing shoe is deeper than the TVD. Check the depths.');
  if (e.length) return result(e, w);
  const exact = i.MW + i.SIDPP / (0.052 * i.TVD), KMW = i.SIDPP > 0 ? Math.ceil(exact * 10 - 1e-6) / 10 : i.MW;
  const sg = pos(i.sg) ? i.sg : 4.2, rho = sg * C.PPG_PER_SG;
  if (KMW >= rho) return result(['The kill mud weight (' + UF('density', KMW, 1) + ') is above the density of the weighting material. Check the pressures and the TVD.'], w);
  const ICP = i.SCR + i.SIDPP, FCP = i.SCR * KMW / i.MW, bitStk = Math.round(i.stringCap / i.vstk), annStk = Math.round(i.annVol / i.vstk);
  const vertical = i.TD - i.TVD <= 0.01 * i.TD, onBottom = Math.abs(i.bit - i.TD) < 1;
  const shoe = pos(i.shoeTVD) && pos(i.shoeFG), maasp = shoe ? 0.052 * (i.shoeFG - i.MW) * i.shoeTVD : null, maaspKill = shoe ? 0.052 * (i.shoeFG - KMW) * i.shoeTVD : null;
  if (shoe && KMW >= i.shoeFG) w.push('STOP. The kill mud weight (' + UF('density', KMW, 1) + ') is at or above the fracture gradient at the shoe (' + UF('density', i.shoeFG, 2) + '). The shoe can break down with this mud. Get the responsible well-control person before you pump.');
  if (shoe && i.SICP >= maasp) w.push('STOP. The shut-in casing pressure (' + UF('pressure', i.SICP, 0) + ') is at or above the highest casing pressure (' + UF('pressure', Math.max(0, maasp), 0) + '). The shoe can break down. Get the responsible well-control person now.');
  if (!onBottom) w.push('The bit is not on bottom. This sheet is for a kill with the bit on bottom, so the pressure table is not shown.');
  if (!vertical) w.push('Deviated well: the pressure table is not shown, because the straight-line pressure drop is right only for a vertical well. Use the approved deviated-well kill sheet.');
  if (pos(i.gain) && !(vertical && onBottom)) w.push('The pit gain is not used here: the kick height and type are estimated only for a vertical well with the bit on bottom.');
  if (FCP - ICP > 1e-6) w.push('The final circulating pressure is higher than the initial one, so the pressure goes up while kill mud goes down to the bit. This can happen with a small drill pipe pressure, a high slow pump pressure or a shallow well.');
  if (!shoe) w.push('Highest casing pressure is not shown: enter the shoe TVD and the shoe fracture gradient.');
  if (i.SIDPP === 0) w.push('With no drill pipe pressure the current mud already balances the zone. If there is a float in the string, the gauge can read zero: find the true pressure first.');
  if (i.SICP < i.SIDPP) w.push('The casing pressure is lower than the drill pipe pressure. That is unusual: check the gauges and read them again after the pressures settle.');
  /* kick height and gradient: vertical, on bottom, from the annulus just above the bit */
  let kick = null;
  if (pos(i.gain) && vertical && onBottom) {
    let left = i.gain, h = 0; (i.segments || []).slice().sort((a, b) => b.to - a.to).forEach((s) => { const L = Math.min(s.to - s.from, left / s.annCap); h += L; left -= L * s.annCap; });
    if (left > 1e-6) w.push('The pit gain is larger than the annulus. Check the pit gain.');
    else { const g = 0.052 * i.MW - (i.SICP - i.SIDPP) / h;
      if (g < 0 || i.SICP < i.SIDPP) w.push('The two shut-in pressures and the pit gain do not fit together, so the type of kick is not estimated. Check the gauges and the pit gain.');
      else kick = { height_ft: h, gradient: g, kind: g < 0.2 ? 'gas' : g < 0.4 ? 'mix' : 'water' }; }
  }
  if (kick) w.push('The type of kick is only a rough estimate. Treat every kick as gas until it is proven.');
  const surf = nn(i.surface) ? i.surface : 0, vol = surf + i.stringCap + i.annVol + (nn(i.below) ? i.below : 0);
  if (!(surf > 0)) w.push('No surface mud volume entered: the barite is only for the mud in the hole.');
  const per = KMW > i.MW ? C.GAL_PER_BBL * rho * (KMW - i.MW) / (rho - KMW) : 0, lb = per * vol, added = lb / (C.GAL_PER_BBL * rho);
  if (lb > 0) w.push('Barite raises the volume by ' + UF('volume', added, 1) + '. Make room in the pits. ' + SOLIDS_NOTE);
  w.push('The strokes start when kill mud enters the drill pipe. Add the strokes to fill the surface lines from the pump.');
  const sched = []; if (vertical && onBottom) { const step = 100 * Math.max(1, Math.ceil(bitStk / 6000)); for (let s = 0; s < bitStk; s += step) sched.push([s, ICP - (ICP - FCP) * s / bitStk]); sched.push([bitStk, FCP]); }
  const min = (n) => (pos(i.spm) ? n / i.spm : null);
  return result([], w, { type: 'kill.waitWeight', safety: KILL_SAFETY, r: { MW: i.MW, TVD: i.TVD, SIDPP: i.SIDPP, SICP: i.SICP, SCR: i.SCR, KMW_exact: exact, KMW, ICP, FCP, MAASP: maasp, MAASP_kill: maaspKill, shoeTVD: shoe ? i.shoeTVD : null, shoeFG: shoe ? i.shoeFG : null, bitStrokes: bitStk, annStrokes: annStk, totalStrokes: bitStk + annStk, bitMin: min(bitStk), annMin: min(annStk), stringCap: i.stringCap, annVol: i.annVol, vstk: i.vstk, drop100: vertical && onBottom && bitStk > 0 ? (ICP - FCP) / bitStk * 100 : null, volume: vol, lbPerBbl: per, barite_lb: lb, added_bbl: added, sg, vertical, onBottom, kick, schedule: sched } });
}
function displacementOp(i) {
  const e = [];
  if (!(pos(i.disp) && pos(i.len))) return result(['Enter the displacement and the length.'], []);
  const dVol = i.disp * i.len, cVol = (i.cap || 0) * i.len, k = i.kind;
  if (!['pullDry', 'pullWet', 'runOpen', 'runClosed'].includes(k)) return result(['Choose open end or closed end. The app does not assume one.'], []);
  const vol = k === 'pullDry' || k === 'runOpen' ? dVol : dVol + cVol;
  const label = { pullDry: 'Volume to fill the hole, dry pipe', pullWet: 'Volume to fill the hole, wet pipe', runOpen: 'Volume returned, open end', runClosed: 'Volume returned, closed end (metal plus capacity)' }[k];
  return result(e, [], { type: 'displacement', r: { metal_bbl: dVol, capacity_bbl: cVol, volume_bbl: vol, label, strokes: pos(i.vstk) ? Math.ceil(vol / i.vstk - 1e-9) : null } });
}
function spotPill(i) {
  if (!(finite(i.from) && finite(i.to) && i.to > i.from)) return result(['Enter the top and bottom MD of the interval to cover.'], []);
  if (!pos(i.vstk) || !finite(i.stringCap)) return result(['Calculate the well volumes first.'], []);
  const segs = i.segments || [];
  if (hasAnnulusGap(segs, i.bitDepth)) return result([GAP_MSG], []);
  const bit = pos(i.bitDepth) ? i.bitDepth : (segs.length ? segs[segs.length - 1].to : 0);
  if (i.from < 0) return result(['Enter the top and bottom MD of the interval to cover.'], []);
  if (i.to > bit + 1e-6) return result(['The interval must be above the bit (' + UF('length', bit, 0) + '). The pill comes out at the bit and goes up the annulus.'], []);
  const base = annulusVolume(segs, i.from, i.to), above = annulusVolume(segs, i.to, bit), ex = finite(i.excess) ? i.excess : 0;
  if (ex < 0) return result(['The excess must be 0 or more.'], []);
  const pill = base * (1 + ex / 100), behind = i.stringCap + above, total = pill + behind; /* the whole pill leaves the string: its tail stops at the bottom of the interval */
  const w = [];
  if (pill > annulusVolume(segs, 0, i.to) + 1e-6) w.push('The pill is larger than the annulus above the bottom of the interval, so part of it comes out at surface.');
  w.push('This puts the whole pill in the annulus. To keep part of it in the string for later, pump that much less behind it.');
  w.push('Ignores U-tubing, compressibility and mixing at the interface. Strokes round up at each stage.');
  return result([], w, { type: 'spot', r: { coverVolume: base, pillVolume: pill, behindVolume: behind, totalVolume: total, pillStrokes: Math.ceil(pill / i.vstk - 1e-9), behindStrokes: Math.ceil(behind / i.vstk - 1e-9), totalStrokes: Math.ceil(total / i.vstk - 1e-9) } });
}

/* ---------- stuck pipe (M-I Mud Manual, Chapter 15) ---------- */
/* Worksheet p. 15.24 (after Amoco TRUE): [packoff or bridge, differential, wellbore geometry] */
const STUCK_Q = {
  before: { up: [2, 0, 2], rotUp: [0, 0, 2], down: [1, 0, 2], rotDown: [0, 0, 2], still: [2, 2, 0] },
  move: { free: [0, 0, 2], restricted: [1, 0, 2], no: [0, 0, 0] },
  rotate: { free: [0, 0, 2], restricted: [2, 0, 2], no: [0, 0, 0] },
  circ: { free: [0, 2, 2], restricted: [2, 0, 0], no: [2, 0, 0] }
};
const STUCK_NAMES = ['packoff', 'differential', 'geometry'];
function stuckMechanism(i) {
  if (Object.keys(STUCK_Q).some((k) => !STUCK_Q[k][i[k]])) return result(['Answer all four questions.'], []);
  const t = [0, 1, 2].map((n) => Object.keys(STUCK_Q).reduce((s, k) => s + STUCK_Q[k][i[k]][n], 0)), max = Math.max(...t), top = STUCK_NAMES.filter((x, n) => t[n] === max), w = [];
  if (top.length > 1) w.push('The worksheet gives the same score for more than one cause. Do not choose from the score alone: use the depth, formation, overbalance, cuttings and trip record.');
  w.push('The worksheet shows the most likely cause only. More than one cause can act together, and time matters most for differential sticking.');
  return result([], w, { type: 'stuck.mechanism', safety: SAFETY_LAB, r: { packoff: t[0], differential: t[1], geometry: t[2], top, goingDown: i.before === 'down' || i.before === 'rotDown' } });
}
/* Free point from stretch, p. 15.23. 735,300 lb/ft per lb/ft of steel; a plain steel bar weighs 3.4 lb/ft per square inch, so weight = 3.4 x steel area. */
const FREE_K = 735300, STEEL_WT = 3.4;
function freeDepth(comps, stretch, P, wt) {
  let left = stretch, z = 0;
  for (const c of comps) { const q = wt(c); if (!pos(q)) return null; const full = c.len * P / (FREE_K * q); if (left <= full + 1e-12) return { depth: z + left * FREE_K * q / P, beyond: false }; left -= full; z += c.len; }
  return { depth: z, beyond: true };
}
function freePoint(i) {
  const e = [], w = [], rd = (i.stretch || []).filter((x) => x != null), comps = i.components || [];
  if (!comps.length) e.push('Enter the drill string on Well and volumes first.');
  if (!rd.length || rd.some((x) => !pos(x))) e.push('Enter at least one measured stretch greater than 0.');
  if (!pos(i.load1) || !pos(i.load2)) e.push('Enter the hook load at both marks.'); else if (i.load2 <= i.load1) e.push('The second hook load must be higher than the first.');
  if (e.length) return result(e, w);
  const avg = rd.reduce((a, b) => a + b, 0) / rd.length, P = i.load2 - i.load1, body = (c) => STEEL_WT * Math.PI / 4 * (c.od * c.od - c.id * c.id), d = freeDepth(comps, avg, P, body), nom = freeDepth(comps, avg, P, (c) => c.wt), bit = comps.reduce((s, c) => s + c.len, 0);
  if (d.beyond) return result(['The stretch is more than the whole string can give with this pull. The pipe may be moving, or a reading is wrong. Check the marks and the hook loads.'], w);
  if (pos(i.limit) && i.load2 > i.limit) w.push('STOP: the second hook load is above the entered safe limit of ' + UF('pull', i.limit, 0) + '.'); else if (!pos(i.limit)) w.push('No safe pull limit entered. Before pulling, check the weakest part of the string and the rig limit.');
  if (rd.length === 1) w.push('Only one stretch reading. Take several and use the average.');
  else if ((Math.max(...rd) - Math.min(...rd)) / avg > 0.05) w.push('The stretch readings differ by more than 5 %. Repeat the measurement.');
  if (pos(i.TVD) && pos(i.TD) && i.TVD < i.TD * 0.995) w.push('This method is for vertical wells. Friction in a deviated well makes the result wrong: use a free-point tool.');
  w.push('The main depth uses the steel area of the pipe body. The second depth uses the nominal weight, which includes tool joints, and gives a deeper point. To cover the stuck zone, use the shallower depth. Tool joints and friction are not included.');
  return result(e, w, { type: 'stuck.freePoint', safety: SAFETY_LAB, r: { stretch_in: avg, readings: rd.length, pull_lb: P, load1: i.load1, load2: i.load2, limit: pos(i.limit) ? i.limit : null, depth_ft: d.depth, depthNominal_ft: nom && !nom.beyond ? nom.depth : null, bitDepth: bit, first: { od: comps[0].od, id: comps[0].id, wt: body(comps[0]), len: comps[0].len, nominal: comps[0].wt || null } } });
}
/* Width of pipe wall in contact with the cake: chord where the pipe circle meets the cake face (pipe lying against the wall). */
function contactWidth(hole, od, cake) {
  const rc = hole / 2 - cake, r = od / 2, d = hole / 2 - r; if (!(rc > r)) return null;
  const x = (d * d + rc * rc - r * r) / (2 * d); return x <= d ? od : 2 * Math.sqrt(Math.max(0, rc * rc - x * x));
}
const STICK_MU = { wbm: [0.2, 0.35], obm: [0.1, 0.2] };
function stickingForce(i) {
  const e = [], w = [];
  if (!pos(i.MW)) e.push('Enter the mud weight.'); if (!pos(i.TVD)) e.push('Enter the TVD of the stuck zone.'); if (!pos(i.PP)) e.push('Enter the pore pressure as an equivalent mud weight.');
  if (!pos(i.len)) e.push('Enter the length of pipe in contact.'); if (!pos(i.hole) || !pos(i.od)) e.push('Enter the hole size and the pipe OD.'); else if (i.od >= i.hole) e.push('The pipe OD must be smaller than the hole.');
  if (!pos(i.width) && !pos(i.cake)) e.push('Enter the filter cake thickness, or the contact width.'); if (!STICK_MU[i.mud]) e.push('Choose the mud type.');
  if (pos(i.wellTVD) && i.TVD > i.wellTVD + 1e-6) e.push('The stuck zone TVD is deeper than the well TVD.');
  if (e.length) return result(e, w);
  const width = pos(i.width) ? i.width : contactWidth(i.hole, i.od, i.cake), dP = HYDRO_K * (i.MW - i.PP) * i.TVD;
  if (width == null) return result(['The filter cake is thicker than the space beside the pipe. Check the thickness.'], w);
  if (width > i.od + 1e-9) return result(['The contact width cannot be larger than the pipe OD.'], w);
  if (dP <= 0) return result(['The mud weight does not exceed the pore pressure, so differential sticking is not the cause here. Check the values, and check the well for flow.'], w);
  const F = dP * width * i.len * 12, mu = STICK_MU[i.mud];
  if (pos(i.margin) && F * mu[0] > i.margin) w.push('Even the low estimate is above the available overpull of ' + UF('pull', i.margin, 0) + '. Pulling alone will not free the pipe: jar down with torque and spot a soak pill.');
  else if (pos(i.margin) && F * mu[1] > i.margin) w.push('The high estimate is above the available overpull of ' + UF('pull', i.margin, 0) + '.');
  if (dP > 1000) w.push('Overbalance is above ' + UF('pressure', 1000, 0) + ': the sticking force is very high.');
  w.push('The force grows with time as the cake builds. The friction range is a published guideline. Contact length and width are rarely known: treat this as an order of size, not a pull instruction.');
  w.push('Lower mud weight reduces the force, but it is a well-control decision: follow the approved procedure.');
  return result(e, w, { type: 'stuck.force', safety: SAFETY, r: { MW: i.MW, PP: i.PP, TVD: i.TVD, dP_psi: dP, width_in: width, widthEntered: pos(i.width), cake: pos(i.cake) ? i.cake : null, hole: i.hole, od: i.od, len: i.len, mud: i.mud, mu, force_lb: F, pullLow_lb: F * mu[0], pullHigh_lb: F * mu[1], margin: pos(i.margin) ? i.margin : null, perTenth_psi: HYDRO_K * 0.1 * i.TVD } });
}
/* Soak pill from the bit to above the stuck zone, p. 15.13 to 15.15 */
function soakPill(i) {
  const e = [], w = [], segs = i.segments || [];
  if (!segs.length) return result(['Complete the Well and volumes screen first.'], w);
  if (hasAnnulusGap(segs, i.bitDepth)) return result([GAP_MSG], w);
  const bit = i.bitDepth;
  if (!(finite(i.top) && i.top >= 0 && i.top < bit)) e.push('Enter the top of the zone to cover, above the bit (' + UF('length', bit, 0) + ').');
  if (!(finite(i.wash) && i.wash >= 0)) e.push('Enter the extra volume for washout, 0 or more.'); if (!(finite(i.reserve) && i.reserve >= 0)) e.push('Enter the reserve to leave in the string, 0 or more.'); else if (i.reserve >= i.stringCap) e.push('The reserve is larger than the string capacity (' + UF('volume', i.stringCap, 1) + ').');
  if (!pos(i.MW)) e.push('Enter the mud weight.'); if (!pos(i.PW)) e.push('Enter the pill weight.');
  if (e.length) return result(e, w);
  const cover = annulusVolume(segs, i.top, bit), out = cover * (1 + i.wash / 100), pill = out + i.reserve, behind = i.stringCap - i.reserve;
  let top = bit, left = out; for (let k = segs.length - 1; k >= 0 && left > 1e-12; k--) { const v = Math.min(left, segs[k].annCap * (segs[k].to - segs[k].from)); top = segs[k].to - v / segs[k].annCap; left -= v; }
  if (left > 1e-6) return result(['The pill is larger than the whole annulus. Check the values.'], w);
  const dBit = pos(i.TVD) ? Math.min(i.TVD, bit) : null, vert = Math.min(bit - top, i.TVD || Infinity), drop = HYDRO_K * (i.MW - i.PW) * vert, emw = dBit ? i.MW - drop / (HYDRO_K * dBit) : null; /* depth of the bit, not of the hole, when off bottom */
  let inPipe = 0, v = Math.min(pill, i.stringCap); for (const c of i.components || []) { const x = Math.min(v, c.cap * c.len); inPipe += x / c.cap; v -= x; if (v <= 1e-12) break; }
  const back = HYDRO_K * (i.MW - i.PW) * Math.min(inPipe, i.TVD || Infinity), stk = (x) => Math.round(x / i.vstk);
  if (![cover, pill, behind, top, drop, back].every(finite) || !pos(i.vstk)) return result(['The well data is incomplete, so the pill and the pressure check cannot be calculated. Check Well and volumes.'], w);
  const drums = pos(i.dose) ? Math.ceil(i.dose * pill / 55 - 1e-9) : null, soak = pos(i.each) && pos(i.every) ? i.reserve / i.each * i.every / 60 : null;
  if (i.PW < i.MW - 1e-9) {
    w.push('A pill lighter than the mud lowers the bottomhole pressure and migrates upward while soaking. A pill at the mud weight avoids both.');
    if (emw != null && pos(i.PP)) { if (emw <= i.PP) w.push('STOP: with the pill in the annulus the equivalent mud weight at the bit (' + UF('density', emw, 2) + ') is at or below the pore pressure (' + UF('density', i.PP, 2) + '). The well can flow. Use a heavier or smaller pill.'); }
    else w.push('Enter the pore pressure in the pull card to check the overbalance with this light pill in the annulus.');
  } else if (i.PW > i.MW + 1e-9) w.push('The pill is heavier than the mud: check the fracture gradient.');
  if (segs.some((s) => s.to > i.top && (s.holeBasis === 'washout' || s.holeBasis === 'caliper')) && i.wash > 0) w.push('The Well screen already includes washout or caliper for this interval. The extra here is added on top.');
  if (bit < (i.TD || bit) - 1) w.push('The bit is off bottom. A pill can fall or rise below the bit; the volume below the bit is not included.');
  if (i.reserve === 0) w.push('No reserve in the string: fresh pill cannot be moved into the annulus during the soak.');
  w.push('Most failures happen because the whole stuck section is not covered. Check pill and mud compatibility with a pilot test. Ignores U-tubing and mixing. Pump efficiency affects strokes: confirm with the pit volumes.');
  return result(e, w, { type: 'stuck.soakPill', safety: SAFETY, r: { top: i.top, bit, cover_bbl: cover, wash: i.wash, out_bbl: out, reserve_bbl: i.reserve, pill_bbl: pill, behind_bbl: behind, stringCap: i.stringCap, vstk: i.vstk, pillStrokes: stk(pill), behindStrokes: stk(pill + behind) - stk(pill), totalStrokes: stk(pill + behind), gaugeTop: top, MW: i.MW, PW: i.PW, drop_psi: drop, emw_ppg: emw, back_psi: back, drums, dose: pos(i.dose) ? i.dose : null, additive_gal: pos(i.dose) ? i.dose * pill : null, soak_hr: soak, each: i.each || null, every: i.every || null } });
}

/* ---------- lost circulation (M-I Mud Manual, Chapter 14) ---------- */
const LOSS_LCM = { seep: [10, 20], partial: [15, 15], induced: [15, 30], complete: [20, 30], severe: [20, 30] };
function lossSeverity(i) {
  const e = [], w = [], none = i.returns === 'none';
  if (i.returns !== 'some' && !none) e.push('Choose whether there are returns.'); if (i.mud !== 'wbm' && i.mud !== 'obm') e.push('Choose the mud type.');
  const rate = pos(i.vol) && pos(i.min) ? i.vol / i.min * 60 : null;
  if (!none && rate == null) e.push('Enter the volume lost and the time it took.'); if (i.level != null && !(i.level >= 0)) e.push('The static mud level cannot be negative.');
  if (e.length) return result(e, w);
  let k = none ? 'complete' : rate <= 10 + 1e-6 ? 'seep' : rate <= 500 + 1e-6 ? 'partial' : 'complete';
  if (i.cause === 'cavern' || i.level >= 500) k = 'severe';
  else if (i.level >= 200 && k !== 'complete') k = 'complete';
  if (i.cause === 'induced' && (k === 'partial' || k === 'complete')) k = 'induced';
  if (rate != null && rate < 1) w.push('Below ' + UF('volume', 1, 0) + ' per hour. Check surface losses, solids control and mud temperature first.');
  if (!none && rate > 500 + 1e-6 && k === 'complete') w.push('Above the range of a partial loss: treat it as a complete loss.');
  if (!none && i.level >= 500) w.push('There are returns, but the mud level falls to ' + UF('length', i.level, 0) + ' with the pump off. A level of ' + UF('length', 500, 0) + ' or deeper counts as a severe complete loss, so the worse class is used.');
  else if (!none && i.level >= 200) w.push('There are returns, but the mud level falls to ' + UF('length', i.level, 0) + ' with the pump off. ' + (k === 'induced' ? 'A level of ' + UF('length', 200, 0) + ' or deeper shows a serious drop in mud column over the induced fracture: keep the hole full and watch for flow.' : 'A level of ' + UF('length', 200, 0) + ' or deeper counts as a complete loss, so the worse class is used.'));
  if (!none && i.cause === 'cavern') w.push('Cavernous or large vugular zones count as a severe complete loss even while some returns remain.');
  if (none && i.level == null) w.push('Measure the static mud level. From ' + UF('length', 500, 0) + ' down it is a severe loss.');
  w.push('First check that the mud is not lost at surface and that the well is not flowing. Keep the hole full. A falling mud level lowers the pressure on every open zone and can start a kick.');
  if (i.mud === 'obm') w.push('Oil and synthetic mud: fractures heal less by waiting, and many fibre and flake materials water-wet the solids and lower the electrical stability. Pilot test, and treat with wetting agent if needed.');
  const hours = pos(i.reserve) && rate ? i.reserve / rate : null;
  return result([], w, { type: 'loss.severity', safety: SAFETY, r: { cls: k, rate_bblhr: rate, returns: i.returns, level: i.level == null ? null : i.level, cause: i.cause || null, mud: i.mud, lcm: LOSS_LCM[k], reserve: pos(i.reserve) ? i.reserve : null, hours } });
}
/* Pressure of the loss zone: static level, p. 14.10, or light fluid used to fill the annulus (same balance, two fluids). */
function zoneSupport(i) {
  const e = [], w = [], light = i.method === 'light';
  if (!pos(i.Dz)) e.push('Enter the TVD of the loss zone.'); if (!pos(i.MW)) e.push('Enter the mud weight.');
  if (pos(i.TVD) && pos(i.Dz) && i.Dz > i.TVD + 1e-6) e.push('The loss zone TVD is deeper than the well TVD.');
  let L = null;
  if (!light) {
    if (!(finite(i.level) && i.level >= 0)) e.push('Enter the depth down to the static mud level.'); else L = i.level;
    if ((i.segments || []).length && hasAnnulusGap(i.segments, i.bitDepth)) e.push(GAP_MSG);
  } else { if (!pos(i.vol)) e.push('Enter the volume of light fluid needed to fill the annulus.'); if (!pos(i.light)) e.push('Enter the weight of the light fluid.'); else if (pos(i.MW) && i.light >= i.MW) e.push('The light fluid must be lighter than the mud.');
    if (!(i.segments || []).length) e.push('Complete the Well and volumes screen first.');
    else if (hasAnnulusGap(i.segments, i.bitDepth)) e.push(GAP_MSG);
    if (!e.length) { let left = i.vol; L = 0; for (const s of i.segments) { const cap = s.annCap * (s.to - s.from), v = Math.min(left, cap); L += v / s.annCap; left -= v; if (left <= 1e-9) break; } if (left > 1e-6) e.push('The light fluid is more than the whole annulus. Check the volume.'); } }
  if (!e.length && L >= i.Dz) e.push('The level is below the loss zone. Check the depths.');
  if (e.length) return result(e, w);
  const top = light ? i.light : 0, P = HYDRO_K * (top * L + i.MW * (i.Dz - L)), emw = P / (HYDRO_K * i.Dz), over = i.MW - emw, deep = pos(i.TVD) ? (top * L + i.MW * (i.TVD - L)) / i.TVD : null;
  /* Level below the bit: the open or cased hole between the bit and the level is empty too, so it is added (0.23.4). */
  let fill = !light && (i.segments || []).length ? annulusVolume(i.segments, 0, L) : null, fillBelow = 0;
  { const bit = pos(i.bitDepth) ? i.bitDepth : (i.segments || []).length ? Math.max(...i.segments.map((s) => s.to)) : null;
    if (fill != null && L > bit + 1e-6) {
      if (holeUncovered(i.holes, bit, L)) { fill = null; w.push('The static level is below the bit and part of the hole between them has no hole interval, so the volume of mud to fill the hole is not shown. Complete the hole intervals on Well and volumes.'); }
      else { fillBelow = holeVol(i.holes, bit, L); fill += fillBelow; w.push('The static level is below the bit. The mud to fill the hole includes ' + UF('volume', fillBelow, 1) + ' for the hole between the bit and the level. The inside of the pipe is empty too and is not included.'); }
    } }
  if (deep != null && pos(i.PP)) { if (deep <= i.PP) w.push('STOP: with the hole in this condition the equivalent mud weight at the bottom (' + UF('density', deep, 2) + ') is at or below the pore pressure (' + UF('density', i.PP, 2) + '). The well can flow. Follow the well-control procedure.'); }
  else w.push('Enter the highest pore pressure in the open hole to check the kick risk.');
  if (pos(i.PP) && emw <= i.PP) w.push('No safe mud weight: the zone holds less than the highest pore pressure. Lower mud weight alone cannot solve this. The zone must be sealed or cased off.');
  if (pos(i.ECD) && i.ECD > emw) w.push('The present ECD (' + UF('density', i.ECD, 3) + ') is above what the zone holds. Losses return when the pumps start unless the zone is sealed.');
  if (pos(i.TD) && pos(i.TVD) && i.TVD < i.TD * 0.995) w.push('Deviated well: ' + (light ? 'the height of the light fluid is taken as vertical, which is correct only above the kick-off.' : 'enter the static level as vertical depth.'));
  if (light && fill == null) w.push('Pump the light fluid only as long as the well stays under control.');
  w.push('Valid only when the level is steady and the mud weight is the same in the whole column. Any mud weight reduction needs the approved program and a kick-tolerance check.');
  return result([], w, { type: 'loss.zone', safety: SAFETY, r: { method: light ? 'light' : 'level', Dz: i.Dz, L, MW: i.MW, light: light ? i.light : null, vol: light ? i.vol : null, P_psi: P, emw_ppg: emw, over_ppg: over, over_psi: HYDRO_K * over * i.Dz, deep_ppg: deep, PP: pos(i.PP) ? i.PP : null, ECD: pos(i.ECD) ? i.ECD : null, fill_bbl: fill, fillBelow_bbl: fillBelow, TVD: i.TVD || null } });
}
const holeVol = (holes, a, b) => (holes || []).reduce((s, h) => { const lo = Math.max(a, h.top), hi = Math.min(b, h.bottom); return s + (hi > lo ? h.cap * (hi - lo) : 0); }, 0);
/* True when any depth between a and b has no hole interval (intervals may be in any order). */
function holeUncovered(holes, a, b) {
  let at = a; for (const h of (holes || []).slice().sort((x, y) => x.top - y.top)) { if (at >= b - 1e-6) break; if (h.bottom <= at) continue; if (h.top > at + 1e-6) return true; at = h.bottom; }
  return at < b - 1e-6;
}
/* String capacity when the pipe has been pulled so that its end is at depth d: pipe comes off the top. */
function capacityAt(comps, bit, d) { let off = bit - d, v = 0; for (const c of comps) { const cut = Math.min(off, c.len); off -= cut; v += c.cap * (c.len - cut); } return v; }
function lcmPill(i) {
  const e = [], w = [];
  if (!i.well) return result(['Complete the Well and volumes screen first.'], w); const W = i.well, zb = i.bottom == null ? i.top : i.bottom;
  if (hasAnnulusGap(W.segments, W.bitDepth)) return result([GAP_MSG], w);
  if (!pos(i.vol)) e.push('Enter the pill volume.'); if (!pos(i.conc)) e.push('Enter the total LCM concentration.'); if (!pos(i.gran)) e.push('Enter the parts of granular material.');
  if (!(finite(i.top) && i.top >= 0 && i.top <= W.TD)) e.push('Enter the top of the loss zone, inside the hole.'); else if (!(zb >= i.top && zb <= W.TD + 1e-6)) e.push('The bottom of the loss zone must be below its top and inside the hole.');
  const place = i.place == null ? Math.min(i.top, W.bitDepth) : i.place; if (finite(place) && !(place > 0 && place <= W.bitDepth + 1e-6)) e.push('The pipe end must be below surface and not deeper than the present bit depth (' + UF('length', W.bitDepth, 0) + ').');
  if (e.length) return result(e, w);
  const a = Math.max(0, i.top - 50), b = Math.min(W.TD, zb + 50), cap = capacityAt(W.components, W.bitDepth, place), parts = i.gran + 3, lb = (p) => i.conc * i.vol * p / parts, stk = (x) => Math.round(x / W.vstk);
  if (holeUncovered(W.holes, a, b)) return result(['Part of the hole to cover, ' + UF('length', a, 0) + ' to ' + UF('length', b, 0) + ', has no hole interval. Close the gap on Well and volumes before running this calculation.'], w);
  const cover = holeVol(W.holes, a, b);
  const mats = [['Granular (nut shell, sized carbonate, graphite)', i.gran], ['Fibre', 2], ['Flake', 1]].map((m) => ({ name: m[0], lb: lb(m[1]), conc: i.conc * m[1] / parts, sacks: pos(i.sack) ? Math.ceil(lb(m[1]) / i.sack - 1e-9) : null }));
  if (i.vol < cover) w.push('The pill is smaller than the hole from ' + UF('length', 50, 0) + ' above to ' + UF('length', 50, 0) + ' below the zone (' + UF('volume', cover, 1) + '). Cover that length.');
  if (i.conc > 30) w.push('Above ' + UF('conc', 30, 0) + ' sealing does not improve with ordinary LCM. For a worse loss use larger particles, not more material. Special mixed pills (sized calcium carbonate, graphite, nut shells and fibre) are often ' + UF('conc', 50, 0) + ' to ' + UF('conc', 100, 0) + ': follow the program or the supplier.');
  if (i.gran < 3 || i.gran > 6) w.push('The usual mixture is 3 to 6 parts granular, 2 parts fibre and 1 part flake.');
  if (place > i.top + 1e-6) w.push('The pipe end is below the top of the zone. Set it at the top of the zone or opposite it, and keep the pipe moving so that it does not stick.');
  w.push('Coarse LCM can plug bit nozzles, MWD and motors. Use open-ended pipe, or fine to medium sizes. Remove pump suction screens if needed. For a reservoir use acid-soluble material.');
  w.push('With total losses the mud level is down and the pipe can run empty (U-tube), so strokes alone do not show where the pill is. LCM volume, about a few per cent, is not included.');
  return result([], w, { type: 'loss.lcmPill', safety: SAFETY, r: { vol: i.vol, conc: i.conc, gran: i.gran, parts, mats, total_lb: i.conc * i.vol, sack: pos(i.sack) ? i.sack : null, top: i.top, bottom: zb, a, b, cover_bbl: cover, place, cap_bbl: cap, vstk: W.vstk, pillStrokes: stk(i.vol), toBit_bbl: Math.max(0, cap - i.vol), toBitStrokes: stk(Math.max(0, cap - i.vol)), allOut_bbl: cap, allOutStrokes: stk(cap), micron: pos(i.perm) ? [Math.sqrt(i.perm) / 3, Math.sqrt(i.perm) / 2] : null, perm: pos(i.perm) ? i.perm : null } });
}
/* Soft plug mixed downhole: diesel and bentonite for water mud (p. 14.21), organoclay in water for oil mud (p. 14.26). */
function gunkPlug(i) {
  const e = [], w = []; if (i.mud !== 'wbm' && i.mud !== 'obm') e.push('Choose the mud type in the first card.'); if (!pos(i.slurry)) e.push('Enter the slurry volume.');
  const W = i.well, sub = finite(i.top) ? i.top - 50 : null; if (W && sub != null && !(sub > 0 && sub <= W.bitDepth + 1e-6)) e.push('The mixing sub (' + UF('length', 50, 0) + ' above the zone) must be above the present bit depth.');
  if (e.length) return result(e, w);
  const oil = i.mud === 'obm', base = oil ? null : i.slurry / 1.39, ahead = 10, behind = oil ? 10 : 5, cap = W && sub != null ? capacityAt(W.components, W.bitDepth, sub) : null;
  if (cap != null && cap <= 1 + behind) return result(['The string is too short for this method. Check the zone depth.'], w);
  w.push(oil ? 'Any oil mud in the pumps, lines or tanks sets the slurry too early. Drain and flush with water before mixing.' : 'Any water or mud in the pumps, lines or tanks sets the slurry too early. Drain them and flush with diesel before mixing.');
  w.push('Never reverse circulate: the slurry gels inside the pipe. Leave ' + UF('volume', 1, 0) + ' of slurry in the pipe at the end.');
  w.push('Needs a mixing sub, a second pump on the annulus, an agreed maximum squeeze pressure and an approved procedure.' + (oil ? ' Wait at least 8 hours before drilling out.' : ''));
  return result([], w, { type: 'loss.gunk', safety: SAFETY, r: { oil, slurry: i.slurry, base_bbl: base, baseTotal_bbl: oil ? null : base + ahead + behind, clay_lb: oil ? 250 * i.slurry : 400 * base, sacks: oil ? null : Math.ceil(4 * base - 1e-9), polymer_lb: oil ? 0.5 * i.slurry : null, ahead, behind, mud_bbl: i.slurry / (oil ? 2 : 1), ratio: oil ? '2:1' : '1:1', dpRate: 4, annRate: oil ? 2 : 4, sub, cap_bbl: cap, vstk: W ? W.vstk : null, disp_bbl: cap == null ? null : cap - behind - 1 } });
}
function squeezeLimit(i) {
  const e = [], w = []; if (!pos(i.D)) e.push('Enter the TVD of the loss zone.'); if (!pos(i.MW)) e.push('Enter the mud weight.'); if (e.length) return result(e, w);
  const guide = i.D < 1000 ? [0, 200] : i.D < 5000 ? [100, 500] : [500, 500], over = i.D - HYDRO_K * i.MW * i.D, frac = pos(i.FG) ? HYDRO_K * (i.FG - i.MW) * i.D : null, all = [['guide', guide[1]], ['overburden', over]].concat(frac == null ? [] : [['frac', frac]]), low = all.reduce((x, y) => (y[1] < x[1] ? y : x));
  if (low[1] <= 0) return result([low[0] === 'frac' ? 'The mud column already reaches the fracture gradient. There is no room for squeeze pressure.' : 'The mud column already reaches the overburden. Check the mud weight.'], w);
  if (frac == null) w.push('Enter the fracture gradient of the weakest open zone. Without it the limit comes from the depth guide and the overburden only, and it can still fracture another zone.');
  if (low[1] < 50) w.push('The limit is below ' + UF('pressure', 50, 0) + ', a gentle squeeze. Do not squeeze to that value.');
  w.push('Assumes the hole is full of mud. Squeeze slowly, about ' + UF('volume', 1, 0) + ' per minute, start gently, and read it on a low-range gauge on the annulus. Hold until it leaks off: 4 to 8 hours for an LCM slurry.');
  return result([], w, { type: 'loss.squeeze', safety: SAFETY, r: { D: i.D, MW: i.MW, FG: pos(i.FG) ? i.FG : null, guide, over_psi: over, frac_psi: frac, limit_psi: low[1], by: low[0] } });
}

/* ---------- job file: canonical JSON (RFC 8785) and SHA-256 ---------- */
function canonicalize(v) {
  if (v === null || typeof v === 'boolean') return JSON.stringify(v);
  if (typeof v === 'number') { if (!isFinite(v)) throw new Error('non-finite number'); return JSON.stringify(v); }
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonicalize).join(',') + ']';
  const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(v[k])).join(',') + '}';
}
function sha256Js(bytes) {
  const primes = []; for (let n = 2; primes.length < 64; n++) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) primes.push(n); }
  const frac = (x) => x - Math.floor(x);
  const K = primes.map((p) => Math.floor(frac(Math.cbrt(p)) * 4294967296) >>> 0);
  let H = primes.slice(0, 8).map((p) => Math.floor(frac(Math.sqrt(p)) * 4294967296) >>> 0);
  const len = bytes.length, padLen = ((len + 9 + 63) >> 6) << 6, m = new Uint8Array(padLen);
  m.set(bytes); m[len] = 0x80;
  const hi = Math.floor(len / 0x20000000), lo = (len << 3) >>> 0;
  m[padLen - 8] = hi >>> 24; m[padLen - 7] = hi >>> 16; m[padLen - 6] = hi >>> 8; m[padLen - 5] = hi; m[padLen - 4] = lo >>> 24; m[padLen - 3] = lo >>> 16; m[padLen - 2] = lo >>> 8; m[padLen - 1] = lo;
  const rotr = (x, n) => (x >>> n) | (x << (32 - n)), w = new Uint32Array(64);
  for (let o = 0; o < padLen; o += 64) {
    for (let t = 0; t < 16; t++) w[t] = (m[o + 4 * t] << 24) | (m[o + 4 * t + 1] << 16) | (m[o + 4 * t + 2] << 8) | m[o + 4 * t + 3];
    for (let t = 16; t < 64; t++) { const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3), s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10); w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H = [(H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0, (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0];
  }
  return H.map((x) => x.toString(16).padStart(8, '0')).join('');
}
async function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  let subtle = null;
  try { subtle = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : (typeof require !== 'undefined' ? require('crypto').webcrypto.subtle : null); } catch (e) { subtle = null; }
  if (subtle) { try { const buf = await subtle.digest('SHA-256', bytes); return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join(''); } catch (e) { /* fall through */ } }
  return sha256Js(bytes); // Web Crypto is missing outside secure contexts (for example plain http on a LAN address)
}
async function sealJob(job) {
  const body = JSON.parse(JSON.stringify(job)); delete body.checksum;
  return Object.assign(body, { checksum: { alg: 'SHA-256', canon: 'RFC8785', value: await sha256Hex(canonicalize(body)) } });
}
async function verifyJob(obj) {
  if (!obj || typeof obj !== 'object' || obj.schema !== 'dfjob/1') return { ok: false, error: 'Not a job file (schema dfjob/1 expected).' };
  if (!obj.checksum || !obj.checksum.value) return { ok: false, error: 'The file has no checksum.' };
  const body = JSON.parse(JSON.stringify(obj)); delete body.checksum;
  const got = await sha256Hex(canonicalize(body));
  return got === obj.checksum.value ? { ok: true } : { ok: false, error: 'The checksum does not match: the file was damaged or edited.' };
}

/* ---------- minimal XLSX writer (stored zip, inline strings) ---------- */
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStored(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  const u16 = (n) => [n & 255, (n >>> 8) & 255], u32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  for (const f of files) {
    const name = enc.encode(f.name), data = enc.encode(f.data), crc = crc32(data);
    const hdr = [0x50, 0x4b, 3, 4, 20, 0, 0, 0, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), 0, 0];
    parts.push(new Uint8Array(hdr), name, data);
    central.push({ name, crc, size: data.length, off }); off += hdr.length + name.length + data.length;
  }
  const cdStart = off; let cdSize = 0;
  for (const c of central) {
    const h = [0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 0, 0, 0, 0, 0, 0x21, 0, ...u32(c.crc), ...u32(c.size), ...u32(c.size), ...u16(c.name.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(c.off)];
    parts.push(new Uint8Array(h), c.name); cdSize += h.length + c.name.length;
  }
  parts.push(new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(central.length), ...u16(central.length), ...u32(cdSize), ...u32(cdStart), 0, 0]));
  let total = 0; for (const p of parts) total += p.length;
  const out = new Uint8Array(total); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function colName(n) { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function makeXlsx(sheets) {
  const files = [
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, k) => '<Override PartName="/xl/worksheets/sheet' + (k + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, k) => '<sheet name="' + xmlEsc(s.name) + '" sheetId="' + (k + 1) + '" r:id="rId' + (k + 1) + '"/>').join('') + '</sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, k) => '<Relationship Id="rId' + (k + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (k + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name: 'xl/styles.xml', data: '<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' }
  ];
  sheets.forEach((s, k) => {
    const rowsXml = s.rows.map((row, ri) => '<row r="' + (ri + 1) + '">' + row.map((cell, ci) => {
      if (cell === null || cell === undefined || cell === '') return '';
      const ref = colName(ci) + (ri + 1), bold = (ri === 0 && s.boldHeader !== false) ? ' s="1"' : '';
      if (typeof cell === 'number' && isFinite(cell)) return '<c r="' + ref + '"' + bold + '><v>' + cell + '</v></c>';
      return '<c r="' + ref + '" t="inlineStr"' + bold + '><is><t xml:space="preserve">' + xmlEsc(cell) + '</t></is></c>';
    }).join('') + '</row>').join('');
    files.push({ name: 'xl/worksheets/sheet' + (k + 1) + '.xml', data: '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + rowsXml + '</sheetData></worksheet>' });
  });
  return zipStored(files);
}

/* ---------- Version 3: hydrostatic pressure, ECD, bit hydraulics, Power Law pressure losses (M-I Ch. 5 / API RP 13D 3rd Ed.) ---------- */
const HYDRO_K = 0.052, BIT_K = 12031, HHP_K = 1714.3, NOZ_V_K = 0.3208, JET_IMP_K = 1 / 1930.4, V_K = 24.48, RE_FPM_K = 15.467, DP_FPM_K = 92916, AREA_INV = 1.273;
const SURF_CASES = { 0: 0, 1: 2600, 2: 946, 3: 610, 4: 424 }; // eq. ft of 3.826 in. ID pipe (verified M-I manual Rev. A-0, p. 5.24 / PDF p. 190)
const HYD_NOTE = 'Quick estimate (Power Law, API RP 13D 3rd Ed.). Excludes cuttings loading, hole eccentricity, pipe rotation, downhole temperature/pressure and tool-joint/MWD/motor pressure losses. Review before use.';
function parseNozzles(input) {
  if (Array.isArray(input)) return input.map(Number).filter((x) => pos(x));
  const s = String(input == null ? '' : input).trim();
  if (!s) return [];
  const out = [];
  // Support "3x12", "3×12", "2x12, 1x14", or "12, 12, 14" / "12 12 14"
  const parts = s.split(/[,;]+|\s+(?=\d+\s*[x×X*])/).map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const m = /^(\d+)\s*[x×X*]\s*(\d+(?:\.\d+)?)$/.exec(part);
    if (m) {
      const cnt = Number(m[1]), sz = Number(m[2]);
      if (cnt > 0 && cnt <= 64 && pos(sz)) for (let k = 0; k < cnt; k++) out.push(sz);
      else return null;
    } else {
      const nums = part.split(/\s+/).filter(Boolean);
      for (const tok of nums) {
        const n = Number(tok);
        if (!pos(n)) return null;
        out.push(n);
      }
    }
  }
  return out;
}
function hydrostaticPressure(i) {
  const e = [], w = [];
  if (!pos(i.MW)) e.push('Enter a mud weight greater than 0.');
  if (!pos(i.TVD)) e.push('Enter a true vertical depth (TVD) greater than 0. Volumes use MD, never TVD.');
  if (e.length) return result(e, w);
  if (pos(i.MD) && i.TVD > i.MD + 1e-6) {
    return result(['TVD (' + UF('length', i.TVD, 0) + ') cannot be greater than measured depth MD (' + UF('length', i.MD, 0) + '). Check the depths.'], w);
  }
  const grad = HYDRO_K * i.MW, ph = grad * i.TVD;
  if (!pos(i.MD)) w.push('No measured depth (MD) supplied to cross-check TVD ≤ MD.');
  return result(e, w, { type: 'hydrostatic', safety: SAFETY, r: { MW: i.MW, TVD: i.TVD, MD: i.MD || null, gradient_psiFt: grad, hydrostatic_psi: ph } });
}
function bitHydraulics(i) {
  const e = [], w = [];
  const noz = parseNozzles(i.nozzles);
  if (noz === null || !noz.length) e.push('Enter nozzle sizes in 1/32 in. (for example: 11, 11, 11 or 3x11).');
  if (!pos(i.Q_gpm)) e.push('Enter a flow rate greater than 0.');
  if (!pos(i.MW)) e.push('Enter a mud weight greater than 0.');
  const Cd = i.Cd == null ? 0.95 : i.Cd;
  if (!(pos(Cd) && Cd <= 1)) e.push('Nozzle discharge coefficient (Cd) must be above 0 and at most 1.');
  if (e.length) return result(e, w);
  const tfa = noz.reduce((s, n) => s + (Math.PI / 4) * (n / 32) * (n / 32), 0);
  const vn = NOZ_V_K * i.Q_gpm / tfa;
  const dpBit = i.MW * i.Q_gpm * i.Q_gpm / (BIT_K * Cd * Cd * tfa * tfa);
  const hhpBit = i.Q_gpm * dpBit / HHP_K;
  const fj = i.MW * i.Q_gpm * vn * JET_IMP_K;
  let bitArea = null, hsi = null, fjPsi = null;
  if (pos(i.bitDia)) {
    bitArea = (Math.PI / 4) * i.bitDia * i.bitDia;
    hsi = AREA_INV * hhpBit / (i.bitDia * i.bitDia);
    fjPsi = AREA_INV * fj / (i.bitDia * i.bitDia);
    if (hsi > 5.0) w.push('Horsepower per square inch (HSI ' + UF('hsi', hsi, 2) + ') is above ' + UF('hsi', 5, 1) + '.');
  }
  let hhpSys = null, pctHhp = null;
  if (pos(i.spp)) {
    hhpSys = i.Q_gpm * i.spp / HHP_K; pctHhp = 100 * dpBit / i.spp;
    if (dpBit > i.spp) w.push('Calculated bit pressure drop exceeds the entered standpipe pressure.');
    else if (pctHhp < 65) w.push('Bit pressure drop is ' + pctHhp.toFixed(1) + '% of entered surface pressure (below 65% guideline).');
  }
  let tfaReq = null;
  if (pos(i.targetDp)) tfaReq = i.Q_gpm * Math.sqrt(i.MW / (BIT_K * Cd * Cd * i.targetDp));
  return result(e, w, { type: 'bitHydraulics', safety: SAFETY, r: {
    nozzles: noz, nozzleCount: noz.length, TFA_in2: tfa, jetVelocity_fps: vn, dPbit_psi: dpBit,
    HHP_bit: hhpBit, bitDia_in: pos(i.bitDia) ? i.bitDia : null, bitArea_in2: bitArea, HSI: hsi,
    impactForce_lbf: fj, impactForce_psi: fjPsi, Cd, Q_gpm: i.Q_gpm, MW: i.MW,
    HHP_sys: hhpSys, pctHHP_bit: pctHhp, targetDp_psi: pos(i.targetDp) ? i.targetDp : null, TFA_req_in2: tfaReq } });
}
/* No drilling fluid has n of 1.5 or more, and near n = 2 the critical velocity has no meaning (0.23.4). */
const N_MAX = 1.5;
function powerLawParams(i) {
  const e = [], w = [];
  if (!pos(i.R600) || !pos(i.R300)) e.push('Enter positive Fann dial readings for R600 and R300.');
  else if (!(i.R600 > i.R300)) e.push('R600 must be greater than R300 for a valid Power Law fit.');
  if (e.length) return result(e, w);
  const np = 3.32 * Math.log10(i.R600 / i.R300);
  if (np >= N_MAX) return result(['The 600 reading (' + i.R600 + ') is much too high for the 300 reading (' + i.R300 + '). No drilling fluid gives this. Check both readings.'], w);
  if (i.R600 > 2 * i.R300) w.push('The 600 reading is more than twice the 300 reading, so the YP is below zero. This is usually a reading or typing mistake. Check both readings.');
  const Kp_poise = 5.11 * i.R600 / Math.pow(1022, np);
  const Kp_cP = 100 * Kp_poise;
  let na = np, Ka_poise = Kp_poise, Ka_cP = Kp_cP, annSource = 'R600/R300 fallback';
  const hasR100 = i.R100 != null && i.R100 !== '' && Number.isFinite(i.R100);
  const hasR3 = i.R3 != null && i.R3 !== '' && Number.isFinite(i.R3);
  if (hasR100 || hasR3) {
    if (!(pos(i.R100) && pos(i.R3))) e.push('Enter both R100 and R3 (greater than 0), or leave both blank to use R600/R300.');
    else if (!(i.R100 > i.R3)) e.push('R100 must be greater than R3 for a valid annular Power Law fit.');
    else {
      na = 0.657 * Math.log10(i.R100 / i.R3);
      if (na >= N_MAX) return result(['The 100 reading (' + i.R100 + ') is much too high for the 3 rpm reading (' + i.R3 + '). No drilling fluid gives this. Check both readings.'], w);
      Ka_poise = 5.11 * i.R3 / Math.pow(5.11, na);
      Ka_cP = 100 * Ka_poise;
      annSource = 'R100/R3';
    }
  } else {
    w.push('No R100/R3 readings entered: annular Power Law parameters reuse R600/R300. Enter R100 and R3 (or initial gel for R3) for a low-shear annular estimate.');
  }
  if (e.length) return result(e, w);
  return result(e, w, { type: 'rheology.powerLaw', r: {
    R600: i.R600, R300: i.R300, R100: hasR100 ? i.R100 : null, R3: hasR3 ? i.R3 : null,
    np, Kp_poise, Kp_cP, na, Ka_poise, Ka_cP, annSource } });
}
function plFriction(Re, n, lamConst) {
  const near = Math.abs(Re - 2100) <= 210;
  if (Re <= 2100) return { f: lamConst / Re, regime: 'laminar', nearCrit: near };
  const a = (Math.log10(n) + 3.93) / 50, b = (1.75 - Math.log10(n)) / 7;
  return { f: a / Math.pow(Re, b), regime: 'turbulent', nearCrit: near };
}
/* Annulus: the printed formula drops suddenly at Re 2,100, but more flow never gives less friction. In turbulent flow the larger of the turbulent and laminar factors is used (user decision, 0.7.0). fPrinted keeps the manual's value. */
function annFriction(Re, n) { const p = plFriction(Re, n, 24); return Object.assign({}, p, { fPrinted: p.f, f: p.regime === 'laminar' ? p.f : Math.max(p.f, 24 / Re) }); }
function pipeLossPL(Q, MW, D, L, np, Kp_poise) {
  const vp_fpm = V_K * Q / (D * D);
  const mu_ep = 100 * Kp_poise * Math.pow(1.6 * vp_fpm / D, np - 1) * Math.pow((3 * np + 1) / (4 * np), np);
  const Re = RE_FPM_K * vp_fpm * D * MW / mu_ep;
  const fr = plFriction(Re, np, 16);
  const dP = fr.f * vp_fpm * vp_fpm * MW * L / (DP_FPM_K * D);
  const vc_fpm = Math.pow((2100 * 100 * Kp_poise) / (RE_FPM_K * 1.6 * MW), 1 / (2 - np)) * Math.pow((1.6 / D) * (3 * np + 1) / (4 * np), np / (2 - np));
  const qc_gpm = vc_fpm * D * D / V_K;
  return { vel_fpm: vp_fpm, vc_fpm, qc_gpm, mu_cP: mu_ep, Re, regime: fr.regime, nearCrit: fr.nearCrit, dP_psi: dP };
}
/* Annular flow uses the real hole size (caliper or washout). holeId of a well segment stays the gauge size, for the bit and the drawing. */
const flowDia = (s) => (pos(s.holeEff) ? s.holeEff : s.holeId);
function hydraulicsPowerLaw(i) {
  const e = [], w = [];
  const hydro = hydrostaticPressure({ MW: i.MW, TVD: i.TVD, MD: i.MD });
  if (!hydro.ok) e.push(...hydro.errors); else w.push(...hydro.warnings);
  if (!pos(i.Q_gpm)) e.push('Enter a flow rate greater than 0.');
  const rheo = powerLawParams({ R600: i.R600, R300: i.R300, R100: i.R100, R3: i.R3 });
  if (!rheo.ok) e.push(...rheo.errors); else w.push(...rheo.warnings);
  if (!Array.isArray(i.segments) || !i.segments.length) e.push('Complete the Well and volumes screen first to supply annular segments.');
  else if (hasAnnulusGap(i.segments, i.bitDepth)) e.push(GAP_MSG);
  if (e.length) return result(e, w);
  const Q = i.Q_gpm, MW = i.MW, TVD = i.TVD, { np, Kp_poise, na, Ka_poise } = rheo.r;
  const surfCase = Number(i.surfaceCase || 0);
  const surfLen = SURF_CASES[surfCase] || 0;
  const surf = surfLen > 0 ? Object.assign({ caseNum: surfCase, eqLen_ft: surfLen, id_in: 3.826 }, pipeLossPL(Q, MW, 3.826, surfLen, np, Kp_poise)) : null;
  const surfaceLoss_psi = surf ? surf.dP_psi : 0;

  const annSegs = i.segments.map((s) => {
    const dh_in = flowDia(s), dp_in = s.od, len = s.to - s.from, gap = dh_in - dp_in;
    const va_fpm = V_K * Q / (dh_in * dh_in - dp_in * dp_in);
    const mu_ea = 100 * Ka_poise * Math.pow(2.4 * va_fpm / gap, na - 1) * Math.pow((2 * na + 1) / (3 * na), na);
    const Re = RE_FPM_K * va_fpm * gap * MW / mu_ea;
    const fr = annFriction(Re, na);
    const dP = fr.f * va_fpm * va_fpm * MW * len / (DP_FPM_K * gap);
    const vc_fpm = Math.pow((2100 * 100 * Ka_poise) / (RE_FPM_K * 2.4 * MW), 1 / (2 - na)) * Math.pow((2.4 / gap) * (2 * na + 1) / (3 * na), na / (2 - na));
    const qc_gpm = vc_fpm * (dh_in * dh_in - dp_in * dp_in) / V_K;
    return { from: s.from, to: s.to, len, label: s.pipe || (dp_in + ' in.'), holeId: dh_in, od: dp_in, vel_fpm: va_fpm, vc_fpm, qc_gpm, mu_cP: mu_ea, Re, regime: fr.regime, nearCrit: fr.nearCrit, dP_psi: dP, dPprinted_psi: dP * fr.fPrinted / fr.f };
  });
  const totalAnn_psi = annSegs.reduce((sum, x) => sum + x.dP_psi, 0);
  const comps = (i.components || []).map((c) => Object.assign({ name: c.name || (c.od + ' in. ' + c.kind), len: c.len, id: c.id }, pipeLossPL(Q, MW, c.id, c.len, np, Kp_poise)));
  const totalPipe_psi = comps.reduce((sum, x) => sum + x.dP_psi, 0);
  const ph = hydro.r.hydrostatic_psi, ecd = MW + totalAnn_psi / (HYDRO_K * TVD), bhpCirc = ph + totalAnn_psi;
  const ecdPrinted = MW + annSegs.reduce((sum, x) => sum + x.dPprinted_psi, 0) / (HYDRO_K * TVD);
  let shoe = null;
  if (pos(i.shoeMD) || pos(i.shoeTVD)) {
    if (!(pos(i.shoeMD) && pos(i.shoeTVD))) w.push('Casing shoe check skipped: enter both Shoe MD and Shoe TVD.');
    else if (i.shoeTVD > i.shoeMD + 1e-6) w.push('Casing shoe check skipped: Shoe TVD cannot exceed Shoe MD.');
    else if (pos(i.MD) && i.shoeMD > i.MD + 1e-6) w.push('Casing shoe check skipped: Shoe MD cannot exceed hole MD.');
    else {
      if (pos(TVD) && i.shoeTVD > TVD + 1) w.push('STOP: the casing shoe TVD (' + UF('length', i.shoeTVD, 0) + ') is deeper than the TVD at TD (' + UF('length', TVD, 0) + '). That is possible only if the hole turns upward. Check both depths: a shoe TVD that is too deep makes the shoe result look lower than it is.');
      const shAnn = annLossToDepth(annSegs, i.shoeMD);
      const shHydro = HYDRO_K * MW * i.shoeTVD;
      const shECD = MW + shAnn / (HYDRO_K * i.shoeTVD);
      const shFG = pos(i.shoeFG) ? i.shoeFG : null;
      const shMargin = shFG != null ? shFG - shECD : null;
      shoe = { MD: i.shoeMD, TVD: i.shoeTVD, FG_ppg: shFG, annLoss_psi: shAnn, hydro_psi: shHydro, BHP_circ_psi: shHydro + shAnn, ECD_ppg: shECD, margin_ppg: shMargin };
      if (shFG != null && shECD >= shFG) w.push('Casing shoe ECD (' + UF('density', shECD, 3) + ') reaches or exceeds shoe fracture gradient (' + UF('density', shFG, 2) + '): high risk of lost circulation at the shoe.');
    }
  }
  let bit = null;
  if (String(i.nozzles || '').trim() || Array.isArray(i.nozzles)) {
    const b = bitHydraulics({ nozzles: i.nozzles, Q_gpm: Q, MW, bitDia: i.bitDia, Cd: i.Cd, spp: i.spp, targetDp: i.targetDp });
    if (!b.ok) w.push('Bit hydraulics skipped: ' + b.errors[0]);
    else { bit = b.r; w.push(...b.warnings); }
  }
  const totalEstLoss_psi = surfaceLoss_psi + totalAnn_psi + totalPipe_psi + (bit ? bit.dPbit_psi : 0);
  const pctBitOfTotal = bit && totalEstLoss_psi > 0 ? 100 * bit.dPbit_psi / totalEstLoss_psi : null;
  if (bit && !pos(i.spp) && pctBitOfTotal != null && pctBitOfTotal < 65) {
    w.push('Bit pressure drop is ' + pctBitOfTotal.toFixed(1) + '% of estimated total pressure (below 65% guideline).');
  }
  if (annSegs.some((s) => s.nearCrit) || comps.some((c) => c.nearCrit) || (surf && surf.nearCrit)) {
    w.push('One or more intervals have a Reynolds number within 10% of 2,100 (transitional zone).');
  }
  if (annSegs.some((s) => s.regime !== 'laminar')) w.push('One or more annular intervals are turbulent. Check hole-cleaning erosion and ECD sensitivity.');
  if (ecd - ecdPrinted > 0.0005) w.push('Annular flow is close above the change from laminar to turbulent. The app uses the higher (laminar) friction there, on the safe side. The standard formula drops suddenly and would give ' + UF('density', ecdPrinted, 3) + '.');
  { const bit = i.segments[i.segments.length - 1].to; if (pos(i.MD) && i.MD - bit > 1) w.push('The bit is off bottom, at ' + UF('length', bit, 0) + ' of ' + UF('length', i.MD, 0) + '. The ECD shown is for the bottom of the hole. At the bit it is higher' + (bit < TVD ? ', at least ' + UF('density', MW + totalAnn_psi / (HYDRO_K * bit), 3) : '') + '.'); }
  w.push(HYD_NOTE);
  return result(e, w, { type: 'hydraulics.powerLaw', safety: SAFETY, r: {
    MW, TVD, MD: i.MD || null, Q_gpm: Q, gradient_psiFt: hydro.r.gradient_psiFt, hydrostatic_psi: ph,
    rheology: rheo.r, surface: surf, surfaceLoss_psi, annSegments: annSegs, pipeComponents: comps,
    totalAnn_psi, totalPipe_psi, ECD_ppg: ecd, ECD_printed_ppg: ecdPrinted, BHP_circ_psi: bhpCirc, shoe,
    bit, totalEstLoss_psi, pctHHP_ofEst: pctBitOfTotal } });
}

/* ---------- hole cleaning, vertical and near-vertical (M-I Mud Manual, Chapter 20B, p. 20B.8-20B.12; Walker and Mayes slip velocity) ---------- */
const HC_LIMIT_PCT = 5, HC_MIN_CTR = 50;
/* Shear rate (RPM) where the measured dial curve equals Fp: straight lines on log-log axes between the readings. */
function rpmAtDial(points, F) {
  const p = points; if (F <= p[0][1]) return { rpm: p[0][0], below: true };
  let k = 0; while (k < p.length - 2 && F > p[k + 1][1]) k++;
  const a = p[k], b = p[k + 1], m = Math.log(b[1] / a[1]) / Math.log(b[0] / a[0]);
  return { rpm: a[0] * Math.exp(Math.log(F / a[1]) / m), below: false };
}
function slipVelocity(i) {
  const Fp = 7.4 * Math.sqrt(i.hc * (8.34 * i.SG - i.MW)), at = rpmAtDial(i.points, Fp), Rc = 109 / (i.dc * Math.sqrt(i.MW)), laminar = at.rpm < Rc;
  return { Fp, Rp: at.rpm, Rc, regime: laminar ? 'laminar' : 'turbulent', suspended: at.below, slip_fpm: laminar ? 1.7 * Fp * Math.sqrt(i.dc * at.rpm / Math.sqrt(i.MW)) : 17.72 * Fp / Math.sqrt(i.MW) };
}
/* Inclined holes: Larsen, Pilehvari and Azar (1997), "Development of a New Cuttings-Transport Model for High-Angle Wellbores Including Horizontal Wells", SPE Drilling & Completion 12(2), 129-135 (SPE-25872-PA; originally SPE-25872-MS, 1993). Also printed in Azar & Samuel, Drilling Engineering (2007); Samuel, Formulas and Calculations for Drilling Operations (2010/2018); Guo & Liu, Applied Drilling Circulation Systems (2011). Built from tests at 55 to 90 degrees. Units ft/s, ft/hr, in., cP, lb/100 ft2, ppg.
   Slip above 53 cP (0.02554 * (mu - 53) + 3.28) is continuous with the < 53 cP branch at mu = 53 cP (0.00516 * 53 + 3.006 = 3.2795 ~ 3.28 ft/s). The bed term (0.97 - 0.00231 * mu) * (1 - V/Vcrit) is Larsen's (1997) solids-concentration factor; some secondary texts divide by (1 - bed porosity) to convert solids fraction to bed area fraction. */
const HC_BED_FAIR = 10, HC_MIN_RPM = 50;
function larsenAngle(a) { const f = (x) => 0.0342 * x - 0.000233 * x * x - 0.213; return a >= 55 ? f(a) : a > 30 ? f(0.0342 / 0.000466) : Math.max(0, f(a)); }
function larsenCritical(i) {
  const gap2 = i.holeId * i.holeId - i.od * i.od, Ccrit = 0.01778 * i.ROP + 0.505, Vcut = i.ROP * i.bitDia * i.bitDia / (36 * gap2 * Ccrit);
  const Cang = larsenAngle(i.angle), Csize = -1.04 * Math.min(i.dc, 0.3) + 1.286, Cmwt = i.MW > 8.7 ? 1 - 0.0333 * (i.MW - 8.7) : 1, C = Cang * Csize * Cmwt;
  const mu = (v) => i.PV + 5 * i.YP * (i.holeId - i.od) / v, slip = (m) => C * (m < 53 ? 0.00516 * m + 3.006 : 0.02554 * (m - 53) + 3.28);
  let lo = 1e-6, hi = 1000; for (let k = 0; k < 100; k++) { const v = (lo + hi) / 2; if (v - Vcut - slip(mu(v)) > 0) hi = v; else lo = v; }
  const V = (lo + hi) / 2;
  return { Vcrit_fpm: V * 60, Vcut_fpm: Vcut * 60, Vslip_fpm: slip(mu(V)) * 60, mu_cP: mu(V), Cang, Csize, Cmwt, Ccrit_pct: Ccrit, gap2,
    maxROP: (v_fpm) => { const x = (v_fpm / 60 - slip(mu(v_fpm / 60))) * gap2 / (i.bitDia * i.bitDia), lim = (HC_LIMIT_PCT - 0.505) / 0.01778; if (x <= 0) return 0; const d = 1 / x - 36 * 0.01778; return d <= 0 ? lim : Math.min(lim, 36 * 0.505 / d); } };
}
const HC_ORDER = ['poor', 'fair', 'good'];
function holeCleaning(i) {
  const e = [], w = [], hy = hydraulicsPowerLaw(Object.assign({}, i, { nozzles: '' }));
  if (!hy.ok) return result(hy.errors, w);
  const MD = i.segments[i.segments.length - 1].to, ang = i.angle == null ? null : i.angle, inclined = ang != null && ang > 10, high = ang != null && ang > 30, kop = i.kop == null ? 0 : i.kop;
  if (!pos(i.ROP)) e.push('Enter the rate of penetration (ROP).');
  if (!pos(i.bitDia)) e.push('Enter the bit diameter.');
  if (!pos(i.dc) || !pos(i.hc)) e.push('Enter the cutting diameter and thickness.'); else if (i.hc > i.dc) e.push('The cutting thickness cannot be larger than its diameter.');
  if (!pos(i.SG)) e.push('Enter the specific gravity of the cuttings.'); else if (8.34 * i.SG <= i.MW) e.push('The cuttings are not heavier than the mud, so they do not settle. Check the specific gravity.');
  if (ang != null && !(ang >= 0 && ang <= 90)) e.push('Inclination must be between 0 and 90 degrees.');
  if (i.kop != null && !(kop >= 0 && kop < MD && kop <= i.TVD)) e.push('The kick-off depth must be above the bottom of the string and not deeper than the TVD.');
  if (i.rpm != null && !(i.rpm >= 0)) e.push('Pipe rotation cannot be negative.');
  if (e.length) return result(e, w);
  const low = pos(i.R100) && pos(i.R3), pts = low ? [[3, i.R3], [100, i.R100], [300, i.R300], [600, i.R600]] : [[300, i.R300], [600, i.R600]];
  if (pos(i.R6) && low) { if (i.R6 > i.R3 && i.R6 < i.R100) pts.splice(1, 0, [6, i.R6]); else if (i.R6 !== i.R3) w.push('R6 is not between R3 and R100, so it is not used for the slip velocity. Recheck the readings.'); }
  if (!low) { const m = Math.log(i.R600 / i.R300) / Math.log(2); pts.unshift([3, i.R300 * Math.pow(3 / 300, m)]); }
  if (pts.some((p, k) => k && !(p[1] > pts[k - 1][1]))) return result(['The Fann readings must rise with speed. Recheck R3, R100, R300 and R600.'], w);
  const s = slipVelocity({ MW: i.MW, SG: i.SG, dc: i.dc, hc: i.hc, points: pts }), Vs = s.slip_fpm, K = 5 / 3 * i.ROP * i.bitDia * i.bitDia, PV = i.R600 - i.R300, YP = i.R300 - PV;
  if (inclined && YP < 0) return result(['The yield point from R600 and R300 is negative. Recheck the readings.'], w);
  const conc = (v, gap2) => (v > Vs ? K / (gap2 * (v - Vs)) : null), rhoC = 8.34 * i.SG, useKop = inclined && kop > 0, holeMD = Math.max(MD, i.MD || 0), below = Math.min(1, useKop ? (i.TVD - kop) / (holeMD - kop) : i.TVD / holeMD); /* TVD belongs to the bottom of the hole, not to a bit that is off bottom */
  const ecdWith = (h, segs) => { let add = 0; for (const x of segs) { if (x.conc_pct == null) return null; add += HYDRO_K * (rhoC - i.MW) * x.conc_pct / 100 * x.len * (useKop && !x.inclined ? 1 : below); } return h.ECD_ppg + add / (HYDRO_K * i.TVD); };
  const cut = (list) => { const o = []; for (const a of list) { if (useKop && a.from < kop && a.to > kop) o.push(Object.assign({}, a, { to: kop, len: kop - a.from }), Object.assign({}, a, { from: kop, len: a.to - kop })); else o.push(a); } return o; };
  const run = (h) => cut(h.annSegments).map((a) => {
    const g = a.holeId * a.holeId - a.od * a.od, c = conc(a.vel_fpm, g), inc = inclined && a.to > kop, CTR = 100 * (a.vel_fpm - Vs) / a.vel_fpm;
    let need = Math.max(K / (g * HC_LIMIT_PCT) + Vs, Vs / (1 - HC_MIN_CTR / 100)), maxROP = a.vel_fpm > Vs ? HC_LIMIT_PCT * g * (a.vel_fpm - Vs) / (5 / 3 * i.bitDia * i.bitDia) : 0;
    let rating = c == null || c > HC_LIMIT_PCT + 1e-9 ? 'poor' : CTR < HC_MIN_CTR - 1e-9 ? 'fair' : 'good', L = null, bed = null;
    if (inc) { L = larsenCritical({ holeId: a.holeId, od: a.od, bitDia: i.bitDia, ROP: i.ROP, dc: i.dc, MW: i.MW, PV, YP, angle: ang }); const r = a.vel_fpm / L.Vcrit_fpm;
      bed = r >= 1 - 1e-9 ? 0 : 100 * (1 - r) * Math.min(1, Math.max(0, 0.97 - 0.00231 * L.mu_cP)); let q = bed === 0 ? 'good' : bed <= HC_BED_FAIR ? 'fair' : 'poor';
      if (q === 'good' && (L.Ccrit_pct > HC_LIMIT_PCT + 1e-9 || (high && i.rpm != null && i.rpm < HC_MIN_RPM))) q = 'fair';
      if (HC_ORDER.indexOf(q) < HC_ORDER.indexOf(rating)) rating = q; need = Math.max(need, L.Vcrit_fpm); maxROP = Math.min(maxROP, L.maxROP(a.vel_fpm)); }
    return { from: a.from, to: a.to, len: a.len, label: a.label, holeId: a.holeId, od: a.od, regime: a.regime, vel_fpm: a.vel_fpm, rise_fpm: a.vel_fpm - Vs, CTR_pct: CTR, conc_pct: c, inclined: inc, Vcrit_fpm: L && L.Vcrit_fpm, Vcut_fpm: L && L.Vcut_fpm, Vslip_fpm: L && L.Vslip_fpm, mu_cP: L && L.mu_cP, Cang: L && L.Cang, Csize: L && L.Csize, Cmwt: L && L.Cmwt, bed_pct: bed,
      needVel_fpm: need, needQ_gpm: need * g / V_K, maxROP, rating, ok: rating === 'good' }; });
  const segs = run(hy.r), worst = segs.reduce((a, b) => (b.needQ_gpm > a.needQ_gpm ? b : a)), Qmin = worst.needQ_gpm, rating = segs.reduce((a, b) => (HC_ORDER.indexOf(b.rating) < HC_ORDER.indexOf(a) ? b.rating : a), 'good');
  const at = hydraulicsPowerLaw(Object.assign({}, i, { nozzles: '', Q_gpm: Qmin })), ecdC = ecdWith(hy.r, segs), ecdMin = at.ok ? ecdWith(at.r, run(at.r)) : null;
  const range = ang == null ? null : ang <= 10 ? 'near-vertical' : ang <= 30 ? 'low angle' : ang <= 60 ? 'intermediate angle' : 'high angle';
  const holeD = segs[segs.length - 1].holeId, LSYP = pos(i.R6) && pos(i.R3) ? 2 * i.R3 - i.R6 : null, tgt = high ? [1.0 * holeD, 1.2 * holeD] : [0.4 * holeD, 0.8 * holeD], maxBed = inclined ? Math.max(...segs.map((x) => x.bed_pct || 0)) : null;
  if (holeMD - MD > 1) w.push('The bit is off bottom, at ' + UF('length', MD, 0) + ' of ' + UF('length', holeMD, 0) + '. Cuttings below the bit are not included, and the ECD is for the bottom of the hole. For drilling, set the string length to the hole depth.');
  if (ang == null) w.push('No inclination entered: the hole is taken as vertical.');
  if (inclined && ang < 55) w.push('The inclined-hole method was built from tests at 55 to 90 degrees. ' + (high ? 'At this inclination the app uses its most severe angle factor, because 40 to 60 degrees is the hardest range to clean.' : 'At this inclination it is extended below its test range, so treat the rating as a guide.'));
  if (inclined && i.kop == null) w.push('No kick-off depth entered: the whole well is rated at the maximum inclination, which is the safe side for the upper intervals.');
  if (maxBed > 0) w.push('A cuttings bed is likely in the inclined section, about ' + maxBed.toFixed(0) + ' % of the annulus area. Raise the flow rate first, then rotate and reciprocate the pipe and circulate clean before tripping.');
  if (high && i.rpm == null) w.push('Pipe rotation is not entered. The rating assumes the pipe is rotated above about 50 RPM. When sliding, cleaning is worse.');
  if (high && i.rpm != null && i.rpm < HC_MIN_RPM) w.push('Pipe rotation is below about 50 RPM, so the rating cannot be better than Fair. Beds are hard to remove without rotation.');
  if (high && ang <= 60) w.push('From 30 to 60 degrees beds can slide back down when the pumps stop.');
  if (inclined && 0.01778 * i.ROP + 0.505 > HC_LIMIT_PCT) w.push('At this ROP the cuttings load is above 5 % even at the critical velocity, so the rating cannot be better than Fair.');
  if (inclined && i.dc > 0.3) w.push('Cuttings larger than ' + UF('dia', 0.3, 2) + ' are outside the tested sizes. The app uses the factor for ' + UF('dia', 0.3, 2) + '.');
  if (segs.some((x) => x.conc_pct == null)) w.push('In at least one interval the mud is slower than the falling cuttings: they are not lifted. Increase the flow rate or the low-shear viscosity.');
  else if (segs.some((x) => x.conc_pct > HC_LIMIT_PCT)) w.push('Cuttings concentration is above 5 % by volume in at least one interval. Drilling problems increase above this level.');
  if (segs.some((x) => x.CTR_pct < HC_MIN_CTR)) w.push('Transport ratio is below 50 % in at least one interval.');
  if (Qmin > i.Q_gpm * 1.0001) w.push('The higher flow rate raises ECD and pump pressure. Check the fracture gradient, the pump limits and hole erosion first. Reduce ROP only if the flow or the mud cannot be improved.');
  else w.push('The flow rate needed is a floor, not a target. Use the highest annular velocity that ECD, pump pressure and the hole can take.');
  if (pos(i.fracGrad) && ecdC != null && ecdC >= i.fracGrad) w.push('ECD with cuttings (' + UF('density', ecdC, 3) + ') reaches or exceeds the fracture gradient (' + UF('density', i.fracGrad, 2) + '): high risk of losses.');
  else if (pos(i.fracGrad) && ecdMin != null && Qmin > i.Q_gpm && ecdMin >= i.fracGrad) w.push('At the flow rate needed, ECD (' + UF('density', ecdMin, 3) + ') reaches or exceeds the fracture gradient (' + UF('density', i.fracGrad, 2) + '): do not raise the flow to this value. Improve the mud or reduce ROP.');
  if (!low) w.push('Enter R100 and R3 for a reliable slip velocity. Without them the low-shear part of the curve is only estimated.');
  if (s.suspended) w.push('The mud can almost hold these cuttings even when it is not moving. The slip velocity shown is an upper limit.');
  if (LSYP != null && (LSYP < tgt[0] || LSYP > tgt[1])) w.push('Low-shear yield point ' + LSYP.toFixed(1) + ' is outside the guideline of ' + (tgt[0] + 1e-9).toFixed(1) + ' to ' + (tgt[1] + 1e-9).toFixed(1) + ' for this hole size and inclination' + (LSYP > tgt[1] ? ': it raises ECD without need.' : '.') + ' The guideline does not apply to visco-elastic drill-in fluids.');
  if (Math.abs(below - 1) > 0.001 && ecdC != null) w.push(useKop ? 'For the ECD with cuttings the inclination is spread evenly below the kick-off depth.' : 'For the ECD with cuttings the inclination is spread evenly over the well (TVD ÷ MD).');
  w.push('Quick estimate: assumes a gauge, centred annulus and uniform cuttings. Washouts, cavings, pipe eccentricity and downhole temperature are not included.' + (inclined ? ' The ECD does not include a settled bed.' : '') + ' Watch the shakers, drag and fill.');
  return result(e, w, { type: inclined ? 'holeCleaning.inclined' : 'holeCleaning.vertical', safety: SAFETY, r: { Q_gpm: i.Q_gpm, MW: i.MW, TVD: i.TVD, ROP: i.ROP, bitDia: i.bitDia, dc: i.dc, hc: i.hc, SG: i.SG, PV, YP, angle: ang, kop: i.kop == null ? null : i.kop, rpm: i.rpm == null ? null : i.rpm, range, inclined, rating, allOk: rating === 'good', slip_fpm: Vs, Fp: s.Fp, Rp: s.Rp, Rc: s.Rc, slipRegime: s.regime, maxBed_pct: maxBed,
    segments: segs, minCTR_pct: Math.min(...segs.map((x) => x.CTR_pct)), maxConc_pct: segs.some((x) => x.conc_pct == null) ? null : Math.max(...segs.map((x) => x.conc_pct)), minQ_gpm: Qmin, minQ_where: worst.label, maxROP: Math.min(...segs.map((x) => x.maxROP)), ECD_clean: hy.r.ECD_ppg, ECD_cuttings: ecdC, ECD_atMinQ: ecdMin, LSYP, LSYP_lo: tgt[0], LSYP_hi: tgt[1] } });
}

/* ---------- Version 4.0: Bit nozzle optimizer & Swab/Surge (M-I Ch. 5, pp. 5.27-5.31) ---------- */
function optimizeNozzles(i) {
  const e = [], w = [];
  if (!pos(i.Q_gpm)) e.push('Enter a flow rate greater than 0.');
  if (!pos(i.MW)) e.push('Enter a mud weight greater than 0.');
  if (!pos(i.targetDp_psi)) e.push('Enter a target bit pressure drop greater than 0.');
  const nJets = i.numNozzles == null ? 3 : Math.round(Number(i.numNozzles));
  if (!(Number.isInteger(nJets) && nJets >= 2 && nJets <= 8)) e.push('Number of nozzles must be between 2 and 8.');
  const Cd = i.Cd == null ? 0.95 : i.Cd;
  if (!(pos(Cd) && Cd <= 1)) e.push('Nozzle discharge coefficient (Cd) must be above 0 and at most 1.');
  if (e.length) return result(e, w);
  const tfaReq = i.Q_gpm * Math.sqrt(i.MW / (BIT_K * Cd * Cd * i.targetDp_psi));
  const minSz = i.minSize || 7, maxSz = i.maxSize || 24, topN = i.topN || 5;
  const seen = new Set(), cands = [];
  // Generate unique non-increasing combinations with spread <= 2 (field practice, e.g. 11, 11, 10 or 12, 10, 10)
  function gen(cur, minV, maxV) {
    if (cur.length === nJets) {
      const key = cur.join(',');
      if (seen.has(key)) return;
      seen.add(key);
      const b = bitHydraulics({ nozzles: cur, Q_gpm: i.Q_gpm, MW: i.MW, bitDia: i.bitDia, Cd, spp: i.spp });
      if (!b.ok) return;
      const r = b.r, tfaErr = (r.TFA_in2 - tfaReq) / tfaReq * 100;
      cands.push({
        nozzles: cur.slice(), text: cur.join(', '), spread: cur[0] - cur[cur.length - 1],
        TFA_in2: r.TFA_in2, tfaDiff: Math.abs(r.TFA_in2 - tfaReq), tfaErr_pct: tfaErr,
        dPbit_psi: r.dPbit_psi, dpErr_psi: r.dPbit_psi - i.targetDp_psi,
        jetVelocity_fps: r.jetVelocity_fps, HHP_bit: r.HHP_bit, HSI: r.HSI,
        impactForce_lbf: r.impactForce_lbf, impactForce_psi: r.impactForce_psi, pctSPP: r.pctHHP_bit
      });
      return;
    }
    const start = cur.length ? cur[cur.length - 1] : maxV;
    for (let s = start; s >= minV; s--) { cur.push(s); gen(cur, minV, maxV); cur.pop(); }
  }
  for (let lo = minSz; lo <= maxSz; lo++) gen([], lo, Math.min(maxSz, lo + 2));
  cands.sort((a, b) => (Math.abs(a.tfaDiff - b.tfaDiff) > 1e-9 ? a.tfaDiff - b.tfaDiff : a.spread - b.spread));
  const options = cands.slice(0, topN);
  if (!options.length) return result(['No valid nozzle combination found in range ' + minSz + '–' + maxSz + '/32 in.'], w);
  const best = options[0];
  if (best.nozzles[best.nozzles.length - 1] < 10) w.push('Closest nozzle size is under 10/32 in.: small nozzles may plug if LCM is pumped (consider blanking one jet to use larger nozzles).');
  if (best.jetVelocity_fps > 450) w.push('Best-fit jet velocity (' + UF('velj', best.jetVelocity_fps, 0) + ') exceeds ' + UF('velj', 450, 0) + ': risk of bit cutting-structure erosion (the usual range is ' + UF('velj', 250, 0) + ' to ' + UF('velj', 450, 0) + ').');
  else if (best.jetVelocity_fps < 250) w.push('Best-fit jet velocity (' + UF('velj', best.jetVelocity_fps, 0) + ') is below ' + UF('velj', 250, 0) + ' (the usual range is ' + UF('velj', 250, 0) + ' to ' + UF('velj', 450, 0) + ').');
  return result(e, w, { type: 'hydraulics.nozzleOpt', safety: SAFETY, r: {
    Q_gpm: i.Q_gpm, MW: i.MW, targetDp_psi: i.targetDp_psi, numNozzles: nJets, Cd,
    TFA_req_in2: tfaReq, options } });
}
const SWAB_NOTE = 'Method: peak trip velocity 1.5× average, Power Law annular loss. Excludes pipe-wall clinging factor and gel-breaking inertia; verify against well margins before tripping.';
function swabSurge(i) {
  const e = [], w = [];
  const hydro = hydrostaticPressure({ MW: i.MW, TVD: i.TVD, MD: i.MD });
  if (!hydro.ok) e.push(...hydro.errors); else w.push(...hydro.warnings);
  const rheo = powerLawParams({ R600: i.R600, R300: i.R300, R100: i.R100, R3: i.R3 });
  if (!rheo.ok) e.push(...rheo.errors); else w.push(...rheo.warnings);
  if (!Array.isArray(i.segments) || !i.segments.length) e.push('Complete the Well and volumes screen first to supply annular segments.');
  else if (hasAnnulusGap(i.segments, i.bitDepth)) e.push(GAP_MSG);
  if (!pos(i.standLen_ft)) e.push('Enter a stand length greater than 0.');
  if (!pos(i.secPerStand)) e.push('Enter a tripping time greater than 0 (seconds per stand).');
  if (i.pipeEnd !== 'open' && i.pipeEnd !== 'closed') e.push('Choose open end or closed end for swab and surge. The app does not assume one.');
  if (e.length) return result(e, w);

  const MW = i.MW, TVD = i.TVD, ph = hydro.r.hydrostatic_psi, { na, Ka_poise } = rheo.r;
  const closed = i.pipeEnd === 'closed';
  const normSegs = [];
  for (const s of i.segments) {
    const dh = flowDia(s), dp = s.od, len = s.to - s.from, gap = dh - dp;
    const annCap = pos(s.annCap) ? s.annCap : (dh * dh - dp * dp) / K1029;
    let disp = finite(s.disp) ? s.disp : null, cap = finite(s.cap) ? s.cap : null;
    if (disp == null && pos(dp) && pos(s.id)) disp = (dp * dp - s.id * s.id) / K1029;
    if (cap == null && pos(s.id)) cap = s.id * s.id / K1029;
    if (closed && disp == null && pos(dp)) { disp = dp * dp / K1029; cap = 0; }
    const dispUsed = closed ? (disp + (cap || 0)) : disp;
    if (!(pos(dispUsed) && pos(annCap) && pos(gap) && pos(len))) {
      return result(['Segment pipe displacement/capacity data is incomplete for swab and surge.'], w);
    }
    normSegs.push({ from: s.from, to: s.to, len, label: s.pipe || (dp + ' in.'), holeId: dh, od: dp, gap, annCap, dispUsed });
  }
  function evalAtPipeSpeed(vMax_fpm) {
    let totalDp = 0;
    const segs = normSegs.map((s) => {
      const va = vMax_fpm * s.dispUsed / s.annCap; // M-I p. 5.30: V_MaxDrillstring * disp / annCap
      const mu_ea = 100 * Ka_poise * Math.pow(2.4 * va / s.gap, na - 1) * Math.pow((2 * na + 1) / (3 * na), na);
      const Re = RE_FPM_K * va * s.gap * MW / mu_ea;
      const fr = annFriction(Re, na);
      const dP = fr.f * va * va * MW * s.len / (DP_FPM_K * s.gap);
      totalDp += dP;
      return { from: s.from, to: s.to, len: s.len, label: s.label, holeId: s.holeId, od: s.od, vel_fpm: va, mu_cP: mu_ea, Re, regime: fr.regime, nearCrit: fr.nearCrit, dP_psi: dP, dPprinted_psi: dP * fr.fPrinted / fr.f };
    });
    const dEMW = totalDp / (HYDRO_K * TVD);
    return { segs, totalDp, dEMW };
  }
  const vAvg_fpm = (i.standLen_ft / i.secPerStand) * 60;
  const vMax_fpm = 1.5 * vAvg_fpm; // M-I p. 5.31
  const ev = evalAtPipeSpeed(vMax_fpm);
  const swabEMW = MW - ev.dEMW, surgeEMW = MW + ev.dEMW;
  const swabBHP = ph - ev.totalDp, surgeBHP = ph + ev.totalDp;
  let shoe = null;
  if (pos(i.shoeMD) !== pos(i.shoeTVD)) w.push('Casing shoe check skipped: enter both Shoe MD and Shoe TVD.');
  else if (pos(i.shoeMD) && pos(i.shoeTVD) && i.shoeTVD > i.shoeMD + 1e-6) w.push('Casing shoe check skipped: Shoe TVD cannot exceed Shoe MD.');
  else if (pos(i.shoeMD) && pos(i.shoeTVD) && pos(i.MD) && i.shoeMD > i.MD + 1e-6) w.push('Casing shoe check skipped: Shoe MD cannot exceed hole MD.');
  if (pos(i.shoeMD) && pos(i.shoeTVD) && i.shoeTVD <= i.shoeMD + 1e-6 && (!pos(i.MD) || i.shoeMD <= i.MD + 1e-6)) {
    if (pos(TVD) && i.shoeTVD > TVD + 1) w.push('STOP: the casing shoe TVD (' + UF('length', i.shoeTVD, 0) + ') is deeper than the TVD at TD (' + UF('length', TVD, 0) + '). That is possible only if the hole turns upward. Check both depths: a shoe TVD that is too deep makes the shoe result look lower than it is.');
    const shDp = annLossToDepth(ev.segs, i.shoeMD);
    const shDEMW = shDp / (HYDRO_K * i.shoeTVD);
    const shSwab = MW - shDEMW, shSurge = MW + shDEMW;
    const shFG = pos(i.shoeFG) ? i.shoeFG : null;
    shoe = { MD: i.shoeMD, TVD: i.shoeTVD, FG_ppg: shFG, dP_psi: shDp, dEMW_ppg: shDEMW, swabEMW_ppg: shSwab, surgeEMW_ppg: shSurge, margin_ppg: shFG != null ? shFG - shSurge : null };
    if (shFG != null && shSurge >= shFG) w.push('Casing shoe surge EMW (' + UF('density', shSurge, 3) + ') reaches or exceeds shoe fracture gradient (' + UF('density', shFG, 2) + '): slow running speed.');
  }

  /* Bit off bottom: the pressure change is the same below the bit, so its equivalent weight is largest at the highest open depth below it: the bit, or the shoe when the bit is inside the casing. */
  const bitMD = Math.max(...normSegs.map((s) => s.to)); let deep = null;
  if (pos(i.MD) && i.MD - bitMD > 1) {
    const atShoe = shoe && shoe.MD > bitMD, z = atShoe ? shoe.MD : bitMD, zv = atShoe ? shoe.TVD  : bitMD * TVD / i.MD, d = ev.totalDp / (HYDRO_K * zv);
    deep = { at: atShoe ? 'shoe' : 'bit', bitMD, MD: z, TVD: zv, dEMW_ppg: d, swabEMW_ppg: MW - d, surgeEMW_ppg: MW + d };
    w.push('The bit is off bottom, at ' + UF('length', bitMD, 0) + '. The effect is larger at the ' + deep.at + (atShoe ? '' : ' (TVD about ' + UF('length', zv, 0) + ')') + ' than at TD: swab ' + UF('density', deep.swabEMW_ppg, 3) + ', surge ' + UF('density', deep.surgeEMW_ppg, 3) + '. The margins and the safe trip time use these values.');
  }
  const pp = pos(i.porePressure_ppg) ? i.porePressure_ppg : null;
  const fg = pos(i.fracGrad_ppg) ? i.fracGrad_ppg : null;
  const swabW = deep ? deep.swabEMW_ppg : swabEMW, surgeW = deep ? deep.surgeEMW_ppg : surgeEMW; /* the worst depth */
  const swabMargin = pp != null ? swabW - pp : null;
  const surgeMargin = fg != null ? fg - surgeW : null;
  let minSafeSecPerStand = null;
  if (pp != null && swabW <= pp) w.push('Swab EMW (' + UF('density', swabW, 3) + ') is at or below pore pressure (' + UF('density', pp, 2) + '): risk of swabbing formation fluids. Increase seconds per stand.');
  if (fg != null && surgeW >= fg) w.push('Surge EMW (' + UF('density', surgeW, 3) + ') reaches or exceeds fracture gradient (' + UF('density', fg, 2) + '): risk of lost circulation. Increase seconds per stand.');
  const shFG = shoe && shoe.FG_ppg != null ? shoe.FG_ppg : null;
  let minSafeLimit = null;
  if (pp != null || fg != null || shFG != null) {
    const allow = Math.min(pp != null ? MW - pp : Infinity, fg != null ? fg - MW : Infinity), allowShoe = shFG != null ? shFG - MW : Infinity;
    if (allow <= 0) w.push('Static mud weight (' + UF('density', MW, 2) + ') is already outside the entered pore pressure / fracture gradient window.');
    if (allowShoe <= 0) w.push('Static mud weight (' + UF('density', MW, 2) + ') is already at or above the casing shoe fracture gradient (' + UF('density', shFG, 2) + ').');
    if (allow > 0 && allowShoe > 0) {
      // Binary search for the minimum whole seconds/stand that stays inside the window at TD and below the fracture gradient at the shoe
      const at = (t) => { const q = evalAtPipeSpeed(1.5 * (i.standLen_ft / t) * 60); return { td: (deep ? q.totalDp / (HYDRO_K * deep.TVD) : q.dEMW) / allow, shoe: shFG != null ? annLossToDepth(q.segs, shoe.MD) / (HYDRO_K * shoe.TVD) / allowShoe : 0 }; };
      const safe = (t) => { const q = at(t); return q.td < 1 && q.shoe < 1; };
      let lo = 1, hi = 3600;
      if (safe(hi)) {
        for (let k = 0; k < 32; k++) { const mid = (lo + hi) / 2; if (safe(mid)) hi = mid; else lo = mid; }
        minSafeSecPerStand = Math.ceil(hi);
        const q = at(hi); minSafeLimit = q.shoe > q.td ? 'shoe' : pp != null && MW - pp === allow ? 'pp' : 'fg';
      } else w.push('The margin is so small that no trip time up to 3,600 sec/stand is safe.');
    }
  }
  if (ev.segs.some((s) => s.regime !== 'laminar')) w.push('One or more annular intervals reach turbulent flow during tripping.');
  { const pr = ev.segs.reduce((t, s) => t + s.dPprinted_psi, 0); if (ev.totalDp - pr > 0.05) w.push('Close above the change to turbulent flow the app uses the higher (laminar) friction, on the safe side. The standard formula would give ±' + UF('pressure', pr, 1) + '.'); }
  if (ev.segs.some((s) => s.nearCrit)) w.push('One or more annular intervals are within 10% of Re = 2,100 during tripping.');
  w.push('Pipe end: ' + (closed ? 'closed end (float valve / plugged bit — metal displacement plus internal capacity).' : 'open end (free flow through pipe — metal displacement only).'));
  w.push(SWAB_NOTE);
  return result(e, w, { type: 'hydraulics.swabSurge', safety: SAFETY, r: {
    MW, TVD, MD: i.MD || null, standLen_ft: i.standLen_ft, secPerStand: i.secPerStand, pipeEnd: i.pipeEnd,
    vAvg_fpm, vMax_fpm, hydrostatic_psi: ph, swabSurge_psi: ev.totalDp, dEMW_ppg: ev.dEMW,
    swabEMW_ppg: swabEMW, surgeEMW_ppg: surgeEMW, swabBHP_psi: swabBHP, surgeBHP_psi: surgeBHP,
    porePressure_ppg: pp, fracGrad_ppg: fg, swabMargin_ppg: swabMargin, surgeMargin_ppg: surgeMargin,
    minSafeSecPerStand, minSafeLimit, offBottom: deep, shoe, annSegments: ev.segs, rheology: rheo.r } });
}

/* ---------- Version 5.0: Pipe Slugging, OBM OWR/WPS Adjustment, Pilot Test, Shoe helper ---------- */
function annLossToDepth(annSegs, depthMD) {
  return (annSegs || []).reduce((sum, s) => {
    if (s.from >= depthMD || !(s.len > 0)) return sum;
    const hi = Math.min(s.to, depthMD);
    return sum + s.dP_psi * Math.max(0, hi - s.from) / s.len;
  }, 0);
}
function pipeSlug(i) {
  const e = [], w = [];
  const mode = i.mode === 'dryPipe' ? 'dryPipe' : 'volume';
  if (!pos(i.MW)) e.push('Active mud weight must be greater than 0.');
  if (!pos(i.Ws)) e.push('Slug weight must be greater than 0.');
  const cap = pos(i.pipeCap) ? i.pipeCap : (pos(i.pipeId) ? i.pipeId * i.pipeId / K1029 : NaN);
  if (!pos(cap)) e.push('Enter drill pipe ID or internal capacity greater than 0.');
  if (mode === 'volume' && !pos(i.Ldry)) e.push('Desired dry pipe length must be greater than 0.');
  if (mode === 'dryPipe' && !pos(i.slugVol_bbl)) e.push('Slug volume must be greater than 0.');
  if (e.length) return result(e, w);
  if (!(i.Ws > i.MW)) return result(['Slug weight must be heavier than the active mud weight.'], w);
  const diff = i.Ws - i.MW;
  let Ldry, slugLen, slugVol;
  if (mode === 'volume') {
    Ldry = i.Ldry;
    slugLen = i.MW * Ldry / diff;
    slugVol = slugLen * cap;
  } else {
    slugVol = i.slugVol_bbl;
    slugLen = slugVol / cap;
    Ldry = slugLen * diff / i.MW;
  }
  const hydroDrop = HYDRO_K * i.MW * Ldry;
  const utubeGain = Ldry * cap;
  const totalPitGain = slugVol + utubeGain;
  let build = null;
  if (pos(i.sg)) {
    const sg = i.sg, rho = sg * C.PPG_PER_SG;
    if (i.Ws < rho) {
      const Vagent = slugVol * diff / (rho - i.MW);
      const Vbase = slugVol - Vagent;
      const totalLb = C.GAL_PER_BBL * rho * Vagent, totalKg = totalLb * C.KG_PER_LB;
      build = { sg, baseMud_bbl: Vbase, agentVol_bbl: Vagent, totalMass_lb: totalLb, totalMass_kg: totalKg, totalMass_MT: totalKg / 1000, pack: packOf(totalKg, i.pack) };
    } else {
      w.push('Slug weight (' + UF('density', i.Ws, 2) + ') equals or exceeds weighting material density (' + UF('density', rho, 2) + '): choose a heavier weighting material.');
    }
  }
  if (diff < 0.5) w.push('Slug weight is less than ' + UF('density', 0.5, 1) + ' above active mud weight: a large slug volume is required.');
  if (slugLen > 3000) w.push('Slug length (' + UF('length', slugLen, 0) + ') exceeds ' + UF('length', 3000, 0) + ': consider a heavier slug weight.');
  w.push('Watch for U-tubing to stop and confirm actual pit gain matches expected U-tube gain (' + UF('volume', utubeGain, 1) + ') before pulling out.');
  return result(e, w, { type: 'slug.' + mode, safety: SAFETY, r: {
    mode, MW: i.MW, Ws: i.Ws, pipeCap_bblFt: cap, dryPipe_ft: Ldry, slugLen_ft: slugLen,
    slugVol_bbl: slugVol, hydroDrop_psi: hydroDrop, utubeGain_bbl: utubeGain, totalPitGain_bbl: totalPitGain, build } });
}
/* Crystallization point of a brine of this strength, from the salt table; null outside the table. */
function tctAt(salt, pct) {
  const t = [FRESH_WATER].concat(tableRows(salt)), k = t.findIndex((r) => r[0] >= pct - 1e-9); if (k < 0 || !(pct >= 0)) return null; if (k === 0) return t[0][7];
  const a = t[k - 1], b = t[k]; return a[7] == null || b[7] == null ? null : a[7] + (pct - a[0]) / (b[0] - a[0]) * (b[7] - a[7]);
}
function adjustOWR(i) {
  const e = [], w = [];
  if (!pos(i.V1)) e.push('Initial volume must be greater than 0.');
  if (!(pos(i.oilPct) && pos(i.waterPct) && i.oilPct + i.waterPct < 100)) e.push('Enter positive retort oil and water percentages adding to less than 100%.');
  if (!(pos(i.targetOWR) && i.targetOWR < 100)) e.push('Target oil fraction (OWR) must be between 0 and 100%.');
  const wt = finite(i.cacl2WtPct) ? i.cacl2WtPct : 0;
  if (wt < 0 || wt >= 40) e.push('Target CaCl2 water-phase salinity must be between 0 and 39.9 % w/w.');
  if (e.length) return result(e, w);
  const curOWR = 100 * i.oilPct / (i.oilPct + i.waterPct);
  if (Math.abs(i.targetOWR - curOWR) < 0.05) return result(['Target OWR matches current OWR (' + curOWR.toFixed(1) + ':' + (100 - curOWR).toFixed(1) + '). Nothing to add.'], w);
  const Vo = i.V1 * i.oilPct / 100, Vw = i.V1 * i.waterPct / 100;
  const raising = i.targetOWR > curOWR, purity = i.purity == null ? 1 : i.purity;
  if (!raising && wt > 0 && !(purity > 0 && purity <= 1)) return result(['CaCl2 purity must be above 0 and at most 100%.'], w);
  const rhoOil = pos(i.rhoOil) ? i.rhoOil : 7.0;
  let oilAdd = 0, waterAdd = 0, brineAdd = 0, sgBr = 1, cacl2Lb = 0, cacl2Kg = 0, pureLb = 0, saltWater = 0, tctF = null, finalVol = i.V1, newOilPct, newWaterPct, estMW = null;
  if (raising) {
    oilAdd = Vw * (i.targetOWR / (100 - i.targetOWR)) - Vo;
    finalVol = i.V1 + oilAdd;
    newOilPct = 100 * (Vo + oilAdd) / finalVol;
    newWaterPct = 100 * Vw / finalVol;
    if (pos(i.MW)) estMW = (i.V1 * i.MW + oilAdd * rhoOil) / finalVol;
  } else {
    waterAdd = Vo * ((100 - i.targetOWR) / i.targetOWR) - Vw;
    if (wt > 0) {
      sgBr = 1.000318525 + 8.0899459e-3 * wt + 4.0944872e-5 * wt * wt + 1.4220309e-7 * wt * wt * wt;
      brineAdd = waterAdd * 100 / (sgBr * (100 - wt));
      pureLb = brineAdd * sgBr * C.PPG_PER_SG * C.GAL_PER_BBL * (wt / 100);
      cacl2Lb = pureLb / purity; saltWater = pureLb * waterIn('CaCl2', purity); tctF = tctAt('CaCl2', wt);
      if (saltWater > waterAdd) return result(['This CaCl2 product brings more water than the brine needs: ' + UF('volume', saltWater, 1) + ' against ' + UF('volume', waterAdd, 1) + '. This salinity cannot be reached with it. Use a drier product.'], w);
      cacl2Kg = cacl2Lb * C.KG_PER_LB;
    } else {
      brineAdd = waterAdd;
    }
    finalVol = i.V1 + brineAdd;
    newOilPct = 100 * Vo / finalVol;
    newWaterPct = 100 * (Vw + waterAdd) / finalVol;
    if (pos(i.MW)) estMW = (i.V1 * i.MW + brineAdd * sgBr * C.PPG_PER_SG) / finalVol;
  }
  const newSolidsPct = 100 - newOilPct - newWaterPct;
  if (i.targetOWR < 60) w.push('Target oil fraction below 60% may reduce emulsion stability (ES). Check emulsifier and ES after treatment.');
  if (raising) w.push('Adding base oil lowers mud weight and solids %. Recheck MW, emulsifier, organophilic clay and ES after treatment.');
  else w.push('Adding water phase requires emulsifier/wetting agent and lime as needed to maintain emulsion stability. Check ES and mud weight.');
  if (wt > 0 && !raising) {
    if (purity >= 1) w.push('The CaCl2 weight is for 100 % pure salt. Field products are weaker, for example 77 % flake or 94 % pellets, and need more. Enter the purity from the product data sheet.');
    else w.push(...restNote('CaCl2', purity));
    if (wt > 30 && tctF != null && tctF > 0) w.push('High salinity: a ' + wt.toFixed(1) + ' % CaCl2 brine starts crystallization at about ' + UF('temp', tctF, 0) + '. Salt can drop out in cold tanks and lines. Keep the brine warmer than that, or use a lower salinity.');
    w.push('CaCl2 dissolves with heat. Pre-mix brine safely before adding to active mud.');
  }
  return result(e, w, { type: 'owr.' + (raising ? 'raise' : 'lower'), safety: SAFETY, r: {
    action: raising ? 'Add base oil' : (wt > 0 ? 'Add CaCl2 brine' : 'Add water'),
    curOWR, targetOWR: i.targetOWR, oilAdd_bbl: oilAdd, waterAdd_bbl: waterAdd, brineAdd_bbl: brineAdd,
    brineSG: sgBr, cacl2WtPct: wt, purity, cacl2Pure_lb: pureLb, saltWater_bbl: saltWater, freshWater_bbl: waterAdd - saltWater, crystallization_F: tctF, cacl2_lb: cacl2Lb, cacl2_kg: cacl2Kg, cacl2_MT: cacl2Kg / 1000,
    pack: cacl2Kg > 0 ? packOf(cacl2Kg, i.pack) : null,
    finalVol_bbl: finalVol, newOilPct, newWaterPct, newSolidsPct, estFinalMW_ppg: estMW } });
}
function pilotTest(i) {
  const e = [], w = [];
  const mode = i.mode === 'liquid' ? 'liquid' : 'dry';
  const labVol = pos(i.labVol_mL) ? i.labVol_mL : 350;
  if (!pos(i.labAmt)) e.push('Enter a positive lab addition (' + (mode === 'dry' ? 'g' : 'mL') + ').');
  if (e.length) return result(e, w);
  const sysVol = pos(i.sysVol_bbl) ? i.sysVol_bbl : null;
  if (mode === 'dry') {
    const lbPerBbl = i.labAmt * (350 / labVol);
    const kgPerM3 = lbPerBbl * C.KG_PER_LB / C.M3_PER_BBL;
    const totLb = sysVol != null ? lbPerBbl * sysVol : null;
    const totKg = totLb != null ? totLb * C.KG_PER_LB : null;
    return result(e, ['Standard API lab barrel: 1 g per 350 mL = 1 lb/bbl (2.853 kg/m³).'], { type: 'pilot.dry', safety: SAFETY_LAB, r: {
      mode, labAmt: i.labAmt, labVol_mL: labVol, lbPerBbl, kgPerM3,
      sysVol_bbl: sysVol, total_lb: totLb, total_kg: totKg, total_MT: totKg != null ? totKg / 1000 : null,
      pack: totKg != null ? packOf(totKg, i.pack) : null } });
  }
  const volPct = 100 * i.labAmt / labVol;
  const galPerBbl = C.GAL_PER_BBL * i.labAmt / labVol;
  const LPerM3 = 1000 * i.labAmt / labVol;
  const totGal = sysVol != null ? galPerBbl * sysVol : null;
  const totBbl = totGal != null ? totGal / C.GAL_PER_BBL : null;
  const totL = totBbl != null ? totBbl * C.M3_PER_BBL * 1000 : null;
  const drumGal = pos(i.drum_gal) ? i.drum_gal : 55;
  const drums = totGal != null ? { size: drumGal, countExact: totGal / drumGal, count: ceilPacks(totGal / drumGal) } : null;
  return result(e, ['Standard API lab barrel: 1 mL per 350 mL = 0.12 gal/bbl (0.286 % v/v).'], { type: 'pilot.liquid', safety: SAFETY_LAB, r: {
    mode, labAmt: i.labAmt, labVol_mL: labVol, volPct, galPerBbl, LPerM3,
    sysVol_bbl: sysVol, total_gal: totGal, total_bbl: totBbl, total_L: totL, drums } });
}

/* ---------- contamination treatment, water-based mud (M-I Mud Manual, Chapter 4C) ----------
   Factors come from molar masses, because Tables 2 and 3 of the manual contain decimal misprints (see docs/V6_PLAN_REVIEW.md). */
const MGL_LBBBL = 1e-6 * C.M3_PER_BBL * 1000 / C.KG_PER_LB; // 1 mg/l in lb/bbl
const MM = { Ca: 40.078, Mg: 24.305, S: 32.06, CO3: 60.008, HCO3: 61.016, lime: 74.092, gyp: 172.17, sodaash: 105.988, bicarb: 84.006, sapp: 221.94, citric: 210.14, citricA: 192.124, caustic: 39.997 };
const REAGENTS = { bicarb: 'Sodium bicarbonate', sapp: 'SAPP (sodium acid pyrophosphate)', citric: 'Citric acid, monohydrate', citricA: 'Citric acid, anhydrous', sodaash: 'Soda ash', lime: 'Lime (calcium hydroxide)', gyp: 'Gypsum (CaSO4·2H2O)', caustic: 'Caustic soda', zno: 'Zinc oxide' };
const CONTAM = {
  cement: { name: 'Cement or lime', reagents: ['bicarb', 'sapp', 'citric', 'citricA'], signs: 'Signs: pH, Pm and Pf rise (Pm most), viscosity, gels and fluid loss rise.' },
  gypsum: { name: 'Gypsum or anhydrite (calcium)', reagents: ['sodaash', 'sapp', 'bicarb'], signs: 'Signs: soluble calcium, viscosity, gels and fluid loss rise; pH and Pf may fall.' },
  carbonate: { name: 'Carbonate or bicarbonate (CO2)', reagents: ['auto'], signs: 'Signs: high gels, Pf rises while pH stays the same, the gap between Pf and Mf grows.' },
  magnesium: { name: 'Magnesium (hard water, seawater)', reagents: ['caustic'], signs: 'Signs: unstable yield point and fluid loss; hardness stays high after a soda ash treatment.' },
  h2s: { name: 'Hydrogen sulfide (H2S)', reagents: ['zno'], signs: 'Signs: alkalinity falls, rotten-egg smell, mud or pipe turns black.' }
};
/* lb of pure product per lb of excess lime, and lb/bbl of pure product per mg/l of ion in the filtrate */
const LIME_RATIO = { bicarb: MM.bicarb / MM.lime, sapp: MM.sapp / (2 * MM.lime), citric: 2 * MM.citric / (3 * MM.lime), citricA: 2 * MM.citricA / (3 * MM.lime) };
const CA_RATIO = { sodaash: MM.sodaash / MM.Ca, sapp: MM.sapp / (2 * MM.Ca), bicarb: MM.bicarb / MM.Ca };
const ZNO_FACTOR = 0.00091; // manual value (1 lb/bbl removes about 1,100 mg/l); 2 % above the molar ratio, kept because it is the safer side
const SAPP_LIME_MANUAL = 1.150;
function contamination(i) {
  const e = [], w = [], T = CONTAM[i.type], nn = (x) => typeof x === 'number' && isFinite(x) && x >= 0;
  if (!T) return result(['Choose the contaminant.'], w);
  if (i.oilBased) return result(['These treatments are for water-based mud only. They do not apply to oil-based or synthetic mud.' + (i.type === 'h2s' ? ' H2S is just as toxic in oil-based mud and dissolves in the oil: follow the site H2S procedures.' : '')], w);
  if (!pos(i.V)) e.push('Enter the active system volume. A treatment is never sized without it.');
  const Fw = i.waterPct / 100; if (!(Fw > 0 && Fw <= 1)) e.push('Retort water must be above 0 and at most 100 %.');
  const pur = (k) => { const p = i.purity && i.purity[k] != null ? i.purity[k] : 1; if (!(p > 0 && p <= 1)) e.push('The purity of ' + REAGENTS[k].toLowerCase() + ' must be above 0 and at most 100 %.'); return p; };
  const doses = [], x = {};
  const add = (k, pure) => { const p = pur(k), lb = pure / p, tot = lb * i.V, kg = tot * C.KG_PER_LB; doses.push({ key: k, name: REAGENTS[k], pure_lbPerBbl: pure, purity: p, lbPerBbl: lb, total_lb: tot, total_kg: kg, total_MT: kg / 1000, pack: packOf(kg, i.pack) }); };
  const rg = T.reagents.includes(i.reagent) ? i.reagent : T.reagents[0];
  if (i.type === 'cement') {
    if (!nn(i.Pm) || !nn(i.Pf)) e.push('Enter Pm and Pf.');
    if (e.length) return result(e, w);
    const ex = 0.26 * (i.Pm - i.Pf * Fw); x.excessLime_lbPerBbl = Math.max(0, ex);
    if (ex <= 0) w.push('No excess lime: Pm is not above Pf × water fraction. No treatment is calculated. Recheck Pm, Pf and the retort water.');
    add(rg, x.excessLime_lbPerBbl * LIME_RATIO[rg]);
    if (rg === 'sapp') { x.manualFactor_lbPerBbl = x.excessLime_lbPerBbl * SAPP_LIME_MANUAL / doses[0].purity; w.push('The factor 1.498 comes from the chemistry (1 SAPP removes 2 calcium). Some tables print 1.150, about 23 % less. Run a pilot test before treating the system.'); w.push('Above about ' + UF('temp', 200, 0) + ' SAPP still removes calcium but no longer works as a deflocculant.'); }
    if (rg === 'bicarb') w.push('Do not overtreat: extra bicarbonate causes carbonate contamination. Add part of the dose first, circulate, then test Pm, Pf and calcium again.');
    if (rg !== 'bicarb') w.push('This product lowers pH. If sulfides are present, a lower pH releases H2S gas: test for sulfides first.');
    w.push('Do not use soda ash for cement: it raises the pH.'); w.push('In a lime mud the excess lime is there on purpose: treat only the increase.');
    w.push('Above ' + UF('temp', 275, 0) + ' at the bottom of the hole, cement-contaminated mud can gel severely even when surface tests look normal.');
  } else if (i.type === 'gypsum') {
    const keep = i.CaLeave == null ? 150 : i.CaLeave;
    if (!nn(i.Ca)) e.push('Enter the calcium of the filtrate.'); if (!nn(keep)) e.push('Calcium to leave cannot be negative.');
    if (e.length) return result(e, w);
    x.removed_mgL = Math.max(0, i.Ca - keep); add(rg, x.removed_mgL * Fw * CA_RATIO[rg] * MGL_LBBBL);
    if (!x.removed_mgL) w.push('Calcium is already at or below the level to leave. No treatment is calculated.');
    if (keep < 150) w.push('Less than 150 mg/l calcium is left. Keep 150 to 200 mg/l free calcium so that carbonates do not build up.');
    if (rg === 'sapp') w.push('Above about ' + UF('temp', 200, 0) + ' SAPP still removes calcium but no longer works as a deflocculant.');
    if (rg === 'sapp') w.push('This product lowers pH. If sulfides are present, a lower pH releases H2S gas: test for sulfides first.');
    if (rg !== 'sapp') w.push('Do not overtreat: extra carbonate causes carbonate contamination.');
    w.push('The calcium test must exclude magnesium: a total hardness reading makes the dose too high.'); w.push('While gypsum or anhydrite is still being drilled, calcium keeps entering: test and treat again, or let the mud carry the calcium.');
  } else if (i.type === 'carbonate') {
    const keep = i.CO3Leave == null ? 1200 : i.CO3Leave, h = i.HCO3 == null ? 0 : i.HCO3;
    if (!nn(i.CO3)) e.push('Enter the carbonate (CO3) of the filtrate.'); if (!nn(h)) e.push('Bicarbonate cannot be negative.'); if (!nn(keep)) e.push('Carbonate to leave cannot be negative.');
    if (!(i.pH >= 7 && i.pH <= 14)) e.push('Enter the pH (7 to 14). It decides between lime and gypsum.');
    if (e.length) return result(e, w);
    const c = Math.max(0, i.CO3 - keep) / MM.CO3, b = h / MM.HCO3, f = Fw * MGL_LBBBL; // millimoles per litre of filtrate
    x.CO3_mmol = i.CO3 / MM.CO3; x.HCO3_mmol = b; x.removedCO3_mgL = c * MM.CO3;
    if (i.pH < 10.3) { x.method = 'Lime (pH below 10.3)'; add('lime', (c + b) * MM.lime * f); }
    else if (i.pH <= 11.3) { x.method = 'Lime and gypsum (pH 10.3 to 11.3)'; add('gyp', (c + b / 2) * MM.gyp * f); add('lime', b / 2 * MM.lime * f); }
    else { x.method = 'Gypsum (pH above 11.3)'; add('gyp', (c + b) * MM.gyp * f); }
    if (!(c + b)) w.push('Carbonate is at or below the level to leave. No treatment is calculated.');
    if (h > 0 && !(i.pH < 10.3)) w.push('Bicarbonate only precipitates after it becomes carbonate: keep the pH between 10.3 and 11.3.');
    w.push('Add the treatment in several parts over several circulations, and keep 150 to 200 mg/l free calcium.'); w.push('Use a pH meter, not paper. Garrett Gas Train results are total carbonate as CO3: enter them as carbonate and leave bicarbonate empty.');
    w.push('Do not let the pH fall to 10 or below: carbonate turns back into bicarbonate and the gels return.');
  } else if (i.type === 'magnesium') {
    if (!nn(i.Mg)) e.push('Enter the magnesium of the filtrate.');
    if (e.length) return result(e, w);
    x.removed_mgL = i.Mg; add('caustic', i.Mg * Fw * 2 * MM.caustic / MM.Mg * MGL_LBBBL);
    w.push('For small amounts only, such as seawater. Do not use caustic soda for massive magnesium contamination, such as carnallite: the precipitate thickens the mud severely.');
    w.push('Enter magnesium only, not total hardness: this factor would overdose calcium by about 65 %. Treat calcium separately with soda ash.'); w.push('Hold the pH at about 11 so that the magnesium does not dissolve again. Caustic soda needed to raise the pH itself is extra.');
    w.push('Caustic soda burns and gives off heat: add it slowly with full protection.');
  } else {
    if (!nn(i.S)) e.push('Enter the soluble sulfides of the filtrate.');
    if (e.length) return result(e, w);
    x.removed_mgL = i.S; add('zno', i.S * Fw * ZNO_FACTOR);
    w.push('H2S is toxic and can kill. Follow the site H2S procedures and protect people first. This calculation covers the mud treatment only.');
    w.push('Before the zinc treatment, raise the pH to 11.5 to 12 with caustic soda and buffer it with lime. Never let the pH fall below 10.5.');
    w.push('This is the minimum for the sulfides measured. Always keep an excess of scavenger in the mud and test again after each circulation.');
    w.push('If H2S is still entering from the formation, this dose is not enough: follow the well-control procedures.'); w.push('Check the local environmental rules before using any zinc compound.');
  }
  if (e.length) return result(e, w);
  x.dose1_lbPerBbl = doses[0].lbPerBbl; x.total1_MT = doses[0].total_MT; if (doses[1]) { x.dose2_lbPerBbl = doses[1].lbPerBbl; x.total2_MT = doses[1].total_MT; }
  w.push('Confirm the dose with a pilot test. Doses assume pure product unless you enter the purity.');
  return result(e, w, { type: 'contamination.' + i.type, reagent: rg, safety: SAFETY_LAB, r: Object.assign(x, { contaminant: T.name, waterFraction: Fw, sysVol_bbl: i.V, doses }) });
}

/* ---------- PDF writer (A4, built-in Helvetica, no library and no print service) ---------- */
const PDF_W = {
  R: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
  B: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584] };
const PDF_HI = { 0x96: 556, 0x97: 1000, 0x91: 222, 0x92: 222, 0x93: 333, 0x94: 333, 0x85: 1000, 0x95: 350, 0xA0: 278, 0xB0: 400, 0xB1: 584, 0xB2: 361, 0xB3: 361, 0xB5: 576, 0xB7: 278, 0xB9: 361, 0xD7: 584, 0xF7: 584 };
const PDF_MAP = { '–': '\x96', '—': '\x97', '‘': '\x91', '’': '\x92', '“': '\x93', '”': '\x94', '…': '\x85', '•': '\x95', '−': '-', '≤': '<=', '≥': '>=', '→': '->', '✓': '', 'μ': 'µ', 'ρ': 'rho', 'Δ': 'delta ', 'Θ': 'R', '⅔': '2/3', '₂': '2', '₃': '3', '₄': '4', '⁺': '+', '⁻': '-', '\u202f': ' ', '\u2009': ' ' };
const pdfText = (t) => Array.from(String(t == null ? '' : t).replace(/\s+/g, ' ')).map((c) => (c in PDF_MAP ? PDF_MAP[c] : c.charCodeAt(0) < 256 && c.length === 1 ? c : '?')).join('');
function pdfWidth(t, size, bold) { let n = 0; const T = bold ? PDF_W.B : PDF_W.R; for (let k = 0; k < t.length; k++) { const c = t.charCodeAt(k); n += c >= 32 && c < 127 ? T[c - 32] : PDF_HI[c] || 556; } return n * size / 1000; }
function pdfWrap(text, size, bold, max) {
  const out = []; let line = '';
  pdfText(text).split(' ').forEach((word) => {
    let w = word; const t = line ? line + ' ' + w : w;
    if (pdfWidth(t, size, bold) <= max) { line = t; return; }
    if (line) out.push(line);
    while (pdfWidth(w, size, bold) > max) { let k = 1; while (k < w.length && pdfWidth(w.slice(0, k + 1), size, bold) <= max) k++; out.push(w.slice(0, k)); w = w.slice(k); }
    line = w;
  });
  out.push(line); return out;
}
/* blocks: { h1 } | { h2, mark } | { row: [name, value], bold } | { text, bold, small }. watermark is drawn on every page. */
function makePdf(doc) {
  const PW = 595.28, PH = 841.89, M = 45, IW = PW - 2 * M, pages = []; let ops, y;
  const newPage = () => { ops = []; pages.push(ops); y = PH - M; if (doc.watermark) ops.push('q 0.95 0.80 0.80 rg BT /F2 92 Tf 0.819 0.574 -0.574 0.819 110 250 Tm (' + pdfEsc(pdfText(doc.watermark)) + ') Tj ET Q'); };
  const pdfEsc = (t) => t.replace(/[\\()]/g, '\\$&');
  /* superscripts are raised normal digits: some viewers' built-in fonts have no such characters */
  const pdfShow = (t, size, bold) => t.split(/([\xB2\xB3\xB9])/).filter((x) => x).map((x) => { const d = { '\xB2': '2', '\xB3': '3', '\xB9': '1' }[x], f = '/' + (bold ? 'F2 ' : 'F1 '); return d ? f + (size * 0.65).toFixed(2) + ' Tf ' + (size * 0.36).toFixed(2) + ' Ts (' + d + ') Tj 0 Ts ' + f + size + ' Tf' : '(' + pdfEsc(x) + ') Tj'; }).join(' ');
  const put = (t, x, size, bold, col) => ops.push('BT ' + (col || '0 0 0') + ' rg /' + (bold ? 'F2 ' : 'F1 ') + size + ' Tf ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' Td ' + pdfShow(t, size, bold) + ' ET');
  const need = (h) => { if (y - h < M + 14) newPage(); };
  const para = (text, size, bold, col) => pdfWrap(text, size, bold, IW).forEach((l) => { need(size * 1.35); y -= size * 1.35; put(l, M, size, bold, col); });
  newPage();
  (doc.blocks || []).forEach((b) => {
    if (b.h1) { para(b.h1, 16, true); y -= 3; }
    else if (b.h2) { need(78); y -= 12; para(b.h2, 12, true); if (b.mark) para(b.mark, 10, true, '0.6 0 0'); y -= 3; }
    else if (b.row) {
      const L = pdfWrap(b.row[0], 10, b.bold, IW * 0.55), R = pdfWrap(b.row[1], 10, b.bold, IW * 0.42), n = Math.max(L.length, R.length); need(n * 13 + 4);
      for (let k = 0; k < n; k++) { y -= 13; if (L[k]) put(L[k], M, 10, b.bold); if (R[k]) put(R[k], M + IW - pdfWidth(R[k], 10, b.bold), 10, b.bold); }
      y -= 4; ops.push('0.75 G 0.5 w ' + M + ' ' + y.toFixed(2) + ' m ' + (M + IW).toFixed(2) + ' ' + y.toFixed(2) + ' l S');
    } else if (b.text) { y -= 2; para(b.text, b.small ? 8.5 : 9.5, b.bold); }
  });
  pages.forEach((p, k) => { ops = p; y = M - 12; const t = 'Page ' + (k + 1) + ' of ' + pages.length; put(t, M + IW - pdfWidth(t, 8.5), 8.5, false, '0.35 0.35 0.35'); if (doc.footer) put(pdfWrap(doc.footer, 8.5, false, IW * 0.8)[0], M, 8.5, false, '0.35 0.35 0.35'); });
  const obj = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((p, k) => (5 + 2 * k) + ' 0 R').join(' ') + '] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  pages.forEach((p, k) => { const s = p.join('\n'); obj.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (6 + 2 * k) + ' 0 R >>', '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream'); });
  let s = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const at = [];
  obj.forEach((o, k) => { at.push(s.length); s += (k + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = s.length; s += 'xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n' + at.map((a) => String(a).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (obj.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
  const u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return u;
}

root.DF = { C, UNITS, setUnitFormat, toCanon, fromCanon, convert, unitList, weightUpAdd, dumpAndWeight, dilution, mixTwo, brineSalt, brineNaCl, weightUpSalt, saltInfo, tctOther, saltProps, interpolateSalt, anionName, saltSource, saltRef, solidsWBM, solidsOilBased, unweightedLGS,
  canonicalize, sha256Hex, sha256Js, sealJob, verifyJob, makeXlsx, makePdf, zipStored, crc32, TABLES, PIPE, wellVolumes, pumpOutput, pumpTable7aCheck, pitVolume, displacementOp, spotPill, stuckMechanism, freePoint, contactWidth, stickingForce, soakPill, lossSeverity, zoneSupport, lcmPill, gunkPlug, squeezeLimit, capacityAt, holeVol, annulusVolume, stringProps,
  killSheet, parseNozzles, hydrostaticPressure, bitHydraulics, powerLawParams, hydraulicsPowerLaw, holeCleaning, slipVelocity, larsenCritical, optimizeNozzles, swabSurge, annLossToDepth, hasAnnulusGap, holeUncovered, pipeSlug, adjustOWR, pilotTest, contamination, CONTAM, REAGENTS, SURF_CASES, SAFETY, SOLIDS_NOTE, HYD_NOTE, SWAB_NOTE };
if (typeof module !== 'undefined') module.exports = root.DF;
})(typeof window !== 'undefined' ? window : globalThis);
