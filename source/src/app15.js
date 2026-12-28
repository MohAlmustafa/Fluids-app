/* Drilling Fluids App: UI part 15 (Mud Test graphs, share a summary, Learn why). Only shows what is already there: nothing here changes a job or a formula. */
(function () {
'use strict';
const A = window.DFA;
const { S, esc, fmt, val, FIELDS } = A;
const { U, N, uL, conv, dpOf } = A.U, C = DF.C;
const { T, R, P, O } = A.learnKit;
const card = (h, b, id) => '<div class="card"' + (id ? ' id="' + id + '"' : '') + '><h2>' + h + '</h2>' + b + '</div>';
const has = (s, k) => !!s.fields[k] && Number.isFinite(s.fields[k].v), get = (s, k) => (has(s, k) ? s.fields[k].v : null);
/* by test time; two tests with the same time keep the order of saving */
const inTime = () => S.job.samples.map((s, i) => [s, i]).sort((a, b) => new Date(a[0].time) - new Date(b[0].time) || a[1] - b[1]).map((q) => q[0]);
const when = (t) => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/* ---------- Fann curve ---------- */
const RPM = [['r3', 3], ['r6', 6], ['r100', 100], ['r200', 200], ['r300', 300], ['r600', 600]];
const curveTests = () => inTime().filter((s) => RPM.filter((q) => has(s, q[0])).length >= 2);
const pvOf = (s) => (has(s, 'r600') && has(s, 'r300') ? get(s, 'r600') - get(s, 'r300') : get(s, 'PV'));
const ypOf = (s) => (has(s, 'r600') && has(s, 'r300') ? 2 * get(s, 'r300') - get(s, 'r600') : get(s, 'YP'));
/* round steps for an axis from lo to hi */
function ticks(lo, hi, n) { const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map((q) => q * p).find((q) => q >= raw * 0.999), a = Math.floor(lo / st + 1e-9) * st, o = []; for (let v = a; ; v += st) { o.push(parseFloat(v.toPrecision(10))); if (v >= hi - st * 1e-6) break; } return o; }
function curveCard() {
  const L = curveTests(); if (!L.length) return card('Viscometer curve', '<div class="note">Save a Mud Test with two or more viscometer readings to see the curve.</div>');
  const pick = S.curve || {}, a = L.find((s) => s.id === pick.a) || L[L.length - 1], before = L[L.indexOf(a) - 1] || null;
  const b = pick.b === '' ? null : L.find((s) => s.id === pick.b && s !== a) || before || (pick.b ? null : L.filter((s) => s !== a)[0]) || null;
  const X = (r) => 40 + Math.log(r / 3) / Math.log(200) * 262, top = Math.max(...[a, b].filter(Boolean).map((s) => Math.max(...RPM.map((q) => get(s, q[0]) || 0))), 10), ax = ticks(0, top, 4), hi = ax[ax.length - 1], Y = (v) => 164 - v / hi * 138;
  const line = (s, c) => { const p = RPM.filter((q) => has(s, q[0])).map((q) => [X(q[1]), Y(get(s, q[0])), q]); return P(c, 'M' + p.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L')) + p.map((q) => '<g><title>Mud Test ' + s.n + ', ' + q[2][1] + ' rpm: ' + fmt(get(s, q[2][0]), 1) + '</title><circle class="hit" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="13"/>' + O(c + ' dot', q[0].toFixed(1), q[1].toFixed(1), 4.5) + '</g>').join(''); };
  const pic = '<svg class="pic" viewBox="0 0 320 206" role="img" aria-label="Dial reading against speed">' + ax.map((v) => P('p-grid', 'M40 ' + Y(v).toFixed(1) + 'H302') + T(34, (Y(v) + 4).toFixed(1), v, 'end')).join('') + RPM.filter((q) => q[1] !== 200).map((q) => T(X(q[1]).toFixed(1), 180, q[1], 'middle')).join('') + (b ? line(b, 'l2') : '') + line(a, 'l1') + T(4, 13, 'Dial reading') + T(171, 198, 'Speed, rpm', 'middle') + '</svg>';
  const opt = (s, on) => '<option value="' + s.id + '"' + (on ? ' selected' : '') + '>Mud Test ' + s.n + ', ' + esc(when(s.time)) + '</option>';
  const pl = (s) => { const g = (k) => get(s, k) || undefined, fit = (o) => { const r = DF.powerLawParams(Object.assign({ R600: g('r600'), R300: g('r300') }, o)); return r.ok ? r.r : null; }; if (!has(s, 'r600') || !has(s, 'r300')) return null;
    const pipe = fit({}), ann = g('r100') && g('r3') ? fit({ R100: g('r100'), R3: g('r3') }) : null; return pipe && { np: pipe.np, na: ann && ann.na }; }; /* the pipe value needs only 600 and 300 */
  const two = [a].concat(b || []), num = (v, q, dp) => (v == null ? '—' : q ? N(q, v, dp) : fmt(v, dp)), P2 = two.map(pl);
  const row = (t, f) => '<tr><td>' + t + '</td>' + two.map((s, i) => '<td>' + f(s, P2[i]) + '</td>').join('') + '</tr>';
  return card('Viscometer curve', '<div class="fld"><label class="lab" for="curA">Mud Test</label><select class="sel-lg" id="curA" data-cur="a">' + L.slice().reverse().map((s) => opt(s, s === a)).join('') + '</select></div>' +
    (L.length > 1 ? '<div class="fld"><label class="lab" for="curB">Compare with</label><select class="sel-lg" id="curB" data-cur="b"><option value="">Nothing</option>' + L.slice().reverse().filter((s) => s !== a).map((s) => opt(s, s === b)).join('') + '</select></div>' : '') +
    '<div class="fig">' + pic + '</div>' + (b ? '<div class="leg"><span><i class="k1"></i>Mud Test ' + a.n + '</span><span><i class="k2"></i>Mud Test ' + b.n + '</span></div>' : '') +
    '<div class="note">The speed scale is stretched at the low end, so that 3 and 6 rpm can be read.</div>' +
    '<div class="tblw"><table class="ref-tbl"><thead><tr><th>Reading</th>' + two.map((s) => '<th>Mud Test ' + s.n + '</th>').join('') + '</tr></thead><tbody>' + RPM.slice().reverse().filter((q) => two.some((s) => has(s, q[0]))).map((q) => row(q[1] + ' rpm', (s) => num(get(s, q[0]), null, 1))).join('') +
    row('PV, cP', (s) => num(pvOf(s), null, 1)) + row('YP, ' + uL('yp'), (s) => num(ypOf(s), 'yp', 1)) + row('n in the pipe', (s, p) => (p ? fmt(p.np, 3) : '—')) + row('n in the annulus', (s, p) => (p && p.na != null ? fmt(p.na, 3) : '—')) + '</tbody></table></div>', 'curveCard');
}

/* ---------- trends ---------- */
/* low-gravity solids of a test, with the method and the densities of the Solids analysis screen */
function lgsOf(s) {
  if (!['MW', 'Cl', 'oil', 'water'].every((k) => has(s, k)) || ((s.basis === 'whole') !== (S.solSys !== 'water'))) return null;
  const o = { MW: get(s, 'MW'), Cl: get(s, 'Cl'), oil: get(s, 'oil'), water: get(s, 'water'), rhoOil: val('sol.rhoOil'), rhoLGS: val('sol.rhoLGS'), rhoHGS: S.hgsMode === 'override' ? val('sol.rhoHGSo') : (val('sg') || 4.2) * C.PPG_PER_SG };
  if (![o.rhoOil, o.rhoLGS, o.rhoHGS].every(Number.isFinite)) return null;
  const r = S.solSys === 'water' ? DF.solidsWBM(o) : DF.solidsOilBased(o); return r.ok && Number.isFinite(r.r.LGS_pct) ? r.r.LGS_pct : null;
}
const TREND = [['MW', 'Mud weight', 'density', 2], ['PV', 'Plastic viscosity', null, 0, 'cP', pvOf], ['YP', 'Yield point', 'yp', 0, '', ypOf], ['g10m', '10 min gel', 'yp', 0], ['flApi', 'API fluid loss', null, 1, 'mL/30 min'], ['flHthp', 'HTHP fluid loss', null, 1, 'mL/30 min'], ['LGS', 'Low-gravity solids', null, 1, '% v/v', lgsOf], ['MBT', 'MBT', 'conc', 1]];
function trend(d) {
  const [k, name, q, dp0, u, f] = d, L = inTime().map((s) => [s, f ? f(s) : get(s, k)]).filter((x) => x[1] != null); if (!L.length) return '';
  const dp = q ? dpOf(q, dp0) : dp0, V = L.map((x) => (q ? conv(q, x[1]) : x[1])), unit = q ? uL(q) : u, last = V[V.length - 1], prev = V[V.length - 2];
  const head = '<div class="thead"><span>' + name + '</span><b>' + fmt(last, dp) + ' ' + esc(unit) + '</b></div>'; if (L.length < 2) return '<div class="trend" data-trend="' + k + '">' + head + '<div class="note">One test only. The graph starts with the second.</div></div>';
  let lo = Math.min(...V), hi = Math.max(...V); const pad = Math.max((hi - lo) * 0.15, Math.abs(hi) * 0.02, 0.5 * Math.pow(10, -dp)); lo = lo >= 0 ? Math.max(0, lo - pad) : lo - pad; hi += pad;
  const ax = ticks(lo, hi, 3), a = ax[0], b = ax[ax.length - 1], dec = Math.max(0, ...ax.map((v) => (String(v).split('.')[1] || '').length)), Y = (v) => 92 - (v - a) / (b - a) * 80;
  const t = L.map((x) => new Date(x[0].time).getTime()), span = t[t.length - 1] - t[0], X = (i) => 48 + (span ? (t[i] - t[0]) / span : i / (L.length - 1)) * 258;
  const diff = last - prev, same = Math.abs(diff) < 0.5 * Math.pow(10, -dp);
  return '<div class="trend" data-trend="' + k + '">' + head + '<svg class="pic" viewBox="0 0 320 112" role="img" aria-label="' + name + ' of ' + L.length + ' Mud Tests">' + ax.map((v) => P('p-grid', 'M48 ' + Y(v).toFixed(1) + 'H306') + T(42, (Y(v) + 4).toFixed(1), fmt(v, dec), 'end')).join('') + P('l1', 'M' + V.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L')) +
    V.map((v, i) => '<g><title>Mud Test ' + L[i][0].n + ', ' + esc(when(L[i][0].time)) + ': ' + fmt(v, dp) + ' ' + esc(unit) + '</title><circle class="hit" cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="11"/>' + O('l1 dot', X(i).toFixed(1), Y(v).toFixed(1), L.length > 20 ? 3 : 4) + '</g>').join('') + T(48, 108, esc(when(L[0][0].time))) + T(306, 108, esc(when(L[L.length - 1][0].time)), 'end') + '</svg>' +
    '<div class="note">' + (same ? 'Same as the test before.' : (diff > 0 ? 'Up ' : 'Down ') + fmt(Math.abs(diff), dp) + ' from the test before.') + '</div></div>';
}
function trendCards() {
  const L = inTime(), h = TREND.map(trend).join(''), lgs = L.some((s) => lgsOf(s) != null);
  const cell = (s, d) => { const v = d[5] ? d[5](s) : get(s, d[0]); return v == null ? '—' : d[2] ? N(d[2], v, d[3]) : fmt(v, d[3]); }, used = TREND.filter((d) => L.some((s) => cell(s, d) !== '—'));
  return card('Trends', '<div class="note">Every saved Mud Test of this job, in the order of the test time.</div>' + h + '<div class="note">' + (lgs ? 'Low-gravity solids are worked out with the densities on Solids analysis, only for tests with mud weight, chloride, oil and water.' : 'Low-gravity solids show here when a Mud Test has mud weight, chloride (' + (S.solSys === 'water' ? 'filtrate' : 'whole mud') + '), oil and water.') + '</div>' +
    '<details><summary>All values in a table</summary><div class="tblw"><table class="ref-tbl"><thead><tr><th>Mud Test</th><th>Time</th>' + used.map((d) => '<th>' + d[1] + ', ' + esc(d[2] ? uL(d[2]) : d[4]) + '</th>').join('') + '</tr></thead><tbody>' + L.slice().reverse().map((s) => '<tr><td>' + s.n + '</td><td>' + esc(when(s.time)) + '</td>' + used.map((d) => '<td>' + cell(s, d) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></details>', 'trendCard');
}
A.graphsView = () => '<div class="col grv">' + curveCard() + '</div><div class="col grv">' + trendCards() + '</div>';
A.testTabs = () => (S.job.samples.length ? '<div class="pills" style="width:100%">' + [['form', 'Enter a test'], ['graphs', 'Graphs']].map((q) => '<button type="button" class="pill' + ((S.testView || 'form') === q[0] ? ' on' : '') + '" data-tview="' + q[0] + '"' + ((S.testView || 'form') === q[0] ? ' aria-current="true"' : '') + '>' + q[1] + '</button>').join('') + '</div>' : '');
document.addEventListener('change', (ev) => { const t = ev.target; if (!t.dataset || !t.dataset.cur) return; const now = { a: document.getElementById('curA').value, b: (document.getElementById('curB') || {}).value }; S.curve = t.dataset.cur === 'a' ? { a: t.value, b: now.b === t.value ? undefined : now.b } : { a: now.a, b: t.value }; A.render(); const e = document.querySelector('[data-cur="' + t.dataset.cur + '"]'); if (e) e.focus(); });

/* ---------- share a summary ---------- */
const REVIEW = 'Engineering calculation for review, not an approved procedure.';
const stamp = (t) => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const jobLine = () => (S.job.label ? ['Job: ' + S.job.label] : []);
function recText(rec, old) {
  const w = rec.warnings || [], stop = w.filter((t) => /^STOP/.test(t)), o = [rec.title].concat(jobLine(), stamp(rec.t || Date.now()));
  if (old) o.push('', 'OLD RESULT: the values were changed after this was worked out.');
  if (stop.length) o.push('', ...stop);
  const more = w.filter((t) => !/^STOP/.test(t)).map((t) => '- ' + t); if (more.length) more.unshift('', 'READ THIS');
  o.push('', 'RESULT', ...(rec.display ? rec.display.rows : []).map((r) => r[0] + ': ' + r[1]), ...more, '', 'WORKED OUT FROM', ...Object.values(rec.inputs).filter((i) => String(i.text).trim() !== '').map((i) => i.name + ': ' + (i.text + ' ' + A.U.label(i.u || '')).trim()));
  return o.concat('', rec.safety || REVIEW).join('\n');
}
function testText(s) {
  const o = ['Mud Test ' + s.n].concat(jobLine(), stamp(s.time), ''), num = (q, v) => parseFloat(conv(q, v).toPrecision(5));
  A.SAMPLE_KEYS.forEach((k) => { if (has(s, k)) { const q = s.fields[k].q; o.push(({ r600: '600 rpm', r300: '300 rpm', r200: '200 rpm', r100: '100 rpm', r6: '6 rpm', r3: '3 rpm' }[k] || FIELDS['s.' + k].name) + ': ' + num(q, s.fields[k].v) + ' ' + (A.U.QS.some((x) => x[0] === q) ? uL(q) : FIELDS['s.' + k].u.replace('mL/30m', 'mL/30 min')) + (k === 'Cl' ? (s.basis === 'whole' ? ' (whole mud)' : ' (filtrate)') : '')); } });
  return o.map((t) => t.trim()).join('\n');
}
/* the record that Save would make, without saving it */
function draft(fn) {
  const j = S.job, k = [j.calculations, j.seq.calc, j.modified, S.selCalc, S.notice]; j.calculations = [];
  try { fn(); return j.calculations[0] || null; } finally { [j.calculations, j.seq.calc, j.modified, S.selCalc, S.notice] = k; }
}
A.savers = Object.assign({ mud: (id) => A.saveCalc(id) }, A.saversOf4, A.saversOf5, A.saversOf7, A.saversOf8, A.saversOf9);
A.shareBtn = (kind, id) => '<button type="button" class="btn btn-2" data-share="' + kind + '" data-id="' + (id || '') + '">Share</button>';
function textFor(kind, id) {
  if (kind === 'test') { const s = S.job.samples.find((x) => x.id === id); return s ? testText(s) : ''; }
  if (kind === 'saved') { const c = S.job.calculations.find((x) => x.id === id); return c ? recText(c, A.isStale(c)) : ''; }
  const r = draft(() => A.savers[kind](id)); return r ? recText(r) : '';
}
let tt = null;
function toast(t) { let e = document.getElementById('toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.className = 'show'; clearTimeout(tt); tt = setTimeout(() => { e.className = ''; }, 4000); }
/* last way out, when the browser gives neither sharing nor copying: show the text so that it can be copied by hand */
function showText(t) { const d = document.createElement('dialog'); d.className = 'sharebox'; d.innerHTML = '<div class="h3">Copy this text</div><textarea class="inp" rows="12" readonly aria-label="Summary"></textarea><button type="button" class="btn">Close</button>'; const a = d.querySelector('textarea'); a.value = t; d.querySelector('button').onclick = () => d.close(); d.onclose = () => d.remove(); document.body.appendChild(d); d.showModal(); a.focus(); a.select(); }
async function share(text) {
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it in WhatsApp or an e-mail.'); } catch (e) { showText(text); }
}
document.addEventListener('click', (ev) => {
  const t = ev.target.closest ? ev.target.closest('[data-share],[data-tview]') : null; if (!t) return;
  if (t.dataset.tview) { S.testView = t.dataset.tview; S.notice = null; A.render(); return; }
  const x = textFor(t.dataset.share, t.dataset.id); if (x) share(x); else toast('Nothing to share yet.');
});
A.shareText = textFor;

/* ---------- Learn why: the lesson page that explains a warning ---------- */
/* [words in the warning, lesson, words in the page title]. The first that fits is used. */
const WHY = [
  [/H2S|sulfide/i, 'contam', 'Hydrogen sulphide'],
  [/^(Closest nozzle|Best-fit|Bit pressure|Calculated bit|Horsepower)/, 'rheology', 'Plan the hydraulics'],
  [/^Retort sum|no retort|negative solids|LGS|low-gravity solids result/i, 'testing', 'Retort'],
  [/Bentonite|MBT/, 'testing', 'Sand and MBT'],
  [/600 reading|PV or YP|YP is below/, 'rheology', 'Bingham'],
  [/pore pressure|can start a kick|well can flow|Swab EMW|swabbing|no trip time/i, 'functions', 'Control the pressure'],
  [/squeeze|gunk|slurry/i, 'losses', 'Place a pill'],
  [/LCM|sealing|granular/, 'losses', 'LCM'],
  [/complete loss|severe loss|partial loss|Losses return/i, 'losses', 'How bad'],
  [/\bcement/i, 'contam', 'Cement'],
  [/carbonate|bicarbonate/i, 'contam', 'Carbonate'],
  [/gypsum|anhydrite|free calcium/i, 'contam', 'Anhydrite'],
  [/fracture gradient|lost circulation|high risk of losses/i, 'losses', 'Prevent it'],
  [/sticking force|cake builds|Overbalance is above/i, 'filtration', 'Differential sticking'],
  [/degrees beds|cuttings bed|kick-off depth entered|inclined-hole|inclination entered/i, 'cleaning', 'The angle'],
  [/rotation/i, 'cleaning', 'Rotation'],
  [/Cuttings concentration|cuttings load|Transport ratio|not lifted/i, 'cleaning', 'What helps'],
  [/slip velocity/i, 'cleaning', 'Three kinds of settling'],
  [/R100\/R3|Low-shear yield/i, 'rheology', 'Gels and low shear'],
  [/turbulent|Reynolds|Re = 2,100/i, 'rheology', 'Kinds of flow'],
  [/Dilution also/i, 'solctl', 'Dilution'],
  [/emulsion|emulsifier/i, 'nonaq', 'How an emulsifier works'],
  [/weighting agent adds solids/i, 'composition', 'Weight material'],
  [/crystallization/i, 'complet', 'The crystal point']];
function whyPage(t) { const m = /^(Method|Quick estimate|Pipe end|Constants)\b/.test(t) ? null : WHY.find((q) => q[0].test(t)); if (!m) return null; const l = A.learnData.LESSONS.find((q) => q.id === m[1]), i = l.pages.findIndex((g) => g.t.includes(m[2])); return i < 0 ? null : { id: l.id, i, t: l.pages[i].t }; }
A.why = (t) => { const p = whyPage(String(t)); return p ? ' <button type="button" class="link lw" data-lrn="why" data-id="' + p.id + '" data-i="' + p.i + '" aria-label="Learn why: ' + esc(p.t) + '">Learn why</button>' : ''; };
A.whyData = { WHY, whyPage };
})();
