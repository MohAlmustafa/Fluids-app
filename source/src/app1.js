/* Drilling Fluids App: UI part 1 (state, storage, register, fields). */
(function () {
'use strict';
const { UNITS, toCanon, fromCanon, C } = DF;
const APP_VERSION = '0.23.4';
const $ = (s, r) => (r || document).querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (x, dp) => Number.isFinite(x) ? x.toLocaleString('en-US', { minimumFractionDigits: dp == null ? 1 : dp, maximumFractionDigits: dp == null ? 1 : dp }) : '—';
/* A comma is a thousands mark only in 1,250 or 12,500.5. One comma in any other place is a decimal comma: 12,5 and 0,125. */
const parseNum = (t) => { let s = String(t == null ? '' : t).trim(); if (s === '') return NaN; if (s.includes(',')) { if (/^[-+]?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, ''); else if (/^[-+]?\d*,\d*$/.test(s) && /\d/.test(s)) s = s.replace(',', '.'); else return NaN; } const n = Number(s); return Number.isFinite(n) ? n : NaN; };
const mark = (rec) => { rec.app = APP_VERSION; return rec; }; /* the version that saved a result; missing before 0.23.0 */
const pad = (n, k) => String(n).padStart(k, '0');

/* ---------- storage: IndexedDB with localStorage fallback ---------- */
const store = {
  db: null, mem: {},
  async init() {
    try {
      this.db = await new Promise((res, rej) => { const r = indexedDB.open('dfapp', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    } catch (e) { this.db = null; }
  },
  get(k) {
    if (this.db) return new Promise((res) => { const t = this.db.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(undefined); });
    try { const v = localStorage.getItem('df:' + k); return Promise.resolve(v ? JSON.parse(v) : undefined); } catch (e) { return Promise.resolve(this.mem[k]); }
  },
  set(k, v) { return this.setAll([[k, v]]); },
  /* all or nothing, and sent at once: this still arrives when the page is closing */
  setAll(kv) {
    if (this.db) return new Promise((res) => { try { const t = this.db.transaction('kv', 'readwrite'), o = t.objectStore('kv'); kv.forEach((x) => o.put(JSON.parse(JSON.stringify(x[1])), x[0])); t.oncomplete = () => res(true); t.onerror = t.onabort = () => res(false); if (t.commit) t.commit(); } catch (e) { res(false); } });
    try { kv.forEach((x) => localStorage.setItem('df:' + x[0], JSON.stringify(x[1]))); return Promise.resolve(true); } catch (e) { kv.forEach((x) => { this.mem[x[0]] = x[1]; }); return Promise.resolve(false); }
  }
};

/* ---------- field definitions (register ids) ---------- */
const FIELDS = {
  V1: { q: 'volume', u: 'bbl', label: 'F', name: 'Initial volume' },
  W1: { q: 'density', u: 'ppg', label: 'F', name: 'Initial mud weight' },
  W2: { q: 'density', u: 'ppg', label: 'TARGET', name: 'Target mud weight' },
  sg: { q: 'sg', u: 'SG', label: 'STANDARD', name: 'Weighting agent specific gravity', def: 4.2, std: true },
  'sg.hematite': { q: 'sg', u: 'SG', label: 'STANDARD', name: 'Hematite specific gravity', def: 5.0, std: true },
  'sg.caco3': { q: 'sg', u: 'SG', label: 'STANDARD', name: 'Calcium carbonate specific gravity', def: 2.8, std: true },
  'sg.other': { q: 'sg', u: 'SG', label: 'USER', name: 'Specific gravity of the agent' },
  'wu.purity': { q: 'pct', u: '%', label: 'STANDARD', name: 'Salt purity', def: 100, std: true },
  Wd: { q: 'density', u: 'ppg', label: 'TYPICAL', name: 'Diluent density', def: 8.345, std: true },
  pit: { q: 'volume', u: 'bbl', label: 'F', name: 'Pit capacity' },
  'pack.barite': { q: 'mass', u: 'MT', label: 'STANDARD', name: 'Barite bag size', def: 1.5, std: true },
  'pack.hematite': { q: 'mass', u: 'MT', label: 'STANDARD', name: 'Hematite bag size', def: 1.5, std: true },
  'pack.caco3': { q: 'mass', u: 'MT', label: 'STANDARD', name: 'Calcium carbonate bag size', def: 1, std: true },
  'pack.other': { q: 'mass', u: 'MT', label: 'USER', name: 'Other agent bag size' },
  'pack.sack': { q: 'mass', u: 'kg', label: 'STANDARD', name: 'Sack size', def: 25, std: true },
  'pack.drum': { q: 'volume', u: 'gal', label: 'STANDARD', name: 'Liquid drum size', def: 55, std: true },
  'pack.salt': { q: 'mass', u: 'MT', label: 'STANDARD', name: 'Salt bag size', def: 1, std: true },
  'age.warn': { q: 'hours', u: 'hr', label: 'USER', name: 'Mud Test age warning', def: 12 },
  'age.strong': { q: 'hours', u: 'hr', label: 'USER', name: 'Mud Test age strong warning', def: 24 },
  'mix.V1': { q: 'volume', u: 'bbl', label: 'F', name: 'Volume of mud 1' },
  'mix.W1': { q: 'density', u: 'ppg', label: 'F', name: 'Weight of mud 1' },
  'mix.V2': { q: 'volume', u: 'bbl', label: 'F', name: 'Volume of mud 2' },
  'mix.W2': { q: 'density', u: 'ppg', label: 'F', name: 'Weight of mud 2' },
  'mix.dV': { q: 'volume', u: 'bbl', label: 'USER', name: 'Volume contraction', def: 0 },
  'mix.Wt': { q: 'density', u: 'ppg', label: 'TARGET', name: 'Target weight' },
  'brine.d': { q: 'density', u: 'ppg', label: 'TARGET', name: 'Target brine density' },
  'brine.V': { q: 'volume', u: 'bbl', label: 'USER', name: 'Volume required' },
  'brine.purity': { q: 'pct', u: '%', label: 'STANDARD', name: 'Salt purity', def: 100, std: true },
  'brine.T': { q: 'temp', u: '°F', label: 'F', name: 'Brine temperature' },
  'sol.MW': { q: 'density', u: 'ppg', label: 'F', name: 'Mud weight' },
  'sol.Cl': { q: 'chloride', u: 'mg/l', label: 'L', name: 'Chloride' },
  'sol.oil': { q: 'pctv', u: '% v/v', label: 'F', name: 'Retort oil' },
  'sol.water': { q: 'pctv', u: '% v/v', label: 'F', name: 'Retort water' },
  'sol.solids': { q: 'pctv', u: '% v/v', label: 'F', name: 'Retort solids' },
  'sol.rhoOil': { q: 'density', u: 'ppg', label: 'USER', name: 'Oil density', def: 7.0 },
  'sol.rhoHGSo': { q: 'density', u: 'ppg', label: 'USER', name: 'Barite density (override)', def: 35.0 },
  'sol.rhoLGS': { q: 'density', u: 'ppg', label: 'TYPICAL', name: 'Low-gravity solids density', def: 21.7, std: true },
  'sol.MBT': { q: 'conc', u: 'lb/bbl', label: 'L', name: 'MBT of mud' },
  'sol.cecDS': { q: 'cec', u: 'meq/100 g', label: 'USER', name: 'CEC, drill solids' },
  'sol.cecB': { q: 'cec', u: 'meq/100 g', label: 'STANDARD', name: 'CEC, commercial bentonite', def: 65, std: true },
  's.temp': { q: 'temp', u: '°F', label: 'F', name: 'Test temperature' },
  's.MW': { q: 'density', u: 'ppg', label: 'F', name: 'Mud weight' },
  's.PV': { q: 'visc', u: 'cP', label: 'F', name: 'Plastic viscosity' },
  's.YP': { q: 'yp', u: 'lb/100 ft²', label: 'F', name: 'Yield point' },
  's.g10s': { q: 'yp', u: 'lb/100 ft²', label: 'F', name: 'Gel, 10 s' },
  's.g10m': { q: 'yp', u: 'lb/100 ft²', label: 'F', name: 'Gel, 10 min' },
  's.MBT': { q: 'conc', u: 'lb/bbl', label: 'L', name: 'Methylene blue test (MBT)' },
  's.oil': { q: 'pctv', u: '% v/v', label: 'F', name: 'Retort oil' },
  's.water': { q: 'pctv', u: '% v/v', label: 'F', name: 'Retort water' },
  's.solids': { q: 'pctv', u: '% v/v', label: 'F', name: 'Retort solids' },
  's.Cl': { q: 'chloride', u: 'mg/l', label: 'L', name: 'Chloride' },
  's.ES': { q: 'volt', u: 'V', label: 'F', name: 'Electrical stability' },
  's.r600': { q: 'none', u: 'dial', label: 'L', name: 'Fann 600 rpm' },
  's.r300': { q: 'none', u: 'dial', label: 'L', name: 'Fann 300 rpm' },
  's.r200': { q: 'none', u: 'dial', label: 'L', name: 'Fann 200 rpm' },
  's.r100': { q: 'none', u: 'dial', label: 'L', name: 'Fann 100 rpm' },
  's.r6': { q: 'none', u: 'dial', label: 'L', name: 'Fann 6 rpm' },
  's.r3': { q: 'none', u: 'dial', label: 'L', name: 'Fann 3 rpm' },
  's.fv': { q: 'none', u: 's/qt', label: 'F', name: 'Funnel viscosity' },
  's.g30m': { q: 'yp', u: 'lb/100 ft²', label: 'F', name: 'Gel, 30 min' },
  's.flApi': { q: 'none', u: 'mL/30m', label: 'L', name: 'API fluid loss' },
  's.flHthp': { q: 'none', u: 'mL/30m', label: 'L', name: 'HTHP fluid loss' },
  's.cake': { q: 'none', u: '/32 in.', label: 'L', name: 'Filter cake' },
  's.pH': { q: 'none', u: '', label: 'L', name: 'pH' },
  's.Pf': { q: 'none', u: 'mL', label: 'L', name: 'Pf alkalinity' },
  's.Mf': { q: 'none', u: 'mL', label: 'L', name: 'Mf alkalinity' },
  's.Pm': { q: 'none', u: 'mL', label: 'L', name: 'Pm (WBM) / Pom (OBM)' },
  's.Ca': { q: 'chloride', u: 'mg/l', label: 'L', name: 'Calcium (Ca²⁺)' },
  's.sand': { q: 'pctv', u: '% v/v', label: 'F', name: 'Sand content' },
  's.depth': { q: 'length', u: 'ft', label: 'F', name: 'Sample depth (MD)' },
  'slug.Ws': { q: 'density', u: 'ppg', label: 'TARGET', name: 'Slug weight' },
  'slug.Ldry': { q: 'length', u: 'ft', label: 'TARGET', name: 'Desired dry pipe', def: 200 },
  'slug.pipeId': { q: 'dia', u: 'in.', label: 'F', name: 'Drill pipe ID', def: 3.826 },
  'slug.vol': { q: 'volume', u: 'bbl', label: 'F', name: 'Slug volume' },
  'owr.oil': { q: 'pctv', u: '% v/v', label: 'F', name: 'Current retort oil' },
  'owr.water': { q: 'pctv', u: '% v/v', label: 'F', name: 'Current retort water' },
  'owr.target': { q: 'pct', u: '%', label: 'TARGET', name: 'Target oil % (OWR)', def: 80 },
  'owr.cacl2': { q: 'pct', u: '%', label: 'TARGET', name: 'Target CaCl2 WPS (% w/w)', def: 25 },
  'owr.purity': { q: 'pct', u: '%', label: 'STANDARD', name: 'CaCl2 purity', def: 100, std: true },
  'con.water': { q: 'pctv', u: '% v/v', label: 'F', name: 'Retort water' },
  'con.Pm': { q: 'none', u: 'mL', label: 'L', name: 'Pm (whole mud)' },
  'con.Pf': { q: 'none', u: 'mL', label: 'L', name: 'Pf (filtrate)' },
  'con.pH': { q: 'none', u: '', label: 'L', name: 'pH' },
  'con.Ca': { q: 'chloride', u: 'mg/l', label: 'L', name: 'Calcium in filtrate' },
  'con.CaLeave': { q: 'chloride', u: 'mg/l', label: 'STANDARD', name: 'Calcium to leave', def: 150, std: true },
  'con.CO3': { q: 'chloride', u: 'mg/l', label: 'L', name: 'Carbonate (CO3) in filtrate' },
  'con.CO3Leave': { q: 'chloride', u: 'mg/l', label: 'STANDARD', name: 'Carbonate to leave', def: 1200, std: true },
  'con.HCO3': { q: 'chloride', u: 'mg/l', label: 'L', name: 'Bicarbonate (HCO3) in filtrate' },
  'con.Mg': { q: 'chloride', u: 'mg/l', label: 'L', name: 'Magnesium in filtrate' },
  'con.S': { q: 'chloride', u: 'mg/l', label: 'L', name: 'Soluble sulfides in filtrate' },
  'pilot.amt': { q: 'none', u: 'g', label: 'L', name: 'Lab addition' },
  'pilot.labVol': { q: 'none', u: 'mL', label: 'STANDARD', name: 'Lab sample volume', def: 350, std: true }
};

Object.keys(DF.REAGENTS).forEach((k) => { FIELDS['pur.' + k] = { q: 'pct', u: '%', label: 'STANDARD', name: 'Purity, ' + DF.REAGENTS[k].toLowerCase().replace(/ \(.*/, '').replace('sapp', 'SAPP'), def: 100, std: true }; });

/* ---------- state ---------- */
const S = { mode: 'field', screen: 'job', tab: 'weightUp', mixMode: 'final', slugMode: 'volume', pilotMode: 'dry', conType: 'cement', conReagent: {}, agent: 'barite', brineSalt: 'NaCl', job: null, jobs: { field: null, practice: null }, jobLists: { field: [], practice: [] }, prefs: { lastExport: {}, activeJob: {}, theme: 'light' },
  saved: null, persistent: null, showWorking: false, recompute: null, selCalc: null, packChoice: 'bag', solSys: 'water', hgsMode: 'registered',
  solSample: null, sampleEdit: null, sampleTime: '', basis: 'filtrate', notice: null, ready: false };
const ws = () => (S.mode === 'learning' ? 'practice' : 'field');

function newJob(w) {
  const t = new Date().toISOString();
  return { schema: 'dfjob/1', appVersion: APP_VERSION, id: 'job_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), label: w === 'practice' ? 'PRACTICE-1' : '', workspace: w === 'practice' ? 'practice' : 'job',
    created: t, modified: t, language: 'en', constants: { ppgPerSg: C.PPG_PER_SG, galPerBbl: C.GAL_PER_BBL, kgPerLb: C.KG_PER_LB },
    tableVersions: { salt: DF.TABLES.source }, mud: { type: 'water' }, register: {}, samples: [], calculations: [], seq: { sample: 0, calc: 0 } };
}

/* ---------- register ---------- */
function entry(id) {
  const j = S.job; let e = j.register[id];
  if (!e) {
    const sp = FIELDS[id]; if (!sp) throw new Error('unknown field ' + id);
    e = j.register[id] = { id, q: sp.q, u: sp.u, label: sp.label, v: null, text: '', rev: 0, history: [] };
    if (sp.def != null) { e.v = toCanon(sp.q, sp.def, sp.u); e.text = String(sp.def); }
    showIn(e, window.DFA.fieldUnit(id));
    e.cv = e.v;
  }
  return e;
}
/* The diluent starts as water for a water-based mud and as base oil (7.0 ppg) for an oil-based or synthetic mud, until the user types a value. */
function autoDiluent() { const e = entry('Wd'), oil = /^(oil|synthetic)$/.test(S.job.mud.type), other = oil ? 8.345 : 7, want = oil ? 7 : 8.345; if (e.rev === 0 && Number.isFinite(e.v) && Math.abs(e.v - other) < 1e-6) { e.v = e.cv = want; e.text = shown(e, e.u); e.label = FIELDS.Wd.label; } }
const val = (id) => { const e = entry(id); return Number.isFinite(e.v) ? e.v : undefined; };
/* u is the unit of the number passed in; the field keeps the unit it is shown in. */
function setValue(id, num, u) {
  const e = entry(id), sp = FIELDS[id], from = u || e.u;
  e.v = toCanon(e.q, num, from); e.text = from === e.u ? String(num) : shown(e, e.u);
  e.label = sp.std ? (Math.abs(e.v - toCanon(sp.q, sp.def, sp.u)) < 1e-9 ? sp.label : 'USER') : sp.label; commit(id);
}
function onInput(id, text) {
  const e = entry(id), sp = FIELDS[id]; e.text = text;
  const n = parseNum(text); e.v = Number.isNaN(n) ? null : toCanon(e.q, n, e.u);
  if (sp.std) e.label = (e.v != null && Math.abs(e.v - toCanon(sp.q, sp.def, sp.u)) < 1e-9) ? sp.label : 'USER';
  const b = document.querySelector('[data-badge="' + id.replace(/"/g, '') + '"]'); if (b) { b.textContent = e.label; b.className = 'b b-' + e.label; }
}
function commit(id) {
  const e = entry(id);
  const same = (e.cv == null && e.v == null) || (e.cv != null && e.v != null && Math.abs(e.cv - e.v) < 1e-12);
  if (!same) { e.rev += 1; e.history.push({ v: e.cv, t: new Date().toISOString() }); e.cv = e.v; touch(); }
}
function touch() { S.job.modified = new Date().toISOString(); persistSoon(); }
const shown = (e, u) => String(parseFloat(fromCanon(e.q, e.v, u).toPrecision(8)));
function showIn(e, u) { if (e.u === u) return; e.u = u; if (Number.isFinite(e.v)) e.text = shown(e, u); }
function changeUnit(id, u) { showIn(entry(id), u); }
/* write at once, then at most every 250 ms while typing goes on; closing the page writes the rest */
let pt = null, last = 0;
function persistSoon() { clearTimeout(pt); pt = setTimeout(() => { last = Date.now(); persist(); }, Math.max(0, last + 250 - Date.now())); }
async function persist() {
  const w = ws();
  const list = S.jobLists[w];
  if (list && S.job) {
    const idx = list.findIndex((j) => j.id === S.job.id);
    if (idx >= 0) list[idx] = S.job;
    else list.push(S.job);
  }
  S.jobs[w] = S.job;
  if (!S.prefs.activeJob) S.prefs.activeJob = {};
  if (S.job) S.prefs.activeJob[w] = S.job.id;
  S.saved = await store.setAll([['jobs:' + w, S.jobLists[w]], ['job:' + w, S.job], ['prefs', S.prefs]]); const c = $('#chipSaved'); if (c && window.DFA.savedChip) c.innerHTML = window.DFA.savedChip();
}

/* ---------- field renderer ---------- */
function field(id, label, o) {
  o = o || {}; const e = entry(id), sp = FIELDS[id], list = Object.keys(UNITS[sp.q].u);
  const unit = list.length > 1
    ? '<select class="unit" data-unit="' + id + '" aria-label="Unit for ' + esc(sp.name) + '">' + list.map((u) => '<option' + (u === e.u ? ' selected' : '') + '>' + esc(u) + '</option>').join('') + '</select>'
    : '<div class="unit fixed">' + esc(e.u) + '</div>';
  return '<div class="fld"><label class="lab" for="f_' + id + '">' + esc(label || sp.name) + ' <span class="b b-' + e.label + '" data-badge="' + id + '">' + e.label + '</span></label>' +
    '<div class="row"><input class="inp" id="f_' + id + '" inputmode="decimal" autocomplete="off" data-reg="' + id + '" value="' + esc(e.text) + '" placeholder="' + esc(o.ph || 'Enter value') + '">' + unit + '</div>' +
    (o.note ? '<div class="note">' + o.note + '</div>' : '') + '</div>';
}
window.DFA = { mark, S, FIELDS, store, esc, fmt, parseNum, pad, $, entry, val, setValue, onInput, commit, autoDiluent, changeUnit, showIn, touch, persist, persistSoon, newJob, field, ws, APP_VERSION };
})();
