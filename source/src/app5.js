/* Drilling Fluids App: UI part 5 (Version 3: hydrostatic pressure, ECD, bit hydraulics, Power Law pressure losses). */
(function () {
'use strict';
const A = window.DFA;
const { S, esc, fmt, parseNum, touch } = A;
const { U, N, uL, unitOf, raw, show, store, eg, workNote } = A.U;
const SAFE = DF.SAFETY;
const badge = (t, key) => '<span class="b b-' + t + '"' + (key ? ' data-hbadge="' + key + '"' : '') + '>' + t + '</span>';
const num = (t) => { const n = parseNum(t); return Number.isFinite(n) ? n : undefined; };
const row = (a, b, lab) => '<div class="res"><span>' + esc(a) + '</span><span><b>' + esc(b) + '</b> ' + (lab ? badge(lab) : '') + '</span></div>';

function defaultHyd() {
  return {
    mw: '', q: '', r600: '', r300: '', r100: '', r3: '', surfaceCase: '0',
    nozzles: '', bitDia: '', cd: '0.95', spp: '', targetDp: '', srcNote: '',
    nozCount: '3', nozGoal: 'target',
    shoeMD: '', shoeTVD: '', shoeFG: '',
    ssStand: '90', ssSec: '', ssEnd: '', ssPP: '', ssFG: ''
  };
}
function H() {
  const j = S.job;
  if (!j.hyd) j.hyd = defaultHyd();
  const h = j.hyd;
  if (h.nozCount == null) h.nozCount = '3';
  if (h.nozGoal == null) h.nozGoal = 'target';
  if (h.shoeMD == null) h.shoeMD = '';
  if (h.shoeTVD == null) h.shoeTVD = '';
  if (h.shoeFG == null) h.shoeFG = '';
  if (h.ssStand == null) h.ssStand = '90';
  if (h.ssSec == null) h.ssSec = '';
  if (h.ssEnd == null) h.ssEnd = '';
  if (h.ssPP == null) h.ssPP = '';
  if (h.ssFG == null) h.ssFG = '';
  return h;
}
function W() {
  const j = S.job;
  if (!j.well) return null;
  return j.well;
}
function hydInp(path, v, label, extra) {
  extra = extra || {};
  return '<div class="fld"><label class="lab">' + label + (extra.badge ? ' ' + extra.badge : '') + '</label>' +
    '<input class="inp" data-h="' + path + '"' + (extra.q ? ' data-q="' + extra.q + '"' : '') + ' value="' + esc(show(extra.q, v == null ? '' : v)) + '" inputmode="' + (extra.text ? 'text' : 'decimal') + '"' +
    ' aria-label="' + esc(label.replace(/<[^>]*>/g, '')) + '"' + (extra.ph ? ' placeholder="' + esc(extra.ph) + '"' : '') + '></div>';
}

/* Values the user already entered elsewhere: mud weight and Fann readings from the latest Mud Test, casing shoe from Well and volumes.
   A value typed on this screen (or saved by a release before 0.9.0) wins and is shown as typed. */
const filled = (v) => String(v == null ? '' : v).trim() !== '';
const RHEO = ['r600', 'r300', 'r100', 'r3'];
function fromTest() {
  const s = A.latestTest(); if (!s) return null;
  const f = s.fields || {}, g = (k) => (f[k] && Number.isFinite(f[k].v) ? f[k].v : undefined), t = (v) => (v === undefined ? '' : String(parseFloat(v.toPrecision(6))));
  const o = { s, mw: t(g('MW')), r600: '', r300: '', r100: '', r3: '', r6: t(g('r6')), est: false };
  if (g('r600') !== undefined && g('r300') !== undefined) { o.r600 = t(g('r600')); o.r300 = t(g('r300')); o.r100 = t(g('r100')); o.r3 = t(g('r3') !== undefined ? g('r3') : g('g10s'));
    /* the annular fit needs both low readings: with one missing, use R600 and R300 */
    if ((o.r100 === '') !== (o.r3 === '')) { o.lone = o.r100 !== '' ? 'R100' : 'R3'; o.r100 = ''; o.r3 = ''; } }
  else if (g('PV') !== undefined && g('YP') !== undefined) {
    const pv = g('PV'), t300 = pv + g('YP'), t100 = t300 - (2 / 3) * pv;
    o.r300 = t(t300); o.r600 = t(t300 + pv); o.r100 = t100 > 0 ? t(t100) : ''; o.r3 = t(g('g10s')); if (o.r3 === '' || o.r100 === '') { o.r100 = ''; o.r3 = ''; } o.est = true;
  }
  /* a 10 s gel used as R3, or an estimated R100, can cross. That is no reading error, so use R600 and R300 */
  if (o.r100 !== '' && !(Number(o.r100) > Number(o.r3)) && (o.est || g('r3') === undefined)) { o.cross = true; o.r100 = ''; o.r3 = ''; }
  return o;
}
function wellShoe() {
  const w = W(), hs = (w && w.holes) || [], cs = hs.filter((x) => (x.type === 'casing' || x.type === 'liner') && num(x.bottom) > 0);
  if (!cs.length) return null;
  const md = Math.max(...cs.map((x) => num(x.bottom))), td = Math.max(...hs.map((x) => num(x.bottom) || 0)), tvd = num(w.tvd), typed = num(w.shoeTVD);
  const auto = typed === undefined && tvd !== undefined && Math.abs(tvd - td) < 0.5;
  return { md: String(md), tvd: typed !== undefined ? String(typed) : auto ? String(md) : '', auto };
}
function hydIn() {
  const h = H(), t = fromTest(), sh = wellShoe(), o = { test: t, shoe: sh };
  o.mwAuto = !filled(h.mw) && !!t && t.mw !== ''; o.mw = o.mwAuto ? t.mw : h.mw;
  o.rheoAuto = !RHEO.some((k) => filled(h[k])) && !!t && t.r600 !== '';
  RHEO.forEach((k) => { o[k] = o.rheoAuto ? t[k] : h[k]; });
  o.r6 = o.rheoAuto ? t.r6 : '';
  o.shoeAuto = !h.shoeTyped && !filled(h.shoeTVD) && !!sh && (!filled(h.shoeMD) || num(h.shoeMD) === num(sh.md));
  /* the shoe check needs both depths: with no TVD it stays off and the screen says what is missing */
  o.shoeMD = o.shoeAuto ? (sh.tvd === '' ? '' : sh.md) : h.shoeMD; o.shoeTVD = o.shoeAuto ? sh.tvd : h.shoeTVD;
  return o;
}
/* Kept with a saved result, so that a new Mud Test marks it STALE. Only the keys the result uses. */
const LINK_ALL = ['mw', 'r600', 'r300', 'r100', 'r3', 'r6', 'shoeMD', 'shoeTVD'];
function linked(like) { const i = hydIn(), o = {}; (Array.isArray(like) ? like : like ? Object.keys(like) : LINK_ALL).forEach((k) => { o[k] = k === 'toolMw' ? toolMw().v : i[k] || ''; }); return o; }
/* Mud weight in the hole for Stuck pipe and Lost circulation: the latest Mud Test. A planned weight typed on Hydraulics and ECD is used only when there is no Mud Test. */
function toolMw() { const t = fromTest(); return t && t.mw !== '' ? { v: t.mw, test: t } : { v: H().mw || '', test: null }; }
/* what a card used, in words, and the warnings that go with it. typed = the value typed on that tool, or undefined */
function mwSource(typed, where) {
  const m = toolMw(), h = num(H().mw), v = num(m.v), d = (x) => U('density', x, 2), warns = [], differs = (a, b) => a !== undefined && b !== undefined && Math.abs(a - b) > 0.004;
  if (typed !== undefined) return { text: 'Mud weight used: ' + d(typed) + ', typed on ' + where + '.' + (differs(typed, v) && m.test ? ' ' + testName(m.test) + ' has ' + d(v) + '.' : ''), warns };
  if (v === undefined) return { text: '', warns };
  if (!m.test) return { text: 'Mud weight used: ' + d(v) + ', typed on Hydraulics and ECD.', warns };
  const age = A.ageText(m.test.s); if (age.msg) warns.push(testName(m.test) + ' ' + age.msg);
  return { text: 'Mud weight used: ' + d(v) + ', from ' + age.txt + '.' + (differs(h, v) ? ' The ' + d(h) + ' typed on Hydraulics and ECD is not used here.' : ''), warns };
}
const testName = (t) => 'Mud Test ' + t.s.n;

function getWellInfo() {
  const w = W();
  if (!A.wellCompute || !w) return { error: 'Add at least one hole interval and one drill string component on Well and volumes.' };
  if (!w.holes || !w.holes.length) return { error: 'No hole interval entered yet. Add at least one casing, liner or open hole interval on Well and volumes.' };
  if (!w.string || !w.string.length) return { error: 'No drill string component entered yet. Add at least one pipe, collar or MWD/LWD component on Well and volumes.' };
  const hasQOverride = Number.isFinite(num(H().q));
  const { res } = A.wellCompute({ ignorePump: hasQOverride });
  return res.ok ? res.r : { error: res.errors[0] || 'Check incomplete fields on Well and volumes.' };
}
/* flow rate of the pump on Well and volumes, whatever is typed here */
function wellGpm() { const w = W(); if (!A.wellCompute || !w || !w.holes || !w.holes.length || !w.string || !w.string.length) return undefined; const { res } = A.wellCompute(); return res.ok && Number.isFinite(res.r.gpm) && res.r.gpm > 0 ? res.r.gpm : undefined; }
function getWellGeom() {
  const w = W();
  if (!A.wellCompute || !w || !w.holes || !w.holes.length || !w.string || !w.string.length) return null;
  const { res } = A.wellCompute({ ignorePump: true });
  return res.ok ? res.r : null;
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
const NO_SHOE = 'The shoe fracture gradient is entered, but the casing shoe check was not run: the shoe TVD is missing. Enter it on Well and volumes, or type the shoe depths here.';
const TOOL_DP = 'String includes MWD/LWD or mud motor/RSS: the pressure drop inside the tool is not in the pressure losses. Add the value from the tool supplier to estimate the pump pressure.';
function computeHyd() {
  const h = H(), w = W(), well = getWellInfo();
  const tvd = w ? num(w.tvd) : undefined;
  const inn = hydIn(), mw = num(inn.mw);
  const { q, fromWell } = effectiveQ(h, well && !well.error ? well : null);
  const { d: bitDia, auto: bitAuto } = effectiveBitDia(h, well && !well.error ? well : null);
  const cd = num(h.cd);
  const input = {
    MW: mw, TVD: tvd, MD: well && !well.error ? well.TD : undefined, bitDepth: well && !well.error ? well.bitDepth : undefined,
    Q_gpm: q, R600: num(inn.r600), R300: num(inn.r300), R100: num(inn.r100), R3: num(inn.r3),
    surfaceCase: Number(h.surfaceCase || 0),
    segments: well && !well.error ? well.segments : [],
    components: well && !well.error ? well.components : [],
    nozzles: h.nozzles, bitDia, Cd: Number.isFinite(cd) ? cd : 0.95,
    spp: num(h.spp), targetDp: num(h.targetDp),
    shoeMD: num(inn.shoeMD), shoeTVD: num(inn.shoeTVD), shoeFG: num(h.shoeFG)
  }, res = DF.hydraulicsPowerLaw(input);
  if (res.ok && filled(h.shoeFG) && !filled(inn.shoeMD) && !filled(inn.shoeTVD)) res.warnings.unshift(NO_SHOE);
  if (res.ok && ((res.r.pipeComponents || []).some((c) => /mwd|lwd|motor|rss/i.test(c.name || '')) || (w && w.string && w.string.some((c) => c.kind === 'mwd' || c.kind === 'motor')))) res.warnings.unshift(TOOL_DP);
  return { res, input, well, tvd, mw, q, fromWell, bitDia, bitAuto, cd: Number.isFinite(cd) ? cd : 0.95 };
}

function computeSwabSurge() {
  const h = H(), inn = hydIn(), w = W(), geom = getWellGeom();
  const active = String(h.ssSec || '').trim() !== '' || String(h.ssEnd || '').trim() !== '';
  if (!active) return { active: false, res: null };
  const tvd = w ? num(w.tvd) : undefined;
  const res = DF.swabSurge({
    MW: num(inn.mw), TVD: tvd, MD: geom ? geom.TD : undefined, bitDepth: geom ? geom.bitDepth : undefined,
    R600: num(inn.r600), R300: num(inn.r300), R100: num(inn.r100), R3: num(inn.r3),
    segments: geom ? geom.segments : [],
    standLen_ft: num(h.ssStand), secPerStand: num(h.ssSec), pipeEnd: h.ssEnd,
    porePressure_ppg: num(h.ssPP), fracGrad_ppg: num(h.ssFG),
    shoeMD: num(inn.shoeMD), shoeTVD: num(inn.shoeTVD), shoeFG: num(h.shoeFG)
  });
  if (res.ok && filled(h.shoeFG) && !(num(inn.shoeMD) > 0) && !(num(inn.shoeTVD) > 0)) res.warnings.unshift(NO_SHOE); /* with one of the two, the engine says it */
  return { active: true, res };
}
function computeNozzleOpt(hyd) {
  if (!hyd || !hyd.res || !hyd.res.ok) return null;
  const h = H(), x = hyd.res.r, goal = h.nozGoal || 'target';
  const spp = num(h.spp), tdp = num(h.targetDp);
  let targetDp = null, goalLabel = '';
  if (goal === 'target') {
    if (tdp > 0) { targetDp = tdp; goalLabel = 'target ΔP bit'; }
    else return null;
  } else if (goal === 'hhp65') {
    if (spp > 0) { targetDp = 0.65 * spp; goalLabel = '65% of SPP (Max HHP)'; }
    else return { needSpp: true, goalLabel: '65% of SPP (Max HHP)' };
  } else if (goal === 'imp50') {
    if (spp > 0) { targetDp = 0.50 * spp; goalLabel = '50% of SPP (Max Impact)'; }
    else return { needSpp: true, goalLabel: '50% of SPP (Max Impact)' };
  } else if (goal === 'avail') {
    if (spp > 0) {
      const paras = x.surfaceLoss_psi + x.totalPipe_psi + x.totalAnn_psi;
      targetDp = spp - paras;
      goalLabel = 'available (SPP − ' + U('pressure', paras, 0) + ' losses)';
      if (!(targetDp > 0)) return { error: 'Parasitic losses (' + U('pressure', paras, 0) + ') already equal or exceed entered SPP (' + U('pressure', spp, 0) + '). Lower flow rate or raise allowable SPP.' };
    } else return { needSpp: true, goalLabel: 'available (SPP − losses)' };
  }
  const opt = DF.optimizeNozzles({
    Q_gpm: x.Q_gpm, MW: x.MW, targetDp_psi: targetDp,
    numNozzles: Number(h.nozCount || 3), Cd: hyd.cd,
    bitDia: hyd.bitDia, spp: spp > 0 ? spp : undefined
  });
  return { opt, goalLabel, targetDp };
}
function inputsCard() {
  const h = H(), w = W(), well = getWellInfo(), geom = getWellGeom();
  const tvdStr = w && w.tvd != null ? w.tvd : '';
  const mdWell = geom || (well && !well.error ? well : null);
  const mdText = mdWell ? U('length', mdWell.TD, 0) + ' MD' : 'not set (enter on Well and volumes)';
  const wf = wellGpm(), qAuto = !filled(h.q) && wf !== undefined;
  const wellQ = well && !well.error && Number.isFinite(well.gpm) ? U('flow', well.gpm, 1) + ' from pump rate' : 'enter ' + uL('flow') + ' or set pump rate on Well screen';
  const bitPh = mdWell && mdWell.segments && mdWell.segments.length ? 'auto: ' + raw('dia', mdWell.segments[mdWell.segments.length - 1].holeId) + ' ' + uL('dia') : eg('dia', 8.5);
  const cdStd = !Number.isFinite(num(h.cd)) || Math.abs(num(h.cd) - 0.95) < 1e-9;
  const i = hydIn(), t = i.test, sh = i.shoe, line = (a, b, id) => '<div class="res"><span>' + a + '</span><b' + (id ? ' id="' + id + '"' : '') + '>' + esc(b) + '</b></div>';
  const age = t ? A.ageText(t.s) : null, dial = (v) => (filled(v) ? v : t && (t.cross || t.lone) ? 'not used' : 'not measured');
  const anyAuto = i.mwAuto || i.rheoAuto, canUse = t && ((!i.mwAuto && t.mw !== '') || (!i.rheoAuto && t.r600 !== ''));
  const bar = () => (t ? '<div class="cap">' + (anyAuto ? 'From ' + esc(age.txt) + (i.rheoAuto && t.est ? '. Fann readings are estimated from PV and YP' + (t.r3 !== '' ? ', with the 10 s gel as R3' : '') : '') + '.' : '') + (canUse ? (anyAuto ? ' ' : '') + 'Some values below are typed here, not taken from ' + testName(t) + '.' : '') + '</div>' + (anyAuto && age.cls ? '<div class="' + age.cls + '"><span class="ic">!</span><span>This Mud Test ' + esc(age.msg) + '</span></div>' : '') +
      '<div class="btns">' + (canUse ? '<button class="btn btn-2 sm" data-hact="usetest">Use ' + testName(t) + '</button>' : '') + (anyAuto ? '<button class="btn btn-2 sm" data-hact="typetest">Type other values</button>' : '') + '</div>'
    : '<div class="note">Save a Mud Test and its mud weight and Fann readings appear here by themselves. You can also type them.</div><div class="btns"><button class="btn btn-2 sm" data-act="nav" data-screen="sample">Go to Mud Test</button></div>');
  const box = (id, html) => '<div id="' + id + '" style="display:contents">' + html + '</div>', testBar = box('hydBar', bar());
  const tvdN = num(tvdStr);

  return '<div class="card"><h2>Hydrostatic, TVD and flow</h2>' +
    testBar +
    box('hydMwBox', i.mwAuto ? line('Mud weight', U('density', num(i.mw), 2), 'hydMw') : hydInp('mw', h.mw, 'Mud weight, ' + uL('density'), { q: 'density', badge: badge('F'), ph: (unitOf('density') === 'ppg' ? 'e.g. 12.0' : eg('density', 12)) })) +
    line('Measured depth (from Well)', mdText, 'hydMdText') +
    line('TVD at TD (from Well)', tvdN !== undefined ? U('length', tvdN, 0) + ' TVD' : 'not set (enter on Well and volumes)', 'hydTvdText') +
    box('hydQBox', qAuto ? line('Flow rate (from Well)', U('flow', wf, 1), 'hydQ') + '<div class="btns"><button class="btn btn-2 sm" data-hact="typeq">Type another flow rate</button></div>' :
    (wf !== undefined ? '<div class="btns"><button class="btn btn-2 sm" data-hact="useq">Use ' + U('flow', wf, 1) + ' from Well</button></div>' : '<div class="note">Enter the flow rate or the pump strokes on Well and volumes and it appears here by itself.</div>') +
    hydInp('q', h.q, 'Flow rate, ' + uL('flow'), { q: 'flow', badge: Number.isFinite(num(h.q)) ? badge('USER', 'q') : badge('AUTO', 'q'), ph: wellQ })) +
    '<div class="cap">Hydrostatic pressure and ECD always use TVD, never MD. TVD above MD stops the calculation.</div></div>' +
    '<div class="card"><h2>Rheology (Power Law)</h2>' +
      (i.rheoAuto ? '<div id="hydRheo">' + line('R600 dial', i.r600) + line('R300 dial', i.r300) + line('R100 dial', dial(i.r100)) + line('R3 dial or initial gel', dial(i.r3)) + (i.r100 === '' ? '<div class="note" style="margin-top:8px">' + (t.cross ? 'The 10 s gel is as high as ' + (t.est ? 'the R100 estimated from PV and YP' : 'R100') + ', so the two cannot be used together. ' : '') + (t.lone ? (t.lone === 'R100' ? 'R100 was measured but R3 or the 10 s gel was not, so R100 is not used. ' : 'R3 or the 10 s gel was measured but R100 was not, so it is not used. ') : '') + 'The annulus uses R600 and R300. For a better annular result, enter Θ100 and Θ3 in the Mud Test.</div>' : '') + '</div></div>' :
      '<div class="note">Enter Fann dial readings R600 and R300; add R100 and R3 (or initial gel for R3) for the low-shear annular fit.</div>' +
      '<div class="two">' +
        hydInp('r600', h.r600, 'R600 dial', { badge: badge('L'), ph: 'e.g. 53' }) +
        hydInp('r300', h.r300, 'R300 dial', { badge: badge('L'), ph: 'e.g. 34' }) +
        hydInp('r100', h.r100, 'R100 dial (optional)', { badge: badge('L'), ph: 'e.g. 21' }) +
        hydInp('r3', h.r3, 'R3 or initial gel (optional)', { badge: badge('L'), ph: 'e.g. 8' }) +
      '</div></div>') +
    '<div class="card"><h2>Surface equipment (optional)</h2>' +
      '<div class="fld"><label class="lab" for="surfCase">Surface connection case ' + badge('STANDARD') + '</label>' +
      '<select class="sel-lg" id="surfCase" data-hsel="surfaceCase">' +
        [['0', 'None (exclude surface equipment)'], ['1', 'Case 1 (' + U('length', 2600, 0) + ' eq. of ' + U('dia', 3.826, 3) + ')'], ['2', 'Case 2 (' + U('length', 946, 0) + ' eq. of ' + U('dia', 3.826, 3) + ')'], ['3', 'Case 3 (' + U('length', 610, 0) + ' eq. of ' + U('dia', 3.826, 3) + ')'], ['4', 'Case 4 (' + U('length', 424, 0) + ' eq. of ' + U('dia', 3.826, 3) + ')']].map((o) => '<option value="' + o[0] + '"' + (String(h.surfaceCase || '0') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') +
      '</select></div><div class="cap">For kelly rigs. Top drives have no standard case (typically ' + U('length', 86, 0) + ' standpipe + ' + U('length', 86, 0) + ' hose).</div></div>' +
    '<div class="card"><h2>Casing shoe check (optional)</h2>' +
      (i.shoeAuto ? line('Shoe MD (from Well)', U('length', num(sh.md), 0), 'hydShoeMd') + line('Shoe TVD (from Well)', sh.tvd !== '' ? U('length', num(sh.tvd), 0) + (sh.auto ? ' (vertical well)' : '') : 'not set', 'hydShoeTvd') +
        (sh.tvd === '' ? '<div class="note">This well is not vertical, or its TVD is not set. Enter the casing shoe TVD on Well and volumes to run this check.</div><div class="btns"><button class="btn btn-2 sm" data-act="nav" data-screen="well">Go to Well and volumes</button></div>' : '') + '<div class="btns"><button class="btn btn-2 sm" data-hact="typeshoe">Type other shoe depths</button></div>' :
      (sh ? '<div class="btns"><button class="btn btn-2 sm" data-hact="useshoe">Use the casing shoe from Well</button></div>' : '') +
      '<div class="two">' +
        hydInp('shoeMD', h.shoeMD, 'Shoe MD, ' + uL('length'), { q: 'length', badge: badge('F'), ph: eg('length', 10786) }) +
        hydInp('shoeTVD', h.shoeTVD, 'Shoe TVD, ' + uL('length'), { q: 'length', badge: badge('F'), ph: eg('length', 10786) }) +
      '</div>') +
      hydInp('shoeFG', h.shoeFG, 'Shoe fracture gradient, ' + uL('density') + ' (optional)', { q: 'density', badge: badge('F'), ph: eg('density', 14.5) }) +
      '<div class="cap">Checks ECD and Surge EMW at the casing shoe (usually the weakest point in open hole).</div></div>' +
    '<div class="card"><h2>Bit hydraulics and nozzle optimizer (optional)</h2>' +
      hydInp('nozzles', h.nozzles, 'Nozzles, 1/32 in.', { badge: badge('F'), text: true, ph: 'e.g. 12, 12, 12 or 3x12' }) +
      '<div class="two">' +
        hydInp('bitDia', h.bitDia, 'Bit diameter, ' + uL('dia'), { q: 'dia', badge: Number.isFinite(num(h.bitDia)) ? badge('F', 'bitDia') : badge('AUTO', 'bitDia'), ph: bitPh }) +
        hydInp('cd', h.cd, 'Discharge coefficient Cd', { badge: cdStd ? badge('STANDARD', 'cd') : badge('USER', 'cd'), ph: '0.95' }) +
        hydInp('spp', h.spp, 'Surface SPP, ' + uL('pressure') + ' (optional)', { q: 'pressure', badge: badge('F'), ph: 'for %HHP / optimizer' }) +
        hydInp('targetDp', h.targetDp, 'Target ΔP bit, ' + uL('pressure') + ' (optional)', { q: 'pressure', badge: badge('TARGET'), ph: 'for required TFA' }) +
      '</div>' +
      '<div class="two">' +
        '<div class="fld"><label class="lab" for="nozCount">Optimizer jets</label><select class="sel-lg" id="nozCount" data-hsel="nozCount">' +
          ['2', '3', '4', '5', '6', '7', '8'].map((n) => '<option value="' + n + '"' + (String(h.nozCount || '3') === n ? ' selected' : '') + '>' + n + ' jets</option>').join('') +
        '</select></div>' +
        '<div class="fld"><label class="lab" for="nozGoal">Optimizer goal</label><select class="sel-lg" id="nozGoal" data-hsel="nozGoal">' +
          [['target', 'Target ΔP bit (above)'], ['hhp65', '65% of SPP (Max HHP)'], ['imp50', '50% of SPP (Max Impact)'], ['avail', 'Available (SPP − losses)']].map((o) => '<option value="' + o[0] + '"' + (String(h.nozGoal || 'target') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') +
        '</select></div>' +
      '</div><div class="cap">Suggests closest 1/32 in. nozzle sets. Enter Target ΔP bit or Surface SPP above.</div></div>' +
    '<div class="card"><h2>Swab and surge (optional)</h2>' +
      '<div class="note">Tripping pressures (works even with pumps off). Choose open end or closed end — the app does not assume one.</div>' +
      '<div class="two">' +
        hydInp('ssStand', h.ssStand, 'Stand length, ' + uL('length'), { q: 'length', badge: badge('TYPICAL'), ph: raw('length', 90) }) +
        hydInp('ssSec', h.ssSec, 'Time per stand, sec', { badge: badge('F'), ph: 'e.g. 45' }) +
      '</div>' +
      '<div class="fld"><label class="lab" for="ssEnd">Pipe end condition ' + badge('F') + '</label>' +
      '<select class="sel-lg" id="ssEnd" data-hsel="ssEnd">' +
        [['', 'Choose open end or closed end…'], ['open', 'Open end (free flow through pipe)'], ['closed', 'Closed end (float valve / plugged bit)']].map((o) => '<option value="' + o[0] + '"' + (String(h.ssEnd || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') +
      '</select></div>' +
      '<div class="two">' +
        hydInp('ssPP', h.ssPP, 'Pore pressure, ' + uL('density') + ' (optional)', { q: 'density', badge: badge('F'), ph: 'for swab margin' }) +
        hydInp('ssFG', h.ssFG, 'Fracture gradient, ' + uL('density') + ' (optional)', { q: 'density', badge: badge('F'), ph: 'for surge margin' }) +
      '</div></div>';
}

function summaryRows(x) {
  const rows = [
    ['Hydrostatic gradient', U('gradient', x.gradient_psiFt, 4)],
    ['Hydrostatic pressure (at TVD)', U('pressure', x.hydrostatic_psi, 0)],
    ['Surface equipment loss', U('pressure', x.surfaceLoss_psi, 2)],
    ['Drill-string pipe loss (Power Law)', U('pressure', x.totalPipe_psi, 2)],
    ['Annular pressure loss (Power Law)', U('pressure', x.totalAnn_psi, 2)],
    ['ECD (at TD)', U('density', x.ECD_ppg, 3)],
    ['Circulating bottomhole pressure', U('pressure', x.BHP_circ_psi, 1)]
  ];
  if (x.shoe) {
    rows.push(['ECD at casing shoe (' + U('length', x.shoe.TVD, 0) + ' TVD)', U('density', x.shoe.ECD_ppg, 3) + ' (ann loss ' + U('pressure', x.shoe.annLoss_psi, 1) + ')']);
    if (x.shoe.margin_ppg != null) rows.push(['Shoe margin below FG (' + U('density', x.shoe.FG_ppg, 2) + ')', (x.shoe.margin_ppg >= 0 ? '+' : '−') + U('density', Math.abs(x.shoe.margin_ppg), 3)]);
  }
  if (x.bit) {
    rows.push(['Bit TFA (' + x.bit.nozzleCount + ' jets)', U('area', x.bit.TFA_in2, 4)]);
    rows.push(['Nozzle jet velocity', U('velj', x.bit.jetVelocity_fps, 1)]);
    rows.push(['Bit pressure drop (Cd ' + fmt(x.bit.Cd, 2) + ')', U('pressure', x.bit.dPbit_psi, 1)]);
    rows.push(['Bit hydraulic horsepower', U('power', x.bit.HHP_bit, 1)]);
    if (x.bit.HSI != null) rows.push(['HSI (bit ' + U('dia', x.bit.bitDia_in, 3) + ')', U('hsi', x.bit.HSI, 2)]);
    rows.push(['Jet impact force', U('force', x.bit.impactForce_lbf, 0) + (x.bit.impactForce_psi != null ? ' (' + U('pressure', x.bit.impactForce_psi, 1) + ')' : '')]);
    if (x.pctHHP_ofEst != null) rows.push(['% of estimated total at bit', fmt(x.pctHHP_ofEst, 1) + ' %']);
    if (x.bit.pctHHP_bit != null) rows.push(['% of entered SPP at bit', fmt(x.bit.pctHHP_bit, 1) + ' %']);
    if (x.bit.TFA_req_in2 != null) rows.push(['Required TFA (for ' + U('pressure', x.bit.targetDp_psi, 0) + ')', U('area', x.bit.TFA_req_in2, 4)]);
  }
  rows.push(['Estimated total system pressure', U('pressure', x.totalEstLoss_psi, 1)]);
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

function nozzleOptHTML(hyd) {
  const noz = computeNozzleOpt(hyd);
  if (!noz) return '';
  if (noz.needSpp) return '<div class="card"><h2>Bit nozzle suggestions</h2><div class="note">Enter Surface SPP (' + uL('pressure') + ') to optimize for ' + esc(noz.goalLabel) + '.</div></div>';
  if (noz.error) return '<div class="card"><h2>Bit nozzle suggestions</h2><div class="warn"><span class="ic">!</span><span>' + esc(noz.error) + '</span></div></div>';
  if (!noz.opt || !noz.opt.ok) return '';
  const r = noz.opt.r;
  let h = '<div class="card"><h2>Bit nozzle suggestions (' + r.numNozzles + ' jets)</h2>' +
    '<div class="note">Goal: ' + esc(noz.goalLabel) + ' = <b>' + U('pressure', r.targetDp_psi, 0) + '</b> → Required TFA <b>' + U('area', r.TFA_req_in2, 4) + '</b> (Cd ' + fmt(r.Cd, 2) + ').</div>';
  h += r.options.map((o) => '<div class="res"><span><b>' + esc(o.text) + '</b> /32 in.' + (unitOf('dia') === 'mm' ? ' (' + o.nozzles.map((z) => fmt(z * 25.4 / 32, 1)).join(', ') + ' mm)' : '') + '<br><span class="cap">TFA ' + U('area', o.TFA_in2, 4) + ', ΔP ' + U('pressure', o.dPbit_psi, 0) +
    (o.pctSPP != null ? ' (' + fmt(o.pctSPP, 1) + '% SPP)' : '') + ', Vj ' + U('velj', o.jetVelocity_fps, 0) +
    (o.HSI != null ? ', HSI ' + (unitOf('hsi') === 'hp/in²' ? fmt(o.HSI, 2) : U('hsi', o.HSI, 2)) : '') + '</span></span>' +
    '<button class="btn btn-2 sm" data-hact="usenozzles" data-noz="' + esc(o.text) + '">Use</button></div>').join('');
  noz.opt.warnings.forEach((t) => { h += '<div class="warn"><span class="ic">!</span><span>' + esc(t) + A.why(t) + '</span></div>'; });
  h += '</div>';
  return h;
}
function swabSummaryRows(x) {
  const rows = [
    ['Peak pipe speed (1.5× avg)', U('vel', x.vMax_fpm, 1) + ' (avg ' + N('vel', x.vAvg_fpm, 1) + ')'],
    ['Pipe end condition', x.pipeEnd === 'closed' ? 'Closed end (metal + capacity)' : 'Open end (metal only)'],
    ['Swab / surge pressure (±ΔP)', '±' + U('pressure', x.swabSurge_psi, 1) + ' (±' + U('density', x.dEMW_ppg, 3) + ')'],
    ['Swab EMW / BHP (pulling out)', U('density', x.swabEMW_ppg, 3) + ' (' + U('pressure', x.swabBHP_psi, 0) + ')'],
    ['Surge EMW / BHP (running in)', U('density', x.surgeEMW_ppg, 3) + ' (' + U('pressure', x.surgeBHP_psi, 0) + ')']
  ];
  if (x.offBottom) rows.push(['At the ' + x.offBottom.at + ', ' + U('length', x.offBottom.MD, 0) + ' MD: swab / surge EMW', N('density', x.offBottom.swabEMW_ppg, 3) + ' / ' + U('density', x.offBottom.surgeEMW_ppg, 3)]);
  if (x.swabMargin_ppg != null) rows.push(['Swab margin above pore pressure (' + U('density', x.porePressure_ppg, 2) + ')', (x.swabMargin_ppg >= 0 ? '+' : '−') + U('density', Math.abs(x.swabMargin_ppg), 3)]);
  if (x.surgeMargin_ppg != null) rows.push(['Surge margin below frac gradient (' + U('density', x.fracGrad_ppg, 2) + ')', (x.surgeMargin_ppg >= 0 ? '+' : '−') + U('density', Math.abs(x.surgeMargin_ppg), 3)]);
  if (x.minSafeSecPerStand != null) rows.push(['Minimum safe trip time' + ({ pp: ' (limit: pore pressure)', fg: ' (limit: fracture gradient at ' + (x.offBottom ? 'the ' + x.offBottom.at : 'TD') + ')', shoe: ' (limit: casing shoe)' }[x.minSafeLimit] || ''), '≥ ' + fmt(x.minSafeSecPerStand, 0) + ' sec/stand']);
  if (x.shoe) rows.push(['Casing shoe Swab / Surge EMW (' + U('length', x.shoe.TVD, 0) + ' TVD)', N('density', x.shoe.swabEMW_ppg, 3) + ' / ' + U('density', x.shoe.surgeEMW_ppg, 3)]);
  return rows;
}
function mwWindowSVG(x, ssRes) {
  if (!x) return '';
  const ss = ssRes && ssRes.ok ? ssRes.r : null;
  const h = H(), pp = num(h.ssPP), fgTD = num(h.ssFG), fgShoe = x.shoe && x.shoe.FG_ppg;
  const fg = (fgTD > 0 && fgShoe > 0) ? Math.min(fgTD, fgShoe) : (fgTD > 0 ? fgTD : (fgShoe > 0 ? fgShoe : null));
  const pts = [
    { v: x.MW, lbl: 'MW', c: 'mw', row: 0 },
    { v: x.ECD_ppg, lbl: 'ECD', c: 'ecd', row: 1 }
  ];
  if (x.shoe) pts.push({ v: x.shoe.ECD_ppg, lbl: 'Shoe', c: 'shoe', row: 0 });
  if (ss) {
    const q = ss.offBottom || ss; pts.push({ v: q.swabEMW_ppg, lbl: 'Swab', c: 'swab', row: 1 });
    pts.push({ v: q.surgeEMW_ppg, lbl: 'Surge', c: 'surge', row: 0 });
  }
  if (pp > 0) pts.push({ v: pp, lbl: 'PP', c: 'lim', row: 0 });
  if (fg > 0) pts.push({ v: fg, lbl: 'FG', c: 'lim', row: 1 });
  const vals = pts.map((p) => p.v);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const span = Math.max(hi - lo, 0.4);
  lo -= span * 0.2; hi += span * 0.2;
  const x0 = 20, x1 = 340, Wb = x1 - x0, barY = 54, barH = 18;
  const xOf = (v) => x0 + ((v - lo) / (hi - lo)) * Wb;
  let g = '<rect x="' + x0 + '" y="' + barY + '" width="' + Wb + '" height="' + barH + '" rx="4" fill="var(--w-swab)" fill-opacity="0.18" stroke="currentColor" stroke-opacity="0.25"/>';
  if (pp > 0) {
    const xp = xOf(pp);
    g += '<rect x="' + x0 + '" y="' + barY + '" width="' + Math.max(0, xp - x0).toFixed(1) + '" height="' + barH + '" rx="3" fill="var(--w-lim)" fill-opacity="0.28"/>';
  }
  if (fg > 0) {
    const xf = xOf(fg);
    g += '<rect x="' + xf.toFixed(1) + '" y="' + barY + '" width="' + Math.max(0, x1 - xf).toFixed(1) + '" height="' + barH + '" rx="3" fill="var(--w-lim)" fill-opacity="0.28"/>';
  }
  // Highlight circulating MW -> ECD span
  const xMw = xOf(x.MW), xEcd = xOf(x.ECD_ppg);
  g += '<rect x="' + Math.min(xMw, xEcd).toFixed(1) + '" y="' + (barY + 4) + '" width="' + Math.max(2, Math.abs(xEcd - xMw)).toFixed(1) + '" height="' + (barH - 8) + '" fill="var(--w-ecd)" fill-opacity="0.65" rx="2"/>';
  /* the marks stay at their value; names that would touch are moved apart and joined to their mark by a thin line */
  const GAP = 38, spread = (a) => { const q = a.slice().sort((m, n) => m.v - n.v), n = q.length, f = [], b = [];
    q.forEach((p, k) => { f[k] = k ? Math.max(xOf(p.v), f[k - 1] + GAP) : xOf(p.v); }); for (let k = n - 1; k >= 0; k--) b[k] = k < n - 1 ? Math.min(xOf(q[k].v), b[k + 1] - GAP) : xOf(q[k].v);
    q.forEach((p, k) => { p.x = (f[k] + b[k]) / 2; }); if (n) { const over = Math.max(0, q[n - 1].x - x1), under = Math.max(0, x0 - q[0].x); q.forEach((p) => { p.x += under - over; }); } };
  spread(pts.filter((p) => p.row === 0)); spread(pts.filter((p) => p.row !== 0));
  pts.forEach((p) => {
    const xp = xOf(p.v), up = p.row === 0, c = 'var(--w-' + p.c + ')';
    const ly = up ? barY - 14 : barY + barH + 22, vy = up ? barY - 26 : barY + barH + 34;
    g += '<path d="M' + xp.toFixed(1) + ' ' + (up ? barY + barH + 3 : barY - 3) + 'V' + (up ? barY - 3 : barY + barH + 3) + '" fill="none" stroke="' + c + '" stroke-width="2.2"/><path d="M' + xp.toFixed(1) + ' ' + (up ? barY - 3 : barY + barH + 3) + 'L' + p.x.toFixed(1) + ' ' + (up ? barY - 11 : barY + barH + 11) + '" fill="none" stroke="' + c + '" stroke-width="1"/>';
    g += '<text class="wl" x="' + p.x.toFixed(1) + '" y="' + ly + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + c + '">' + esc(p.lbl) + '</text>';
    g += '<text class="wl" x="' + p.x.toFixed(1) + '" y="' + vy + '" text-anchor="middle" font-size="9" fill="currentColor">' + N('density', p.v, 2) + '</text>';
  });
  return '<div class="card"><h2>Mud weight window (' + uL('density') + ')</h2>' +
    '<svg viewBox="0 0 360 114" role="img" aria-label="Mud weight window chart" style="width:100%;height:auto;display:block">' + g + '</svg>' +
    '<div class="cap">Green = safe operating window; red zones = below Pore Pressure (kick/swab) or above Fracture Gradient (losses).</div></div>';
}
function swabSurgeHTML() {
  const ss = computeSwabSurge();
  if (!ss.active) return '';
  if (!ss.res.ok) {
    return '<div class="card"><h2>Swab and surge</h2>' + ss.res.errors.map((e) => '<div class="warn"><span class="ic">!</span><span>' + esc(e) + '</span></div>').join('') + '</div>';
  }
  const x = ss.res.r;
  let h = '<div class="card"><h2>Swab and surge</h2>' +
    '<div><div class="big">±' + U('density', x.dEMW_ppg, 3) + '</div><div class="note">Swab ' + N('density', x.swabEMW_ppg, 3) + ' / Surge ' + U('density', x.surgeEMW_ppg, 3) + ' at ' + U('length', x.TVD, 0) + ' TVD</div></div>' +
    '<div>' + swabSummaryRows(x).map((r) => row(r[0], r[1])).join('') + '</div>';
  h += '<div class="cap" style="margin-top:8px"><b>Annular trip intervals</b></div>' +
    x.annSegments.map((s) => '<div class="res"><span>' + esc(N('length', s.from, 0) + '–' + U('length', s.to, 0) + ', ' + s.label) + ' ' + regimeBadge(s.regime) + '<br><span class="cap">' + U('vel', s.vel_fpm, 1) + ', μe ' + fmt(s.mu_cP, 1) + ' cP, Re ' + fmt(s.Re, 0) + '</span></span><b>±' + U('pressure', s.dP_psi, 1) + '</b></div>').join('');
  (x.offBottom ? ss.res.warnings.slice().sort((a, b) => /^The bit is off bottom/.test(b) - /^The bit is off bottom/.test(a)) : ss.res.warnings).forEach((t) => { h += '<div class="' + (/^STOP/.test(t) ? 'stop' : /^(Pipe end|Method):/.test(t) ? 'warn est' : 'warn') + '"><span class="ic">!</span><span>' + esc(t) + A.why(t) + '</span></div>'; });
  h += '<div class="safe"><span class="ic">i</span><span>' + esc(SAFE) + '</span></div>' +
    '<div class="btns"><button class="btn" data-hact="saveswab">Save swab & surge to results</button>' + A.shareBtn('swab') + '</div>';
  if (S.notice && S.notice.screen === 'swab') h += '<div class="okb"><span class="ic">✓</span><span>' + esc(S.notice.text) + '</span></div>';
  h += '</div>';
  return h;
}

function resultsHTML() {
  const hyd = computeHyd();
  const { res, well } = hyd;
  const ssHtml = swabSurgeHTML();
  if (well && well.error) {
    return '<div class="card"><h2>Result</h2><div class="' + (/yet/.test(well.error) ? 'info' : 'stop') + '"><span class="ic">' + (/yet/.test(well.error) ? 'i' : '!') + '</span><span>' + esc(well.error) + '</span></div>' +
      '<div class="btns"><button class="btn btn-2" data-act="nav" data-screen="well">Go to Well and volumes</button></div></div>' + ssHtml;
  }
  if (!res.ok) {
    return '<div class="card"><h2>Result</h2>' + res.errors.map((e) => '<div class="stop"><span class="ic">!</span><span>' + esc(e) + '</span></div>').join('') +
      '<div class="note">Depth, TVD, casing shoe and pump rate come from <b>Well and volumes</b>. Mud weight and Fann readings come from <b>Mud Test</b>.</div></div>' + ssHtml;
  }
  const x = res.r;
  const hero = (n) => A.hero({ label: 'ECD at ' + U('length', x.TVD, 0) + ' TVD', tag: 'Quick estimate', big: U('density', x.ECD_ppg, 3), warnings: n,
    keys: [['Hydrostatic', U('pressure', x.hydrostatic_psi, 0)], ['Annular loss', U('pressure', x.totalAnn_psi, 2)], ['Circulating BHP', U('pressure', x.BHP_circ_psi, 1)]] });
  let h = '<div class="card"><h2>Hydrostatic and ECD</h2>' +
    '<div>' + summaryRows(x).map((r) => row(r[0], r[1])).join('') + '</div>';
  res.warnings.forEach((t) => { h += '<div class="' + (/^STOP/.test(t) ? 'stop' : /^Quick estimate/.test(t) ? 'warn est' : 'warn') + '"><span class="ic">!</span><span>' + esc(t) + A.why(t) + '</span></div>'; });
  h += '<div class="safe"><span class="ic">i</span><span>' + esc(SAFE) + '</span></div>' +
    '<div class="btns"><button class="btn" data-hact="save">Save to results</button>' + A.shareBtn('hyd') + '<button class="btn btn-2" data-hact="working">' + (S.showWorking ? 'Hide the working' : 'Show the working') + '</button></div>';
  if (S.notice && S.notice.screen === 'hyd') h += '<div class="okb"><span class="ic">✓</span><span>' + esc(S.notice.text) + '</span></div>';
  h += '</div>';

  h += mwWindowSVG(x, computeSwabSurge().res);
  h += nozzleOptHTML(hyd);

  h += '<div class="card"><h2>Annular loss breakdown</h2>' +
    x.annSegments.map((s) => '<div class="res"><span>' + esc(N('length', s.from, 0) + '–' + U('length', s.to, 0) + ', ' + s.label) + ' ' + regimeBadge(s.regime) + '<br><span class="cap">' + U('vel', s.vel_fpm, 1) + ' (Vc ' + N('vel', s.vc_fpm, 1) + ', Qc ' + U('flow', s.qc_gpm, 0) + '), μe ' + fmt(s.mu_cP, 1) + ' cP, Re ' + fmt(s.Re, 0) + '</span></span><b>' + U('pressure', s.dP_psi, 1) + '</b></div>').join('') +
    '<div class="res"><b>Total annular loss</b><b>' + U('pressure', x.totalAnn_psi, 1) + '</b></div></div>';

  if (x.pipeComponents.length) {
    h += '<div class="card"><h2>Drill-string loss breakdown</h2>' +
      x.pipeComponents.map((c) => '<div class="res"><span>' + esc(c.name) + ' ' + regimeBadge(c.regime) + '<br><span class="cap">' + U('length', c.len, 0) + ', ' + U('vel', c.vel_fpm, 1) + ' (Vc ' + N('vel', c.vc_fpm, 1) + ', Qc ' + U('flow', c.qc_gpm, 0) + '), μe ' + fmt(c.mu_cP, 1) + ' cP, Re ' + fmt(c.Re, 0) + '</span></span><b>' + U('pressure', c.dP_psi, 1) + '</b></div>').join('') +
      '<div class="res"><b>Total pipe loss</b><b>' + U('pressure', x.totalPipe_psi, 1) + '</b></div></div>';
  }
  h += A.hcResults() + ssHtml;
  if (S.showWorking) {
    h += '<div class="card"><h2>The working</h2><div class="wk">' + esc(workNote() + workingText(x)) + '</div>' + '</div>';
  }
  return hero((h.match(/class="(warn|stop)"/g) || []).length) + h; /* every warning on this page, hole cleaning and swab and surge too; the fixed method notes (est) are not counted */
}

function hydScreen() {
  return '<div class="col">' + inputsCard() + A.hcCard() + '</div><div class="col" id="hydResults">' + resultsHTML() + '</div>';
}
function refresh() {
  const el = document.getElementById('hydResults');
  if (el) el.innerHTML = resultsHTML();
  const h = H(), well = getWellInfo(), geom = getWellGeom();
  const mdWell = geom || (well && !well.error ? well : null);
  const mdEl = document.getElementById('hydMdText');
  if (mdEl) mdEl.textContent = mdWell ? U('length', mdWell.TD, 0) + ' MD' : 'not set (enter on Well and volumes)';
  const setBadge = (k, t) => { const b = document.querySelector('[data-hbadge="' + k + '"]'); if (b) { b.textContent = t; b.className = 'b b-' + t; } };
  setBadge('q', Number.isFinite(num(h.q)) ? 'USER' : 'AUTO');
  setBadge('bitDia', Number.isFinite(num(h.bitDia)) ? 'F' : 'AUTO');
  const cdStd = !Number.isFinite(num(h.cd)) || Math.abs(num(h.cd) - 0.95) < 1e-9;
  setBadge('cd', cdStd ? 'STANDARD' : 'USER');
  const bd = document.querySelector('[data-h="bitDia"]');
  if (bd) bd.placeholder = mdWell && mdWell.segments && mdWell.segments.length ? 'auto: ' + raw('dia', mdWell.segments[mdWell.segments.length - 1].holeId) + ' ' + uL('dia') : eg('dia', 8.5);
}

/* the casing shoe used, on the saved ECD and swab and surge results */
function addShoe(add, id, sh, inn) {
  if (sh) { add(id + '.shoe', 'Casing shoe' + (inn.shoeAuto ? ' (from Well)' : ''), U('length', sh.MD, 0) + ' MD, ' + U('length', sh.TVD, 0) + ' TVD', 'F'); }
  if (num(H().shoeFG) > 0) add(id + '.shoeFG', 'Shoe fracture gradient' + (sh ? '' : ' (not used, no shoe TVD)'), U('density', num(H().shoeFG), 2), 'F');
}
function saveHyd() {
  const { res } = computeHyd(); if (!res.ok) return;
  const x = res.r, h = H(), inputs = {};
  const add = (id, name, text, label) => { inputs[id] = { id, name, q: 'text', v: null, u: '', text, label: label || 'F', rev: 0 }; };
  const inn = hydIn(), src = (a) => (a ? ' (' + testName(inn.test) + ')' : '');
  add('h.mw', 'Mud weight' + src(inn.mwAuto), U('density', x.MW, 2), 'F');
  add('h.tvd', 'TVD at TD', U('length', x.TVD, 0), 'F');
  if (x.MD) add('h.md', 'MD at TD', U('length', x.MD, 0), 'F');
  add('h.q', 'Flow rate', U('flow', x.Q_gpm, 1), num(h.q) ? 'USER' : 'C');
  add('h.rheo', 'Power Law rheology' + src(inn.rheoAuto), 'R600 ' + x.rheology.R600 + ', R300 ' + x.rheology.R300 + (x.rheology.R100 ? ', R100 ' + x.rheology.R100 + ', R3 ' + x.rheology.R3 : ' (annulus uses R600/R300)'), 'L');
  if (x.surface) add('h.surf', 'Surface equipment', 'Case ' + x.surface.caseNum + ' (' + U('length', x.surface.eqLen_ft, 0) + ' eq. of ' + U('dia', x.surface.id_in, 3) + ')', 'STANDARD');
  addShoe(add, 'h', x.shoe, inn);
  if (num(h.spp) > 0) add('h.spp', 'Surface SPP', U('pressure', num(h.spp), 0), 'F');
  if (num(h.targetDp) > 0) add('h.target', 'Target ΔP bit', U('pressure', num(h.targetDp), 0), 'TARGET');
  if (x.bit) add('h.bit', 'Bit nozzles', x.bit.nozzles.join(', ') + '/32 in., Cd ' + fmt(x.bit.Cd, 2), Math.abs(x.bit.Cd - 0.95) < 1e-9 ? 'STANDARD' : 'USER');
  const rec = {
    id: 'calc_' + A.pad(++S.job.seq.calc, 4), t: new Date().toISOString(), status: 'current', history: [],
    tab: 'hyd', title: 'Hydraulics and ECD (Power Law)', type: 'hydraulics.powerLaw', formulaVersion: '1.2',
    inputs, constants: Object.assign({}, S.job.constants, { hydroK: 0.052, bitK: 12031, cd: x.bit ? x.bit.Cd : 0.95 }),
    tableVersions: { pipe: 'M-I Mud Manual Rev. A-0, Tables 2 to 6', hydraulics: 'API RP 13D / M-I Ch. 5 (Power Law)' },
    flaggedRows: [], results: x, display: { head: { big: U('density', x.ECD_ppg, 3), note: 'ECD at ' + U('length', x.TVD, 0) + ' TVD (quick estimate)' }, rows: summaryRows(x) },
    warnings: res.warnings, safety: SAFE, rounding: { note: 'Full precision stored; values are rounded only when shown.' },
    linked: linked(LINK_ALL.filter((k) => k !== 'r6')), hydSnapshot: JSON.parse(JSON.stringify({ hyd: h, well: S.job.well || {} }))
  };
  S.job.calculations.push(window.DFA.mark(rec)); S.selCalc = rec.id; touch();
  S.notice = { screen: 'hyd', text: 'Saved to results as ' + rec.id + '. If you change the well, TVD or hydraulics inputs later, the saved result shows STALE: save it again to update.' };
}

/* clear typed values so that the Mud Test is used, but only where the test has a value */
function useTest() {
  const h = H(), t = fromTest(); if (!t) return;
  if (t.mw !== '') h.mw = '';
  if (t.r600 !== '') RHEO.forEach((k) => { h[k] = ''; });
  h.srcNote = '';
}
/* start from the Mud Test values, then the user edits them */
function typeTest() { const h = H(), i = hydIn(); if (i.mwAuto) h.mw = i.mw; if (i.rheoAuto) RHEO.forEach((k) => { h[k] = i[k]; }); h.srcNote = ''; }

function onInput(ev) {
  const t = ev.target; if (!t.dataset || t.dataset.h === undefined) return;
  const k = t.dataset.h, v = store(t.dataset.q, t.value);
  H()[k] = v; if (k === 'mw' || k === 'r600' || k === 'r300') H().srcNote = '';
  touch(); refresh();
}
function swabSnap() {
  const h = H(), w = W();
  return {
    mw: h.mw, r600: h.r600, r300: h.r300, r100: h.r100, r3: h.r3,
    shoeMD: h.shoeMD, shoeTVD: h.shoeTVD, shoeFG: h.shoeFG,
    ssStand: h.ssStand, ssSec: h.ssSec, ssEnd: h.ssEnd, ssPP: h.ssPP, ssFG: h.ssFG,
    well: w ? { tvd: w.tvd, holes: w.holes, string: w.string, tjOn: w.tjOn } : {}
  };
}
function saveSwab() {
  const ss = computeSwabSurge(); if (!ss.active || !ss.res || !ss.res.ok) return;
  const x = ss.res.r, inputs = {};
  const add = (id, name, text, label) => { inputs[id] = { id, name, q: 'text', v: null, u: '', text, label: label || 'F', rev: 0 }; };
  const inn = hydIn(), src = (a) => (a ? ' (' + testName(inn.test) + ')' : '');
  add('s.mw', 'Mud weight' + src(inn.mwAuto), U('density', x.MW, 2), 'F');
  add('s.tvd', 'TVD at TD', U('length', x.TVD, 0), 'F');
  if (x.MD) add('s.md', 'MD at TD', U('length', x.MD, 0), 'F');
  add('s.trip', 'Tripping speed', U('length', x.standLen_ft, 0) + ' stand in ' + fmt(x.secPerStand, 0) + ' sec (' + x.pipeEnd + ' end)', 'F');
  add('s.rheo', 'Power Law rheology' + src(inn.rheoAuto), 'R600 ' + x.rheology.R600 + ', R300 ' + x.rheology.R300 + (x.rheology.R100 ? ', R100 ' + x.rheology.R100 + ', R3 ' + x.rheology.R3 : ' (annulus uses R600/R300)'), 'L');
  if (x.porePressure_ppg != null) add('s.pp', 'Pore pressure', U('density', x.porePressure_ppg, 2), 'F');
  if (x.fracGrad_ppg != null) add('s.fg', 'Fracture gradient', U('density', x.fracGrad_ppg, 2), 'F');
  addShoe(add, 's', x.shoe, inn);
  const rec = {
    id: 'calc_' + A.pad(++S.job.seq.calc, 4), t: new Date().toISOString(), status: 'current', history: [],
    tab: 'hyd', title: 'Swab and surge', type: 'hydraulics.swabSurge', formulaVersion: '1.2',
    inputs, constants: Object.assign({}, S.job.constants, { hydroK: 0.052, peakFactor: 1.5 }),
    tableVersions: { pipe: 'M-I Mud Manual Rev. A-0, Tables 2 to 6', hydraulics: 'M-I Ch. 5 pp. 5.30–5.31 (Power Law)' },
    flaggedRows: [], results: x, display: { head: { big: '±' + U('density', x.dEMW_ppg, 3), note: 'Swab ' + N('density', x.swabEMW_ppg, 3) + ' / Surge ' + U('density', x.surgeEMW_ppg, 3) }, rows: swabSummaryRows(x) },
    warnings: ss.res.warnings, safety: SAFE, rounding: { note: 'Full precision stored; values are rounded only when shown.' },
    linked: linked(LINK_ALL.filter((k) => k !== 'r6')), swabSnapshot: JSON.parse(JSON.stringify(swabSnap()))
  };
  S.job.calculations.push(window.DFA.mark(rec)); S.selCalc = rec.id; touch();
  S.notice = { screen: 'swab', text: 'Saved to results as ' + rec.id + '. If you change the well, TVD or tripping inputs later, the saved result shows STALE: save it again to update.' };
}

function onClick(ev) {
  const t = ev.target.closest ? ev.target.closest('[data-hact]') : null; if (!t) return;
  const a = t.dataset.hact;
  if (a === 'save') { saveHyd(); A.persist(); A.render(); }
  else if (a === 'saveswab') { saveSwab(); A.persist(); A.render(); }
  else if (a === 'usenozzles') { H().nozzles = t.dataset.noz || ''; touch(); A.render(); }
  else if (a === 'typeq') { H().q = String(parseFloat(wellGpm().toPrecision(6))); touch(); A.render(); const e = document.querySelector('[data-h="q"]'); if (e) { e.focus(); e.select(); } }
  else if (a === 'useq') { H().q = ''; touch(); A.render(); }
  else if (a === 'usetest') { useTest(); touch(); A.render(); }
  else if (a === 'typetest') { typeTest(); touch(); A.render(); }
  else if (a === 'useshoe') { H().shoeMD = ''; H().shoeTVD = ''; delete H().shoeTyped; touch(); A.render(); }
  else if (a === 'typeshoe') { const sh = hydIn().shoe; Object.assign(H(), { shoeTyped: true, shoeMD: sh.md, shoeTVD: sh.tvd }); touch(); A.render(); const e = document.querySelector('[data-h="shoeMD"]'); if (e) { e.focus(); e.select(); } }
  else if (a === 'working') { S.showWorking = !S.showWorking; A.render(); }
}
function onChange(ev) {
  const t = ev.target; if (!t.dataset) return;
  /* a typed mud weight or flow rate was emptied: show the automatic value again. Only that line is redrawn, so the next box keeps the focus. */
  if ((t.dataset.h === 'mw' && hydIn().mwAuto) || (t.dataset.h === 'q' && !filled(H().q) && wellGpm() !== undefined)) {
    const d = document.createElement('div'); d.innerHTML = inputsCard(); const put = (id) => { const a = document.getElementById(id), b = d.querySelector('#' + id); if (a && b) a.innerHTML = b.innerHTML; };
    put(t.dataset.h === 'mw' ? 'hydMwBox' : 'hydQBox'); if (t.dataset.h === 'mw') setTimeout(() => put('hydBar'), 300); /* later: a tap on a button of this bar must still arrive */
    return;
  }
  if (t.dataset.hsel === undefined) return;
  H()[t.dataset.hsel] = t.value; touch(); refresh();
}
document.addEventListener('input', onInput);
document.addEventListener('change', onChange);
document.addEventListener('click', onClick);
A.hydScreen = hydScreen; A.hydRefresh = refresh; A.hydCompute = computeHyd; A.swabCompute = computeSwabSurge; A.swabSnap = swabSnap; A.hydIn = hydIn; A.toolMw = toolMw; A.mwSource = mwSource; A.linked = linked; A.testName = testName;
A.saversOf5 = { hyd: saveHyd, swab: saveSwab };
})();
