/* Drilling Fluids App: UI part 6 (Quick Reference tables & Oilfield Unit Converter). */
(function () {
'use strict';
const A = window.DFA;
const { esc, fmt, parseNum } = A;
const C = DF.C;
const P = DF.PIPE;
const { N, uL, unitOf, raw, U } = A.U;
const idTxt = (x) => (unitOf('dia') === 'in.' ? esc(x) : N('dia', x, 3));

const CONV = {
  density: {
    name: 'Density',
    units: [
      ['ppg', 'lb/gal (ppg)', 1],
      ['sg', 'SG (kg/L)', C.PPG_PER_SG],
      ['kgm3', 'kg/m³', C.PPG_PER_SG / 1000],
      ['lbft3', 'lb/ft³', 1 / 7.48052],
      ['psift', 'psi/ft (0.052)', 1 / 0.052],
      ['kpam', 'kPa/m (0.052)', 0.3048 / (0.052 * 6.89475729)]
    ],
    dp: { ppg: 3, sg: 4, kgm3: 1, lbft3: 2, psift: 4, kpam: 3 }
  },
  volume: {
    name: 'Volume',
    units: [
      ['bbl', 'bbl (oilfield)', 1],
      ['m3', 'm³', 1 / C.M3_PER_BBL],
      ['L', 'Liters (L)', 1 / (C.M3_PER_BBL * 1000)],
      ['gal', 'US gal', 1 / C.GAL_PER_BBL],
      ['ft3', 'ft³', 1 / 5.6145833]
    ],
    dp: { bbl: 2, m3: 3, L: 1, gal: 1, ft3: 2 }
  },
  length: {
    name: 'Length',
    units: [
      ['ft', 'ft', 1],
      ['m', 'm', 1 / 0.3048],
      ['in', 'in.', 1 / 12],
      ['mm', 'mm', 1 / 304.8]
    ],
    dp: { ft: 2, m: 3, in: 3, mm: 2 }
  },
  pressure: {
    name: 'Pressure',
    units: [
      ['psi', 'psi', 1],
      ['bar', 'bar', 14.5037738],
      ['kPa', 'kPa', 1 / 6.89475729],
      ['MPa', 'MPa', 1000 / 6.89475729],
      ['kgcm2', 'kg/cm²', 14.2233433]
    ],
    dp: { psi: 1, bar: 2, kPa: 1, MPa: 3, kgcm2: 2 }
  },
  mass: {
    name: 'Mass',
    units: [
      ['lb', 'lb', 1],
      ['kg', 'kg', 1 / C.KG_PER_LB],
      ['MT', 'Metric ton (MT)', 1000 / C.KG_PER_LB],
      ['sk25', '25 kg sack', 25 / C.KG_PER_LB],
      ['bb15', '1.5 MT big bag', 1500 / C.KG_PER_LB]
    ],
    dp: { lb: 1, kg: 2, MT: 3, sk25: 2, bb15: 2 }
  },
  conc: {
    name: 'Concentration',
    units: [
      ['lbbbl', 'lb/bbl', 1],
      ['kgm3', 'kg/m³ (g/L)', C.M3_PER_BBL / C.KG_PER_LB],
      ['g350', 'g / 350 mL (pilot)', 1]
    ],
    dp: { lbbbl: 2, kgm3: 2, g350: 2 }
  },
  flow: {
    name: 'Flow rate',
    units: [
      ['gpm', 'gpm (US)', 1],
      ['bpm', 'bbl/min', C.GAL_PER_BBL],
      ['lpm', 'L/min', 1 / 3.785411784],
      ['m3h', 'm³/hr', 1000 / (3.785411784 * 60)]
    ],
    dp: { gpm: 1, bpm: 3, lpm: 1, m3h: 2 }
  },
  temp: {
    name: 'Temperature',
    units: [['F', '°F', 1], ['C', '°C', 1]],
    dp: { F: 1, C: 1 }
  }
};

const R = { cat: 'density', val: '12.8', from: 'ppg', pipeCat: 'casing', pipeQ: '', pipeSrc: 'all', salt: 'NaCl', saltQ: '' };

function frac(x) {
  const w = Math.floor(x + 1e-9), f = x - w;
  for (const d of [2, 4, 8, 16, 32]) {
    const n = Math.round(f * d);
    if (Math.abs(f - n / d) < 0.0006) {
      if (n === 0) return String(w);
      if (n === d) return String(w + 1);
      return (w ? w + ' ' : '') + n + '/' + d;
    }
  }
  return String(x);
}

function refConvert(cat, v, fromKey) {
  const def = CONV[cat];
  if (!def || !Number.isFinite(v)) return [];
  if (cat === 'temp') {
    const fVal = fromKey === 'C' ? v * 9 / 5 + 32 : v;
    const cVal = fromKey === 'C' ? v : (v - 32) * 5 / 9;
    return [
      { key: 'F', label: '°F', val: fVal, dp: 1 },
      { key: 'C', label: '°C', val: cVal, dp: 1 }
    ];
  }
  const src = def.units.find((u) => u[0] === fromKey) || def.units[0];
  const canon = v * src[2];
  return def.units.map((u) => ({ key: u[0], label: u[1], val: canon / u[2], dp: def.dp[u[0]] != null ? def.dp[u[0]] : 3 }));
}

function convResultsHTML() {
  const n = parseNum(R.val);
  if (!Number.isFinite(n)) return '<div class="note">Enter a number to convert across all units in this category.</div>';
  return refConvert(R.cat, n, R.from).map((r) =>
    '<div class="res"><span>' + esc(r.label) + (r.key === R.from ? ' <span class="b b-F">IN</span>' : '') + '</span><b>' + esc(fmt(r.val, r.dp)) + '</b></div>'
  ).join('');
}

function converterCard() {
  const def = CONV[R.cat];
  const pills = Object.keys(CONV).map((k) =>
    '<span class="pill' + (R.cat === k ? ' on' : '') + '" data-ract="cat" data-v="' + k + '" role="button" tabindex="0">' + esc(CONV[k].name) + '</span>'
  ).join('');
  return '<div class="card"><h2>Oilfield unit converter</h2>' +
    '<div class="pills">' + pills + '</div>' +
    '<div class="two">' +
      '<div class="fld"><label class="lab" for="refVal">Value</label><input class="inp" id="refVal" data-ref="val" inputmode="decimal" value="' + esc(R.val) + '" placeholder="Enter value"></div>' +
      '<div class="fld"><label class="lab" for="refFrom">From unit</label><select class="sel-lg" id="refFrom" data-rsel="from">' +
        def.units.map((u) => '<option value="' + u[0] + '"' + (R.from === u[0] ? ' selected' : '') + '>' + esc(u[1]) + '</option>').join('') +
      '</select></div>' +
    '</div>' +
    '<div id="refConvOut">' + convResultsHTML() + '</div>' +
    '<div class="cap">Constants: 8.345 lb/gal per kg/L, 42 gal/bbl, 0.45359237 kg/lb, 0.1589873 m³/bbl, 0.052 psi/ft/ppg.</div></div>';
}

const PIPE_CATS = [['casing', 'Casing / Liner'], ['drillPipe', 'Drill pipe'], ['hwdp', 'HWDP'], ['collar', 'Drill collar'], ['tubing', 'Tubing'], ['openHole', 'Open hole']];

function pipeTableHTML() {
  const cat = R.pipeCat, rows = P[cat] || [], mi = (P.miCounts && P.miCounts[cat]) || rows.length;
  const q = String(R.pipeQ || '').trim().toLowerCase();
  const isOpen = cat === 'openHole';
  const list = rows.map((r, i) => {
    const isApi = i >= mi;
    if (R.pipeSrc === 'mi' && isApi) return null;
    if (R.pipeSrc === 'api' && !isApi) return null;
    if (isOpen) {
      const cap = r * r / 1029.4, txt = frac(r) + ' ' + r + ' ' + raw('dia', r) + ' ' + (isApi ? 'api' : 'm-i');
      if (q && txt.toLowerCase().indexOf(q) < 0) return null;
      return '<tr><td>' + esc(frac(r)) + ' in.</td><td>' + N('dia', r, 3) + '</td><td>' + N('lincap', cap, 5) + '</td><td>' + (isApi ? '<span class="b b-TYPICAL">API</span>' : '<span class="b b-STANDARD">STD</span>') + '</td></tr>';
    }
    const od = r[0], wt = r[1], id = r[2], cap = id * id / 1029.4;
    const disp = (cat === 'hwdp' && r[3] != null) ? r[3] : (od * od - id * id) / 1029.4;
    const txt = frac(od) + ' ' + od + ' ' + wt + ' ' + id + ' ' + raw('dia', od) + ' ' + raw('dia', id) + ' ' + (isApi ? 'api' : 'm-i');
    if (q && txt.toLowerCase().indexOf(q) < 0) return null;
    return '<tr><td>' + esc(frac(od)) + '</td><td>' + esc(wt) + '</td><td>' + idTxt(id) + '</td><td>' + N('lincap', cap, 5) + '</td><td>' + N('lincap', disp, 5) + '</td><td>' + (isApi ? '<span class="b b-TYPICAL">API</span>' : '<span class="b b-STANDARD">STD</span>') + '</td></tr>';
  }).filter(Boolean);
  if (!list.length) return '<div class="note">No matching sizes for "' + esc(R.pipeQ) + '".</div>';
  const head = isOpen
    ? '<tr><th>Size</th><th>Dia (' + uL('dia') + ')</th><th>Cap (' + uL('lincap') + ')</th><th>Src</th></tr>'
    : '<tr><th>OD (in.)</th><th>Wt (lb/ft)</th><th>ID (' + uL('dia') + ')</th><th>Cap (' + uL('lincap') + ')</th><th>Disp (' + uL('lincap') + ')</th><th>Src</th></tr>';
  return '<div class="cap">' + list.length + ' of ' + rows.length + ' sizes shown (divisor 1029.4; HWDP disp includes tool joints).</div>' +
    '<div class="tbl-wrap" style="max-height:380px"><table class="ref-tbl"><thead>' + head + '</thead><tbody>' + list.join('') + '</tbody></table></div>';
}

function pipeCard() {
  const pills = PIPE_CATS.map((c) =>
    '<span class="pill' + (R.pipeCat === c[0] ? ' on' : '') + '" data-ract="pcat" data-v="' + c[0] + '" role="button" tabindex="0">' + esc(c[1]) + '</span>'
  ).join('');
  const srcSeg = '<div class="seg" style="align-self:flex-start">' +
    [['all', 'All'], ['mi', 'Standard'], ['api', 'API']].map((s) =>
      '<span class="' + (R.pipeSrc === s[0] ? 'on' : '') + '" data-ract="psrc" data-v="' + s[0] + '" role="button" tabindex="0">' + esc(s[1]) + '</span>'
    ).join('') + '</div>';
  return '<div class="card"><h2>Pipe, casing & hole tables</h2>' +
    '<div class="pills">' + pills + '</div>' +
    '<div class="two">' +
      '<div class="fld"><label class="lab" for="refPipeQ">Search size, weight or ID</label><input class="inp" id="refPipeQ" data-ref="pipeQ" value="' + esc(R.pipeQ) + '" placeholder="e.g. 9 5/8, 29, 6.184"></div>' +
      '<div class="fld"><div class="lab">Source filter</div>' + srcSeg + '</div>' +
    '</div>' +
    '<div id="refPipeOut">' + pipeTableHTML() + '</div></div>';
}

function saltTableHTML() {
  const info = DF.saltInfo(R.salt), rows = DF.TABLES[R.salt] || [];
  const q = String(R.saltQ || '').trim().toLowerCase();
  const anion = DF.anionName(R.salt), other = (r) => DF.tctOther(R.salt, r[0], r[7]), diff = rows.filter((r) => other(r) != null);
  const body = rows.map((r) => {
    const txt = r[0] + ' ' + r[1] + ' ' + r[2] + ' ' + r[3] + ' ' + r[5] + ' ' + raw('density', r[2]) + ' ' + raw('conc', r[5]);
    if (q && txt.toLowerCase().indexOf(q) < 0) return null;
    return '<tr><td>' + fmt(r[0], 1) + '</td><td>' + fmt(r[1], 3) + '</td><td>' + N('density', r[2], 2) + '</td><td>' + fmt(r[3], 0) + '</td><td>' + N('conc', r[5], 1) + '</td><td>' + fmt(r[6], 3) + '</td><td>' + (r[7] == null ? '—' : (r[9] > 0 ? '≤ ' : '') + N('temp', r[7], 1)) + (other(r) == null ? '' : ' *') + '</td></tr>';
  }).filter(Boolean);
  if (!body.length) return '<div class="note">No matching rows for "' + esc(R.saltQ) + '".</div>';
  return '<div class="cap">' + (info.supplement ? '<span class="b b-TYPICAL">TYPICAL</span> ' + esc(info.name + ' (' + info.formula + '). ' + info.source.replace(', not from the M-I manual', '')) : esc(info.name + ' (' + info.formula + ')') + ' — 20 °C, 100% purity') + ' (' + body.length + ' rows).</div>' +
    '<div class="tbl-wrap" style="max-height:360px"><table class="ref-tbl"><thead><tr><th>wt%</th><th>kg/L</th><th>' + uL('density') + '</th><th>' + esc(anion) + ' mg/L</th><th>Salt ' + uL('conc') + '</th><th>Water ' + (unitOf('volume') === 'bbl' ? 'bbl' : 'm³/m³') + '</th><th>TCT ' + uL('temp') + '</th></tr></thead><tbody>' + body.join('') + '</tbody></table></div>' +
    (diff.length ? '<div class="note" id="tctOther">* Another published table gives a warmer crystallization point, or a value where this table has none: ' + diff.map((r) => fmt(r[0], 0) + ' % = ' + N('temp', other(r), 0)).join(', ') + ' ' + uL('temp') + '. Plan with the warmer value and confirm it with a lab test.</div>' : '') +
    (info.note ? '<div class="note">' + esc(info.note) + '</div>' : '');
}

function saltCard() {
  const salts = DF.TABLES.meta.filter((m) => m.available);
  return '<div class="card"><h2>Salt & brine tables</h2>' +
    '<div class="two">' +
      '<div class="fld"><label class="lab" for="refSalt">Salt table</label><select class="sel-lg" id="refSalt" data-rsel="salt">' +
        salts.map((m) => '<option value="' + m.key + '"' + (R.salt === m.key ? ' selected' : '') + '>' + esc(m.name + ' (' + m.formula + ') — ' + (m.supplement ? 'supplementary' : 'T' + m.table)) + '</option>').join('') +
      '</select></div>' +
      '<div class="fld"><label class="lab" for="refSaltQ">Filter wt%, SG or ppg</label><input class="inp" id="refSaltQ" data-ref="saltQ" value="' + esc(R.saltQ) + '" placeholder="e.g. 10, 9.5, 1.1"></div>' +
    '</div>' +
    '<div id="refSaltOut">' + saltTableHTML() + '</div></div>';
}

function refScreen() {
  return '<div class="col">' + converterCard() + saltCard() + '</div><div class="col">' + pipeCard() + '</div>';
}

document.addEventListener('input', (ev) => {
  const t = ev.target; if (!t.dataset || t.dataset.ref === undefined) return;
  const k = t.dataset.ref;
  R[k] = t.value;
  if (k === 'val') { const el = document.getElementById('refConvOut'); if (el) el.innerHTML = convResultsHTML(); }
  else if (k === 'pipeQ') { const el = document.getElementById('refPipeOut'); if (el) el.innerHTML = pipeTableHTML(); }
  else if (k === 'saltQ') { const el = document.getElementById('refSaltOut'); if (el) el.innerHTML = saltTableHTML(); }
});
document.addEventListener('change', (ev) => {
  const t = ev.target; if (!t.dataset || t.dataset.rsel === undefined) return;
  const k = t.dataset.rsel;
  R[k] = t.value;
  if (k === 'from') { const el = document.getElementById('refConvOut'); if (el) el.innerHTML = convResultsHTML(); }
  else if (k === 'salt') { const el = document.getElementById('refSaltOut'); if (el) el.innerHTML = saltTableHTML(); }
});
document.addEventListener('click', (ev) => {
  const t = ev.target.closest ? ev.target.closest('[data-ract]') : null; if (!t) return;
  const a = t.dataset.ract, v = t.dataset.v;
  if (a === 'cat' && CONV[v]) { R.cat = v; R.from = CONV[v].units[0][0]; A.render(); }
  else if (a === 'pcat') { R.pipeCat = v; A.render(); }
  else if (a === 'psrc') { R.pipeSrc = v; A.render(); }
});
document.addEventListener('keydown', (ev) => {
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[role="button"][data-ract]')) { ev.preventDefault(); ev.target.click(); }
});

A.refScreen = refScreen; A.refConvert = refConvert; A.refState = R;
})();
