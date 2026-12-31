const D = require('../src/core.js');
let pass = 0, fail = 0;
function near(name, got, want, tol) {
  const ok = Math.abs(got - want) <= tol;
  (ok ? pass++ : fail++);
  if (!ok) console.log('FAIL', name, 'got', got, 'want', want, '+-', tol);
}
function eq(name, got, want) { const ok = got === want; (ok ? pass++ : fail++); if (!ok) console.log('FAIL', name, 'got', got, 'want', want); }
const m = D.C.KG_PER_LB;
// Case 1 weight-up
let r = D.weightUpAdd({ V1: 500, W1: 12, W2: 14, sg: 4.2, pack: { size: 1.5, unit: 'MT' } });
eq('c1 ok', r.ok, true);
near('c1 lb/bbl', r.r.lbPerBbl, 139.8696, 0.001); near('c1 MT', r.r.totalMass_MT, 31.7219, 0.001);
eq('c1 bags', r.r.pack.count, 22); near('c1 vol added', r.r.volumeAdded_bbl, 47.508, 0.001);
near('c1 final', r.r.finalVolume_bbl, 547.508, 0.001); near('c1 residual', r.r.massBalanceResidual_ppg, 0, 1e-9);
// guards
eq('c1 impossible', D.weightUpAdd({ V1: 500, W1: 12, W2: 36, sg: 4.2 }).ok, false);
eq('c1 below', D.weightUpAdd({ V1: 500, W1: 14, W2: 12, sg: 4.2 }).ok, false);
// Case 2 dump and weight
r = D.dumpAndWeight({ V1: 500, W1: 12, W2: 14, sg: 4.2, pack: { size: 1.5, unit: 'MT' } });
near('c2 dump', r.r.volumeDumped_bbl, 43.386, 0.001); near('c2 keep', r.r.volumeKept_bbl, 456.614, 0.001);
near('c2 lb', r.r.totalMass_lb, 63866.46, 0.5); near('c2 MT', r.r.totalMass_MT, 28.969, 0.001); eq('c2 bags', r.r.pack.count, 20);
near('c2 residual', r.r.massBalanceResidual_ppg, 0, 1e-9);
// Case 3 dilution
r = D.dilution({ V1: 500, W1: 14, W2: 13, Wd: 8.345 });
near('c3 water', r.r.diluentVolume_bbl, 107.411, 0.001); near('c3 final', r.r.finalVolume_bbl, 607.411, 0.001); near('c3 resid', r.r.massBalanceResidual_ppg, 0, 1e-9);
eq('c3 bad', D.dilution({ V1: 500, W1: 14, W2: 13, Wd: 13.5 }).ok, false);
// Case 4 mixing
r = D.mixTwo({ V1: 300, W1: 11, V2: 200, W2: 13.5 }); near('c4 W', r.r.finalWeight_ppg, 12, 1e-9); near('c4 V', r.r.finalVolume_bbl, 500, 1e-9);
r = D.mixTwo({ mode: 'target', V1: 300, W1: 11, W2: 13.5, Wt: 12 }); near('c4 reverse', r.r.volumeOfSecond_bbl, 200, 1e-9);
eq('c4 oil+water blocked', D.mixTwo({ V1: 1, W1: 9, V2: 1, W2: 9, oilBasedMix: true }).ok, false);
// Case 5 brine (Table 10)
r = D.brineNaCl({ density_ppg: 1.071 * 8.345, volume_bbl: 500, purity: 1, pack: { size: 1, unit: 'MT' } });
eq('5a interpolated', r.interpolated, false); near('5a wt', r.r.weightPct, 10, 1e-9); near('5a lb', r.r.totalSalt_lb, 18750, 0.01);
near('5a kg', r.r.totalSalt_kg, 8505, 1); eq('5a bags', r.r.pack.count, 9); near('5a water', r.r.totalWater_bbl, 482.0, 0.05);
r = D.brineNaCl({ density_ppg: 1.075 * 8.345, volume_bbl: 500, purity: 1, pack: { size: 1, unit: 'MT' } });
eq('5b interpolated', r.interpolated, true); near('5b wt', r.r.weightPct, 10.5714, 0.001); near('5b salt/bbl', r.r.saltPerBbl_lb, 39.786, 0.001);
near('5b water/bbl', r.r.waterPerBbl_bbl, 0.9617, 0.0001); near('5b lb', r.r.totalSalt_lb, 19893, 1); near('5b kg', r.r.totalSalt_kg, 9023, 1); eq('5b bags', r.r.pack.count, 10);
near('5b water', r.r.totalWater_bbl, 480.9, 0.05);
eq('5 out of range', D.brineNaCl({ density_ppg: 11, volume_bbl: 100 }).ok, false);

// Salt weight-up (clear fluid, tables) against an independent Python calculation
const kb = (k) => k * 8.345;
function su(salt, V1, W1, W2, pur) { return D.weightUpSalt({ salt, V1, W1, W2, purity: pur, pack: { size: 1, unit: 'MT' } }); }
r = su('NaCl', 500, 8.345, kb(1.071)); near('su NaCl Vf', r.r.finalVolume_bbl, 518.672, 0.001); near('su NaCl lb', r.r.totalSalt_lb, 19450.21, 0.05); near('su NaCl MT', r.r.totalSalt_MT, 8.8225, 0.0001); eq('su NaCl bags', r.r.pack.count, 9); near('su NaCl mass balance', r.r.massBalanceResidual_pct, 0, 0.01);
r = su('KCl', 500, 8.345, kb(1.063)); near('su KCl lb', r.r.totalSalt_lb, 19435.74, 0.05); near('su KCl Vf', r.r.finalVolume_bbl, 522.466, 0.001);
r = su('NaCl', 500, kb(1.056), kb(1.071)); near('su NaCl 8->10 lb', r.r.totalSalt_lb, 4086.15, 0.05); near('su NaCl 8->10 Vf', r.r.finalVolume_bbl, 503.631, 0.001); eq('su 8->10 bags', r.r.pack.count, 2); near('su initial wt%', r.r.initialWeightPct, 8, 1e-9);
r = su('NaCl', 500, 8.345, 8.5); near('su interp lb', r.r.totalSalt_lb, 5035.63, 0.05); eq('su interp flag', r.interpolated, true);
r = su('CaCl2', 300, 8.345, kb(1.084)); near('su CaCl2 lb', r.r.totalSalt_lb, 11661.54, 0.05); eq('su CaCl2 heat note', r.warnings.some((x) => /dissolves with heat/.test(x)), true);
r = su('NH4Cl', 200, 8.345, kb(1.029)); near('su NH4Cl lb', r.r.totalSalt_lb, 7775.38, 0.05);
r = su('K2SO4', 100, 8.345, kb(1.041)); near('su K2SO4 lb', r.r.totalSalt_lb, 1843.97, 0.05);
r = su('NaCl', 500, 8.345, kb(1.071), 0.98); near('su purity', r.r.totalSalt_lb, 19847.15, 0.05);
eq('su clear fluid warning', su('NaCl', 500, 8.345, 9).warnings.some((x) => /clear fluid/.test(x)), true);
eq('su above table', su('NaCl', 500, 8.345, 10.5).ok, false); eq('su below water', su('NaCl', 500, 8.0, 9).ok, false); eq('su target below start', su('NaCl', 500, 9, 8.9).ok, false); eq('su equal', su('NaCl', 500, 9, 9).ok, false);
eq('su MgCl2 not offered', su('MgCl2', 500, 8.345, 9).ok, false); eq('su K52E not offered', su('K52E', 500, 8.345, 9).ok, false); eq('su unknown', su('XYZ', 500, 8.345, 9).ok, false);
for (const m of D.TABLES.meta.filter((x) => x.available)) {
  const rows = D.TABLES[m.key], mid = rows[Math.floor(rows.length / 2)];
  const b = D.brineSalt({ salt: m.key, density_ppg: mid[1] * 8.345, volume_bbl: 100 }); eq('brine ' + m.key + ' ok', b.ok && !b.interpolated, true);
  near('brine ' + m.key + ' salt per bbl', b.r.saltPerBbl_lb, mid[5], 1e-9);
}
eq('brine K2SO4 sulfate label', D.anionName('K2SO4'), 'Sulfate'); eq('brine chloride null for K2SO4', D.brineSalt({ salt: 'K2SO4', density_ppg: 1.041 * 8.345, volume_bbl: 1 }).r.chloride_mgL, null);
// Case 6a, 6b, 6c
r = D.unweightedLGS({ MW: 9.2, rhoLGS: 21.7 }); near('6a', r.r.LGS_pct, 6.402, 0.001);
r = D.solidsWBM({ MW: 16.0, Cl: 50000, oil: 5, water: 63, rhoOil: 7.0, rhoHGS: 35.0, rhoLGS: 21.7, retortSolids: 29, MBT: 25, cecDS: 19.5, cecBent: 65 });
near('6b SGsw', r.r.saltwaterSG, 1.0564, 0.0001); near('6b wt', r.r.naclWeightPct, 7.81, 0.005); near('6b salt', r.r.saltVol_pct, 1.69, 0.005);
near('6b nacl', r.r.naclLbPerBbl, 18.68, 0.005); near('6b HGS', r.r.HGS_pct, 25.34, 0.01); near('6b HGS lb', r.r.HGS_lbPerBbl, 372.5, 0.1);
near('6b LGS', r.r.LGS_pct, 4.97, 0.01); near('6b LGS lb', r.r.LGS_lbPerBbl, 45.3, 0.1); near('6b susp', r.r.suspendedSolids_pct, 30.31, 0.01);
near('6b implied', r.r.impliedRetortSolids_pct, 32, 1e-9); near('6b gap', r.r.retortSolidsGap_pct, -3, 1e-9);
near('6c bent', r.r.bentonite_lbPerBbl, 16.3, 0.05); near('6c Vbent', r.r.bentonite_pct, 1.788, 0.005); near('6c DS', r.r.drillSolids_pct, 3.18, 0.01);
near('6c DS lb', r.r.drillSolids_lbPerBbl, 29.0, 0.1); near('6c ratio', r.r.dsBentRatio, 1.78, 0.01);
eq('6b warning retort', r.warnings.some((x) => /Retort sum is 97%/.test(x)), true);
// Oil-based solids (M-I Chapter 11 CaCl2 example: Ag 2, water 10 -> 23.84 %, 11.0 lb/bbl, SG 1.218, Cl 185,679 mg/l)
let ob = D.solidsOilBased({ MW: 14, Cl: 20000, oil: 60, water: 10, rhoOil: 7, rhoHGS: 35, rhoLGS: 21.7 });
eq('6 oil ok', ob.ok, true);
near('6o wt%', ob.r.saltWeightPct, 23.84, 0.01); near('6o lb/bbl', ob.r.saltLbPerBbl, 10.955, 0.001); near('6o SG', ob.r.brineSG, 1.218, 0.001);
near('6o Cl', ob.r.waterPhaseChloride_mgl, 185679, 60);
// round trip: build a mud of known composition, then recover it
{ const rw = D.C.PPG_PER_SG, wt = 23.84, SG = 1.000318525 + 8.0899459e-3 * wt + 4.0944872e-5 * wt * wt + 1.4220309e-7 * wt * wt * wt;
  const water = 12, oil = 58, brineVol = water * 100 / (SG * (100 - wt)), salt = brineVol - water, HGS = 9, LGS = 100 - oil - brineVol - HGS;
  const MW = (oil * 7 + brineVol * SG * rw + HGS * 35 + LGS * 21.7) / 100, Ag = wt * water / ((100 - wt) * 1.565), Cl = Ag * 10000;
  const q = D.solidsOilBased({ MW, Cl, oil, water, rhoOil: 7, rhoHGS: 35, rhoLGS: 21.7, retortSolids: 100 - oil - water });
  near('6o rt HGS', q.r.HGS_pct, HGS, 1e-6); near('6o rt LGS', q.r.LGS_pct, LGS, 1e-6); near('6o rt salt', q.r.saltVol_pct, salt, 1e-6); }
eq('6o needs water', D.solidsOilBased({ MW: 14, Cl: 20000, oil: 60, water: 0, rhoOil: 7, rhoHGS: 35, rhoLGS: 21.7 }).ok, false);
eq('6o salt limit', D.solidsOilBased({ MW: 14, Cl: 200000, oil: 60, water: 10, rhoOil: 7, rhoHGS: 35, rhoLGS: 21.7 }).ok, false);
eq('6o missing', D.solidsOilBased().ok, false);
// Version 2: wells, volumes, displacement (spec V2-1 to V2-5)
const W1 = { holes: [{ type: 'casing', top: 0, bottom: 8300, id: 9.0012 }, { type: 'liner', top: 8300, bottom: 14500, id: 6.456 }, { type: 'open', top: 14500, bottom: 17800, id: 6.125 }],
  string: [{ kind: 'dp', od: 5, id: 4.276, len: 8000 }, { kind: 'dp', od: 3.5, id: 2.764, len: 8800 }, { kind: 'dc', od: 4.75, id: 2.25, len: 1000 }],
  pits: [{ L: 31, W: 6, level: 64 }, { L: 31, W: 6, level: 64 }, { L: 31, W: 6, level: 46 }], pump: { mode: 'calc', liner: 6.5, stroke: 12, eff: 95 }, spm: 50 };
let v = D.wellVolumes(W1), x = v.r;
eq('v1 ok', v.ok, true);
near('v1 hole out', x.holeVolumeStringOut, 1024.6, 0.5); near('v1 cap', x.stringCapacity, 212.3, 0.5); near('v1 ann', x.annularVolume, 703.7, 0.5); near('v1 in', x.holeVolumeStringIn, 916.0, 0.5);
near('v1 disp', x.displacement, 108.6, 0.1); near('v1 residual', x.residual, 0, 1e-9); near('v1 pits', x.surfaceVolume, 480.4, 0.1); near('v1 tcv', x.totalCirculating, 1396.3, 0.5);
near('v1 vstk100', x.vstk / 0.95, 0.12313, 0.00001); near('v1 bpm', x.flow_bblmin, 5.849, 0.001); near('v1 gpm', x.gpm, 245.6, 0.1);
near('v1 circ min', x.totalCirc.minutes, 238.7, 0.2); near('v1 circ stk', x.totalCirc.strokes, 11937, 12); near('v1 cycle min', x.holeCycle.minutes, 156.6, 0.2); near('v1 cycle stk', x.holeCycle.strokes, 7831, 8);
near('v1 bu min', x.bottomsUp.minutes, 120.3, 0.2); near('v1 bu stk', x.bottomsUp.strokes, 6015, 61); near('v1 s2b min', x.surfaceToBit.minutes, 36.3, 0.2); near('v1 s2b stk', x.surfaceToBit.strokes, 1815, 2);
[107.5, 87.5, 204.6, 238.3, 402.6].forEach((vv, n) => near('v1 av' + n, x.segments[n].velocity, vv, 0.1));
eq('v1 gauge warning', v.warnings.some((s) => /gauge size/.test(s)), true); eq('v1 tj off label', v.warnings.some((s) => /Tool-joint correction: OFF/.test(s)), true);
// V2-2 trips and running pipe
const dp5 = D.stringProps({ kind: 'dp', od: 5, id: 4.276 }, false), cs = D.stringProps({ kind: 'casing', od: 9.625, id: 8.681 }, false);
near('v2 pull dry', D.displacementOp({ disp: dp5.disp, cap: dp5.cap, len: 1000, kind: 'pullDry' }).r.volume_bbl, 6.5, 0.05); near('v2 pull wet', D.displacementOp({ disp: dp5.disp, cap: dp5.cap, len: 1000, kind: 'pullWet' }).r.volume_bbl, 24.3, 0.05);
near('v2 run open', D.displacementOp({ disp: cs.disp, cap: cs.cap, len: 1000, kind: 'runOpen' }).r.volume_bbl, 16.8, 0.05); near('v2 run closed', D.displacementOp({ disp: cs.disp, cap: cs.cap, len: 1000, kind: 'runClosed' }).r.volume_bbl, 90.0, 0.05);
eq('v2 needs choice', D.displacementOp({ disp: 0.01, cap: 0.01, len: 100 }).ok, false);
// V2-3 strokes
eq('v3 strokes up', Math.ceil(100 / 0.1194 - 1e-9), 838);
// V2-4 spotting
{ const q = D.spotPill({ from: 16800, to: 17800, excess: 0, stringCap: x.stringCapacity, vstk: x.vstk, segments: x.segments }).r;
  near('v4 pill', q.pillVolume, 14.5, 0.05); near('v4 behind: the string, so the tail of the pill leaves the bit', q.behindVolume, 212.3, 0.05); near('v4 total strokes', q.totalStrokes, 1940, 1); near('v4 pill stk', q.pillStrokes, 125, 1);
  const q10 = D.spotPill({ from: 16800, to: 17800, excess: 10, stringCap: x.stringCapacity, vstk: x.vstk, segments: x.segments }).r;
  near('v4 pill 10', q10.pillVolume, 16.0, 0.05); near('v4 behind 10', q10.behindVolume, 212.3, 0.05); }
{ const well = (holes, len) => D.wellVolumes({ holes, string: [{ kind: 'dp', od: 5, id: 4.276, len }], pump: { mode: 'direct', output: 0.1194 }, spm: 80 }), C = 1029.4;
  /* pill: the same volumes as the soak pill tool, and a check by moving the fluid */
  const v = well([{ type: 'casing', top: 0, bottom: 12000, id: 8.681 }], 12000).r, P = (o) => D.spotPill(Object.assign({ from: 11000, to: 12000, excess: 0, stringCap: v.stringCapacity, vstk: v.vstk, segments: v.segments }, o)), a = P({}).r;
  const s = D.soakPill({ segments: v.segments, components: v.components, bitDepth: 12000, TD: 12000, TVD: 12000, stringCap: v.stringCapacity, vstk: v.vstk, top: 11000, wash: 0, reserve: 0, MW: 12, PW: 12 }).r;
  near('pill total = soak pill tool', a.totalVolume, s.pill_bbl + s.behind_bbl, 1e-9); near('pill total = string + pill', a.totalVolume, v.stringCapacity + a.pillVolume, 1e-9);
  const h = P({ from: 9000, to: 10000 }).r, tail = h.totalVolume - h.pillVolume - v.stringCapacity, cap = v.segments[0].annCap; near('pill higher up: tail at the bottom of the interval', 12000 - tail / cap, 10000, 1e-6); near('pill higher up: front at the top', 12000 - (h.totalVolume - v.stringCapacity) / cap, 9000, 1e-6);
  eq('pill below the bit is refused', P({ from: 12500, to: 13000 }).ok, false); eq('pill partly below the bit is refused', P({ to: 12500 }).ok, false);
  /* overlap: counted once, inner hole */
  const cs = { type: 'casing', top: 0, bottom: 9000, id: 8.681 }, l1 = well([cs, { type: 'liner', top: 8500, bottom: 12000, id: 6.184 }], 8000), l2 = well([Object.assign({}, cs, { bottom: 8500 }), { type: 'liner', top: 8500, bottom: 12000, id: 6.184 }], 8000);
  near('liner overlap counted once', l1.r.holeVolumeStringOut, l2.r.holeVolumeStringOut, 1e-9); near('liner overlap: by hand', l1.r.holeVolumeStringOut, (8.681 ** 2 * 8500 + 6.184 ** 2 * 3500) / C, 1e-9); eq('overlap is told', l1.warnings.some((t) => /overlap by 500 ft. The overlap is counted once/.test(t)), true);
  const two = well([{ type: 'casing', top: 0, bottom: 5000, id: 12.415 }, { type: 'casing', top: 0, bottom: 9000, id: 8.681 }], 9000).r; near('two casings from surface: the inner one', two.holeVolumeStringOut, 8.681 ** 2 * 9000 / C, 1e-9); near('two casings: annulus', two.annularVolume, (8.681 ** 2 - 25) * 9000 / C, 1e-9);
  const op = well([{ type: 'open', top: 0, bottom: 12000, id: 8.5 }, cs], 12000).r; near('casing before open hole', op.holeVolumeStringOut, (8.681 ** 2 * 9000 + 8.5 ** 2 * 3000) / C, 1e-9); eq('deepest interval gives TD', well([cs, { type: 'liner', top: 100, bottom: 200, id: 6 }], 5000).r.TD, 9000);
  eq('8681 in. is refused', well([Object.assign({}, cs, { id: 8681 })], 5000).ok, false);
  /* swab with the bit off bottom */
  const off = well([cs, { type: 'open', top: 9000, bottom: 12000, id: 8.5 }], 3000).r, T = (o) => D.swabSurge(Object.assign({ MW: 12, TVD: 12000, MD: 12000, R600: 53, R300: 34, R100: 21, R3: 8, segments: off.segments, standLen_ft: 90, secPerStand: 45, pipeEnd: 'closed' }, o)), q = T({});
  near('swab at the bit', q.r.offBottom.swabEMW_ppg, 12 - q.r.swabSurge_psi / (0.052 * 3000), 1e-9); eq('swab at the bit is told', q.warnings.some((t) => /^The bit is off bottom, at 3000 ft/.test(t)), true);
  const sh = T({ shoeMD: 9000, shoeTVD: 9000, porePressure_ppg: 11.95 }).r; near('bit inside casing: the shoe decides', sh.offBottom.swabEMW_ppg, 12 - sh.swabSurge_psi / (0.052 * 9000), 1e-9); near('margin uses the worst depth', sh.swabMargin_ppg, sh.offBottom.swabEMW_ppg - 11.95, 1e-9);
  const lim = { porePressure_ppg: 11.6 }, t0 = T(lim).r.minSafeSecPerStand; eq('safe time is safe at the bit', T(Object.assign({ secPerStand: t0 }, lim)).r.offBottom.swabEMW_ppg > 11.6, true); eq('one second less is not', T(Object.assign({ secPerStand: t0 - 1 }, lim)).r.offBottom.swabEMW_ppg > 11.6, false);
  const on = well([cs], 9000).r; eq('on bottom: nothing new', D.swabSurge({ MW: 12, TVD: 9000, MD: 9000, R600: 53, R300: 34, segments: on.segments, standLen_ft: 90, secPerStand: 45, pipeEnd: 'closed' }).r.offBottom, null);
  /* salt tables: ions follow the molar masses, and the lowest printed weight is accepted */
  const F = { NaCl: 35.453 / 58.443, CaCl2: 70.906 / 110.984, KCl: 35.453 / 74.551, NH4Cl: 35.453 / 53.492, K2SO4: 96.06 / 174.26, NaBr: 79.904 / 102.894, KBr: 79.904 / 119.002, CaBr2: 159.808 / 199.886, NaCOOH: 45.017 / 68.007, KCOOH: 45.017 / 84.115 };
  for (const m of D.TABLES.meta.filter((k) => k.available)) { const R = D.TABLES[m.key]; eq('ions of ' + m.key, R.every((x) => Math.abs(x[3] / (x[3] + x[4]) - F[m.key]) < 0.001 && Math.abs((x[3] + x[4]) / (x[0] * x[1] * 1e4) - 1) < 0.006), true); eq('ends of ' + m.key, [R[0][2], R[R.length - 1][2]].every((d) => D.brineSalt({ salt: m.key, density_ppg: d, volume_bbl: 100 }).ok), true); }
  eq('8.30 is still outside NaCl', D.brineSalt({ salt: 'NaCl', density_ppg: 8.3, volume_bbl: 100 }).ok, false);
  for (const k of ['tubing', 'casing', 'drillPipe', 'collar', 'hwdp']) eq('ID below OD: ' + k, D.PIPE[k].every((r) => r[2] < r[0]), true); }
// V2-5 tool-joint correction closes
{ const W5 = JSON.parse(JSON.stringify(W1)); W5.tjOn = true; W5.string[0].tj = { od: 6.625, id: 3.25, len: 1.5, joint: 30 };
  const t5 = D.wellVolumes(W5).r;
  near('v5 disp', t5.displacement, 118.9, 0.1); near('v5 cap', t5.stringCapacity, 209.3, 0.1); near('v5 ann', t5.annularVolume, 696.3, 0.1); near('v5 in', t5.holeVolumeStringIn, 905.6, 0.1); near('v5 residual', t5.residual, 0, 1e-9); }
// validation
eq('v string too long', D.wellVolumes(Object.assign({}, W1, { string: [{ kind: 'dp', od: 5, id: 4.276, len: 20000 }] })).ok, false);
eq('v pipe too big', D.wellVolumes(Object.assign({}, W1, { string: [{ kind: 'dp', od: 9.5, id: 4, len: 100 }] })).ok, false);
eq('v id>od', D.wellVolumes(Object.assign({}, W1, { string: [{ kind: 'dp', od: 5, id: 5.5, len: 100 }] })).ok, false);
eq('v bad eff', D.wellVolumes(Object.assign({}, W1, { pump: { mode: 'calc', liner: 6.5, stroke: 12, eff: 0 } })).ok, false);
{ const wo = JSON.parse(JSON.stringify(W1)); wo.holes[2].washout = 20; const a = D.wellVolumes(wo); near('v washout', a.r.holeVolumeStringOut - x.holeVolumeStringOut, 0.2 * (6.125 * 6.125 / 1029.4) * 3300, 1e-6); eq('v washout no gauge warn', a.warnings.some((s) => /gauge/.test(s)), false); }
{ const off = JSON.parse(JSON.stringify(W1)); off.string[2].len = 500; const o = D.wellVolumes(off).r; near('v off-bottom residual', o.residual, 0, 1e-9); eq('v off bottom flag', o.onBottom, false); }
near('v pump table mi', D.PIPE.miCounts.casing, 29, 0);
near('v pump table total', D.PIPE.casing.length, 56, 0);
eq('v api drillPipe counts', D.PIPE.miCounts.drillPipe === 16 && D.PIPE.drillPipe.length === 25, true);
eq('v api collar counts', D.PIPE.miCounts.collar === 12 && D.PIPE.collar.length === 19, true);
eq('v api openHole counts', D.PIPE.miCounts.openHole === 35 && D.PIPE.openHole.length === 43, true);
eq('v bhaOds count', D.PIPE.bhaOds.length, 13);
eq('v api 7in 29#', D.PIPE.casing.some((r) => r[0] === 7 && r[1] === 29 && r[2] === 6.184), true);
eq('v api 13.375in 72#', D.PIPE.casing.some((r) => r[0] === 13.375 && r[1] === 72 && r[2] === 12.347), true);
// Table 7a triplex cross-check (9.5 in. stroke misprint flag)
{ const t12 = D.pumpTable7aCheck(6.5, 12, 95);
  eq('t7a 12in ok', t12.ok, true); near('t7a 12in v100', t12.r.v100, 0.12313, 0.00001); near('t7a 12in vstk', t12.r.vstk, 0.11697, 0.00001); eq('t7a 12in no flag', t12.r.isStroke95Flag, false); eq('t7a 12in no warn', t12.warnings.length, 0);
  const t95 = D.pumpTable7aCheck(6.5, 9.5, 95);
  eq('t7a 9.5in ok', t95.ok, true); eq('t7a 9.5in flag', t95.r.isStroke95Flag, true); near('t7a 9.5in v100', t95.r.v100, 0.09748, 0.00001); near('t7a 9.25in eq', t95.r.v100_925, 0.09491, 0.00001); near('t7a pct diff', t95.r.pctDiff925, -2.6316, 0.001); eq('t7a 9.5in warn', t95.warnings.some((s) => /9\.25 in\./.test(s)), true);
  const w95 = D.wellVolumes(Object.assign({}, W1, { pump: { mode: 'calc', liner: 6.5, stroke: 9.5, eff: 95 } }));
  eq('v well 9.5in ok', w95.ok, true); eq('v well 9.5in warn', w95.warnings.some((s) => /Check the stroke/.test(s)), true); }
// BHA tool components (mwd, motor, bha) through wellVolumes & hydraulicsPowerLaw
{ const wBha = D.wellVolumes({
    holes: [{ type: 'casing', top: 0, bottom: 5000, id: 8.835 }, { type: 'open', top: 5000, bottom: 6000, id: 8.5 }],
    string: [{ kind: 'dp', od: 5, id: 4.276, len: 5700 }, { kind: 'mwd', od: 6.75, id: 2.813, len: 100, name: 'MWD + LWD (6 3/4 in.)' }, { kind: 'motor', od: 6.75, id: 3.0, len: 100, name: '6.75 PDM' }, { kind: 'bha', od: 6.75, id: 2.813, len: 100, name: 'Jar + Stab' }],
    pump: { mode: 'direct', output: 0.1194 }, spm: 60
  });
  eq('v bha ok', wBha.ok, true); near('v bha residual', wBha.r.residual, 0, 1e-9); eq('v bha comps', wBha.r.components.length, 4);
  const hBha = D.hydraulicsPowerLaw({ MW: 12, TVD: 6000, MD: 6000, Q_gpm: 350, R600: 50, R300: 32, R100: 20, R3: 7, segments: wBha.r.segments, components: wBha.r.components });
  eq('v3 bha hyd ok', hBha.ok, true); eq('v3 bha hyd comps', hBha.r.pipeComponents.length, 4); }
// Units
near('u bbl-m3', D.convert('volume', 1, 'bbl', 'm3'), 0.158987294928, 1e-12);
near('u ppg-SG', D.convert('density', 14, 'ppg', 'kg/L'), 14 / 8.345, 1e-9);
near('u MT-lb', D.convert('mass', 1, 'MT', 'lb'), 2204.62262, 0.001);
near('u temp', D.convert('temp', 100, '°C', '°F'), 212, 1e-9); near('u temp2', D.convert('temp', 68, '°F', '°C'), 20, 1e-9);
near('u conc', D.convert('conc', 10, 'kg/m3', 'lb/bbl'), 3.50514, 0.001);

// bentonite guards and density-consistent conversion
const base = { MW: 16.0, Cl: 50000, oil: 5, water: 63, rhoOil: 7.0, rhoHGS: 35.0, rhoLGS: 21.7 };
r = D.solidsWBM(Object.assign({}, base, { MBT: 25, cecDS: 65, cecBent: 65 })); eq('F=1 no bentonite', r.r.bentonite_lbPerBbl, undefined); eq('F=1 warns', r.warnings.some((x) => /must be at least 0 and below/.test(x)), true);
r = D.solidsWBM(Object.assign({}, base, { MBT: 25, cecDS: 70, cecBent: 65 })); eq('F>1 no bentonite', r.r.bentonite_lbPerBbl, undefined);
r = D.solidsWBM(Object.assign({}, base, { MBT: 25, cecDS: 19.5, cecBent: 0 })); eq('cecBent 0 no bentonite', r.r.bentonite_lbPerBbl, undefined);
r = D.solidsWBM(Object.assign({}, base, { MBT: 5, cecDS: 19.5, cecBent: 65 })); eq('negative bentonite skipped', r.r.bentonite_lbPerBbl, undefined); eq('negative warns', r.warnings.some((x) => /negative/.test(x)), true);
const lgsLb = D.solidsWBM(Object.assign({}, base, { MBT: 25, cecDS: 19.5, cecBent: 65 })).r.LGS_lbPerBbl;
r = D.solidsWBM(Object.assign({}, base, { MBT: (19.5 / 65) * lgsLb, cecDS: 19.5, cecBent: 65 })); near('zero bentonite', r.r.bentonite_lbPerBbl, 0, 1e-6); eq('ratio null', r.r.dsBentRatio, null); eq('zero warns', r.warnings.some((x) => /not defined/.test(x)), true);
const a1 = D.solidsWBM(Object.assign({}, base, { MBT: 25, cecDS: 19.5, cecBent: 65 })).r, a2 = D.solidsWBM(Object.assign({}, base, { rhoLGS: 23.4, MBT: 25, cecDS: 19.5, cecBent: 65 })).r;
near('Vbent follows LGS density', a2.bentonite_pct * 23.4 * 0.42, a2.bentonite_lbPerBbl, 1e-9); near('Vbent base', a1.bentonite_pct * 21.7 * 0.42, a1.bentonite_lbPerBbl, 1e-9);
// Version 3: exact spec test cases V3-1 to V3-5 (docs/V3_TEST_CASES.md, M-I Ch. 5 / API RP 13D 3rd Ed.)
// V3-1 Hydrostatic pressure
r = D.hydrostaticPressure({ MW: 16.3, TVD: 17800, MD: 17800 });
eq('v3-1a ok', r.ok, true); near('v3-1a 17800@16.3', r.r.hydrostatic_psi, 15087, 0.5);
r = D.hydrostaticPressure({ MW: 12.8, TVD: 12031, MD: 12031 });
eq('v3-1b ok', r.ok, true); near('v3-1b 12031@12.8', r.r.hydrostatic_psi, 8008, 0.5);
eq('v3-1 tvd>md blocked', D.hydrostaticPressure({ MW: 12.8, TVD: 12500, MD: 12031 }).ok, false);
eq('v3-1 tvd missing', D.hydrostaticPressure({ MW: 12.8, TVD: 0 }).ok, false);

// V3-2 Manual hydraulics problem (Col A = manual rounding, Col B = full precision)
const v32Segs = [
  { from: 0, to: 10786, holeId: 8.835, od: 4.5, pipe: '4.5 in. DP in csg' },
  { from: 10786, to: 11641, holeId: 8.625, od: 4.5, pipe: '4.5 in. DP in OH' },
  { from: 11641, to: 12031, holeId: 8.625, od: 7.0, pipe: '7 in. DC in OH' }
];
const v32Comps = [
  { name: '4.5 in. DP', id: 3.826, od: 4.5, len: 11641, kind: 'dp' },
  { name: '7 in. DC', id: 2.25, od: 7.0, len: 390, kind: 'dc' }
];
// Col A (Theta100 = 21 rounded)
const prn = (a) => a.reduce((t, x) => t + x.dPprinted_psi, 0); /* loss with the formula as printed in the manual */
r = D.hydraulicsPowerLaw({ MW: 12.8, TVD: 12031, MD: 12031, Q_gpm: 335, R600: 53, R300: 34, R100: 21, R3: 8, surfaceCase: 3, segments: v32Segs, components: v32Comps, nozzles: '3x11', bitDia: 8.625, Cd: 0.95, spp: 3000, targetDp: 1950 });
eq('v3-2a ok', r.ok, true);
near('v3-2a surf', r.r.surfaceLoss_psi, 41.54, 41.54 * 0.005);
near('v3-2a dp', r.r.pipeComponents[0].dP_psi, 792.66, 792.66 * 0.005);
near('v3-2a dc', r.r.pipeComponents[1].dP_psi, 277.84, 277.84 * 0.005);
near('v3-2a ds tot', r.r.totalPipe_psi, 1070.50, 1070.50 * 0.005);
near('v3-2a a1', r.r.annSegments[0].dP_psi, 178.44, 178.44 * 0.005);
near('v3-2a a2', r.r.annSegments[1].dP_psi, 15.34, 15.34 * 0.005);
near('v3-2a a3', r.r.annSegments[2].dPprinted_psi, 16.67, 16.67 * 0.005);
eq('v3-2a a3 turb', r.r.annSegments[2].regime, 'turbulent');
near('v3-2a a tot', prn(r.r.annSegments), 210.45, 210.45 * 0.005);
// Critical velocity & flow rate (exact inversion of Re = 2,100)
near('v3-2a dp Vc', r.r.pipeComponents[0].vc_fpm, 197.6, 0.2);
near('v3-2a dp Qc', r.r.pipeComponents[0].qc_gpm, 118.2, 0.2);
near('v3-2a a1 Qc', r.r.annSegments[0].qc_gpm, 538.3, 0.5);
near('v3-2a a3 Qc', r.r.annSegments[2].qc_gpm, 276.5, 0.5);
{ const qCrit = r.r.annSegments[2].qc_gpm;
  const rAtCrit = D.hydraulicsPowerLaw({ MW: 12.8, TVD: 12031, MD: 12031, Q_gpm: qCrit, R600: 53, R300: 34, R100: 21, R3: 8, segments: v32Segs, components: v32Comps });
  near('v3 crit Re=2100', rAtCrit.r.annSegments[2].Re, 2100, 1e-6); }
// Col B (Theta100 = 34 - 2/3*19 = 21.3333...)
r = D.hydraulicsPowerLaw({ MW: 12.8, TVD: 12031, MD: 12031, Q_gpm: 335, R600: 53, R300: 34, R100: 34 - (2/3) * 19, R3: 8, surfaceCase: 3, segments: v32Segs, components: v32Comps, nozzles: '3x11', bitDia: 8.625, Cd: 0.95, spp: 3000, targetDp: 1950 });
eq('v3-2b ok', r.ok, true);
near('v3-2b np', r.r.rheology.np, 0.640, 0.002); near('v3-2b Kp', r.r.rheology.Kp_poise, 3.209, 0.01);
near('v3-2b na', r.r.rheology.na, 0.280, 0.002); near('v3-2b Ka', r.r.rheology.Ka_poise, 25.9, 0.2);
near('v3-2b surf', r.r.surfaceLoss_psi, 41.54, 41.54 * 0.005);
near('v3-2b ds tot', r.r.totalPipe_psi, 1070.67, 1070.67 * 0.005);
near('v3-2b a1', r.r.annSegments[0].dP_psi, 180.83, 180.83 * 0.02);
near('v3-2b a2', r.r.annSegments[1].dP_psi, 15.56, 15.56 * 0.02);
near('v3-2b a3', r.r.annSegments[2].dPprinted_psi, 16.98, 16.98 * 0.02);
near('v3-2b a tot', prn(r.r.annSegments), 213.36, 213.36 * 0.02);

// V3-3 Bit hydraulics (3x11, 335 gpm, 12.8 ppg, 8 5/8 in. bit, Cd 0.95)
near('v3-3 TFA', r.r.bit.TFA_in2, 0.2784, 0.0005);
near('v3-3 dPbit', r.r.bit.dPbit_psi, 1707, 2);
near('v3-3 Vn', r.r.bit.jetVelocity_fps, 386.0, 0.5);
near('v3-3 HHP', r.r.bit.HHP_bit, 333.5, 0.5);
near('v3-3 HSI', r.r.bit.HSI, 5.71, 0.03);
near('v3-3 Fj', r.r.bit.impactForce_lbf, 857.4, 1.5);
near('v3-3 sys tot', r.r.totalEstLoss_psi - r.r.totalAnn_psi + prn(r.r.annSegments), 3032.3, 5);
near('v3-3 pct bit', r.r.pctHHP_ofEst, 56.3, 0.3);
eq('v3-3 advisory HSI>5', r.warnings.some((x) => /above 5\.0/.test(x)), true);
eq('v3-3 advisory <65%', r.warnings.some((x) => /below 65%/.test(x)), true);

// V3-4 Required TFA & nozzle options
near('v3-4 TFAreq', r.r.bit.TFA_req_in2, 0.2605, 0.0005);
const b111110 = D.bitHydraulics({ nozzles: '11, 11, 10', Q_gpm: 335, MW: 12.8, Cd: 0.95, spp: 3000 });
near('v3-4 11-11-10 TFA', b111110.r.TFA_in2, 0.2623, 0.0005); near('v3-4 11-11-10 dP', b111110.r.dPbit_psi, 1923, 3);
const b121010 = D.bitHydraulics({ nozzles: '12, 10, 10', Q_gpm: 335, MW: 12.8, Cd: 0.95, spp: 3000 });
near('v3-4 12-10-10 TFA', b121010.r.TFA_in2, 0.2638, 0.0005); near('v3-4 12-10-10 dP', b121010.r.dPbit_psi, 1900, 3);
eq('v3-4 Cd>1 blocked', D.bitHydraulics({ nozzles: '3x11', Q_gpm: 335, MW: 12.8, Cd: 1.2 }).ok, false);
eq('v3-4 parse bad', D.parseNozzles('12, -4'), null);

// V3-5 ECD and cost of using MD instead of TVD
near('v3-5 ECD 12031', r.r.ECD_printed_ppg, 13.141, 0.005);
const rDev = D.hydraulicsPowerLaw({ MW: 12.8, TVD: 10500, MD: 12031, Q_gpm: 335, R600: 53, R300: 34, R100: 34 - (2/3) * 19, R3: 8, segments: v32Segs, components: v32Comps });
near('v3-5 ECD dev 10500', rDev.r.ECD_printed_ppg, 13.19, 0.01);
near('v3-5 MD understate', rDev.r.ECD_ppg - r.r.ECD_ppg, 0.05, 0.005);
eq('v3-2 r600<=r300', D.powerLawParams({ R600: 30, R300: 35 }).ok, false);
eq('v3-2 partial r100', D.powerLawParams({ R600: 53, R300: 34, R100: 21 }).ok, false);
eq('v3-2 fallback', D.powerLawParams({ R600: 53, R300: 34 }).r.annSource, 'R600/R300 fallback');

// Version 4.0: Bit nozzle optimizer & Swab/Surge (M-I Ch. 5, pp. 5.27-5.31)
{ const opt = D.optimizeNozzles({ Q_gpm: 335, MW: 12.8, targetDp_psi: 1950, numNozzles: 3, Cd: 0.95, bitDia: 8.625, spp: 3000 });
  eq('v4 noz ok', opt.ok, true); near('v4 noz TFAreq', opt.r.TFA_req_in2, 0.2605, 0.0005);
  eq('v4 noz #1', opt.r.options[0].text, '11, 11, 10'); near('v4 noz #1 TFA', opt.r.options[0].TFA_in2, 0.2623, 0.0005); near('v4 noz #1 dP', opt.r.options[0].dPbit_psi, 1923, 3);
  eq('v4 noz #2', opt.r.options[1].text, '12, 10, 10'); near('v4 noz #2 TFA', opt.r.options[1].TFA_in2, 0.2638, 0.0005);
  const opt4 = D.optimizeNozzles({ Q_gpm: 335, MW: 12.8, targetDp_psi: 1950, numNozzles: 4, Cd: 0.95 });
  eq('v4 noz 4-jet', opt4.ok && opt4.r.options[0].nozzles.length === 4, true);
  eq('v4 noz small LCM warn', opt4.warnings.some((s) => /10\/32/.test(s)), true);
  eq('v4 noz bad count', D.optimizeNozzles({ Q_gpm: 335, MW: 12.8, targetDp_psi: 1950, numNozzles: 1 }).ok, false); }
{ const v32Well = D.wellVolumes({
    holes: [{ type: 'casing', top: 0, bottom: 10786, id: 8.835 }, { type: 'open', top: 10786, bottom: 12031, id: 8.625 }],
    string: [{ kind: 'dp', od: 4.5, id: 3.826, len: 11641 }, { kind: 'dc', od: 7.0, id: 2.25, len: 390 }],
    pump: { mode: 'direct', output: 0.1194 }
  });
  const baseSS = { MW: 12.8, TVD: 12031, MD: 12031, R600: 53, R300: 34, R100: 21, R3: 8, segments: v32Well.r.segments, standLen_ft: 90, secPerStand: 45 };
  eq('v4 ss requires pipeEnd', D.swabSurge(baseSS).ok, false);
  const ssOpen = D.swabSurge(Object.assign({}, baseSS, { pipeEnd: 'open' }));
  eq('v4 ss open ok', ssOpen.ok, true); near('v4 ss vMax', ssOpen.r.vMax_fpm, 180, 1e-6);
  near('v4 ss open dP', prn(ssOpen.r.annSegments), 124.83, 0.5); near('v4 ss open dEMW', prn(ssOpen.r.annSegments) / (0.052 * 12031), 0.200, 0.002);
  near('v4 ss open swab', 12.8 - prn(ssOpen.r.annSegments) / (0.052 * 12031), 12.600, 0.002); near('v4 ss open surge', 12.8 + prn(ssOpen.r.annSegments) / (0.052 * 12031), 13.000, 0.002);
  const ssClosed = D.swabSurge(Object.assign({}, baseSS, { pipeEnd: 'closed', porePressure_ppg: 12.55, fracGrad_ppg: 13.10 }));
  eq('v4 ss closed ok', ssClosed.ok, true); near('v4 ss closed dP', prn(ssClosed.r.annSegments), 173.70, 0.5);
  near('v4 ss closed swab', 12.8 - prn(ssClosed.r.annSegments) / (0.052 * 12031), 12.522, 0.002); near('v4 ss closed surge', 12.8 + prn(ssClosed.r.annSegments) / (0.052 * 12031), 13.078, 0.002);
  eq('v4 ss closed > open', ssClosed.r.swabSurge_psi > ssOpen.r.swabSurge_psi, true);
  eq('v4 ss swab warn', ssClosed.warnings.some((s) => /risk of swabbing/.test(s)), true);
  eq('v4 ss safe sec > 45', ssClosed.r.minSafeSecPerStand > 45, true);
  const ssSafe = D.swabSurge(Object.assign({}, baseSS, { pipeEnd: 'closed', secPerStand: ssClosed.r.minSafeSecPerStand, porePressure_ppg: 12.55, fracGrad_ppg: 13.10 }));
  eq('v4 ss at safe sec ok', ssSafe.r.swabEMW_ppg > 12.55 && ssSafe.r.surgeEMW_ppg < 13.10, true);
  eq('v4 ss tvd>md blocked', D.swabSurge(Object.assign({}, baseSS, { pipeEnd: 'open', TVD: 13000 })).ok, false);
  // Version 5.0: Casing shoe TVD check (hydraulics + swab/surge)
  const hShoe = D.hydraulicsPowerLaw({ MW: 12.8, TVD: 12031, MD: 12031, Q_gpm: 335, R600: 53, R300: 34, R100: 21, R3: 8, segments: v32Well.r.segments, components: v32Well.r.components, shoeMD: 10786, shoeTVD: 10786, shoeFG: 13.05 });
  eq('v5 shoe hyd ok', hShoe.ok && hShoe.r.shoe != null, true);
  near('v5 shoe ann loss', hShoe.r.shoe.annLoss_psi, hShoe.r.annSegments[0].dP_psi, 1e-6);
  near('v5 shoe ECD', hShoe.r.shoe.ECD_ppg, 12.8 + hShoe.r.annSegments[0].dP_psi / (0.052 * 10786), 1e-6);
  eq('v5 shoe FG warn', hShoe.warnings.some((s) => /shoe fracture gradient/.test(s)), true);
  const ssShoe = D.swabSurge(Object.assign({}, baseSS, { pipeEnd: 'closed', shoeMD: 10786, shoeTVD: 10786, shoeFG: 13.00 }));
  eq('v5 shoe ss ok', ssShoe.ok && ssShoe.r.shoe != null && ssShoe.r.shoe.surgeEMW_ppg > 12.8, true); }
// Version 5.0: Pipe Slugging, OBM OWR/WPS Adjustment, Pilot Test Converter
{ const sl = D.pipeSlug({ MW: 12, Ws: 14, Ldry: 200, pipeId: 3.826, sg: 4.2, pack: { size: 1.5, unit: 'MT' } });
  eq('v5 slug ok', sl.ok, true); near('v5 slug len', sl.r.slugLen_ft, 1200, 0.1); near('v5 slug vol', sl.r.slugVol_bbl, 17.064, 0.01); near('v5 slug utube', sl.r.utubeGain_bbl, 2.844, 0.01);
  const slRev = D.pipeSlug({ mode: 'dryPipe', MW: 12, Ws: 14, slugVol_bbl: sl.r.slugVol_bbl, pipeId: 3.826 });
  near('v5 slug rev Ldry', slRev.r.dryPipe_ft, 200, 0.05);
  eq('v5 slug light blocked', D.pipeSlug({ MW: 12, Ws: 11.5, Ldry: 200, pipeId: 3.826 }).ok, false); }
{ const owrUp = D.adjustOWR({ V1: 500, oilPct: 56, waterPct: 24, targetOWR: 80, MW: 14, rhoOil: 7.0 });
  eq('v5 owr raise ok', owrUp.ok, true); near('v5 owr oil add', owrUp.r.oilAdd_bbl, 200, 0.1); near('v5 owr final V', owrUp.r.finalVol_bbl, 700, 0.1); near('v5 owr est MW', owrUp.r.estFinalMW_ppg, 12.0, 0.01);
  const owrDn = D.adjustOWR({ V1: 500, oilPct: 64, waterPct: 16, targetOWR: 75, cacl2WtPct: 25, MW: 14, pack: { size: 1, unit: 'MT' } });
  eq('v5 owr lower ok', owrDn.ok, true); near('v5 owr water add', owrDn.r.waterAdd_bbl, 26.667, 0.05); eq('v5 owr cacl2 > 0', owrDn.r.cacl2_lb > 0 && owrDn.r.brineAdd_bbl > owrDn.r.waterAdd_bbl, true); }
{ const pd = D.pilotTest({ mode: 'dry', labAmt: 2.5, labVol_mL: 350, sysVol_bbl: 500, pack: { size: 25, unit: 'kg' } });
  eq('v5 pilot dry ok', pd.ok, true); near('v5 pilot lb/bbl', pd.r.lbPerBbl, 2.5, 1e-9); near('v5 pilot kg/m3', pd.r.kgPerM3, 7.1325, 0.005); eq('v5 pilot sacks', pd.r.pack.count, 23);
  const pl = D.pilotTest({ mode: 'liquid', labAmt: 5, labVol_mL: 350, sysVol_bbl: 500, drum_gal: 55 });
  eq('v5 pilot liq ok', pl.ok, true); near('v5 pilot gal/bbl', pl.r.galPerBbl, 0.6, 1e-6); near('v5 pilot tot gal', pl.r.total_gal, 300, 0.1); eq('v5 pilot drums', pl.r.drums.count, 6); }

// pure JS SHA-256 against Node crypto
const nodeCrypto = require('crypto');
for (const str of ['', 'abc', 'The quick brown fox', 'é ü 漢字 🧪', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'x'.repeat(1000)]) {
  const want = nodeCrypto.createHash('sha256').update(str).digest('hex'); eq('sha js ' + str.length, D.sha256Js(new TextEncoder().encode(str)), want);
}
// Canonical JSON and checksum
eq('jcs', D.canonicalize({ b: 2, a: [1, { d: 1, c: 2 }], e: 'x' }), '{"a":[1,{"c":2,"d":1}],"b":2,"e":"x"}');
(async () => {
  eq('sha abc', await D.sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const job = await D.sealJob({ schema: 'dfjob/1', label: 'JOB-1', n: 1.5, arr: [1, 2] });
  eq('seal ok', (await D.verifyJob(job)).ok, true);
  job.n = 2; eq('seal tamper', (await D.verifyJob(job)).ok, false);
  const x = D.makeXlsx([{ name: 'T', rows: [['a', 'b'], ['x', 1.5]] }]); eq('xlsx zip sig', x[0] === 0x50 && x[1] === 0x4b, true);
  const outXlsx = require('path').join(require('os').tmpdir(), 'test.xlsx');
  require('fs').writeFileSync(outXlsx, Buffer.from(x));
  /* v0.6.1 bromides and formates: published points, not values from the app's own table */
{ const at = (salt, wt) => D.TABLES[salt].find((r) => r[0] === wt), bs = (salt, d, V, x) => D.brineSalt(Object.assign({ salt, density_ppg: d, volume_bbl: V || 100, pack: { size: 1, unit: 'MT' } }, x));
  near('CaBr2 stock 52 % = 14.2 ppg (supplier sheets)', at('CaBr2', 52)[2], 14.2, 0.05); near('KCOOH 63 % = 1.46 SG (published grade)', at('KCOOH', 63)[1] / 0.9982, 1.46, 0.01); near('NaCOOH 47 % = 1.33 SG (solubility limit)', at('NaCOOH', 47)[1], 1.33, 0.006);
  near('NaBr stock 12.5 ppg is 45 to 46 %', bs('NaBr', 12.5).r.weightPct, 45.7, 0.3);
  ['NaBr', 'KBr', 'CaBr2', 'NaCOOH', 'KCOOH'].forEach((k) => { const R = D.TABLES[k];
    eq(k + ' density rises', R.every((r, i) => !i || r[1] > R[i - 1][1]), true); eq(k + ' rows close by mass', R.every((r) => Math.abs(r[5] / 42 / 8.345 + r[6] - r[1]) < 2e-4), true); eq(k + ' ions add up', R.every((r) => Math.abs(r[3] + r[4] - r[0] * r[1] * 1e4) < 2), true);
    const top = R[R.length - 1], u = D.weightUpSalt({ salt: k, V1: 100, W1: 8.345, W2: top[1] * 8.345 }); eq(k + ' from fresh water ok', u.ok, true); near(k + ' mass balance', u.r.massBalanceResidual_pct, 0, 0.02);
    const wantLb = 100 * 42 * 8.345 * top[0] / (100 - top[0]); near(k + ' salt = water x w/(1-w)', u.r.totalSalt_lb / wantLb, 1, 3e-4);
    eq(k + ' refuses above range', bs(k, top[1] * 8.345 + 0.05).ok, false); eq(k + ' says not M-I', /not from the M-I/.test(D.saltSource(k)), true); });
  let q = bs('CaBr2', 14.2); eq('CaBr2 TYPICAL density warning', q.warnings.some((t) => /TYPICAL density/.test(t)), true); eq('CaBr2 TCT warning', q.warnings.some((t) => /about 0 °F to 20 °F/.test(t)), true); eq('CaBr2 bromide titration warning', q.warnings.some((t) => /silver nitrate/.test(t)), true); eq('bromide is not chloride', q.r.chloride_mgL, null); eq('label bromide', D.anionName('CaBr2'), 'Bromide');
  q = bs('CaBr2', 12.5); eq('CaBr2 TCT upper limit flagged', q.r.crystallizationLimit, true); q = bs('KCOOH', 11); eq('KCOOH no TCT', q.r.crystallization_F, null); eq('KCOOH says so', q.warnings.some((t) => /No crystallization point/.test(t)), true);
  q = bs('NaCOOH', 9.5); eq('NaCOOH checked range, no density flag', q.warnings.some((t) => /TYPICAL density/.test(t)), false); q = bs('NaCOOH', 11); eq('NaCOOH above 40 % flagged', q.warnings.some((t) => /TYPICAL density/.test(t)), true);
  q = bs('NaBr', 11, 500, { purity: 0.95 }); near('purity raises salt', q.r.totalSalt_lb * 0.95, 500 * q.r.saltPerBbl_lb, 1e-6); eq('M-I salts unchanged source', D.saltSource('NaCl'), D.TABLES.source); eq('no TYPICAL text on NaCl', bs('NaCl', 9.5).warnings.some((t) => /TYPICAL/.test(t)), false); }
/* PDF writer */
eq('pdf uses only plain fonts for superscripts', /[\xB2\xB3\xB9]/.test(Buffer.from(D.makePdf({ blocks: [{ text: 'hp/in² kg/m³' }] })).toString('latin1')), false);
{ const u = D.makePdf({ watermark: 'PRACTICE', footer: 'f', blocks: [{ h1: 'T' }].concat(Array.from({ length: 120 }, (x, n) => ({ row: ['Row ' + n + ' (a\\b)', '≤ 1 −2 m³ عربي'] }))) }); const s = Buffer.from(u).toString('latin1');
  const n = (s.match(/\/Type \/Page /g) || []).length; eq('pdf pages', n, 3); eq('pdf watermark on every page', (s.match(/\(PRACTICE\)/g) || []).length, n); eq('pdf escapes', s.includes('(Row 0 \\(a\\\\b\\))'), true); eq('pdf symbols', s.includes('(<= 1 -2 m) Tj /F1 6.50 Tf 3.60 Ts (3) Tj 0 Ts'), true);
  const x = Number(/startxref\n(\d+)/.exec(s)[1]); eq('pdf xref', s.slice(x, x + 4), 'xref'); s.slice(x).split('\n').slice(3).filter((l) => / n /.test(l)).forEach((l, k) => eq('pdf object ' + (k + 1), s.slice(Number(l.slice(0, 10))).startsWith((k + 1) + ' 0 obj'), true)); }
/* v0.6.3 contamination: M-I Chapter 4C worked examples and the printed factors that are not misprints */
{ const c = (o) => D.contamination(Object.assign({ V: 1000, waterPct: 80, pack: { size: 25, unit: 'kg' } }, o)), K = 0.00035051;
  let q = c({ type: 'carbonate', pH: 10.2, CO3: 33.5 * 60, HCO3: 0 }); near('4C.12 method A lime 0.27', q.r.dose1_lbPerBbl, 0.27, 0.015); eq('lime below 10.3', q.r.doses.map((d) => d.key).join(), 'lime');
  q = c({ type: 'carbonate', pH: 10.7, CO3: 33.5 * 60, HCO3: 3.3 * 61 }); near('4C.13 method B gyp 0.72', q.r.dose1_lbPerBbl, 0.72, 0.015); eq('gyp and lime in the middle', q.r.doses.map((d) => d.key).join(), 'gyp,lime'); near('4C.13 lime about 0', q.r.dose2_lbPerBbl, 0, 0.05);
  eq('gyp above 11.3', c({ type: 'carbonate', pH: 11.4, CO3: 3000 }).r.doses.map((d) => d.key).join(), 'gyp'); eq('limits belong to lime and gyp', [10.3, 11.3].every((p) => c({ type: 'carbonate', pH: p, CO3: 3000 }).r.doses.length === 2), true); eq('pH needed', c({ type: 'carbonate', CO3: 3000 }).ok, false);
  q = c({ type: 'carbonate', pH: 11.5, CO3: 400, CO3Leave: 0 }); near('gyp factor 0.00100', q.r.dose1_lbPerBbl, 0.320, 0.003); near('gyp metric 0.913', q.r.dose1_lbPerBbl * 2.853, 0.913, 0.01); near('lime factor 0.000432', c({ type: 'carbonate', pH: 9, CO3: 1000, CO3Leave: 0, waterPct: 100 }).r.dose1_lbPerBbl, 0.432, 0.002); near('lime for bicarbonate 0.000424, not 0.00424', c({ type: 'carbonate', pH: 9, CO3: 0, HCO3: 1000, waterPct: 100 }).r.dose1_lbPerBbl, 0.424, 0.003);
  q = c({ type: 'carbonate', pH: 9, CO3: 1000 }); eq('below 1,200 mg/l nothing to add', q.r.dose1_lbPerBbl === 0 && q.warnings.some((t) => /at or below the level/.test(t)), true);
  const cem = (r, o) => c(Object.assign({ type: 'cement', reagent: r, Pm: 1.2, Pf: 0.6, waterPct: 85 }, o)); q = cem('bicarb'); near('excess lime', q.r.excessLime_lbPerBbl, 0.1794, 1e-6); near('bicarbonate 1.135', q.r.dose1_lbPerBbl, 0.2036, 0.0005); near('total lb', q.r.doses[0].total_lb, 203.4, 0.5); eq('sacks', q.r.doses[0].pack.count, 4); eq('no soda ash for cement', q.warnings.some((t) => /Do not use soda ash/.test(t)), true);
  q = cem('sapp'); near('SAPP 1.498 (user decision)', q.r.dose1_lbPerBbl, 0.2687, 0.0002); near('SAPP manual figure shown', q.r.manualFactor_lbPerBbl, 0.2063, 0.0001); near('citric monohydrate 1.893', cem('citric').r.dose1_lbPerBbl, 0.3396, 0.0006); near('citric anhydrous 1.729', cem('citricA').r.dose1_lbPerBbl, 0.3101, 0.0003); eq('acid and sulfide warning', cem('citric').warnings.some((t) => /releases H2S/.test(t)), true);
  near('purity', cem('bicarb', { purity: { bicarb: 0.8 } }).r.dose1_lbPerBbl, 0.2034 / 0.8, 0.0005); eq('bad purity', cem('bicarb', { purity: { bicarb: 0 } }).ok, false); q = cem('bicarb', { Pm: 0.4 }); eq('no negative dose', q.r.dose1_lbPerBbl, 0);
  const g = (r, o) => c(Object.assign({ type: 'gypsum', reagent: r, Ca: 600, CaLeave: 0, waterPct: 85 }, o)); near('soda ash 0.000928', g('sodaash').r.dose1_lbPerBbl, 0.4733, 0.001); near('SAPP 0.000971', g('sapp').r.dose1_lbPerBbl, 0.4952, 0.001); near('bicarbonate 0.000735, not 0.00735', g('bicarb').r.dose1_lbPerBbl, 0.3748, 0.001); near('leaves 150 mg/l by default', g('sodaash', { CaLeave: undefined }).r.removed_mgL, 450, 1e-9);
  near('caustic 0.00116', c({ type: 'magnesium', Mg: 300, waterPct: 90 }).r.dose1_lbPerBbl, 0.3132, 0.002); near('zinc oxide 1 lb/bbl per 1,100 mg/l', c({ type: 'h2s', S: 1100, waterPct: 100 }).r.dose1_lbPerBbl, 1, 0.002); eq('H2S safety first', /toxic and can kill/.test(c({ type: 'h2s', S: 50 }).warnings[0]), true);
  eq('refuses oil-based mud', c({ type: 'h2s', S: 50, oilBased: true }).ok, false); eq('needs the volume', D.contamination({ type: 'h2s', S: 50, waterPct: 80 }).ok, false); eq('review label', /for review/.test(c({ type: 'h2s', S: 50 }).safety), true); near('mg/l to lb/bbl', K, 0.158987295 / 453.59237, 1e-8);
  eq('all products named without brands', !/SULF|SPERSENE|TANN/.test(JSON.stringify([D.REAGENTS, D.CONTAM])), true); }
/* v0.6.4 hole cleaning: hand calculation, volume balance and the manual's own continuity */
{ const seg = [{ from: 0, to: 10000, holeId: 8.681, od: 5, pipe: 'dp' }, { from: 10000, to: 11000, holeId: 8.5, od: 5, pipe: 'dp' }, { from: 11000, to: 11500, holeId: 8.5, od: 6.5, pipe: 'dc' }];
  const H = (o) => D.holeCleaning(Object.assign({ MW: 12, TVD: 11500, MD: 11500, Q_gpm: 400, R600: 53, R300: 34, R100: 20, R3: 6, R6: 8, segments: seg, components: [], bitDia: 8.5, ROP: 60, dc: 0.25, hc: 0.125, SG: 2.6, angle: 0 }, o)); let q = H(), x = q.r;
  near('hc Fp by hand', x.Fp, 8.1417, 0.0005); near('hc Rp by hand', x.Rp, 6.332, 0.002); near('hc slip by hand', x.slip_fpm, 9.357, 0.003); near('hc Rc', x.Rc, 109 / (0.25 * Math.sqrt(12)), 1e-9);
  x.segments.forEach((s, n) => { const rock = Math.PI / 4 * 8.5 * 8.5 / 144 * 60 / 60, ann = Math.PI / 4 * (s.holeId * s.holeId - s.od * s.od) / 144; near('hc cuttings volume balance ' + n, s.conc_pct, 100 * rock / (ann * (s.vel_fpm - x.slip_fpm)), 1e-6); near('hc CTR ' + n, s.CTR_pct, 100 * (1 - x.slip_fpm / s.vel_fpm), 1e-9); near('hc velocity same as hydraulics ' + n, s.vel_fpm, 24.5 * 400 / (s.holeId * s.holeId - s.od * s.od), 0.3); });
  const b = { MW: 12, SG: 2.6, hc: 0.125 }, F = 7.4 * Math.sqrt(0.125 * (21.684 - 12)), sl = (dc) => D.slipVelocity(Object.assign({ dc, points: [[3, F / 2], [600, F * 10]] }, b)); const Rp = sl(0.1).Rp, dcX = 109 / (Rp * Math.sqrt(12)), lo = sl(dcX * 0.999), hi = sl(dcX * 1.001); eq('hc laminar then turbulent', lo.regime + hi.regime, 'laminarturbulent'); near('hc no jump at the transition', lo.slip_fpm / hi.slip_fpm, 1, 0.004);
  const m = H({ Q_gpm: x.minQ_gpm }).r; near('hc minimum flow gives 5 % or 50 %', Math.min(Math.abs(m.maxConc_pct - 5), Math.abs(m.minCTR_pct - 50)), 0, 1e-6); eq('hc minimum flow passes', m.allOk, true); eq('hc just below fails', H({ Q_gpm: x.minQ_gpm * 0.99 }).r.allOk, false); near('hc maximum ROP gives 5 %', H({ ROP: x.maxROP }).r.maxConc_pct, 5, 1e-6);
  near('hc ECD: clean ECD unchanged', x.ECD_clean, D.hydraulicsPowerLaw({ MW: 12, TVD: 11500, MD: 11500, Q_gpm: 400, R600: 53, R300: 34, R100: 20, R3: 6, segments: seg, components: [] }).r.ECD_ppg, 1e-12); near('hc ECD: mixture weight', x.ECD_cuttings - x.ECD_clean, x.segments.reduce((t, s) => t + s.conc_pct / 100 * (21.684 - 12) * s.len, 0) / 11500, 1e-9);
  q = H({ Q_gpm: 15 }); eq('hc cuttings not lifted', q.ok && q.r.maxConc_pct === null && q.r.ECD_cuttings === null && !q.r.allOk && q.warnings.some((t) => /not lifted/.test(t)), true); eq('hc 45 degrees LSYP target', H({ angle: 45 }).r.LSYP_lo, 8.5); eq('hc 20 degrees warned', H({ angle: 20 }).warnings.some((t) => /below its test range/.test(t)), true);
  /* inclined: Larsen 1997. Hand check: 8.5 in. hole, 5 in. pipe, PV 19, YP 15, 60 ft/hr, 12 ppg, 0.25 in., 90 degrees */
  { const L = D.larsenCritical({ holeId: 8.5, od: 5, bitDia: 8.5, ROP: 60, dc: 0.25, MW: 12, PV: 19, YP: 15, angle: 90 }), V = L.Vcrit_fpm / 60; near('larsen cuttings velocity, published form', L.Vcut_fpm / 60, 1 / ((1 - (5 / 8.5) ** 2) * (0.64 + 18.16 / 60)), 0.002); near('larsen angle factor', L.Cang, 0.9777, 1e-4); near('larsen size factor', L.Csize, 1.026, 1e-9); near('larsen weight factor', L.Cmwt, 0.89011, 1e-6);
    const mu = 19 + 5 * 15 * 3.5 / V; near('larsen balance closes', V, L.Vcut_fpm / 60 + (mu < 53 ? 0.00516 * mu + 3.006 : 0.02554 * (mu - 53) + 3.28) * 0.97770 * 1.026 * 0.89011, 1e-3);
    const h = (o) => H(Object.assign({ angle: 90, kop: 3000, TVD: 6000, rpm: 120 }, o)); let y = h().r; eq('inclined poor at 400', y.rating, 'poor'); eq('split at kick-off', y.segments[0].to === 3000 && !y.segments[0].inclined && y.segments[1].from === 3000 && y.segments[1].inclined, true); eq('upper vertical part stays good', y.segments[0].rating, 'good'); near('kick-off split keeps length', y.segments.reduce((t, s) => t + s.len, 0), 11500, 1e-9);
    const g = h({ Q_gpm: y.minQ_gpm }).r; eq('inclined good at flow needed', g.rating, 'good'); eq('inclined fair just below', h({ Q_gpm: y.minQ_gpm * 0.95 }).r.rating, 'fair'); near('maximum ROP is the critical point', h({ Q_gpm: y.minQ_gpm }).r.maxROP, 60, 0.01); eq('no rotation caps at fair', h({ Q_gpm: y.minQ_gpm * 1.1, rpm: 0 }).r.rating, 'fair'); eq('high ROP caps at fair', h({ Q_gpm: 3000, ROP: 300 }).r.rating, 'fair');
    let last = 1e9, mono = true; for (let q2 = 200; q2 < 1200; q2 += 50) { const b = h({ Q_gpm: q2 }).r.maxBed_pct; if (b > last + 1e-9) mono = false; last = b; } eq('bed falls as flow rises', mono, true); eq('bad kick-off refused', h({ kop: 7000 }).ok, false); eq('vertical has no bed', x.maxBed_pct, null); eq('rating vertical fair', H({ Q_gpm: 28, ROP: 1 }).r.rating, 'fair'); near('5 degrees unchanged by kick-off', H({ angle: 5, kop: 3000 }).r.minQ_gpm, x.minQ_gpm, 1e-9); console.log('inclined example', y.segments.map((s) => [s.vel_fpm.toFixed(1), s.Vcrit_fpm && s.Vcrit_fpm.toFixed(1), s.bed_pct && s.bed_pct.toFixed(1), s.rating].join(' ')), y.minQ_gpm.toFixed(0)); } near('hc LSYP', x.LSYP, 4, 1e-9);
  q = H({ R100: undefined, R3: undefined, R6: undefined }); eq('hc without low-shear readings warns', q.ok && q.warnings.some((t) => /Enter R100 and R3/.test(t)), true); eq('hc estimated slip is on the safe side', q.r.slip_fpm > x.slip_fpm, true); eq('hc light cuttings refused', H({ SG: 1.2, MW: 12 }).ok, false); eq('hc needs ROP', H({ ROP: undefined }).ok, false); eq('hc bad thickness', H({ hc: 0.5 }).ok, false); eq('hc strong mud: upper limit', H({ R3: 10, R6: 12, R100: 25 }).warnings.some((t) => /upper limit/.test(t)), true); }
/* 0.7.0 safer ECD: annular loss never falls when the flow rate rises */
{ const E = (Q) => D.hydraulicsPowerLaw({ MW: 12, TVD: 10000, MD: 10000, Q_gpm: Q, R600: 53, R300: 34, R100: 20, R3: 6, segments: [{ from: 0, to: 10000, holeId: 8.681, od: 5, pipe: 'dp' }], components: [] }); let last = 0, up = true; for (let q = 200; q <= 1400; q += 5) { const v = E(q).r.ECD_ppg; if (v < last) up = false; last = v; }
  eq('ECD never falls with flow', up, true); eq('laminar: same as printed', E(400).r.ECD_printed_ppg, E(400).r.ECD_ppg); near('printed ECD kept at 600', E(600).r.ECD_printed_ppg, 12.3158, 0.0001); near('safer ECD at 600 by hand', E(600).r.ECD_ppg, 12 + 164.2118 * (24 / 3012.0894) / ((Math.log10(E(600).r.rheology.na) + 3.93) / 50 / Math.pow(3012.0894, (1.75 - Math.log10(E(600).r.rheology.na)) / 7)) / 520, 0.0005); eq('safer value is explained', E(600).warnings.some((t) => /safe side/.test(t)), true); near('far into turbulence nothing changes', E(1300).r.ECD_ppg, E(1300).r.ECD_printed_ppg, 1e-12);
  const S1 = (sec) => D.swabSurge({ MW: 12, TVD: 10000, MD: 10000, R600: 53, R300: 34, R100: 20, R3: 6, segments: [{ from: 0, to: 10000, holeId: 8.5, od: 7, id: 3, pipe: 'dc' }], standLen_ft: 90, secPerStand: sec, pipeEnd: 'closed' }).r.swabSurge_psi; let l2 = 1e9, ok2 = true; for (let t = 5; t < 120; t++) { const v = S1(t); if (v > l2 + 1e-9) ok2 = false; l2 = v; } eq('surge never rises when tripping slower', ok2, true); }
/* 0.7.0 stuck pipe, M-I Chapter 15 */
{ const m = (b, v, t, c) => D.stuckMechanism({ before: b, move: v, rotate: t, circ: c }); eq('stuck: survey, full circulation', m('still', 'no', 'no', 'free').r.top.join(), 'differential'); eq('stuck: score', m('still', 'no', 'no', 'free').r.differential, 4); eq('stuck: packoff', m('up', 'no', 'restricted', 'no').r.packoff, 6); eq('stuck: geometry', m('up', 'free', 'free', 'free').r.geometry, 8); eq('stuck: tie is flagged', m('up', 'no', 'no', 'no').r.top.length === 1 && m('up', 'no', 'restricted', 'free').r.top.join() , 'geometry'); eq('stuck: real tie', m('still', 'no', 'no', 'free').r.top.length + m('rotUp', 'no', 'no', 'no').r.top.length * 10 + (m('rotUp', 'no', 'no', 'no').warnings.length === 2 ? 100 : 0), 121); eq('stuck: needs all answers', m('up', '', 'no', 'no').ok, false);
  const c1 = [{ od: 4.5, id: 3.826, len: 13000, wt: 16.6 }], fp = (o) => D.freePoint(Object.assign({ stretch: [39.7], load1: 160000, load2: 200000, components: c1 }, o)); let f = fp();
  near('free point: manual example 12,115 ft', f.r.depthNominal_ft, 12115, 1); const area = Math.PI / 4 * (4.5 * 4.5 - 3.826 * 3.826); near('free point: Hooke law, E 30 million psi', f.r.depth_ft, 30e6 * area * 39.7 / (12 * 40000), 1); eq('free point: main value is the shallower', f.r.depth_ft < f.r.depthNominal_ft, true);
  const c2 = [{ od: 5, id: 4.276, len: 9000, wt: 19.5 }, { od: 6.5, id: 2.8125, len: 900 }], a1 = Math.PI / 4 * (25 - 4.276 ** 2), a2 = Math.PI / 4 * (6.5 ** 2 - 2.8125 ** 2), S2 = 50000 * 12 / 30e6 * (9000 / a1 + 400 / a2); f = fp({ components: c2, stretch: [S2], load1: 200000, load2: 250000 }); near('free point inside the collars', f.r.depth_ft, 9400, 1); eq('free point: nominal needs every weight', f.r.depthNominal_ft, null);
  eq('free point: beyond the bit refused', fp({ stretch: [60] }).ok, false); eq('free point: average', fp({ stretch: [39, 40.4] }).r.stretch_in, 39.7); eq('free point: scatter warned', fp({ stretch: [36, 40] }).warnings.some((t) => /more than 5 %/.test(t)), true); eq('free point: limit', fp({ limit: 190000 }).warnings.some((t) => /^STOP/.test(t)), true); eq('free point: deviated warned', fp({ TVD: 9000, TD: 13000 }).warnings.some((t) => /vertical wells/.test(t)), true); eq('free point: text reading refused', fp({ stretch: [39.7, NaN] }).ok, false); eq('free point: pull order', fp({ load2: 150000 }).ok, false);
  const g = (o) => D.stickingForce(Object.assign({ MW: 10, PP: 9, TVD: 500 / 0.052, len: 20, hole: 7.625, od: 6, width: 3.75, mud: 'obm' }, o)); near('sticking: manual example 450,000 lb', g().r.force_lb, 450000, 0.01); near('sticking: 0.1 friction 45,000 lb', g().r.pullLow_lb, 45000, 0.01); near('sticking: WBM range', g({ mud: 'wbm' }).r.pullHigh_lb, 157500, 0.01);
  { const R = 7.625 / 2 - 0.125, d = 7.625 / 2 - 3; let inside = 0; const nn = 200000; for (let k = 0; k < nn; k++) { const y = -3 + 6 * (k + 0.5) / nn, x = d + Math.sqrt(9 - y * y); if (x * x + y * y > R * R) inside += 6 / nn; } near('sticking: contact width by counting', D.contactWidth(7.625, 6, 0.125), inside, 0.001); }
  eq('sticking: thick cake capped at the OD', D.contactWidth(8.5, 6.5, 0.95) <= 6.5, true); eq('sticking: impossible cake', D.contactWidth(8.5, 6.5, 1.2), null); eq('sticking: no overbalance refused', g({ PP: 10.5 }).ok, false); eq('sticking: needs cake or width', g({ width: undefined }).ok, false); eq('sticking: overpull warning', g({ margin: 40000 }).warnings.some((t) => /low estimate/.test(t)), true);
  const seg = [{ from: 0, to: 9000, holeId: 9.875, od: 5, annCap: (9.875 ** 2 - 25) / 1029.4 }, { from: 9000, to: 9500, holeId: 9.875, od: 6, annCap: (9.875 ** 2 - 36) / 1029.4 }], comp = [{ cap: 0.01776, len: 9000 }, { cap: 0.0077, len: 500 }], sc = 0.01776 * 9000 + 0.0077 * 500, k = (o) => D.soakPill(Object.assign({ segments: seg, components: comp, bitDepth: 9500, TD: 9500, stringCap: sc, vstk: 0.1194, TVD: 9500, top: 9000, wash: 0, reserve: 0, MW: 10, PW: 10 }, o)); let q = k().r;
  near('pill: manual example 30 bbl', q.cover_bbl, 30, 0.15); near('pill: gauge top is the zone top', q.gaugeTop, 9000, 1e-6); near('pill: same weight, no change', q.drop_psi, 0, 1e-9); q = k({ wash: 100, reserve: 25, PW: 6.8, PP: 9.5, dose: 1, each: 1, every: 30 }); const extra = q.r.cover_bbl / seg[0].annCap; near('pill: total', q.r.pill_bbl, 2 * q.r.cover_bbl + 25, 1e-9); near('pill: volumes add to string + annulus', q.r.pill_bbl + q.r.behind_bbl, sc + q.r.out_bbl, 1e-9); near('pill: gauge top higher', q.r.gaugeTop, 9000 - extra, 1e-6); near('pill: pressure drop', q.r.drop_psi, 0.052 * 3.2 * (500 + extra), 1e-6); near('pill: EMW', q.r.emw_ppg, 10 - 3.2 * (500 + extra) / 9500, 1e-9); near('pill: soak time', q.r.soak_hr, 12.5, 1e-9); eq('pill: drums', q.r.drums, Math.ceil(q.r.pill_bbl / 55)); eq('pill: strokes add', q.r.pillStrokes + q.r.behindStrokes, q.r.totalStrokes);
  { const wv = D.wellVolumes({ holes: [{ type: 'casing', top: 0, bottom: 10000, id: 8.681 }], string: [{ kind: 'dp', od: 5, id: 4.276, len: 10000 }], pump: { mode: 'direct', output: 0.1194 }, spm: 80 }).r, z = D.soakPill({ segments: wv.segments, components: wv.components, bitDepth: wv.bitDepth, TD: wv.TD, stringCap: wv.stringCapacity, vstk: wv.vstk, TVD: 10000, top: 9500, wash: 10, reserve: 25, MW: 12, PW: 7, PP: 11.8 }); near('pill on a real well: gauge top', z.r.gaugeTop, 9450, 1e-6); near('pill on a real well: pressure', z.r.drop_psi, 0.052 * 5 * 550, 1e-6); eq('pill on a real well: STOP', z.warnings.some((t) => /^STOP/.test(t)), true); }
  eq('pill: underbalance stops', k({ wash: 100, PW: 6.8, PP: 9.9 }).warnings.some((t) => /^STOP/.test(t)), true); eq('pill: light pill without pressure asks', k({ PW: 6.8 }).warnings.some((t) => /pore pressure/.test(t)), true); eq('pill: top below bit refused', k({ top: 9600 }).ok, false); eq('pill: reserve above string refused', k({ reserve: 500 }).ok, false); }
/* 0.8.2 bit off bottom */
{ const seg = (to) => [{ from: 0, to, holeId: 8.681, od: 5, pipe: 'dp' }], o = { MW: 12, TVD: 10000, MD: 12000, Q_gpm: 700, R600: 53, R300: 34, R100: 20, R3: 6, R6: 8, components: [], bitDia: 8.5, ROP: 60, dc: 0.25, hc: 0.125, SG: 2.6, angle: 50, kop: 5000 }, x = D.holeCleaning(Object.assign({ segments: seg(8000) }, o)), c = x.r.segments[0].conc_pct / 100, cw = 8.34 * 2.6 - 12;
  near('off bottom: cuttings load uses the hole depth', x.r.ECD_cuttings - x.r.ECD_clean, cw * c * (5000 + 3000 * 5000 / 7000) / 10000, 1e-9); eq('off bottom: warned', x.warnings.some((t) => /off bottom/.test(t)), true); eq('on bottom: not warned', D.holeCleaning(Object.assign({ segments: seg(12000) }, o)).warnings.some((t) => /off bottom/.test(t)), false);
  const h = D.hydraulicsPowerLaw(Object.assign({}, o, { MD: 10000, segments: seg(8000) })); eq('ECD at the bit is given when off bottom', h.warnings.some((t) => t.includes('at least ' + (12 + h.r.totalAnn_psi / (0.052 * 8000)).toFixed(3) + ' ppg')), true);
  const wv = D.wellVolumes({ holes: [{ type: 'casing', top: 0, bottom: 10000, id: 8.681 }], string: [{ kind: 'dp', od: 5, id: 4.276, len: 5000 }], pump: { mode: 'direct', output: 0.1194 }, spm: 80 }).r, q = D.soakPill({ segments: wv.segments, components: wv.components, bitDepth: 5000, TD: 10000, stringCap: wv.stringCapacity, vstk: wv.vstk, TVD: 10000, top: 4000, wash: 0, reserve: 10, MW: 12, PW: 7, PP: 11.2 }); near('pill off bottom: checked at the bit', q.r.emw_ppg, 12 - 5 * 1000 / 5000, 1e-9); eq('pill off bottom: STOP', q.warnings.some((t) => /^STOP/.test(t)), true); }
/* 0.8.0 lost circulation, M-I Chapter 14, on a well built by the real well engine */
{ const wv = D.wellVolumes({ holes: [{ type: 'casing', top: 0, bottom: 8000, id: 8.681 }, { type: 'open', top: 8000, bottom: 10000, id: 8.5, washout: 10 }], string: [{ kind: 'dp', od: 5, id: 4.276, len: 9400 }, { kind: 'dc', od: 6.5, id: 2.8125, len: 600 }], pump: { mode: 'direct', output: 0.1194 }, spm: 80 }).r;
  const v = (o) => D.lossSeverity(Object.assign({ returns: 'some', mud: 'wbm', vol: 20, min: 30 }, o)); near('loss rate', v().r.rate_bblhr, 40, 1e-9); eq('loss classes', [v({ vol: 5, min: 60 }), v({ vol: 10, min: 60 }), v({ vol: 11, min: 60 }), v({ vol: 500, min: 60 }), v({ vol: 501, min: 60 }), v({ level: 300 }), v({ level: 600 }), v({ cause: 'cavern' }), v({ cause: 'induced', level: 300 }), v({ cause: 'induced', level: 600 }), v({ returns: 'none', level: 300 }), v({ returns: 'none', level: 500 }), v({ returns: 'none', cause: 'cavern' }), v({ cause: 'induced' })].map((q) => q.r.cls).join(), 'seep,seep,partial,partial,complete,complete,severe,severe,induced,severe,complete,severe,severe,induced'); eq('loss LCM at 600 ft static level', v({ level: 600 }).r.lcm.join(), '20,30'); near('spare mud time', v({ reserve: 200 }).r.hours, 5, 1e-9); eq('no returns needs no rate', v({ returns: 'none', vol: undefined, min: undefined }).ok, true); eq('returns need a rate', v({ min: undefined }).ok, false); eq('returns with 300 ft level warned', v({ level: 300 }).warnings.some((t) => /counts as a complete loss/.test(t)), true); eq('returns with 600 ft level warned', v({ level: 600 }).warnings.some((t) => /counts as a severe complete loss/.test(t)), true); eq('treat as complete only for complete class', v({ vol: 600, min: 60 }).warnings.some((t) => /treat it as a complete loss/.test(t)) && !v({ vol: 600, min: 60, level: 600 }).warnings.some((t) => /treat it as a complete loss/.test(t)) && !v({ vol: 600, min: 60, cause: 'induced' }).warnings.some((t) => /treat it as a complete loss/.test(t)) && !v({ vol: 600, min: 60, cause: 'cavern' }).warnings.some((t) => /treat it as a complete loss/.test(t)), true); eq('induced with 300 ft level does not say complete loss', !v({ vol: 100, min: 60, cause: 'induced', level: 300 }).warnings.some((t) => /counts as a complete loss/.test(t)), true); eq('level asked', v({ returns: 'none' }).warnings.some((t) => /Measure the static/.test(t)), true);
  const z = (o) => D.zoneSupport(Object.assign({ method: 'level', Dz: 9000, level: 600, MW: 11, TVD: 10000, TD: 10000, segments: wv.segments, PP: 9 }, o)); let q = z(); near('zone pressure, p. 14.10', q.r.P_psi, (9000 - 600) * 11 * 0.052, 1e-9); near('zone mud weight', q.r.emw_ppg, 11 * 8400 / 9000, 1e-9); near('bottom equivalent', q.r.deep_ppg, 11 * 9400 / 10000, 1e-9); near('fill volume', q.r.fill_bbl, 600 * (8.681 ** 2 - 25) / 1029.4, 1e-6); eq('zone: STOP when the bottom is underbalanced', z({ PP: 10.4 }).warnings.some((t) => /^STOP/.test(t)), true); eq('zone: no safe window', z({ PP: 10.3 }).warnings.some((t) => /No safe mud weight/.test(t)), true); eq('zone: no STOP when safe', q.warnings.some((t) => /^STOP/.test(t)), false); eq('zone: level below zone refused', z({ level: 9100 }).ok, false);
  /* Drilling Engineering Problems and Solutions, Example 3.1: 58 bbl of 8.4 ppg water, 11 ppg mud, 17,523 ft, 0.05149 bbl/ft */
  q = z({ method: 'light', Dz: 17523, TVD: 17523, TD: 17523, vol: 58, light: 8.4, PP: undefined, segments: [{ from: 0, to: 15500, annCap: 0.05149 }, { from: 15500, to: 17523, annCap: 0.0459 }] }); near('light fluid height', q.r.L, 1126.4, 0.1); near('light fluid pressure', q.r.P_psi, 0.052 * (8.4 * 1126.43 + 11 * (17523 - 1126.43)), 0.2); near('light fluid mud weight', q.r.emw_ppg, 10.83, 0.005); { const x = z({ method: 'light', vol: 700, light: 8.4 }).ok; eq('light fluid above annulus refused', x, false); }
  near('two methods agree: air as the light fluid', z({ method: 'light', vol: z().r.fill_bbl, light: 1e-9 }).r.emw_ppg, z().r.emw_ppg, 1e-6);
  near('string capacity at the bit', D.capacityAt(wv.components, 10000, 10000), wv.stringCapacity, 1e-9); near('string capacity pulled to 9,000', D.capacityAt(wv.components, 10000, 9000), wv.stringCapacity - 1000 * 4.276 ** 2 / 1029.4, 1e-6);
  const k = (o) => D.lcmPill(Object.assign({ well: wv, vol: 100, conc: 30, gran: 3, top: 9000, bottom: 9100, sack: 50, perm: 900 }, o)); q = k(); eq('pill: manual recipe 15, 10, 5 lb/bbl', q.r.mats.map((m) => m.conc.toFixed(6)).join(), '15.000000,10.000000,5.000000'); eq('pill: sacks', q.r.mats.map((m) => m.sacks).join(), '30,20,10'); near('pill: cover of bare hole', q.r.cover_bbl, 200 * 8.5 ** 2 / 1029.4 * 1.1, 1e-6); near('pill: volumes', q.r.toBit_bbl + 100, q.r.cap_bbl, 1e-9); eq('pill: bridging 10 to 15 microns', q.r.micron.join(), '10,15'); eq('pill: small pill warned', k({ vol: 10 }).warnings.some((t) => /smaller than the hole/.test(t)), true); eq('pill: above 30 warned', k({ conc: 40 }).warnings.some((t) => /^Above 30 lb\/bbl sealing/.test(t)), true); eq('pill: pipe below bit refused', k({ place: 10100 }).ok, false); eq('pill: zone below hole refused', k({ top: 10100, bottom: undefined }).ok, false); eq('pill: cover stops at bottom', k({ top: 9990, bottom: 10000 }).r.b, 10000);
  const g = (o) => D.gunkPlug(Object.assign({ mud: 'wbm', slurry: 69.5, top: 9050, well: wv }, o)); q = g(); near('gunk: 50 bbl diesel, manual batch', q.r.base_bbl, 50, 1e-9); eq('gunk: 200 sacks, manual batch', q.r.sacks, 200); near('gunk: mud 1:1', q.r.mud_bbl, 69.5, 1e-9); near('gunk: leaves 1 bbl', q.r.cap_bbl - q.r.disp_bbl - q.r.behind, 1, 1e-9); q = g({ mud: 'obm', slurry: 50 }); near('reverse gunk clay', q.r.clay_lb, 12500, 1e-9); near('reverse gunk mud 2:1', q.r.mud_bbl, 25, 1e-9); eq('gunk needs mud type', g({ mud: '' }).ok, false); eq('gunk without zone: no displacement', g({ top: undefined }).r.disp_bbl, null);
  const sq = (o) => D.squeezeLimit(Object.assign({ D: 9000, MW: 11 }, o)); eq('squeeze: table', [sq({ D: 900 }), sq({ D: 3000 }), sq()].map((x) => x.r.guide.join('-')).join(), '0-200,100-500,500-500'); near('squeeze: deep limit', sq().r.limit_psi, 500, 1e-9); near('squeeze: fracture governs', sq({ FG: 11.8 }).r.limit_psi, 0.052 * 0.8 * 9000, 1e-9); near('squeeze: overburden governs', sq({ D: 300 }).r.limit_psi, 300 - 0.052 * 11 * 300, 1e-9); eq('squeeze: no room refused', sq({ FG: 10.9 }).ok, false); }
/* 0.15.0, fourth independent review: hole size in the annulus, trip time at the shoe, water in the salt */
{ const make = (o, id) => D.wellVolumes({ holes: [{ type: 'casing', top: 0, bottom: 8000, id: 8.681 }, Object.assign({ type: 'open', top: 8000, bottom: 10000, id: id || 8.5 }, o)], string: [{ kind: 'dp', od: 5, id: 4.276, len: 9400 }, { kind: 'dc', od: 6.5, id: 2.8125, len: 600 }], pump: { mode: 'direct', output: 0.1194 }, spm: 80 }).r;
  const base = (v, o) => Object.assign({ MW: 12, TVD: 10000, MD: 10000, R600: 53, R300: 34, R100: 21, R3: 8, segments: v.segments, components: v.components, Q_gpm: 401.184 }, o), trip = (v, o) => D.swabSurge(base(v, Object.assign({ standLen_ft: 90, secPerStand: 60, pipeEnd: 'closed' }, o)));
  /* a washed out hole gives what a hole drilled to that size gives; that size is worked out here from the volume */
  [[{ washout: 20 }, Math.sqrt(8.5 * 8.5 * 1.2)], [{ caliper: 9.6 }, 9.6]].forEach(([o, d]) => { const n = Object.keys(o)[0], a = make(o), z = make({}, d), g = make({});
    const h = [a, z, g].map((v) => D.hydraulicsPowerLaw(base(v)).r), t = [a, z, g].map((v) => trip(v).r); near(n + ': ECD as in a hole of that size', h[0].ECD_ppg, h[1].ECD_ppg, 1e-9); eq(n + ': lower ECD than at gauge', h[0].ECD_ppg < h[2].ECD_ppg - 0.01, true); near(n + ': swab and surge as in a hole of that size', t[0].dEMW_ppg, t[1].dEMW_ppg, 1e-9); eq(n + ': less surge than at gauge', t[0].dEMW_ppg < t[2].dEMW_ppg, true);
    a.segments.forEach((s, k) => near(n + ': same velocity as on Well ' + k, h[0].annSegments[k].vel_fpm, s.velocity, s.velocity * 0.005));
    const hc = [a, z].map((v) => D.holeCleaning(base(v, { ROP: 60, dc: 0.25, hc: 0.125, SG: 2.6, bitDia: 8.5, R6: 9, angle: 45, kop: 5000 }))); near(n + ': cuttings as in a hole of that size', hc[0].r.maxConc_pct, hc[1].r.maxConc_pct, 1e-9); near(n + ': bed as in a hole of that size', hc[0].r.maxBed_pct, hc[1].r.maxBed_pct, 1e-9);
    eq(n + ': the bit and the drawing keep the gauge size', a.segments[a.segments.length - 1].holeId, 8.5); });
  eq('string that does not fit the measured hole is refused', D.wellVolumes({ holes: [{ type: 'open', top: 0, bottom: 1000, id: 8.5, caliper: 6 }], string: [{ kind: 'dc', od: 6.5, id: 2.8125, len: 1000 }], pump: { mode: 'direct', output: 0.1194 } }).ok, false);
  /* the time that is given is safe at the shoe, one second less is not */
  const v = make({}), sh = { shoeMD: 8000, shoeTVD: 7600, shoeFG: 12.4 }, wide = { porePressure_ppg: 10, fracGrad_ppg: 15 }, q = trip(v, Object.assign({}, sh, wide)).r, T = q.minSafeSecPerStand, at = (s, o) => trip(v, Object.assign({ secPerStand: s }, sh, o)).r;
  eq('trip time: the shoe is the limit', q.minSafeLimit, 'shoe'); eq('trip time: safe at the shoe', at(T).shoe.surgeEMW_ppg < 12.4, true); eq('trip time: one second less is not', at(T - 1).shoe.surgeEMW_ppg >= 12.4, true); eq('trip time: longer than without the shoe', T > trip(v, wide).r.minSafeSecPerStand, true); eq('trip time: shoe gradient alone is enough', at(60).minSafeSecPerStand, T);
  { const n = trip(v, Object.assign({}, sh, wide, { porePressure_ppg: 11.85 })).r; eq('trip time: pore pressure can still be the limit', n.minSafeLimit, 'pp'); eq('trip time: and it is safe', at(n.minSafeSecPerStand).swabEMW_ppg > 11.85 && at(n.minSafeSecPerStand - 1).swabEMW_ppg <= 11.85, true); }
  { const n = trip(v, Object.assign({}, sh, wide, { shoeFG: 11.9 })); eq('trip time: none when the mud alone breaks the shoe', n.r.minSafeSecPerStand === null && n.warnings.some((t) => /already at or above the casing shoe/.test(t)), true); }
  [D.hydraulicsPowerLaw(base(v, { shoeMD: 9000, shoeTVD: 9000, TVD: 8500 })), trip(v, { shoeMD: 9000, shoeTVD: 9000, TVD: 8500 })].forEach((n, k) => eq('shoe deeper than TD stops ' + k, n.warnings.some((t) => /^STOP: the casing shoe TVD/.test(t)), true));
  /* salt with water in it: weigh everything that goes into the tank */
  const row = (kg) => D.brineSalt({ salt: 'CaCl2', density_ppg: kg, volume_bbl: 1, purity: 1, pack: { size: 50, unit: 'lb' } }).r, LB = 8.345 * 42;
  [0.77, 0.94].forEach((p) => { const b = D.brineSalt({ salt: 'CaCl2', density_ppg: 11.6, volume_bbl: 100, purity: p, pack: { size: 50, unit: 'lb' } }), x = b.r, total = x.totalSalt_lb + x.totalWater_bbl * LB, pure = x.totalSalt_lb * p;
    near('CaCl2 ' + p + ': the tank weighs 11.6 ppg', total / 4200, 11.6, 0.012); near('CaCl2 ' + p + ': the tank has the right strength', 100 * pure / total, x.weightPct, 0.05); near('CaCl2 ' + p + ': water in the salt', x.saltWater_bbl, x.totalSalt_lb * (1 - p) / LB, 1e-9); eq('CaCl2 ' + p + ': says so', b.warnings.some((t) => /counted as water in the salt/.test(t)), true);
    const u = D.weightUpSalt({ salt: 'CaCl2', V1: 500, W1: 9, W2: 11.6, purity: p, pack: { size: 50, unit: 'lb' } }).r, s0 = row(9), wt = 500 * 42 * 9 + u.totalSalt_lb, salt = 500 * s0.saltPerBbl_lb + u.totalSalt_lb * p; near('weight-up ' + p + ': final weight', wt / u.finalVolume_bbl / 42, 11.6, 0.012); near('weight-up ' + p + ': final strength', 100 * salt / wt, u.finalWeightPct, 0.05); });
  near('77 % flake: 7 gal less water in each bbl', (row(11.6).totalWater_bbl - D.brineSalt({ salt: 'CaCl2', density_ppg: 11.6, volume_bbl: 1, purity: 0.77, pack: { size: 50, unit: 'lb' } }).r.totalWater_bbl) * 42, 6.9, 0.1);
  near('pure salt: water as in the table', row(11.6).totalWater_bbl, row(11.6).waterPerBbl_bbl, 1e-12); { const n = D.brineSalt({ salt: 'NaCl', density_ppg: 9.5, volume_bbl: 1, purity: 0.95, pack: { size: 50, unit: 'lb' } }).r; near('dry salts: water as in the table', n.totalWater_bbl, n.waterPerBbl_bbl, 1e-12); }
  eq('a salt that is too wet is refused', D.brineSalt({ salt: 'CaCl2', density_ppg: 11.6, volume_bbl: 1, purity: 0.3, pack: { size: 50, unit: 'lb' } }).ok === false && D.weightUpSalt({ salt: 'CaCl2', V1: 100, W1: 9, W2: 11.6, purity: 0.3, pack: { size: 50, unit: 'lb' } }).ok === false, true); }
/* 0.23.1–0.23.2 wellVolumes gap handling and gap refusal in annulus tools */
{ const g = D.wellVolumes({ holes: [{ type: 'casing', top: 0, bottom: 1000, id: 8.681 }, { type: 'open', top: 1500, bottom: 3000, id: 8.5 }], string: [{ kind: 'dp', od: 5, id: 4.276, len: 3000 }], pump: { mode: 'direct', output: 0.1194 } });
  const expAnn = 1000 * (8.681 ** 2 - 25) / 1029.4 + 1500 * (8.5 ** 2 - 25) / 1029.4;
  near('gap: no phantom annular volume', g.r.annularVolume, expAnn, 1e-6); eq('gap: two covered segments only', g.r.segments.length, 2); eq('gap: warned', g.warnings.some((t) => /^Gap of/.test(t)), true);
  eq('string completely inside gap refused', D.wellVolumes({ holes: [{ type: 'casing', top: 500, bottom: 3000, id: 8.681 }], string: [{ kind: 'dp', od: 5, id: 4.276, len: 400 }], pump: { mode: 'direct', output: 0.1194 } }).ok, false);
  const mk = (holes, len) => D.wellVolumes({ holes, string: [{ kind: 'dp', od: 5, id: 4.276, len }], pump: { mode: 'direct', output: 0.1194 }, spm: 80 });
  const runAll = (wv) => { const x = wv.r, b = { MW: 12, TVD: 10000, MD: x.TD, bitDepth: x.bitDepth, Q_gpm: 400, R600: 53, R300: 34, R100: 20, R3: 8, segments: x.segments, components: x.components };
    return [D.hydraulicsPowerLaw(b), D.swabSurge(Object.assign({}, b, { standLen_ft: 90, secPerStand: 60, pipeEnd: 'closed' })), D.holeCleaning(Object.assign({}, b, { bitDia: 8.5, ROP: 60, dc: 0.25, hc: 0.125, SG: 2.6 })),
      D.killSheet({ MW: 12, TVD: 10000, TD: x.TD, bit: x.bitDepth, SIDPP: 300, SICP: 450, SCR: 500, stringCap: x.stringCapacity, annVol: x.annularVolume, vstk: x.vstk, segments: x.segments }),
      D.spotPill({ from: 5000, to: 6000, excess: 0, stringCap: x.stringCapacity, vstk: x.vstk, segments: x.segments, bitDepth: x.bitDepth }),
      D.soakPill({ segments: x.segments, components: x.components, bitDepth: x.bitDepth, TD: x.TD, TVD: 10000, stringCap: x.stringCapacity, vstk: x.vstk, top: 5000, wash: 0, reserve: 10, MW: 12, PW: 12 }),
      D.zoneSupport({ method: 'light', Dz: 9000, MW: 12, vol: 30, light: 8.4, segments: x.segments, bitDepth: x.bitDepth, TVD: 10000, TD: x.TD }),
      D.zoneSupport({ method: 'level', Dz: 9000, level: 600, MW: 12, segments: x.segments, bitDepth: x.bitDepth, TVD: 10000, TD: x.TD }),
      D.lcmPill({ well: x, vol: 100, conc: 20, gran: 3, top: 5000, bottom: 5100 })]; };
  for (const [n, hs, len] of [['internal gap', [{ type: 'casing', top: 0, bottom: 7000, id: 8.681 }, { type: 'open', top: 8000, bottom: 10000, id: 8.5 }], 10000], ['below surface start', [{ type: 'casing', top: 500, bottom: 10000, id: 8.681 }], 10000], ['bit inside gap', [{ type: 'casing', top: 0, bottom: 7000, id: 8.681 }, { type: 'open', top: 8000, bottom: 10000, id: 8.5 }], 7500]]) {
    const wv = mk(hs, len), rs = runAll(wv);
    eq('gap refused (' + n + '): well ok', wv.ok, true);
    eq('gap refused (' + n + '): all annulus tools refused with message', rs.every((r) => !r.ok && r.errors.some((m) => /Close the gap on Well and volumes/.test(m))), true);
  }
  const below = mk([{ type: 'casing', top: 0, bottom: 7000, id: 8.681 }, { type: 'open', top: 8000, bottom: 10000, id: 8.5 }], 6500);
  eq('gap only below bit: all annulus tools allowed', runAll(below).every((r) => r.ok), true);
  /* 0.23.3: the LCM pill cover length may not reach into a gap */
  const pill = (x, top, bottom, vol) => D.lcmPill({ well: x.r, vol: vol || 40, conc: 20, gran: 3, top, bottom }), no = (q) => !q.ok && q.errors.length === 1 && /^Part of the hole to cover, .*has no hole interval\. Close the gap on Well and volumes/.test(q.errors[0]);
  const full = mk([{ type: 'casing', top: 0, bottom: 8000, id: 8.681 }, { type: 'open', top: 8000, bottom: 10000, id: 8.5 }], 6500);
  eq('LCM pill: zone inside, into, above and below a gap', [[7200, 7800], [6700, 7500], [7900, 8200], [6951, 6951], [8049, 8100], [6500, 8500]].map(([a, b]) => no(pill(below, a, b))).join(), 'true,true,true,true,true,true');
  eq('LCM pill: cover only touching the gap edge allowed', [[6900, 6950], [8050, 8100], [9900, 10000]].map(([a, b]) => pill(below, a, b).ok).join(), 'true,true,true');
  near('LCM pill: cover without a gap unchanged', pill(full, 7200, 7800).r.cover_bbl, 700 * 8.681 ** 2 / 1029.4, 0.01); eq('LCM pill: small pill still warned', pill(full, 7200, 7800).warnings.some((t) => /smaller than the hole/.test(t)), true);
  eq('gap message names no pair of intervals', runAll(mk([{ type: 'casing', top: 500, bottom: 10000, id: 8.681 }], 10000)).every((r) => r.errors.some((m) => /^Part of the hole above the bit has no hole interval\. Close the gap/.test(m))), true); }
/* ---------- 0.23.4 ---------- */
{ const has = (r, re) => r.errors.concat(r.warnings).some((t) => re.test(t)), hs = [{ type: 'casing', top: 0, bottom: 3000, id: 8.681 }, { type: 'open', top: 3000, bottom: 10000, id: 8.5 }];
  const mk = (len, holes, tj) => D.wellVolumes({ holes: holes || hs, string: [{ kind: 'dp', od: 5, id: 4.276, len, tj }], tjOn: !!tj, pump: { mode: 'direct', output: 0.1 }, spm: 80 });
  /* 1. static level below the bit */
  const w = mk(3000).r, zone = (level, x) => D.zoneSupport({ method: 'level', Dz: 8000, level, MW: 10, segments: (x || w).segments, holes: (x || w).holes, bitDepth: 3000, TVD: 10000, TD: 10000 }), ann = 3000 * (8.681 ** 2 - 25) / 1029.4;
  near('zone fill: level at the bit, annulus only', zone(3000).r.fill_bbl, ann, 0.01); near('zone fill: level above the bit unchanged', zone(2500).r.fill_bbl, ann * 2500 / 3000, 0.01); eq('zone fill: no message with the level above the bit', has(zone(2500), /below the bit/), false);
  near('zone fill: level below the bit adds the open hole', zone(4500).r.fill_bbl, ann + 1500 * 8.5 ** 2 / 1029.4, 0.01); near('zone fill: the part below the bit', zone(4500).r.fillBelow_bbl, 105.28, 0.01); eq('zone fill: says so', has(zone(4500), /static level is below the bit.*inside of the pipe/i), true);
  const gap = mk(3000, [hs[0], { type: 'open', top: 4000, bottom: 10000, id: 8.5 }]).r; eq('zone fill: not shown over a hole gap', zone(4500, gap).ok && zone(4500, gap).r.fill_bbl === null && has(zone(4500, gap), /is not shown/), true);
  eq('zone fill: the weight the zone holds does not change', zone(4500).r.emw_ppg, zone(4500, gap).r.emw_ppg);
  /* 2. OWR with field CaCl2 */
  const owr = (o) => D.adjustOWR(Object.assign({ V1: 1000, oilPct: 68, waterPct: 17, targetOWR: 75, cacl2WtPct: 25, MW: 10, pack: { size: 50, unit: 'lb' } }, o)), p1 = owr({}), p77 = owr({ purity: 0.77 });
  near('OWR: pure salt as before', p1.r.cacl2_lb, 6620.37, 0.01); near('OWR: 77 % flake', p77.r.cacl2_lb, 6620.3667 / 0.77, 0.01); eq('OWR: bags of 77 % flake', p77.r.pack.count, 172);
  near('OWR: water balance', p77.r.freshWater_bbl + p77.r.saltWater_bbl, p77.r.waterAdd_bbl, 1e-9); near('OWR: water in the flake', p77.r.saltWater_bbl, (p77.r.cacl2_lb - p1.r.cacl2_lb) / (8.345 * 42), 0.001); eq('OWR: final mud the same', [p77.r.finalVol_bbl, p77.r.newWaterPct, p77.r.estFinalMW_ppg].join(), [p1.r.finalVol_bbl, p1.r.newWaterPct, p1.r.estFinalMW_ppg].join());
  eq('OWR: 100 % says pure', has(p1, /100 % pure salt/) && !has(p77, /100 % pure salt/), true); eq('OWR: crystallization warning only at high salinity', [25, 32, 35, 38].map((c) => has(owr({ cacl2WtPct: c }), /starts crystallization/)).join(), 'false,false,true,true'); near('OWR: crystallization point at 35 %', owr({ cacl2WtPct: 35 }).r.crystallization_F, 14.2, 0.01);
  eq('OWR: bad purity refused only when brine is made', [owr({ purity: 0 }).ok, owr({ purity: 1.2 }).ok, owr({ purity: NaN }).ok, owr({ purity: NaN, targetOWR: 85 }).ok, owr({ purity: NaN, cacl2WtPct: 0 }).ok].join(), 'false,false,false,true,true'); eq('OWR: product with too much water refused', has(owr({ purity: 0.3, cacl2WtPct: 38 }), /more water than the brine needs/), true);
  /* 3. tool joints */
  const tj = (o) => mk(3000, null, Object.assign({ od: 6.625, id: 3.25, len: 1.75, joint: 31 }, o)); eq('tool joint: normal accepted', tj({}).ok, true); near('tool joint: capacity unchanged', tj({}).r.segments[0].annCap, 0.0478855, 1e-6);
  eq('tool joint: swapped lengths, ID, OD refused', [has(tj({ len: 31, joint: 1.75 }), /swapped/), has(tj({ id: 7 }), /connection ID must be smaller/), has(tj({ od: 9 }), /connection OD does not fit/), has(tj({ od: 8.55 }), /connection OD does not fit/)].map((x, k) => x && !tj([{ len: 31, joint: 1.75 }, { id: 7 }, { od: 9 }, { od: 8.7 }][k]).ok).join(), 'true,true,true,false');
  eq('tool joint: not looked at when the correction is off', D.wellVolumes({ holes: hs, string: [{ kind: 'dp', od: 5, id: 4.276, len: 3000, tj: { od: 9, id: 9.5, len: 31, joint: 1 } }], tjOn: false, pump: { mode: 'direct', output: 0.1 }, spm: 80 }).ok, true);
  /* 4. Fann readings */
  const pl = (a, b, c, d) => D.powerLawParams({ R600: a, R300: b, R100: c, R3: d }); eq('Fann: normal and exactly twice, no message', [pl(60, 40), pl(80, 40)].map((r) => r.ok && !has(r, /more than twice/)).join(), 'true,true'); eq('Fann: more than twice warned', pl(90, 40).ok && has(pl(90, 40), /more than twice/), true);
  eq('Fann: impossible readings refused', [pl(120, 40), pl(161, 40), pl(60, 40, 200, 1)].map((r) => r.ok).join(), 'false,false,false');
  /* 9. swab: one shoe depth missing */
  const sw = (o) => D.swabSurge(Object.assign({ MW: 10, TVD: 10000, MD: 10000, bitDepth: 3000, R600: 60, R300: 40, segments: w.segments, standLen_ft: 90, secPerStand: 60, pipeEnd: 'closed' }, o)); eq('swab: one shoe depth missing is said', [{}, { shoeMD: 3000 }, { shoeTVD: 3000 }, { shoeMD: 3000, shoeTVD: 3000 }].map((o) => has(sw(o), /shoe check skipped: enter both/)).join(), 'false,true,true,false'); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
