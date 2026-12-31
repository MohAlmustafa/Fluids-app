/* Drilling Fluids App: UI part 3 (screens, events, exports, start-up). */
(function () {
'use strict';
const A = window.DFA;
const { S, FIELDS, store, esc, fmt, pad, entry, val, setValue, onInput, commit, changeUnit, touch, persist, newJob, field, ws, TABS } = A;
const C = DF.C, UN = A.U, { U, uL } = A.U;

const NAV = [['job', 'Job setup', 'Job'], ['sample', 'Mud Test', 'Mud Test'], ['well', 'Well and volumes', 'Well'], ['hyd', 'Hydraulics and ECD', 'ECD'], ['solids', 'Solids analysis', 'Solids'], ['results', 'Results and export', 'Results']];
const TOOLS = [['mud', 'Mud math', 'Weight-up, dilution, mixing, brine, slug, OWR, pilot test, contamination'], ['hole', 'Stuck pipe', 'Likely cause, free point, pull needed, soak pill'], ['loss', 'Lost circulation', 'Loss rate, zone strength, LCM pill, plugs, squeeze limit'], ['kill', 'Kill sheet', 'Kill mud weight, pump pressures, strokes, barite'], ['ref', 'Reference & units', 'Unit converter, salt tables, pipe and casing sizes'], ['learn', 'Learning', 'Lessons with pictures, graphs, calculations and a quiz']];
const TITLES = { tools: 'Other tools', learn: 'Learning', hole: 'Stuck pipe', kill: 'Kill sheet', loss: 'Lost circulation', job: 'Job setup', sample: 'Mud Test', well: 'Well and volumes', hyd: 'Hydraulics and ECD', mud: 'Mud math', solids: 'Solids analysis', ref: 'Reference & units', results: 'Results and export' };
A.titles = TITLES;
function applyTheme() {
  const pref = (S.prefs && S.prefs.theme) || 'light';
  const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? '#151F2B' : '#FFFFFF';
}
const warnBox = (t) => '<div class="' + (/^STOP/.test(t) ? 'stop' : 'warn') + '"><span class="ic">!</span><span>' + esc(t) + A.why(t) + '</span></div>';
const infoBox = (t) => '<div class="info"><span class="ic">i</span><span>' + t + '</span></div>';
const card = (h, b) => '<div class="card"><h2>' + h + '</h2>' + b + '</div>';

/* shown only when something is wrong: a job that cannot be saved must never be silent */
function savedChip() { return S.saved === false ? '<span class="chip chip-warn">Not saved: storage unavailable. Export the job file now.</span>' : ''; }
function backupChip() {
  const t = S.prefs.lastExport[ws()]; if (!t) return '<span class="chip chip-warn">Backup due: no job file yet</span>';
  const d = Math.floor((Date.now() - new Date(t).getTime()) / 864e5);
  return d >= 1 ? '<span class="chip chip-warn">Backup due: last job file ' + d + ' day' + (d > 1 ? 's' : '') + ' ago</span>' : '<span class="chip">Backed up today</span>';
}
/* one line drawing per screen, 24 x 24 */
const ICONS = { kill: 'M4 9h16v6H4zM7 5v14M17 5v14M12 9V4M9 4h6M12 15v5', learn: 'M12 6C10 4 7 4 3 4.500V19c4-.5 7 0 9 2 2-2 5-2.500 9-2V4.500C17 4 14 4 12 6zM12 6v15', job: 'M4 8h16v12H4zM9 8V5h6v3M4 13h16', sample: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9', well: 'M12 2v3M7 5h10M8 5v11M16 5v11M8 16l4 5 4-5M12 5v11', hyd: 'M4 17a8.5 8.5 0 1 1 16 0M12 15l4-6M12 15h.01', hole: 'M12 3v9M8 6h8M5 12h14v4H5zM9 16v5M15 16v5', loss: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11zM12 11v5M10 14l2 2 2-2', mud: 'M5 3h14v18H5zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01', solids: 'M4 18l5-8 4 5 2-3 5 6zM7 6h.01M12 4h.01M17 7h.01', ref: 'M4 4h7a1 1 0 0 1 1 1v15a2 2 0 0 0-2-2H4zM20 4h-7a1 1 0 0 0-1 1v15a2 2 0 0 1 2-2h6z', results: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7', tools: 'M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v6H4zM14 15h6v6h-6z',
  moon: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19' };
const icon = (k) => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[k] + '"/></svg>';
function shell(body) {
  const item = (n) => '<div class="nav-i' + (S.screen === n[0] ? ' on' : '') + '" data-act="nav" data-screen="' + n[0] + '" role="button" tabindex="0">' + icon(n[0]) + n[1] + '</div>';
  const inTools = S.screen === 'tools' || TOOLS.some((n) => n[0] === S.screen);
  const rail = NAV.map(item).join('') + '<div class="nav-h">Other tools</div>' + TOOLS.map(item).join('');
  const tabs = NAV.concat([['tools', '', 'Other tools']]).map((n) => '<div class="tab' + (S.screen === n[0] || (n[0] === 'tools' && inTools) ? ' on' : '') + '" data-act="nav" data-screen="' + n[0] + '" role="button" tabindex="0">' + icon(n[0]) + n[2] + '</div>').join('');
  const dark = document.documentElement.dataset.theme === 'dark', name = dark ? 'Switch to light' : 'Switch to dark';
  return '<div class="app"><nav class="rail" aria-label="Screens"><div class="brand">Drilling Fluids App</div>' + rail + '</nav><div class="main"><div class="top"><h1 class="title">' + TITLES[S.screen] + '</h1>' +
    '<button class="hb" data-act="theme" data-th="' + (dark ? 'light' : 'dark') + '" aria-label="' + name + '" title="' + name + '">' + icon(dark ? 'sun' : 'moon') + '</button></div>' +
    '<div class="status" id="chipSaved">' + savedChip() + '</div>' +
    '<div class="body">' + body + '</div></div><div class="tabs">' + tabs + '</div></div>';
}
function toolsScreen() {
  return '<div class="tools">' + TOOLS.map((n) => '<div class="tool" data-act="nav" data-screen="' + n[0] + '" role="button" tabindex="0">' + icon(n[0]) + '<b>' + n[1] + '</b><span class="note">' + n[2] + '</span></div>').join('') + '</div>';
}

/* ---------- screens ---------- */
function savedJobsCard() {
  const w = ws(), list = S.jobLists[w] || [];
  const mudNames = { water: 'WBM', oil: 'OBM', synthetic: 'SBM', brine: 'Brine' };
  const rows = list.map((j) => {
    const active = S.job && j.id === S.job.id;
    const lbl = j.label || 'Untitled job';
    const meta = (mudNames[j.mud && j.mud.type] || 'WBM') + ' · ' + ((j.calculations && j.calculations.length) || 0) + ' calcs · ' + new Date(j.modified || j.created).toLocaleDateString();
    return '<div class="li' + (active ? ' sel' : '') + '">' +
      '<span><b>' + esc(lbl) + '</b> ' + (active ? '<span class="st st-cur">ACTIVE</span>' : '') + '<br><span class="cap">' + esc(meta) + '</span></span>' +
      '<span class="btns">' +
        (!active ? '<button class="link" data-act="switchjob" data-id="' + esc(j.id) + '">Open</button>' : '') +
        (list.length > 1 ? '<button class="link" data-act="deljob" data-id="' + esc(j.id) + '">Delete</button>' : '') +
      '</span></div>';
  }).join('');
  return card('Saved jobs (' + list.length + ')',
    '<div class="lst">' + rows + '</div>' +
    '<div class="btns"><button class="btn btn-2 sm" data-act="addjob">Add new job</button><button class="btn btn-2 sm" data-act="clonejob">Clone current</button></div>' +
    '<div class="cap">All jobs stay on this device.</div>');
}
function jobScreen() {
  const j = S.job, types = [['water', 'Water-based'], ['oil', 'Oil-based'], ['synthetic', 'Synthetic'], ['brine', 'Brine']];
  const left = card('Job', '<div class="fld"><label class="lab" for="jobLabel">Job label <span class="b b-USER">USER</span></label><div class="row"><input class="inp" id="jobLabel" data-jl="1" value="' + esc(j.label) + '" placeholder="JOB-0417" autocomplete="off"></div>' + '</div>') +
    savedJobsCard() +
    card('Mud system', '<div class="pills" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));overflow:visible">' + types.map((t) => '<span class="pill' + (j.mud.type === t[0] ? ' on' : '') + '" style="text-align:center" data-act="mudtype" data-t="' + t[0] + '" role="button" tabindex="0">' + t[1] + '</span>').join('') + '</div>' +
      field('V1', 'Active volume') + field('pit', 'Pit capacity (optional, used for the volume check)'));
  const right = UN.unitsCard() +
    card('Light or dark', '<div class="seg" role="group" aria-label="Light or dark" style="align-self:flex-start">' + [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']].map((t) => '<span class="' + (((S.prefs && S.prefs.theme) || 'light') === t[0] ? 'on' : '') + '" data-act="theme" data-th="' + t[0] + '" role="button" tabindex="0">' + t[1] + '</span>').join('') + '</div><div class="cap">Auto follows your phone or laptop.</div>') +
    card('Constants and limits', '<div class="res"><span>Water factor (fixed)</span><b>8.345 lb/gal per kg/l</b></div><div class="two">' + field('age.warn', 'Mud Test age warning') + field('age.strong', 'Strong warning') + '</div>') +
    card('Pack sizes', '<div class="two">' + field('pack.barite', 'Barite bag') + field('pack.hematite', 'Hematite bag') + field('pack.caco3', 'Calcium carbonate bag') + field('pack.other', 'Other agent bag') + field('pack.sack', 'Sack') + field('pack.drum', 'Liquid drum') + field('pack.salt', 'Salt bag') + '</div><div class="note">Tap a size or its unit to change it. A changed pack is marked USER.</div>') +
    '<div class="btns"><button class="btn" data-act="exportjob">Export job file</button><button class="btn btn-2" data-act="importjob">Import job file</button><button class="btn btn-2" data-act="newjob">Reset current job</button></div><div class="cap">Reset current job empties this job only. To keep it and start another, use Add new job.</div><input type="file" id="importFile" accept=".json,.dfjob,.dfjob.json,application/json" class="hidden">' +
    '<div class="cap" id="appVersion">App version ' + A.APP_VERSION + '</div>' +
    (S.notice && S.notice.screen === 'job' ? '<div class="' + (S.notice.bad ? 'stop' : 'okb') + '"><span class="ic">' + (S.notice.bad ? '!' : '✓') + '</span><span>' + esc(S.notice.text) + '</span></div>' : '');
  return '<div class="col">' + left + '</div><div class="col">' + right + '</div>';
}

function sampleWarnHTML() {
  const o = val('s.oil'), w = val('s.water'), s = val('s.solids');
  if (o === undefined || w === undefined || s === undefined) return '';
  const sum = o + w + s; return Math.abs(sum - 100) > 2 ? warnBox('Retort sum is ' + fmt(sum, 0) + '% (oil ' + fmt(o, 0) + ', water ' + fmt(w, 0) + ', solids ' + fmt(s, 0) + '). The tolerance is 2%. Recheck the readings before running solids analysis.') : '<div class="okb"><span class="ic">✓</span><span>Retort sum is ' + fmt(sum, 0) + '%.</span></div>';
}
/* PV = R600 - R300 and YP = R300 - PV, written into their own boxes while the readings are typed.
   Only an empty box, or one that still holds the number filled here, is written: a typed value stays.
   all = false (when a form is opened) fills empty boxes only. Nothing is filled when YP would be below zero. */
function fillPV(all) {
  const a = val('s.r600'), b = val('s.r300'), good = a != null && b != null && a >= b && 2 * b >= a, out = { 's.PV': a - b, 's.YP': 2 * b - a };
  const near = (x, y) => x != null && y != null && Math.abs(x - y) < 1e-6, auto = S.pvAuto = Object.assign({}, S.pvAuto);
  Object.keys(out).forEach((id) => {
    const v = val(id), mine = v == null || near(v, auto[id]);
    if (good && (v == null || (all && mine))) { setValue(id, parseFloat(out[id].toPrecision(8)), DF.UNITS[FIELDS[id].q].canon); auto[id] = val(id); }
    else if (good && !all && near(v, out[id])) auto[id] = v;
    else if (!good && all && mine && v != null) { onInput(id, ''); commit(id); delete auto[id]; }
    else if (!mine) delete auto[id];
    const el = document.querySelector('[data-reg="' + id + '"]'); if (el && all) el.value = entry(id).text;
  });
}
function sampleFannHTML() {
  const r600 = val('s.r600'), r300 = val('s.r300'), r6 = val('s.r6'), r3 = val('s.r3');
  const bits = []; let bad = r600 != null && r300 != null && r600 < r300 ? 'The 600 reading is lower than the 300 reading. Check both.' : '';
  if (r600 != null && r300 != null && r600 > r300) {
    const pv = r600 - r300, yp = r300 - pv, av = r600 / 2;
    bits.push('PV ' + fmt(pv, 1) + ' cP, YP ' + U('yp', yp, 1) + ', AV ' + fmt(av, 1) + ' cP'); if (yp < 0) bad = 'YP is below zero. Check the 600 and 300 readings.';
    const tp = val('s.PV'), ty = val('s.YP'); if (!bad && ((tp != null && Math.abs(tp - pv) > 1.01) || (ty != null && Math.abs(ty - yp) > 1.01))) bad = 'The PV or YP in the boxes does not match the 600 and 300 readings. Hydraulics and ECD uses the readings.';
  }
  if (r6 != null && r3 != null) bits.push('LSYP (2·Θ3−Θ6) ' + U('yp', 2 * r3 - r6, 1));
  const w = bad ? warnBox(bad) : ''; if (!bits.length) return w;
  return w + '<div class="info"><span class="ic">i</span><span>Derived from 6-speed Fann: <b>' + esc(bits.join(' · ')) + '</b></span></div>';
}
function sampleLimeHTML() {
  const pm = val('s.Pm'), pf = val('s.Pf'), w = val('s.water');
  const obm = S.job.mud.type === 'oil' || S.job.mud.type === 'synthetic';
  if (pm == null) return '';
  if (obm) {
    return '<div class="res"><span>Excess lime (OBM: 1.295 × Pom)</span><b>' + U('conc', 1.295 * pm, 2) + '</b></div><div class="cap">Pom = mL of 0.1 N H₂SO₄ per 1 mL mud (half the titration volume of a 2 mL sample, API RP 13B-2).</div>';
  }
  if (pf != null && w != null) {
    const ex = 0.26 * (pm - (w / 100) * pf);
    return '<div class="res"><span>Excess lime (WBM: 0.26 × (Pm − Fw·Pf))</span><b>' + U('conc', Math.max(0, ex), 2) + '</b></div><div class="cap">API RP 13B-1 (0.02 N H₂SO₄ per mL sample; Fw = retort water fraction ' + fmt(w / 100, 2) + ').</div>';
  }
  return '';
}
function sampleScreen() {
  if (S.testView === 'graphs' && S.job.samples.length) return A.testTabs() + A.graphsView();
  fillPV(false);
  const n = (S.sampleEdit ? S.job.samples.find((x) => x.id === S.sampleEdit).n : S.job.seq.sample + 1);
  const retortSum = (val('s.oil') || 0) + (val('s.water') || 0) + (val('s.solids') || 0);
  const obm = S.job.mud.type === 'oil' || S.job.mud.type === 'synthetic';
  const left = card('Mud Test ' + n, '<div class="fld"><label class="lab" for="sTime">Test time <span class="b b-F">F</span></label><div class="row"><input class="inp" id="sTime" type="datetime-local" data-stime="1" value="' + esc(S.sampleTime) + '"></div>' +
      '<div class="note">Age counts from this time. A warning shows after ' + fmt(val('age.warn') || 12, 0) + ' hr and a strong warning after ' + fmt(val('age.strong') || 24, 0) + ' hr.</div></div>' +
      '<div class="two">' + field('s.depth', 'Depth (MD)') + field('s.temp', 'Test temperature') + '</div>') +
    card('Mud weight, viscosity & 6-speed Fann', '<div class="two">' + field('s.MW') + field('s.fv', 'Funnel viscosity') + '</div>' +
      '<div class="cap">Hydraulics and ECD takes the mud weight and Fann readings from the latest saved Mud Test. PV and YP are filled for you from the 600 and 300 readings.</div>' +
      '<div class="two">' + field('s.r600', 'Θ600 (600 rpm)') + field('s.r300', 'Θ300 (300 rpm)') + field('s.r200', 'Θ200 (200 rpm)') + field('s.r100', 'Θ100 (100 rpm)') + field('s.r6', 'Θ6 (6 rpm)') + field('s.r3', 'Θ3 (3 rpm)') + '</div>' +
      '<div id="sampleFann">' + sampleFannHTML() + '</div>' +
      '<div class="two">' + field('s.PV') + field('s.YP') + field('s.g10s') + field('s.g10m') + field('s.g30m') + field('s.MBT') + '</div>' +
      (!obm ? '<div class="fld" style="opacity:.6"><div class="lab">Electrical stability</div><div class="note">Not used for ' + (S.job.mud.type === 'brine' ? 'brine' : 'water-based mud') + '.</div></div>' : field('s.ES', 'Electrical stability', { note: 'Test at the same temperature each time. ES is a field check of emulsion stability, not a quality guarantee.' })));
  const right = card('Retort & sand', '<div class="two">' + field('s.oil') + field('s.water') + field('s.solids') + '<div class="fld"><div class="lab">Sum</div><div class="row"><div class="inp" id="retortSum" style="font-weight:700">' + (retortSum ? fmt(retortSum, 0) + ' %' : '—') + '</div></div></div></div>' + field('s.sand', 'Sand content') + '<div id="sampleWarn">' + sampleWarnHTML() + '</div>') +
    card('Filtration & chemistry (API RP 13B)', '<div class="two">' + field('s.flApi') + field('s.flHthp') + field('s.cake') + field('s.pH') + field('s.Pf') + field('s.Mf') + field('s.Pm', obm ? 'Pom (mL 0.1 N / mL mud)' : 'Pm alkalinity') + field('s.Ca') + '</div><div id="sampleLime">' + sampleLimeHTML() + '</div>') +
    card('Chloride', '<div class="seg" style="align-self:flex-start"><span class="' + (S.basis === 'filtrate' ? 'on' : '') + '" data-act="basis" data-b="filtrate" role="button" tabindex="0">Filtrate</span><span class="' + (S.basis === 'whole' ? 'on' : '') + '" data-act="basis" data-b="whole" role="button" tabindex="0">Whole mud</span></div>' +
      field('s.Cl', 'Chloride (basis: mg/l of ' + (S.basis === 'filtrate' ? 'filtrate' : 'whole mud') + ')') + infoBox('Water-based mud uses mg/l of filtrate. For oil-based and synthetic mud, switch to whole mud and enter the whole-mud titration. Each calculation states which one it used.')) +
    '<div class="btns"><button class="btn" data-act="savesample">' + (S.sampleEdit ? 'Update Mud Test' : 'Save Mud Test') + '</button><button class="btn btn-2" data-act="clearsample">Clear form</button></div>' +
    (S.notice && S.notice.screen === 'sample' ? '<div class="' + (S.notice.bad ? 'stop' : 'okb') + '"><span class="ic">' + (S.notice.bad ? '!' : '✓') + '</span><span>' + esc(S.notice.text) + '</span></div>' : '') +
    (S.job.samples.length ? card('Saved Mud Tests', '<div class="lst">' + S.job.samples.map((s) => { const a = A.ageText(s); return '<div class="li"><span><b>Mud Test ' + s.n + '</b> <span class="cap">' + esc(new Date(s.time).toLocaleString()) + ', ' + esc(a.txt.split(', ')[1]) + '</span></span><span class="btns"><button class="link" data-act="editsample" data-id="' + s.id + '">Edit</button><button class="link" data-act="usesample" data-id="' + s.id + '">Use in solids</button><button type="button" class="link" data-share="test" data-id="' + s.id + '">Share</button></span></div>'; }).join('') + '</div>') : '');
  return A.testTabs() + '<div class="col">' + left + '</div><div class="col">' + right + '</div>';
}

function packSelect() {
  const ag = A.dryAgent(), e = entry('pack.' + ag.key), cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const bagLabel = (ag.key === 'other' ? 'Agent bag' : cap(ag.short) + ' bag') + (Number.isFinite(e.v) ? ' (' + e.text + ' ' + e.u + ')' : ' (size not set: enter it below)');
  const sk = entry('pack.sack');
  return '<div class="fld"><label class="lab" for="packSel">Pack</label><select class="sel-lg" id="packSel" data-pack="1">' +
    [['bag', bagLabel], ['sack', 'Sack (' + sk.text + ' ' + sk.u + ')'], ['none', 'No pack']].map((p) => '<option value="' + p[0] + '"' + (S.packChoice === p[0] ? ' selected' : '') + '>' + esc(p[1]) + '</option>').join('') + '</select></div>' + (ag.key === 'other' && S.packChoice === 'bag' ? field('pack.other', 'Bag size for this agent (your choice)', { note: 'Set only by you. It is kept for next time.' }) : '');
}
const saltOpts = (pre, cur) => { const L = DF.TABLES.meta.filter((m) => m.available), o = (m) => '<option value="' + pre + m.key + '"' + (cur === pre + m.key ? ' selected' : '') + '>' + esc(m.name + ' (' + m.formula + ')') + '</option>'; return [L.filter((m) => !m.supplement).map(o).join(''), L.filter((m) => m.supplement).map(o).join('')]; };
const saltNote = (k) => { const m = DF.saltInfo(k), R = DF.TABLES[k], t = R[R.length - 1]; return (m.supplement ? '<span class="b b-TYPICAL">TYPICAL</span> ' : '') + esc(m.name) + '. Range ' + R[0][0] + ' to ' + t[0] + ' % w/w, up to ' + U('density', t[2], 2) + '; no extrapolation.'; };
function agentSelect(dryOnly, capText, labelText) {
  const so = saltOpts('salt:', S.agent);
  return '<div class="fld"><label class="lab" for="agentSel">' + esc(labelText || 'Weighting agent') + '</label><select class="sel-lg" id="agentSel" data-agent="1"><optgroup label="Dry weighting materials">' +
    A.AGENTS.map((a) => '<option value="' + a.key + '"' + (S.agent === a.key ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</optgroup>' +
    (dryOnly ? '' : '<optgroup label="Soluble salts (clear fluid)">' + so[0] + '</optgroup><optgroup label="Bromides and formates">' + so[1] + '</optgroup>') + '</select>' +
    '<div class="cap">' + esc(capText || (dryOnly ? 'Dump and weight uses dry agents only. A salt dissolves, so its volume is not additive.' : 'Magnesium chloride, potassium acetate, cesium formate and zinc bromide blends are not offered: there is no reliable table for them yet.')) + '</div></div>';
}
function mudScreen() {
  const T = TABS[A.curTab()];
  const pills = Object.keys(TABS).filter((k) => k !== 'solids' && k !== 'weightUpSalt').map((k) => '<span class="pill' + (S.tab === k ? ' on' : '') + '" data-act="tab" data-tab="' + k + '" role="button" tabindex="0">' + TABS[k].name + '</span>').join('');
  let inputs = '<div class="note">' + esc(T.desc) + '</div>';
  if (S.tab === 'weightUp' || S.tab === 'dump') {
    inputs += agentSelect(S.tab === 'dump');
    if (A.isSalt()) {
      const m = DF.saltInfo(A.saltKey());
      inputs += field('V1', 'Initial volume of fluid') + field('W1', 'Initial density', { note: 'Fresh water is ' + U('density', 8.345, 3) + '. A brine of the same salt that is on the table also works.' }) + field('W2', 'Target density') +
        field('wu.purity', 'Salt purity', { note: 'The table is at 100% purity. A lower purity raises the quantity.' }) +
        '<div class="note">Bag size: ' + esc(entry('pack.salt').text + ' ' + entry('pack.salt').u) + ' (set on Job setup). ' + saltNote(m.key) + '</div>';
    } else {
      inputs += field('V1') + field('W1') + field('W2') + field(A.agentSgId(), 'Specific gravity of ' + A.agentShort(), { note: A.dryAgent().note }) +
        packSelect();
    }
  } else if (S.tab === 'dilution') A.autoDiluent(), inputs += field('V1') + field('W1') + field('W2') + field('Wd', 'Diluent density', { note: 'Fresh water ' + U('density', 8.345, 3) + '. For oil-based mud the app starts with a base oil of ' + U('density', 7, 1) + ': enter the density of your base oil.' });
  else if (S.tab === 'mix') {
    inputs += warnBox('Mix only muds of the same type. Never mix an oil-based or synthetic mud with a water-based mud: the mixture gets very thick and the emulsion breaks.') + '<div class="seg" style="align-self:flex-start"><span class="' + (S.mixMode === 'final' ? 'on' : '') + '" data-act="mixmode" data-m="final" role="button" tabindex="0">Final weight</span><span class="' + (S.mixMode === 'target' ? 'on' : '') + '" data-act="mixmode" data-m="target" role="button" tabindex="0">Volume needed</span></div>' +
      '<div class="two">' + field('mix.V1', 'Volume of mud 1') + field('mix.W1', 'Weight of mud 1') + (S.mixMode === 'final' ? field('mix.V2', 'Volume of mud 2') : field('mix.Wt', 'Target weight')) + field('mix.W2', 'Weight of mud 2') + '</div>' +
      (S.mixMode === 'final' ? field('mix.dV', 'Volume contraction', { note: 'Zero for muds of the same type. Enter a value for brines or muds of different salinity.' }) : '');
  } else if (S.tab === 'brine') {
    const m = DF.saltInfo(S.brineSalt), bo = saltOpts('', S.brineSalt);
    inputs += '<div class="fld"><label class="lab" for="brineSel">Salt</label><select class="sel-lg" id="brineSel" data-brinesalt="1"><optgroup label="Common salts">' + bo[0] + '</optgroup><optgroup label="Bromides and formates">' + bo[1] + '</optgroup>' + '</select></div>' +
      field('brine.d', 'Target brine density') + field('brine.V', 'Volume required') + '<div class="two">' + field('brine.purity', 'Salt purity') + field('brine.T', 'Temperature (optional)') + '</div>' +
      '<div class="note">Bag size: ' + esc(entry('pack.salt').text + ' ' + entry('pack.salt').u) + ' (set on Job setup). ' + saltNote(m.key) + '</div>';
  } else if (S.tab === 'slug') {
    const hasDp = S.job.well && S.job.well.string && S.job.well.string.some((c) => c.kind === 'dp' && A.parseNum(c.id) > 0);
    inputs += '<div class="seg" style="align-self:flex-start"><span class="' + (S.slugMode === 'volume' ? 'on' : '') + '" data-act="slugmode" data-m="volume" role="button" tabindex="0">Find slug volume</span><span class="' + (S.slugMode === 'dryPipe' ? 'on' : '') + '" data-act="slugmode" data-m="dryPipe" role="button" tabindex="0">Find dry pipe</span></div>' +
      '<div class="two">' + field('W1', 'Active mud weight') + field('slug.Ws', 'Slug weight') + '</div>' +
      (S.slugMode === 'dryPipe' ? field('slug.vol', 'Slug volume pumped') : field('slug.Ldry', 'Desired dry pipe length')) +
      field('slug.pipeId', 'Drill pipe ID') +
      (hasDp ? '<div class="btns"><button class="btn btn-2 sm" data-act="slugpipe">Use top drill pipe ID from Well screen</button></div>' : '') +
      agentSelect(true, 'Choose the weighting material used to build the slug (e.g., calcium carbonate in reservoir sections, barite, hematite, or custom SG).', 'Weighting material (for building slug)') +
      field(A.agentSgId(), 'Weighting material SG (for building slug)', { note: A.dryAgent().note }) +
      packSelect();
  } else if (S.tab === 'owr') {
    const hasSamples = S.job.samples && S.job.samples.length > 0;
    inputs += (hasSamples ? '<div class="btns"><button class="btn btn-2 sm" data-act="owrsample">Fill oil, water & MW from latest Mud Test</button></div>' : '') + fillNotes('owr') +
      field('V1', 'Initial mud volume') +
      '<div class="two">' + field('owr.oil', 'Current retort oil') + field('owr.water', 'Current retort water') + '</div>' +
      '<div class="two">' + field('owr.target', 'Target oil % of liquid (OWR)') + field('owr.cacl2', 'CaCl2 WPS % (if lowering OWR)') + '</div>' +
      field('owr.purity', 'CaCl2 purity (if lowering OWR)', { note: 'From the product data sheet. Flake is usually about 77%, pellets about 94%.' }) +
      '<div class="two">' + field('W1', 'Current mud weight (optional)') + field('sol.rhoOil', 'Base oil density') + '</div>';
  } else if (S.tab === 'contam') {
    const K = DF.CONTAM[S.conType];
    inputs += '<div class="fld"><label class="lab" for="conType">Contaminant</label><select class="sel-lg" id="conType" data-contype="1">' + Object.keys(DF.CONTAM).map((k) => '<option value="' + k + '"' + (S.conType === k ? ' selected' : '') + '>' + esc(DF.CONTAM[k].name) + '</option>').join('') + '</select><div class="cap">' + esc(K.signs) + '</div></div>' +
      (S.job.mud.type === 'water' || S.job.mud.type === 'brine' ? '' : warnBox('This job is set to oil-based or synthetic mud. These treatments are for water-based mud only.')) +
      (S.job.samples.length && ['cement', 'gypsum', 'carbonate'].includes(S.conType) ? '<div class="btns"><button class="btn btn-2 sm" data-act="consample">Fill from latest Mud Test</button></div>' : '') +
      fillNotes('contam') +
      '<div class="two">' + field('V1', 'Active system volume') + field('con.water') + T.inputs().map((i) => field(i, undefined, i === 'con.HCO3' ? { ph: 'optional' } : undefined)).join('') + '</div>' +
      (S.conType === 'gypsum' ? '<div class="cap">Keep 150 to 200 mg/l free calcium in the mud.</div>' : S.conType === 'carbonate' ? '<div class="cap">Leave 20 mmol/l (1,200 mg/l) of carbonate in the mud. The pH decides between lime and gypsum.</div>' : S.conType === 'cement' ? '<div class="cap">Pm and Pf in mL of 0.02 N sulfuric acid per mL.</div>' : '') +
      (K.reagents.length > 1 ? '<div class="fld"><label class="lab" for="conReagent">Treatment product</label><select class="sel-lg" id="conReagent" data-conreagent="1">' + K.reagents.map((k) => '<option value="' + k + '"' + (T.reagent() === k ? ' selected' : '') + '>' + esc(DF.REAGENTS[k]) + '</option>').join('') + '</select></div>' : '') +
      '<div class="two" id="conPurity">' + T.products().map((k) => field('pur.' + k)).join('') + '</div><div class="note">Sack size: ' + esc(entry('pack.sack').text + ' ' + entry('pack.sack').u) + ' (set on Job setup). Use the purity from the product data sheet.</div>';
  } else if (S.tab === 'pilot') {
    inputs += '<div class="seg" style="align-self:flex-start"><span class="' + (S.pilotMode === 'dry' ? 'on' : '') + '" data-act="pilotmode" data-m="dry" role="button" tabindex="0">Dry additive (g)</span><span class="' + (S.pilotMode === 'liquid' ? 'on' : '') + '" data-act="pilotmode" data-m="liquid" role="button" tabindex="0">Liquid additive (mL)</span></div>' +
      '<div class="two">' + field('pilot.amt', S.pilotMode === 'liquid' ? 'Lab addition (mL)' : 'Lab addition (g)') + field('pilot.labVol', 'Lab sample volume (mL)') + '</div>' +
      field('V1', 'Active system volume (optional, for total sacks/drums)');
  }
  const left = card(T.title, inputs);
  return '<div class="pills" style="width:100%">' + pills + '</div><div class="col">' + left + '</div><div class="col" id="results">' + A.resultsHTML(A.curTab()) + '</div>';
}

function solidsScreen() {
  const samples = S.job.samples, cur = A.currentSample();
  const sys = [['water', 'Water-based'], ['oil', 'Oil-based'], ['synthetic', 'Synthetic']];
  let inputs = '<div class="fld"><label class="lab" for="solSample">Mud Test</label><select class="sel-lg" id="solSample" data-solsample="1"><option value="">No Mud Test (typed values)</option>' + samples.map((s) => '<option value="' + s.id + '"' + (cur && cur.id === s.id ? ' selected' : '') + '>Mud Test ' + s.n + '</option>').join('') + '</select></div>' +
    fillNotes('solids') +
    '<div class="pills">' + sys.map((s) => '<span class="pill' + (s[0] === S.solSys ? ' on' : '') + '" data-act="solsys" data-s="' + s[0] + '" role="button" tabindex="0">' + s[1] + '</span>').join('') + '</div>';
  {
    inputs += '<div class="two">' + field('sol.MW') + field('sol.Cl') + '</div>' + infoBox(S.solSys === 'water' ? 'Chloride basis: mg/l of filtrate (water-based).' : 'Chloride basis: mg/l of WHOLE MUD (titrate the whole mud, not the filtrate). Salt is taken as CaCl2.') +
      '<div class="two">' + field('sol.oil') + field('sol.water') + field('sol.solids') + '</div><div class="cap">Retort solids are shown for comparison and are not used in the calculation.</div>' +
      '<div class="fld"><div class="lab">Barite density ' + (S.hgsMode === 'override' ? '<span class="b b-USER">USER</span>' : '<span class="b b-STANDARD">STANDARD</span>') + '</div><div class="seg" style="align-self:flex-start"><span class="' + (S.hgsMode === 'registered' ? 'on' : '') + '" data-act="hgs" data-m="registered" role="button" tabindex="0">Registered product</span><span class="' + (S.hgsMode === 'override' ? 'on' : '') + '" data-act="hgs" data-m="override" role="button" tabindex="0">Override</span></div>' +
      (S.hgsMode === 'override' ? '<div class="row"><input class="inp" data-reg="sol.rhoHGSo" value="' + esc(entry('sol.rhoHGSo').text) + '" aria-label="Barite density override" inputmode="decimal"><div class="unit fixed">' + esc(UN.label(entry('sol.rhoHGSo').u)) + '</div></div><div class="note">This calculation overrides the registered barite (' + fmt((val('sg') || 4.2), 2) + ' SG = ' + U('density', (val('sg') || 4.2) * C.PPG_PER_SG, 3) + ') with your value. The product is unchanged; tap Registered product to switch back.</div>'
        : '<div class="note">Registered barite: ' + fmt(val('sg') || 4.2, 2) + ' SG = ' + U('density', (val('sg') || 4.2) * C.PPG_PER_SG, 3) + ' (from Mud math).</div>') + '</div>' +
      '<div class="two">' + field('sol.rhoOil') + field('sol.rhoLGS') + '</div><div class="cap">LGS density ' + U('density', 21.7, 1) + ' is SG 2.6, the usual value.</div>';
  }
  const bent = S.solSys === 'water' ? card('Bentonite and drill solids', '<div class="two">' + field('sol.MBT') + field('sol.cecDS') + '</div>' + field('sol.cecB')) : '';
  return '<div class="col">' + card('Inputs', inputs) + bent + '</div><div class="col" id="results">' + A.resultsHTML('solids') + '</div>';
}

const fillNotes = (tab) => '<div id="fillNotes" style="display:contents">' + fillText(tab) + '</div>'; /* refreshed while typing */
const fillText = (tab) => A.fillInfo(tab).map((x) => (x.chip ? '<div class="note">' + esc(x.chip) + '</div>' : warnBox(x.warn))).join('');
function diffCard() {
  const p = S.recompute; if (!p) return '';
  const old = (S.job.calculations.find((c) => c.id === p.id) || {}).fromTest;
  const rows = p.rows.map((r) => '<span>' + esc(r.label) + '</span><span>' + fmt(r.before, r.dp) + '</span><b>' + fmt(r.after, r.dp) + '</b><span>' + (Number.isFinite(r.before) && Number.isFinite(r.after) ? (r.after - r.before >= 0 ? '+' : '−') + fmt(Math.abs(r.after - r.before), r.dp) : '—') + '</span>').join('');
  return card('Recompute preview', '<div class="note">' + (p.changed.length ? p.changed.map((c) => esc(c.name) + ': ' + esc(c.before) + ' → ' + esc(c.after)).join('; ') + '. ' : '') + 'Nothing is saved until you confirm; the old result stays in the history.</div>' + (old ? '<div class="note">Some values came from a Mud Test. If that test was edited, or a newer one was saved, ' + (p.tab === 'solids' ? 'open Solids analysis and choose the Mud Test again' : 'open Mud math and fill from the latest Mud Test') + ' first, then recompute.</div>' : '') +
    (p.res.ok ? '<div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:6px 8px;font-size:13px;font-variant-numeric:tabular-nums"><b class="cap">Value</b><b class="cap">Before</b><b class="cap">After</b><b class="cap">Change</b>' + rows + '</div><div class="btns"><button class="btn" data-act="confirmrecompute" data-id="' + p.id + '">Confirm recompute</button><button class="btn btn-2" data-act="cancelrecompute">Cancel</button></div>' : p.res.errors.map((e) => '<div class="stop"><span class="ic">!</span><span>' + esc(e) + '</span></div>').join('') + '<div class="btns"><button class="btn btn-2" data-act="cancelrecompute">Cancel</button></div>'));
}
function resultsScreen() {
  const calcs = S.job.calculations;
  const stale = calcs.filter((c) => A.isStale(c));
  const sel = calcs.find((c) => c.id === S.selCalc) || calcs[calcs.length - 1];
  const list = calcs.length ? '<div class="lst">' + calcs.slice().reverse().map((c) => { const st = A.isStale(c); return '<div class="li' + (sel && sel.id === c.id ? ' sel' : '') + '" data-act="selcalc" data-id="' + c.id + '" role="button" tabindex="0"><span><b>' + esc(c.title) + '</b><br><span class="cap">' + esc(new Date(c.t).toLocaleTimeString()) + (c.warnings && c.warnings.length ? ', ' + c.warnings.length + ' warning' + (c.warnings.length > 1 ? 's' : '') : '') + '</span></span><span class="st ' + (st ? 'st-old' : 'st-cur') + '">' + (st ? 'STALE' : 'CURRENT') + '</span></div>'; }).join('') + '</div>' : '<div class="note">No saved calculations yet. Use Save to results on any calculation.</div>';
  let left = card('Calculations in this job', (stale.length ? warnBox(stale.length + ' calculation' + (stale.length > 1 ? 's' : '') + ' changed after being calculated. The result shown is a snapshot. Recompute to use the new values, or keep the snapshot.') + '<div class="btns">' + stale.filter((c) => !c.wellSnapshot && !c.hydSnapshot && !c.swabSnapshot && !c.hcSnapshot && !c.stuckSnapshot && !c.lossSnapshot && !c.killSnapshot).map((c) => '<button class="btn" data-act="recompute" data-id="' + c.id + '">Recompute ' + esc(c.title) + '</button>').join('') + '</div>' : '') + list) + diffCard();
  if (sel) {
    const st = A.isStale(sel);
    left += '<div class="card"' + (st ? ' style="opacity:.9"' : '') + '><h2>' + esc(sel.title) + (st ? ', snapshot ' + esc(new Date(sel.t).toLocaleTimeString()) : '') + '</h2><div>' +
      (A.newerTest(sel) ? '<div class="note">' + esc(A.newerTest(sel)) + '</div>' : '') +
      Object.values(sel.inputs).map((i) => '<div class="res"><span>' + esc(i.name) + '</span><span><b>' + esc(i.text + ' ' + i.u) + '</b>' + (i.label === 'C' ? '' : ' <span class="b b-' + i.label + '">' + i.label + '</span>') + '</span></div>').join('') +
      (sel.display ? sel.display.rows.map((r) => '<div class="res"><span>' + esc(r[0]) + '</span><span><b>' + esc(r[1]) + '</b></span></div>').join('') : '') + '</div>' +
      (A.oldEcd(sel) ? warnBox(A.oldEcd(sel)) : '') + (sel.warnings || []).map(warnBox).join('') + (sel.safety ? '<div class="safe"><span class="ic">i</span><span>' + esc(sel.safety) + '</span></div>' : '') + '<div class="btns">' + A.shareBtn('saved', sel.id) + '</div></div>';
  }
  const base = (S.job.label || 'JOB').replace(/[^\w\-]+/g, '-') + '_' + new Date().toISOString().slice(0, 10);
  const right = card('Export', '<div class="safe"><span class="ic">i</span><span>Engineering calculation for review, not an approved procedure. Final decisions rest with the approved program, company procedures and responsible drilling personnel.</span></div>' +
      '<div class="btns"><button class="btn" data-act="exportpdf">PDF calculation sheet</button><button class="btn btn-2" data-act="exportxlsx">Excel export</button><button class="btn btn-2" data-act="exportjob">Job file (.dfjob.json)</button></div>' +
      '<div class="fld"><div class="lab">File name</div><div class="inp" style="font-size:14px;overflow-wrap:anywhere">' + esc(base) + '.dfjob.json</div>' + '</div>' +
      '<div class="note">Reports use a neutral layout with no company branding. Stale results are printed with their snapshot time and a STALE mark.</div>') +
    card('Backup', '<div id="chipBackup">' + backupChip() + '</div><div class="res"><span>Persistent storage</span><b>' + (S.persistent === true ? 'On' : S.persistent === false ? 'Not granted' : 'Unknown') + '</b></div><div class="res"><span>Last job file</span><b>' + (S.prefs.lastExport[ws()] ? new Date(S.prefs.lastExport[ws()]).toLocaleString() : 'Never') + '</b></div>' +
      warnBox('This device holds the only copy of the job. Only the job file can bring it back: a PDF or Excel file cannot. Export the job file after major changes.') + '<div class="btns"><button class="btn" data-act="exportjob">Export job file now</button></div>');
  return '<div class="col">' + left + '</div><div class="col">' + right + '</div>';
}

/* ---------- render ---------- */
let shown = null;
function render() {
  const keepScroll = S.screen === shown ? window.scrollY : 0; shown = S.screen; /* another screen starts at its top */
  const body = { tools: toolsScreen, job: jobScreen, sample: sampleScreen, well: A.wellScreen, hyd: A.hydScreen, hole: A.holeScreen, loss: A.lossScreen, kill: A.killScreen, learn: A.learnScreen, mud: mudScreen, solids: solidsScreen, ref: A.refScreen, results: resultsScreen }[S.screen]();
  $('#root').innerHTML = shell(body); window.scrollTo(0, keepScroll); { const on = $('.body > .pills .pill.on'); if (on) on.parentElement.scrollLeft = on.offsetLeft - on.parentElement.offsetLeft - 16; } if (S.screen === 'well' && A.wellRefresh) A.wellRefresh(); if (S.screen === 'hyd' && A.hydRefresh) A.hydRefresh(); if (S.screen === 'learn') A.learnAfter();
}
function $(s) { return document.querySelector(s); }
function renderResultsPanel() {
  const el = $('#results'); if (!el) return;
  el.innerHTML = A.resultsHTML(S.screen === 'solids' ? 'solids' : A.curTab());
}
function setNotice(screen, text, bad, tab) { S.notice = { screen, text, bad: !!bad, tab }; }

/* ---------- exports ---------- */
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function baseName() { return (S.job.label || 'JOB').replace(/[^\w\-]+/g, '-'); }
const today = () => new Date().toISOString().slice(0, 10);
function markExport() { S.prefs.lastExport[ws()] = new Date().toISOString(); store.set('prefs', S.prefs); const c = $('#chipBackup'); if (c) c.innerHTML = backupChip(); }
async function exportJob() {
  const sealed = await DF.sealJob(S.job);
  download(baseName() + '_' + today() + '.dfjob.json', new Blob([JSON.stringify(sealed, null, 1)], { type: 'application/json' })); markExport(); if (S.screen === 'results' || S.screen === 'job') render();
}
function exportXlsx() {
  const calcs = S.job.calculations;
  const sheets = [
    { name: 'Calculations', rows: [['Calculation ID', 'Time', 'Calculation', 'Status', 'Workspace']].concat(calcs.map((c) => [c.id, c.t, c.title, A.isStale(c) ? 'STALE' : 'CURRENT', S.job.workspace])) },
    { name: 'Inputs', rows: [['Calculation ID', 'Input', 'Value', 'Unit', 'Label']].concat([].concat(...calcs.map((c) => Object.values(c.inputs).map((i) => [c.id, i.name, Number.isFinite(A.parseNum(i.text)) ? A.parseNum(i.text) : i.text, i.u, i.label === 'C' ? '' : i.label])))) },
    { name: 'Results', rows: [['Calculation ID', 'Item', 'Value']].concat([].concat(...calcs.map((c) => (c.display ? c.display.rows : []).map((r) => [c.id, r[0], r[1]])))) },
    { name: 'Raw results', rows: [['Calculation ID', 'Key', 'Value']].concat([].concat(...calcs.map((c) => { const out = []; const walk = (o, p) => Object.keys(o || {}).forEach((k) => { const v = o[k]; if (v && typeof v === 'object') walk(v, p + k + '.'); else if (typeof v === 'number') out.push([c.id, p + k, v]); }); walk(c.results, ''); return out; }))) },
    { name: 'Notes', rows: [['Note'], ['Engineering calculation for review, not an approved procedure.'], ['Workspace: ' + S.job.workspace], ['Constants: 8.345 lb/gal per kg/l, 42 gal/bbl, 0.45359237 kg/lb'], ['Inputs and Results sheets show the units used when each calculation was saved. Raw results are always in oilfield units (bbl, ft, in., ppg, psi, gpm, lb/bbl, deg F) unless the key names another unit.'], ['Built-in salt tables: 20 C, 100% purity. Bromide and formate crystallization points are typical values.']] }
  ];
  download(baseName() + '_' + today() + '.xlsx', new Blob([DF.makeXlsx(sheets)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
function exportPdf() {
  const calcs = S.job.calculations, when = (t) => new Date(t).toLocaleString(), REVIEW = 'Engineering calculation for review, not an approved procedure.';
  const blocks = [{ h1: 'Calculation sheet' }, { text: 'Job: ' + (S.job.label || 'JOB') + ' · ' + when(Date.now()) + ' · Workspace: Job' }];
  if (!calcs.length) blocks.push({ text: 'No saved calculations.' });
  calcs.forEach((c) => {
    const st = A.isStale(c);
    blocks.push({ h2: c.title + (st ? '' : ' · ' + when(c.t)), mark: st ? 'STALE: snapshot ' + when(c.t) : '' });
    if (st) blocks.push({ text: A.staleWhy(c), bold: true });
    Object.values(c.inputs).forEach((i) => blocks.push({ row: [i.name + (i.label === 'C' ? '' : ' [' + i.label + ']'), i.text + ' ' + i.u] }));
    (c.display ? c.display.rows : []).forEach((r) => blocks.push({ row: [r[0], r[1]], bold: true }));
    (c.warnings || []).forEach((w) => blocks.push(/^STOP/.test(w) ? { text: w, bold: true } : { text: 'Note: ' + w })); blocks.push({ text: c.safety || REVIEW, bold: true });
  });
  blocks.push({ text: ' ' }, { small: true, text: 'Constants: 8.345 lb/gal per kg/l, 42 gal/bbl. Salt tables: 20 C, 100% purity; bromide and formate crystallization points are typical values. Values are shown rounded; full precision is stored in the job file.' });
  download(baseName() + '_' + today() + '.pdf', new Blob([DF.makePdf({ blocks, footer: REVIEW })], { type: 'application/pdf' }));
}
/* An imported file is text from outside. Marks that could act as page code are changed to look-alikes, and names that could change the app are left out. */
const LOOK = { '<': '‹', '>': '›', '"': '″', "'": '’', '`': '’' }, plain = (t) => t.replace(/[<>"'`]/g, (c) => LOOK[c]);
const clean = (v) => (typeof v === 'string' ? plain(v) : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.keys(v).reduce((o, k) => { if (!/^(__proto__|constructor|prototype)$/.test(k)) o[plain(k)] = clean(v[k]); return o; }, {}) : v);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/* what a job must have before it can be shown; returns the name of the first missing part */
function missing(j) {
  if (!isObj(j)) return 'job'; if (typeof j.id !== 'string' || !j.id) return 'job name'; if (!isObj(j.mud) || typeof j.mud.type !== 'string') return 'mud type'; if (!isObj(j.register)) return 'values'; if (!Array.isArray(j.samples) || !j.samples.every((s) => isObj(s) && isObj(s.fields))) return 'Mud Tests';
  if (!Array.isArray(j.calculations) || !j.calculations.every((c) => isObj(c) && isObj(c.inputs))) return 'saved results'; return '';
}
const SCREENS = ['tools', 'job', 'sample', 'well', 'hyd', 'hole', 'loss', 'kill', 'mud', 'solids', 'results'];
/* draw every screen once with this job: an error here means that the file cannot be used */
function tryAll() { const was = S.screen, tab = S.tab; try { SCREENS.forEach((s) => { S.screen = s; if (s === 'mud') Object.keys(TABS).filter((t) => t !== 'weightUpSalt' && t !== 'solids').forEach((t) => { S.tab = t; render(); }); else render(); }); return true; } catch (e) { return false; } finally { S.screen = was; S.tab = tab; } }
async function importJob(file) {
  try {
    let obj = JSON.parse(await file.text()); const v = await DF.verifyJob(obj);
    if (!v.ok) { setNotice('job', 'Import refused: ' + v.error, true); return render(); }
    if (obj.workspace === 'practice') { setNotice('job', 'Practice files cannot be imported into real jobs.', true); return render(); }
    delete obj.checksum; obj = clean(obj);
    const gone = missing(obj); if (gone) { setNotice('job', 'Import refused: the file is not complete (' + gone + ').', true); return render(); }
    if (!window.confirm('Replace the current job with the imported file?')) return;
    if (!isObj(obj.seq) || !Number.isFinite(obj.seq.sample) || !Number.isFinite(obj.seq.calc)) obj.seq = { sample: obj.samples.length, calc: obj.calculations.length };
    const before = S.job; let fits = false; try { UN.apply(obj); S.job = obj; freshJob(); fits = tryAll(); } catch (e) { fits = false; }
    S.job = before; freshJob(); if (!fits) { setNotice('job', 'Import refused: a part of the file is damaged. Your job was not changed.', true); return render(); }
    const w = ws(), list = S.jobLists[w] || [];
    const oldIdx = S.job ? list.findIndex((j) => j.id === S.job.id) : -1;
    if (list.some((j, idx) => idx !== oldIdx && j.id === obj.id)) obj.id = 'job_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    if (oldIdx >= 0) list[oldIdx] = obj; else list.push(obj);
    UN.apply(obj); S.job = obj; S.jobs[w] = obj; freshJob();
    setNotice('job', 'Job file imported and verified.'); await persist(); render();
  } catch (e) { setNotice('job', 'Import refused: the file could not be read.', true); render(); }
}

/* ---------- events ---------- */
function sampleFromForm() {
  const fields = {}; A.SAMPLE_KEYS.forEach((k) => { const e = entry('s.' + k); if (Number.isFinite(e.v)) fields[k] = { v: e.v, q: e.q, u: e.u, label: e.label }; });
  return fields;
}
function saveSample() {
  const fields = sampleFromForm();
  if (!fields.MW) { setNotice('sample', 'Enter at least the mud weight before saving.', true); return render(); }
  if (S.sampleTime && Number.isNaN(new Date(S.sampleTime).getTime())) { setNotice('sample', 'Enter a valid test time, or clear it to use the time now.', true); return render(); }
  const time = S.sampleTime ? new Date(S.sampleTime).toISOString() : new Date().toISOString();
  if (new Date(time) - Date.now() > 6e5) { setNotice('sample', 'The test time is in the future. Correct it, or clear it to use the time now.', true); return render(); }
  if (S.sampleEdit) { const s = S.job.samples.find((x) => x.id === S.sampleEdit); s.fields = fields; s.time = time; s.basis = S.basis; s.rev += 1; setNotice('sample', 'Mud Test ' + s.n + ' updated. Calculations that used it are now marked STALE.'); clearSampleForm(); }
  else { const n = ++S.job.seq.sample; S.job.samples.push({ id: 'sample_' + pad(n, 3), n, time, rev: 1, basis: S.basis, fields }); const L = A.latestTest(); setNotice('sample', 'Mud Test ' + n + ' saved.' + (L.n !== n ? ' Its test time is earlier than Mud Test ' + L.n + ', so the other screens keep using Mud Test ' + L.n + '.' : '')); clearSampleForm(); } /* the next test starts empty: nothing old can be saved with it */
  touch(); persist(); render();
}
function loadSampleForm(id) {
  const s = S.job.samples.find((x) => x.id === id); if (!s) return; S.sampleEdit = id; S.basis = s.basis || 'filtrate';
  const d = new Date(s.time); S.sampleTime = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  A.SAMPLE_KEYS.forEach((k) => { const e = entry('s.' + k); const f = s.fields[k]; if (f) { e.v = f.v; e.label = f.label; e.text = String(parseFloat(DF.fromCanon(e.q, f.v, e.u).toPrecision(8))); } else { e.v = null; e.text = ''; } });
  keepForm();
}
/* another job is open: forget what belonged to the one before */
function freshJob() { S.solSys = sysOf(S.job.mud && S.job.mud.type); S.solSample = S.job.solSample || null; S.testView = 'form'; S.curve = null; S.selCalc = null; S.recompute = null; openForm(); }
/* The boxes of the Mud Test form are stored with the job, so what the form was doing is stored too (job.form): a half typed or half edited test goes on as it was, with its time.
   Boxes without a stored form that only repeat a saved test (left by versions up to 0.10.1) are emptied. */
function openForm() {
  const f = S.job.form || {}, s = f.edit && S.job.samples.find((x) => x.id === f.edit), L = A.latestTest(); S.pvAuto = {}; S.sampleEdit = s ? s.id : null; S.sampleTime = f.time || ''; S.basis = f.basis || (L && L.basis) || 'filtrate'; if (s || S.job.form) return;
  const now = sampleFromForm(), ks = Object.keys(now); if (ks.length && S.job.samples.some((x) => ks.every((k) => x.fields[k] && x.fields[k].v === now[k].v))) clearSampleForm();
}
const keepForm = () => { S.job.form = { edit: S.sampleEdit, time: S.sampleTime, basis: S.basis }; touch(); };
function clearSampleForm() { if (S.job.form) { delete S.job.form; touch(); } S.sampleEdit = null; S.sampleTime = ''; S.pvAuto = {}; A.SAMPLE_KEYS.forEach((k) => { const e = entry('s.' + k); e.v = null; e.text = ''; }); }
const sysOf = (mud) => (mud === 'oil' || mud === 'synthetic' ? mud : 'water'); /* a brine is water-based */
function openTab(k) { S.tab = k; if ((k === 'dump' || k === 'slug') && A.isSalt()) S.agent = 'barite'; }
function onClick(ev) {
  const t = ev.target.closest('[data-act]'); if (!t) return; const a = t.dataset.act;
  if (S.sampleEdit && ['switchjob', 'addjob', 'clonejob'].includes(a)) clearSampleForm(); /* do not leave an old test in the form */
  if (a === 'nav') { S.screen = t.dataset.screen; S.testView = 'form'; if (t.dataset.tab) openTab(t.dataset.tab); S.notice = null; S.recompute = null; }
  else if (a === 'towarn') { const w = t.closest('.hero').parentElement.querySelector('.warn:not(.est),.stop'); if (w) w.scrollIntoView({ block: 'center' }); return; }
  else if (a === 'theme') { S.prefs.theme = t.dataset.th; applyTheme(); persist(); }
  else if (a === 'unitsys') { UN.setSystem(t.dataset.v); persistBoth(); }
  else if (a === 'unitall') { UN.setAll(t.dataset.v === 'metric'); persistBoth(); }
  else if (a === 'switchjob') {
    const list = S.jobLists[ws()] || [], hit = list.find((j) => j.id === t.dataset.id);
    if (!hit) return;
    if (missing(hit)) { setNotice('job', 'This job is damaged and cannot be opened (' + missing(hit) + ').', true); return render(); }
    S.job = hit; S.jobs[ws()] = hit; freshJob(); S.notice = null; persist();
  } else if (a === 'addjob') {
    const w = ws(), nj = newJob('job');
    S.jobLists[w].push(nj); S.job = nj; S.jobs[w] = nj; freshJob();
    setNotice('job', 'Started a new job. Previous jobs remain in Saved jobs.'); persist();
  } else if (a === 'clonejob') {
    const w = ws(), copy = JSON.parse(JSON.stringify(S.job)), now = new Date().toISOString();
    copy.id = 'job_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    copy.created = now; copy.modified = now;
    copy.label = (copy.label || 'JOB') + ' (copy)';
    S.jobLists[w].push(copy); S.job = copy; S.jobs[w] = copy; freshJob();
    setNotice('job', 'Cloned current job as "' + copy.label + '".'); persist();
  } else if (a === 'deljob') {
    const w = ws(), list = S.jobLists[w] || [], idx = list.findIndex((j) => j.id === t.dataset.id);
    if (idx < 0 || list.length <= 1) return;
    const lbl = list[idx].label || 'Untitled job';
    if (!window.confirm('Delete saved job "' + lbl + '" from this device? Export it first if you need a copy.')) return;
    const wasActive = S.job && S.job.id === list[idx].id;
    list.splice(idx, 1);
    if (wasActive) { S.job = list[0]; S.jobs[w] = list[0]; freshJob(); }
    setNotice('job', 'Deleted "' + lbl + '".'); persist();
  }
  else if (a === 'tab') openTab(t.dataset.tab);
  else if (a === 'mixmode') S.mixMode = t.dataset.m;
  else if (a === 'slugmode') S.slugMode = t.dataset.m;
  else if (a === 'pilotmode') { S.pilotMode = t.dataset.m; entry('pilot.amt').u = t.dataset.m === 'liquid' ? 'mL' : 'g'; }
  else if (a === 'slugpipe') {
    const dp = S.job.well && S.job.well.string && S.job.well.string.find((c) => c.kind === 'dp' && A.parseNum(c.id) > 0);
    if (dp) setValue('slug.pipeId', A.parseNum(dp.id), 'in.');
  } else if (a === 'owrsample') {
    const s = A.latestTest();
    if (s) A.fillFrom(s, { oil: 'owr.oil', water: 'owr.water', MW: 'W1' });
  } else if (a === 'consample') {
    const s = A.latestTest(), map = { cement: { Pm: 'con.Pm', Pf: 'con.Pf' }, gypsum: { Ca: 'con.Ca' }, carbonate: { pH: 'con.pH' } }[S.conType] || {};
    if (s) A.fillFrom(s, Object.assign({ water: 'con.water' }, map));
  }
  else if (a === 'hgs') S.hgsMode = t.dataset.m;
  else if (a === 'solsys') { S.solSys = ['water', 'oil', 'synthetic'].includes(t.dataset.s) ? t.dataset.s : 'water'; }
  else if (a === 'mudtype') { S.job.mud.type = t.dataset.t; S.solSys = sysOf(t.dataset.t); if (S.job.register && S.job.register.Wd) A.autoDiluent(); touch(); }
  else if (a === 'basis') { S.basis = t.dataset.b; keepForm(); }
  else if (a === 'working') { S.showWorking = !S.showWorking; }
  else if (a === 'save') { const rec = A.saveCalc(t.dataset.tab); S.notice = rec ? { tab: t.dataset.tab, text: 'Saved to results as ' + rec.id + '.' } : null; }
  else if (a === 'selcalc') S.selCalc = t.dataset.id;
  else if (a === 'recompute') S.recompute = A.previewRecompute(S.job.calculations.find((c) => c.id === t.dataset.id));
  else if (a === 'cancelrecompute') S.recompute = null;
  else if (a === 'confirmrecompute') { A.confirmRecompute(t.dataset.id); S.recompute = null; S.selCalc = t.dataset.id; }
  else if (a === 'savesample') return saveSample();
  else if (a === 'clearsample') { clearSampleForm(); S.notice = null; }
  else if (a === 'editsample') loadSampleForm(t.dataset.id);
  else if (a === 'usesample') { A.useSample(t.dataset.id); S.screen = 'solids'; }
  else if (a === 'exportjob') return exportJob();
  else if (a === 'exportxlsx') return exportXlsx();
  else if (a === 'exportpdf') return exportPdf();
  else if (a === 'importjob') return $('#importFile').click();
  else if (a === 'newjob') { if (window.confirm('Reset the current job? Everything in it is deleted from this device. Export it first if you need a copy.')) { const w = ws(), nj = newJob('job'), list = S.jobLists[w] || [], idx = S.job ? list.findIndex((j) => j.id === S.job.id) : -1; if (idx >= 0) list[idx] = nj; else list.push(nj); S.job = nj; S.jobs[w] = nj; freshJob(); S.notice = null; persist(); } else return; }
  if (['save', 'confirmrecompute', 'mudtype', 'newjob', 'usesample'].indexOf(a) >= 0) persist();
  render();
}
function syncOtherBag(id) {
  if (id !== 'pack.other') return;
  const o = document.querySelector('#packSel option'), e = entry('pack.other');
  if (o && A.dryAgent().key === 'other') o.textContent = 'Agent bag' + (Number.isFinite(e.v) ? ' (' + e.text + ' ' + e.u + ')' : ' (size not set: enter it below)');
}
function onInputEv(ev) {
  const t = ev.target;
  if (t.dataset.reg) { if (S.screen === 'sample') keepForm(); if (S.job.fill) delete S.job.fill[t.dataset.reg]; onInput(t.dataset.reg, t.value); touch(); syncOtherBag(t.dataset.reg); if (S.screen === 'sample') { if (t.dataset.reg === 's.r600' || t.dataset.reg === 's.r300') fillPV(true); $('#sampleWarn').innerHTML = sampleWarnHTML(); const s = (val('s.oil') || 0) + (val('s.water') || 0) + (val('s.solids') || 0); $('#retortSum').textContent = s ? fmt(s, 0) + ' %' : '—'; const sf = $('#sampleFann'); if (sf) sf.innerHTML = sampleFannHTML(); const sl = $('#sampleLime'); if (sl) sl.innerHTML = sampleLimeHTML(); } else { const fn = $('#fillNotes'); if (fn) fn.innerHTML = fillText(S.screen === 'solids' ? 'solids' : S.tab); renderResultsPanel(); } }
  else if (t.dataset.jl) { S.job.label = t.value; touch(); }
  else if (t.dataset.stime) { S.sampleTime = t.value; keepForm(); }
}
function onChangeEv(ev) {
  const t = ev.target;
  if (t.dataset.reg) { commit(t.dataset.reg); syncOtherBag(t.dataset.reg); if (t.dataset.reg === 'con.pH') { const el = $('#conPurity'); if (el) el.innerHTML = TABS.contam.products().map((k) => field('pur.' + k)).join(''); } }
  else if (t.dataset.unit) { changeUnit(t.dataset.unit, t.value); touch(); render(); }
  else if (t.dataset.uq) { UN.setUnit(t.dataset.uq, t.value); persistBoth(); render(); }
  else if (t.dataset.pack) { S.packChoice = t.value; render(); }
  else if (t.dataset.agent) { S.agent = t.value; render(); }
  else if (t.dataset.contype) { S.conType = t.value; S.notice = null; render(); }
  else if (t.dataset.conreagent) { S.conReagent = Object.assign({}, S.conReagent, { [S.conType]: t.value }); render(); }
  else if (t.dataset.brinesalt) { S.brineSalt = t.value; render(); }
  else if (t.dataset.solsample) { if (t.value) A.useSample(t.value); else { S.solSample = S.job.solSample = null; touch(); } render(); }
  else if (t.id === 'importFile' && t.files[0]) { importJob(t.files[0]); t.value = ''; }
}

/* ---------- start-up ---------- */
/* A unit switch changes the boxes of both workspaces, so save both. */
async function persistBoth() { const o = 'practice'; await persist(); await store.set('jobs:' + o, S.jobLists[o]); await store.set('job:' + o, S.jobs[o]); }
async function init() {
  await store.init();
  S.prefs = (await store.get('prefs')) || { lastExport: {}, activeJob: {}, theme: 'light' };
  if (!S.prefs.lastExport) S.prefs.lastExport = {};
  if (!S.prefs.activeJob) S.prefs.activeJob = {};
  if (!S.prefs.theme) S.prefs.theme = 'light';
  applyTheme();
  try { if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyTheme(); render(); }); } catch (e) {}
  const loadWs = async (w, kind) => {
    let list = await store.get('jobs:' + w);
    if (!Array.isArray(list) || !list.length) {
      const legacy = await store.get('job:' + w);
      list = [legacy || newJob(kind)];
    }
    list = list.filter((j) => j && typeof j === 'object'); if (!list.length) list = [newJob(kind)];
    S.jobLists[w] = list;
    const aid = S.prefs.activeJob[w];
    S.jobs[w] = list.find((j) => j.id === aid) || list[0];
  };
  await loadWs('field', 'job');
  await loadWs('practice', 'practice');
  S.job = S.jobs.field; if (!missing(S.job)) freshJob(); S.saved = store.db ? true : null;
  if (navigator.storage && navigator.storage.persist) { try { S.persistent = await navigator.storage.persist(); } catch (e) { S.persistent = null; } }
  A.render = render; document.addEventListener('click', onClick); document.addEventListener('input', onInputEv); document.addEventListener('change', onChangeEv);
  document.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[role="button"][data-act]')) { ev.preventDefault(); ev.target.click(); } });
  /* the result card sits above the boxes on a phone: when it appears or grows while typing, keep the box where it was */
  let boxTop = 0; window.addEventListener('input', (ev) => { boxTop = ev.target.getBoundingClientRect ? ev.target.getBoundingClientRect().top : 0; }, true);
  window.addEventListener('input', (ev) => { if (ev.target.isConnected && ev.target.getBoundingClientRect) { const d = ev.target.getBoundingClientRect().top - boxTop; if (Math.abs(d) > 1) window.scrollBy(0, d); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); }); window.addEventListener('pagehide', persist);
  /* a stored job that cannot be shown must not lock the app: open another one, and keep the damaged one in the list */
  const shows = (j) => { if (missing(j)) return false; S.job = j; try { freshJob(); render(); return true; } catch (e) { return false; } };
  if (!shows(S.job)) {
    const bad = S.job, list = S.jobLists.field, good = list.find((j) => j !== bad && shows(j));
    S.job = good || newJob('job'); if (!good) list.push(S.job); S.jobs.field = S.job; freshJob(); S.screen = 'job'; setNotice('job', 'The last job is damaged and cannot be shown, so another job was opened. Import the job file of the damaged job if you have one.', true);
  }
  S.ready = true; render();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.DFA.render = render; window.DFA.savedChip = savedChip;
init();
})();
