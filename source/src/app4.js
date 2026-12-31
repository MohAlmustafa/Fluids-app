/* Drilling Fluids App: UI part 4 (Version 2: well, volumes, circulation, displacement). */
(function () {
'use strict';
const A = window.DFA;
const { S, esc, fmt, parseNum, touch } = A;
const { U, N, uL, unitOf, raw, eg, show, store } = A.U;
const P = DF.PIPE;
const SAFE = 'Engineering calculation for review, not an approved procedure. Final decisions rest with the approved program, company procedures, equipment limits and responsible drilling personnel.';
const KINDS = {
  dp: ['Drill pipe', 'drillPipe'],
  hwdp: ['Heavy-weight pipe', 'hwdp'],
  dc: ['Drill collar', 'collar'],
  mwd: ['MWD / LWD tool', 'bhaOds'],
  motor: ['Mud motor / RSS', 'bhaOds'],
  bha: ['Stabilizer / Jar / Sub', 'bhaOds'],
  tubing: ['Tubing', 'tubing']
};
const isBha = (k) => k === 'mwd' || k === 'motor' || k === 'bha';
const HTYPES = { casing: 'Casing', liner: 'Liner', open: 'Open hole' };

function defaultWell() {
  return { tvd: '', holes: [], string: [], pump: { mode: 'direct', output: '0.1194', liner: '', stroke: '', eff: '96.5' }, spm: '', surface: { mode: 'direct', volume: '', pits: [] }, tjOn: false,
    ops: { pipe: 's:0', od: '', id: '', len: '1000', kind: '', from: '', to: '', excess: '0' } };
}
function W() { const j = S.job; if (!j.well) j.well = defaultWell(); const w = j.well; if (!w.ops) w.ops = defaultWell().ops; return w; }
function frac(x) {
  const w = Math.floor(x + 1e-9), f = x - w;
  for (const d of [2, 4, 8, 16, 32]) { const n = Math.round(f * d); if (Math.abs(f - n / d) < 0.0006) { if (n === 0) return String(w); if (n === d) return String(w + 1); return (w ? w + ' ' : '') + n + '/' + d; } }
  return String(x);
}
/* Nominal size stays in inches (9 5/8 in.). A size that is not a nominal fraction is shown in the chosen unit. */
function size(x) { const f = frac(x); return /^[\d /]+$/.test(f) ? f + ' in.' : raw('dia', Number(x)) + ' ' + uL('dia'); }
const num = (t) => { const n = parseNum(t); return Number.isFinite(n) ? n : undefined; };
const tbl = (name) => P[name] || [];
function optsFor(tableName, cur) {
  if (tableName === 'bhaOds') {
    const ods = P.bhaOds || [];
    return '<option value="">Choose OD preset…</option>' + ods.map((d, i) => '<option value="t' + i + '"' + (cur === 't' + i ? ' selected' : '') + '>' + esc(size(d) + ' OD (enter actual ID)') + '</option>').join('') + '<option value="custom"' + (cur === 'custom' ? ' selected' : '') + '>Custom entry (type OD and ID)</option>';
  }
  const rows = tbl(tableName), mi = (P.miCounts && P.miCounts[tableName]) || rows.length;
  const opt = (r, i, tag) => '<option value="t' + i + '"' + (cur === 't' + i ? ' selected' : '') + '>' + esc(frac(r[0]) + ' in., ' + r[1] + ' lb/ft, ID ' + raw('dia', r[2]) + (unitOf('dia') === 'in.' ? '' : ' mm') + (tag ? ' [API]' : '')) + '</option>';
  const miHtml = rows.slice(0, mi).map((r, i) => opt(r, i, false)).join('');
  const apiHtml = rows.slice(mi).map((r, i) => opt(r, mi + i, true)).join('');
  return '<option value="">Choose a size…</option>' +
    (apiHtml ? '<optgroup label="Standard sizes">' + miHtml + '</optgroup><optgroup label="Additional common API sizes">' + apiHtml + '</optgroup>' : miHtml) +
    '<option value="custom"' + (cur === 'custom' ? ' selected' : '') + '>Custom entry (type OD and ID)</option>';
}
function openOpts(cur) {
  const rows = P.openHole, mi = (P.miCounts && P.miCounts.openHole) || rows.length;
  const opt = (d, i, tag) => '<option value="t' + i + '"' + (cur === 't' + i ? ' selected' : '') + '>' + esc(frac(d) + ' in. (' + raw('dia', d) + (unitOf('dia') === 'in.' ? '' : ' mm') + ')' + (tag ? ' [API]' : '')) + '</option>';
  const miHtml = rows.slice(0, mi).map((d, i) => opt(d, i, false)).join('');
  const apiHtml = rows.slice(mi).map((d, i) => opt(d, mi + i, true)).join('');
  return '<option value="">Choose a size…</option>' +
    (apiHtml ? '<optgroup label="Standard bit sizes">' + miHtml + '</optgroup><optgroup label="Additional common bit sizes">' + apiHtml + '</optgroup>' : miHtml) +
    '<option value="custom"' + (cur === 'custom' ? ' selected' : '') + '>Custom entry (type diameter)</option>';
}
const inp = (path, v, label, extra) => '<div class="fld"><label class="lab">' + label + (extra && extra.badge ? ' ' + extra.badge : '') + '</label><input class="inp" data-w="' + path + '"' + (extra && extra.q ? ' data-q="' + extra.q + '"' : '') + ' value="' + esc(show(extra && extra.q, v)) + '" inputmode="decimal" aria-label="' + esc(label.replace(/<[^>]*>/g, '')) + '"' + (extra && extra.ph ? ' placeholder="' + esc(extra.ph) + '"' : '') + '></div>';
const sel = (attr, path, inner, label) => '<div class="fld"><label class="lab">' + label + '</label><select class="sel-lg" data-' + attr + '="' + path + '" aria-label="' + esc(label) + '">' + inner + '</select></div>';
const badge = (t, wb) => '<span class="b b-' + t + '"' + (wb ? ' data-wbadge="' + wb + '"' : '') + '>' + t + '</span>';

/* ---------- inputs to the engine ---------- */
/* the ID in the box is still the one of the table row */
const asTable = (table, x) => { const r = x.sel && x.sel[0] === 't' ? tbl(table)[Number(x.sel.slice(1))] : null; return !!r && Math.abs((Array.isArray(r) ? r[2] : r) - num(x.id)) < 0.0006 && (!Array.isArray(r) || x.od == null || x.od === '' || Math.abs(r[0] - num(x.od)) < 0.0006); };
function holeFrom(h) {
  return { type: h.type, top: num(h.top), bottom: num(h.bottom), id: num(h.id), washout: num(h.washout), caliper: num(h.caliper), custom: h.sel === 'custom' };
}
function compName(c) {
  if (c.toolName && String(c.toolName).trim()) return String(c.toolName).trim() + ' (' + size(c.od) + ')';
  return size(c.od) + ' ' + (KINDS[c.kind] ? KINDS[c.kind][0].toLowerCase() : c.kind) + (c.wt ? ' ' + c.wt + ' lb/ft' : '');
}
function stringFrom(c) {
  const bha = isBha(c.kind), idx = c.sel && c.sel[0] === 't' ? Number(c.sel.slice(1)) : -1;
  const tblName = KINDS[c.kind] ? KINDS[c.kind][1] : '';
  const mi = (P.miCounts && P.miCounts[tblName]) || 999;
  const src = (c.sel === 'custom' || bha || !asTable(tblName, c)) ? 'custom entry' : (idx >= mi ? 'API table' : 'built-in table');
  const o = { kind: c.kind, od: num(c.od), id: num(c.id), len: num(c.len), source: src, toolName: c.toolName || '' };
  if (!bha && idx >= 0 && asTable(tblName, c)) { const r = tbl(tblName)[idx]; if (r) { o.wt = r[1]; if (c.kind === 'hwdp') o.dispPrinted = r[3]; } }
  if (c.tj && (c.tj.od || c.tj.id || c.tj.len || c.tj.joint)) o.tj = { od: num(c.tj.od), id: num(c.tj.id), len: num(c.tj.len), joint: num(c.tj.joint) };
  o.name = Number.isFinite(o.od) ? compName(o) : '';
  return o;
}
const pumpSpec = (p) => (p.mode === 'direct' ? { mode: 'direct', output: num(p.output) } : { mode: p.mode === 'duplex' ? 'duplex' : 'calc', liner: num(p.liner), rod: num(p.rod), stroke: num(p.stroke), eff: num(p.eff) });
function compute(opts) {
  opts = opts || {};
  const w = opts.well || W(), pump = w.pump;
  const usePump = pumpSpec(pump);
  const input = { holes: w.holes.map(holeFrom), string: w.string.map(stringFrom), tjOn: !!w.tjOn, spm: num(w.spm),
    pump: opts.ignorePump ? { mode: 'direct', output: 1 } : usePump };
  if (w.surface.mode === 'direct') input.surfaceVolume = num(w.surface.volume);
  else input.pits = w.surface.pits.map((p) => ({ L: num(p.L), W: num(p.W), D: num(p.D), shape: p.shape, level: num(p.level) }));
  const res = DF.wellVolumes(input);
  if (res.ok) {
    if (w.holes.some((h) => (h.type === 'casing' || h.type === 'liner') && (h.sel === 'custom' || !asTable('casing', h)))) res.warnings.push('A casing or liner ID was typed as a custom entry. Confirm it is the actual ID for the weight and grade, not the nominal size.');
    const surfaceEntered = w.surface.mode === 'direct' ? Number.isFinite(num(w.surface.volume)) : w.surface.pits.length > 0;
    if (!surfaceEntered) res.warnings.push('No surface volume entered: total circulating volume equals the hole volume only.');
    if (w.surface.mode === 'pits') w.surface.pits.forEach((p, n) => { const h = num(p.shape === 'horiz' ? p.D : p.H), l = num(p.level); if (Number.isFinite(h) && Number.isFinite(l) && l > h * 12) res.warnings.push('Pit ' + (n + 1) + ': the mud level is above the ' + (p.shape === 'horiz' ? 'tank diameter' : p.shape ? 'tank height' : 'pit height') + '.'); });
    if (w.pump.mode === 'direct') res.warnings.push('Pump output ' + show('pumpout', w.pump.output || '') + ' ' + uL('pumpout') + ' is used as entered. The ' + raw('pumpout', 0.1194) + ' reference is taken at 96.5 % efficiency: confirm it for this pump.');
    if (!Number.isFinite(num(w.spm))) res.warnings.push('No pump rate entered: times and annular velocities are not shown.');
    const tvd = num(w.tvd);
    if (Number.isFinite(tvd)) {
      if (!(tvd > 0)) res.warnings.push('TVD must be greater than 0.');
      else if (tvd > res.r.TD + 1e-6) res.warnings.push('TVD (' + U('length', tvd, 0) + ') is greater than measured depth MD (' + U('length', res.r.TD, 0) + '). Check the depths before running hydrostatic pressure or ECD.');
    }
  }
  return { res, input };
}

/* ---------- screen ---------- */
function holeCard() {
  const w = W();
  const rows = w.holes.map((h, i) => {
    const p = 'holes.' + i, isOpen = h.type === 'open', custom = h.sel === 'custom';
    const table = isOpen ? openOpts(h.sel) : optsFor('casing', h.sel);
    return '<div class="rowbox"><div class="rowhead"><b>Interval ' + (i + 1) + ': ' + HTYPES[h.type] + '</b><button class="btn btn-2 sm" data-wact="delhole" data-i="' + i + '">Remove</button></div>' +
      sel('wopt', p + '.type', Object.keys(HTYPES).map((k) => '<option value="' + k + '"' + (h.type === k ? ' selected' : '') + '>' + HTYPES[k] + '</option>').join(''), 'Type') +
      sel('wsel', 'holes.' + i, table, isOpen ? 'Bit or hole size' : 'Casing size, weight (actual ID comes from the table)') +
      (custom || h.id ? inp(p + '.id', h.id, 'Inside diameter, ' + uL('dia'), { q: 'dia', badge: badge(custom || !asTable(isOpen ? 'openHole' : 'casing', h) ? 'USER' : 'STANDARD', p) }) : '') +
      '<div class="two">' + inp(p + '.top', h.top, 'Top, ' + uL('length') + ' MD', { q: 'length', badge: badge('F') }) + inp(p + '.bottom', h.bottom, 'Bottom, ' + uL('length') + ' MD', { q: 'length', badge: badge('F') }) + '</div>' +
      (isOpen ? '<div class="two">' + inp(p + '.washout', h.washout, 'Washout, % extra volume', { ph: 'blank = gauge' }) + inp(p + '.caliper', h.caliper, 'or caliper diameter, ' + uL('dia'), { q: 'dia', ph: 'blank' }) + '</div><div class="cap">With neither, the hole is taken at gauge size and flagged as an estimate. A 10 % diameter washout is about 21 % in volume.</div>' : '') + '</div>';
  }).join('');
  return '<div class="card"><h2>Hole intervals</h2><div class="note">Enter casing, liner and open hole from surface down, in measured depth (MD).</div>' + rows +
    '<div class="btns"><button class="btn btn-2" data-wact="addhole">Add hole interval</button></div>' +
    inp('tvd', w.tvd || '', 'True vertical depth at TD, ' + uL('length') + ' TVD (for hydrostatic & ECD)', { q: 'length', badge: badge('F'), ph: 'optional for volumes' }) +
    (w.holes.some((h) => h.type === 'casing' || h.type === 'liner') ? inp('shoeTVD', w.shoeTVD || '', 'Casing shoe TVD, ' + uL('length') + ' (deepest casing or liner)', { q: 'length', badge: badge('F'), ph: 'blank in a vertical well' }) : '') +
    '<div class="cap">Volumes always use MD. Hydraulics and ECD takes the depth, TVD and casing shoe from here. In a vertical well (TVD equal to MD) the shoe TVD is filled for you.</div></div>';
}
function stringCard() {
  const w = W();
  const rows = w.string.map((c, i) => {
    const p = 'string.' + i, custom = c.sel === 'custom', bha = isBha(c.kind);
    const tjBox = (w.tjOn && c.kind === 'dp') ? '<div class="note"><b>Connection (tool joint) data</b>, typed by you.</div><div class="two">' + inp(p + '.tj.od', (c.tj || {}).od, 'Connection OD, ' + uL('dia'), { q: 'dia', badge: badge('USER') }) + inp(p + '.tj.id', (c.tj || {}).id, 'Connection ID, ' + uL('dia'), { q: 'dia', badge: badge('USER') }) + inp(p + '.tj.len', (c.tj || {}).len, 'Tool-joint length, ' + uL('length'), { q: 'length', badge: badge('USER') }) + inp(p + '.tj.joint', (c.tj || {}).joint, 'Average joint length, ' + uL('length'), { q: 'length', badge: badge('USER') }) + '</div>' : '';
    const toolNote = (c.kind === 'mwd' || c.kind === 'motor') ? '<div class="cap">Internal ΔP across MWD/LWD sensors and mud motors is NOT modelled by pipe-friction formulas — check the vendor sheet and add it separately.</div>' : '';
    const toolNameInp = bha ? '<div class="fld"><label class="lab">Tool label (optional) ' + badge('USER') + '</label><input class="inp" data-w="' + p + '.toolName" value="' + esc(c.toolName || '') + '" placeholder="e.g. MWD + LWD, 6.75 PDM" aria-label="Tool label"></div>' : '';
    return '<div class="rowbox"><div class="rowhead"><b>Component ' + (i + 1) + ': ' + KINDS[c.kind][0] + '</b><button class="btn btn-2 sm" data-wact="delcomp" data-i="' + i + '">Remove</button></div>' +
      sel('wopt', p + '.kind', Object.keys(KINDS).map((k) => '<option value="' + k + '"' + (c.kind === k ? ' selected' : '') + '>' + KINDS[k][0] + '</option>').join(''), 'Type') +
      sel('wsel', 'string.' + i, optsFor(KINDS[c.kind][1], c.sel), bha ? 'Tool OD preset (enter actual ID)' : 'Size') +
      toolNameInp +
      ((custom || bha || c.od) ? '<div class="two">' + inp(p + '.od', c.od, 'OD, ' + uL('dia'), { q: 'dia', badge: badge((custom || bha || !asTable(KINDS[c.kind][1], c)) ? 'USER' : 'STANDARD', p) }) + inp(p + '.id', c.id, 'ID, ' + uL('dia'), { q: 'dia', badge: badge((custom || bha || !asTable(KINDS[c.kind][1], c)) ? 'USER' : 'STANDARD', p), ph: bha ? 'from vendor sheet' : '' }) + '</div>' : '') +
      inp(p + '.len', c.len, 'Length, ' + uL('length'), { q: 'length', badge: badge('F') }) + toolNote + tjBox + '</div>';
  }).join('');
  return '<div class="card"><h2>Drill string</h2><div class="note">List the components from the top down. The bit depth is the total length.</div>' + rows +
    '<div class="btns"><button class="btn btn-2" data-wact="addcomp">Add string component</button></div></div>';
}
function pumpCheckHTML() {
  const w = W(), p = w.pump;
  if (p.mode === 'duplex') { const d = DF.pumpOutput(pumpSpec(p)); return d.ok ? '<div class="res"><span>Duplex 100% output</span><b>' + U('pumpout', d.v100, 4) + '</b></div><div class="res"><span>At ' + fmt(num(p.eff), 1) + ' % efficiency</span><b>' + U('pumpout', d.vstk, 5) + '</b></div>' : ''; }
  if (p.mode !== 'calc') return '';
  const liner = num(p.liner), stroke = num(p.stroke), eff = num(p.eff);
  if (!(liner > 0 && stroke > 0)) return '';
  const chk = DF.pumpTable7aCheck(liner, stroke, eff);
  if (!chk.ok) return '';
  const x = chk.r;
  let h = '<div class="res"><span>Triplex 100% output</span><b>' + U('pumpout', x.v100, 4) + '</b></div>';
  if (x.vstk != null) h += '<div class="res"><span>At ' + fmt(eff, 1) + ' % efficiency</span><b>' + U('pumpout', x.vstk, 5) + '</b></div>';
  if (x.isStroke95Flag) {
    h += '<div class="warn"><span class="ic">!</span><span>Check the stroke: some printed pump tables show values for a 9.5 in. stroke that are about 2.6% low and match a 9.25 in. stroke (' + U('pumpout', x.v100_925, 4) + ' at 100%). This app uses the 9.5 in. formula (' + U('pumpout', x.v100, 4) + '). Confirm actual stroke length.</span></div>';
  } else {
    h += '<div class="cap">Agrees with the printed pump table within ' + U('pumpout', 0.0006, 4) + '.</div>';
  }
  return h;
}
/* flow rate box: another way to type the pump rate. Only strokes per minute are stored. */
function stroke() { const p = W().pump, r = p.mode === 'direct' ? null : DF.pumpOutput(pumpSpec(p)), v = r ? r.vstk : num(p.output); return Number.isFinite(v) && v > 0 ? v : undefined; }
/* a flow rate that was typed is kept (well.flowTyped): when the pump output changes, the strokes are worked out again */
function keepFlow() { const w = W(), v = stroke(), g = num(w.flowTyped); if (v && g > 0) w.spm = String(parseFloat((g / 42 / v).toPrecision(9))); }
function wellFlow() { const v = stroke(), n = num(W().spm); return v && n > 0 ? String(v * 42 * n) : ''; }
function flowText() { const t = Number(show('flow', stroke() ? wellFlow() : W().flowTyped || '')); return t > 0 ? String(parseFloat(t.toPrecision(5))) : ''; }
const spmText = () => { const n = num(W().spm); return Number.isFinite(n) && String(W().spm).length > 6 ? String(parseFloat(n.toPrecision(5))) : (W().spm || ''); }; /* a rate worked out from the flow is long; show it short */
function flowNote() { return stroke() && W().flowTyped ? 'The flow rate you typed is kept. If the pump output changes, the strokes are calculated again. Hydraulics and ECD uses this flow rate.' : stroke() ? 'Type the strokes or the flow rate; the other one is calculated. Hydraulics and ECD uses this flow rate.' : 'Enter the pump output first, then the flow rate can be used.'; }
function pumpCard() {
  const w = W(), p = w.pump;
  const mode = '<div class="seg" style="align-self:flex-start"><span class="' + (p.mode === 'direct' ? 'on' : '') + '" data-wact="pumpmode" data-m="direct" role="button" tabindex="0">Output per stroke</span><span class="' + (p.mode === 'calc' ? 'on' : '') + '" data-wact="pumpmode" data-m="calc" role="button" tabindex="0">Triplex</span><span class="' + (p.mode === 'duplex' ? 'on' : '') + '" data-wact="pumpmode" data-m="duplex" role="button" tabindex="0">Duplex</span></div>';
  const body = p.mode === 'direct' ? inp('pump.output', p.output, 'Pump output, ' + uL('pumpout'), { q: 'pumpout', badge: badge('TYPICAL') }) + '<div class="cap">' + raw('pumpout', 0.1194) + ' ' + uL('pumpout') + ' is your reference output at 96.5 % efficiency. Replace it with the measured output of this pump.</div>'
    : '<div class="two">' + inp('pump.liner', p.liner, 'Liner ID, ' + uL('dia'), { q: 'dia', badge: badge('F') }) + inp('pump.stroke', p.stroke, 'Stroke length, ' + uL('dia'), { q: 'dia', badge: badge('F') }) + (p.mode === 'duplex' ? inp('pump.rod', p.rod || '', 'Rod OD, ' + uL('dia'), { q: 'dia', badge: badge('F') }) : '') + '</div>' + (p.mode === 'duplex' ? '<div class="cap">Double-acting duplex pump. One stroke is one full cycle, forward and back. Duplex pumps usually reach about 85 to 90 % efficiency.</div>' : '') + inp('pump.eff', p.eff, 'Volumetric efficiency, %', { badge: badge('STANDARD') }) + '<div id="pumpCheck">' + pumpCheckHTML() + '</div>';
  return '<div class="card"><h2>Pump and rate</h2>' + mode + body + '<div class="two">' + inp('spm', spmText(), 'Pump rate, strokes per minute', { badge: badge('F') }) +
    '<div class="fld"><label class="lab" for="wFlow">Flow rate, ' + uL('flow') + ' ' + badge('F') + '</label><div class="row"><input class="inp" id="wFlow" data-wflow="1" data-q="flow" inputmode="decimal" autocomplete="off" value="' + esc(flowText()) + '" placeholder="' + eg('flow', 400) + '"></div></div></div><div class="cap" id="wFlowNote">' + flowNote() + '</div></div>';
}
const SHAPES = [['rect', 'Rectangular pit'], ['vert', 'Round tank, standing'], ['horiz', 'Round tank, lying (flat ends)']];
function surfaceCard() {
  const w = W(), s = w.surface;
  const mode = '<div class="seg" style="align-self:flex-start"><span class="' + (s.mode === 'direct' ? 'on' : '') + '" data-wact="surfmode" data-m="direct" role="button" tabindex="0">Enter volume</span><span class="' + (s.mode === 'pits' ? 'on' : '') + '" data-wact="surfmode" data-m="pits" role="button" tabindex="0">Pits and tanks</span></div>';
  let body;
  if (s.mode === 'direct') body = inp('surface.volume', s.volume, 'Surface system volume, ' + uL('volume'), { q: 'volume', badge: badge('F') });
  else body = s.pits.map((p, i) => '<div class="rowbox"><div class="rowhead"><b>Pit ' + (i + 1) + '</b><button class="btn btn-2 sm" data-wact="delpit" data-i="' + i + '">Remove</button></div>' + sel('wopt', 'surface.pits.' + i + '.shape', SHAPES.map((q) => '<option value="' + q[0] + '"' + ((p.shape || 'rect') === q[0] ? ' selected' : '') + '>' + q[1] + '</option>').join(''), 'Shape') + '<div class="two">' + (p.shape === 'vert' ? '' : inp('surface.pits.' + i + '.L', p.L, 'Length, ' + uL('length'), { q: 'length' })) + (p.shape ? inp('surface.pits.' + i + '.D', p.D || '', 'Diameter, ' + uL('length'), { q: 'length' }) : inp('surface.pits.' + i + '.W', p.W, 'Width, ' + uL('length'), { q: 'length' })) + (p.shape === 'horiz' ? '' : inp('surface.pits.' + i + '.H', p.H, 'Height, ' + uL('length'), { q: 'length' })) + inp('surface.pits.' + i + '.level', p.level, 'Mud level, ' + uL('dia'), { q: 'dia' }) + '</div></div>').join('') + '<div class="btns"><button class="btn btn-2" data-wact="addpit">Add pit</button></div>';
  return '<div class="card"><h2>Surface system</h2><div class="note">Surface volume is kept apart from the hole. It is added only to the total circulating volume.</div>' + mode + body + '</div>';
}
function settingsCard() {
  const w = W();
  return '<div class="card"><h2>Tool-joint correction</h2><div class="seg" style="align-self:flex-start"><span class="' + (w.tjOn ? '' : 'on') + '" data-wact="tj" data-m="0" role="button" tabindex="0">OFF, plain pipe</span><span class="' + (w.tjOn ? 'on' : '') + '" data-wact="tj" data-m="1" role="button" tabindex="0">ON, includes tool joints</span></div>' +
    '<div class="note">Built-in values are plain-tube values and exclude tool joints, so displacement, capacity and annular volume are body only. Turn this on to add the connection effect to drill pipe. You type the connection data under each drill pipe component. Heavy-weight pipe is never corrected: its printed displacement already includes the connection.</div></div>';
}
function opsCard() {
  const w = W(), o = w.ops;
  const sOpts = w.string.map((c, i) => '<option value="s:' + i + '"' + (o.pipe === 's:' + i ? ' selected' : '') + '>String: ' + esc((stringFrom(c).name || 'component ' + (i + 1))) + '</option>').join('');
  const groups = [['casing', 'Casing'], ['drillPipe', 'Drill pipe'], ['hwdp', 'HWDP'], ['collar', 'Drill collar'], ['tubing', 'Tubing']].map((g) => '<optgroup label="' + g[1] + ' table">' + tbl(g[0]).map((r, i) => '<option value="' + g[0] + ':' + i + '"' + (o.pipe === g[0] + ':' + i ? ' selected' : '') + '>' + esc(frac(r[0]) + ' in., ' + r[1] + ' lb/ft, ID ' + raw('dia', r[2]) + (unitOf('dia') === 'in.' ? '' : ' mm')) + '</option>').join('') + '</optgroup>').join('');
  const kinds = [['', 'Choose open end or closed end…'], ['pullDry', 'Pulling pipe out, dry'], ['pullWet', 'Pulling pipe out, wet'], ['runOpen', 'Running in, open end'], ['runClosed', 'Running in, closed end (float, plugged bit)']];
  return '<div class="card"><h2>Operations</h2><div class="note"><b>Trips and running pipe or casing.</b> The app does not assume open or closed end.</div>' +
    sel('wopt', 'ops.pipe', (sOpts ? '<optgroup label="Your string">' + sOpts + '</optgroup>' : '') + groups + '<option value="custom"' + (o.pipe === 'custom' ? ' selected' : '') + '>Custom entry (type OD and ID)</option>', 'Pipe') +
    (o.pipe === 'custom' ? '<div class="two">' + inp('ops.od', o.od, 'OD, ' + uL('dia'), { q: 'dia', badge: badge('USER') }) + inp('ops.id', o.id, 'ID, ' + uL('dia'), { q: 'dia', badge: badge('USER') }) + '</div>' : '') +
    inp('ops.len', o.len, 'Length, ' + uL('length'), { q: 'length' }) + sel('wopt', 'ops.kind', kinds.map((k) => '<option value="' + k[0] + '"' + (o.kind === k[0] ? ' selected' : '') + '>' + k[1] + '</option>').join(''), 'Operation') + '<div id="wellTrip"></div>' +
    '<div class="note"><b>Spot a pill over an interval.</b> Uses the annular volume of the interval (needs a valid well).</div><div class="two">' + inp('ops.from', o.from, 'Pill from, ' + uL('length') + ' MD', { q: 'length' }) + inp('ops.to', o.to, 'Pill to, ' + uL('length') + ' MD', { q: 'length' }) + '</div>' + inp('ops.excess', o.excess, 'Excess, % of volume') + '<div id="wellSpot"></div></div>';
}
function wellScreen() {
  return '<div class="col">' + holeCard() + stringCard() + pumpCard() + surfaceCard() + settingsCard() + '</div><div class="col"><div id="wellResults">' + resultsHTML() + '</div>' + opsCard() + '</div>';
}

/* ---------- results ---------- */
const row = (a, b, lab) => '<div class="res"><span>' + esc(a) + '</span><span><b>' + esc(b) + '</b> ' + (lab ? badge(lab) : '') + '</span></div>';
const bb = (x) => U('volume', x, 1);
function timeText(c) { return (c.minutes != null ? fmt(c.minutes, 1) + ' min, ' : '') + fmt(c.strokes, 0) + ' stk'; }
function summaryRows(x) {
  const rows = [
    ['Hole volume, string out (total wellbore volume)', bb(x.holeVolumeStringOut)], ['Internal string volume (string capacity)', bb(x.stringCapacity)], ['Annular volume', bb(x.annularVolume)],
    ['Hole volume with the string in', bb(x.holeVolumeStringIn)], ['Pipe metal displacement', bb(x.displacement)], ['Surface system volume', bb(x.surfaceVolume)], ['Total circulating volume', bb(x.totalCirculating)],
    ['Pump output', U('pumpout', x.vstk, 5)]];
  if (x.flow_bblmin != null) rows.push(['Flow rate', unitOf('flow') === 'gpm' ? fmt(x.flow_bblmin, 3) + ' bbl/min (' + U('flow', x.gpm, 1) + ')' : U('flow', x.gpm, 1)]);
  rows.push(['Total circulation', timeText(x.totalCirc)], ['Hole cycle', timeText(x.holeCycle)], ['Bottoms-up (annular volume)', timeText(x.bottomsUp)], ['Surface to bit (string capacity)', timeText(x.surfaceToBit)]);
  if (x.belowBitVolume > 0.05) rows.push(['Open hole below the bit', bb(x.belowBitVolume)]);
  x.segments.forEach((s) => rows.push(['Annulus ' + N('length', s.from, 0) + ' to ' + U('length', s.to, 0) + ', ' + s.pipe, U('lincap', s.annCap, 5) + ', ' + U('volume', s.annVol, 1) + (s.velocity != null ? ', ' + U('vel', s.velocity, 1) : '')]));
  return rows;
}
function wellSchematicSVG(x) {
  const w = W();
  if (!x || !x.TD || !w || !w.holes || !w.holes.length) return '';
  const holes = w.holes.map(holeFrom).filter((h) => h.id > 0 && h.bottom > h.top).sort((a, b) => a.top - b.top);
  if (!holes.length) return '';
  const maxD = Math.max(...holes.map((h) => h.id), 1);
  const TD = x.TD, cx = 115, topY = 18, H = 176, maxHalfW = 72;
  const yOf = (d) => topY + (d / TD) * H;
  const hwOf = (d) => Math.max(8, (d / maxD) * maxHalfW);
  let g = '<line x1="' + (cx - maxHalfW - 14) + '" y1="' + topY + '" x2="' + (cx + maxHalfW + 14) + '" y2="' + topY + '" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.5"/>';
  const marks = [{ d: 0, lbl: '0 ' + uL('length') }];
  holes.forEach((h) => {
    const y1 = yOf(h.top), y2 = yOf(h.bottom), hw = hwOf(h.id);
    const isOpen = h.type === 'open';
    g += '<rect x="' + (cx - hw).toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + (2 * hw).toFixed(1) + '" height="' + Math.max(2, y2 - y1).toFixed(1) + '" fill="' + (isOpen ? 'var(--c-open)' : 'var(--c-case)') + '" fill-opacity="' + (isOpen ? '0.14' : '0.10') + '" stroke="' + (isOpen ? 'var(--c-open)' : 'var(--c-case)') + '" stroke-width="' + (isOpen ? '1.5' : '2.2') + '"' + (isOpen ? ' stroke-dasharray="4 3"' : '') + '/>';
    if (!isOpen) {
      // Casing/liner shoe triangles
      g += '<polygon points="' + (cx - hw - 6).toFixed(1) + ',' + y2.toFixed(1) + ' ' + (cx - hw).toFixed(1) + ',' + y2.toFixed(1) + ' ' + (cx - hw).toFixed(1) + ',' + (y2 - 7).toFixed(1) + '" fill="var(--c-case)"/>';
      g += '<polygon points="' + (cx + hw + 6).toFixed(1) + ',' + y2.toFixed(1) + ' ' + (cx + hw).toFixed(1) + ',' + y2.toFixed(1) + ' ' + (cx + hw).toFixed(1) + ',' + (y2 - 7).toFixed(1) + '" fill="var(--c-case)"/>';
      marks.push({ d: h.bottom, lbl: U('length', h.bottom, 0) + ' (' + h.type + ')' });
    }
  });
  // Drill string components
  let z = 0;
  const KIND = { dp: 1, hwdp: 1, dc: 1, mwd: 1, motor: 1, bha: 1, tubing: 1 };
  (x.components || []).forEach((c) => {
    const y1 = yOf(z), y2 = yOf(z + c.len), hw = Math.max(3.5, (c.od / maxD) * maxHalfW);
    g += '<rect x="' + (cx - hw).toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + (2 * hw).toFixed(1) + '" height="' + Math.max(2, y2 - y1).toFixed(1) + '" fill="var(--c-' + (KIND[c.kind] ? c.kind : 'dp') + ')" fill-opacity="0.82" rx="1"/>';
    z += c.len;
  });
  marks.push({ d: TD, lbl: 'TD ' + U('length', TD, 0) });
  if (!x.onBottom) marks.push({ d: x.bitDepth, lbl: 'Bit ' + U('length', x.bitDepth, 0) });
  // Deduplicate nearby depth labels
  const seenY = [];
  marks.sort((a, b) => a.d - b.d).forEach((m) => {
    const y = yOf(m.d);
    if (seenY.some((sy) => Math.abs(sy - y) < 12)) return;
    seenY.push(y);
    g += '<line x1="' + (cx + maxHalfW + 8) + '" y1="' + y.toFixed(1) + '" x2="' + (cx + maxHalfW + 18) + '" y2="' + y.toFixed(1) + '" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>';
    g += '<text x="' + (cx + maxHalfW + 22) + '" y="' + (y + 3.5).toFixed(1) + '" font-size="10.5" fill="currentColor">' + esc(m.lbl) + '</text>';
  });
  return '<div class="card"><h2>Wellbore schematic</h2>' +
    '<svg viewBox="0 0 340 212" role="img" aria-label="Wellbore and drill string schematic" style="width:100%;max-width:440px;height:auto;display:block">' + g + '</svg>' +
    '<div class="cap">Solid blue wall = casing/liner; dashed amber = open hole; center column = drill string (amber = BHA/MWD/motor). Not to horizontal scale.</div></div>';
}
function resultsHTML() {
  const w = W();
  if (!w.holes.length || !w.string.length) return '<div class="card"><h2>Result</h2><div class="note">Add at least one hole interval and one string component to see the volumes.</div></div>';
  const { res } = compute();
  if (!res.ok) return '<div class="card"><h2>Result</h2>' + res.errors.map((e) => '<div class="stop"><span class="ic">!</span><span>' + esc(e) + '</span></div>').join('') + '</div>';
  const x = res.r;
  let h = '<div class="card"><h2>Volumes and circulation</h2><div class="note">Measured depth (MD). Bit depth ' + U('length', x.bitDepth, 0) + ', hole TD ' + U('length', x.TD, 0) + (x.onBottom ? ', on bottom' : ', off bottom') + '. Pump: ' + esc(x.pumpSource) + '. Tool-joint correction: ' + (x.tjOn ? 'ON, includes tool joints' : 'OFF, plain pipe') + '.</div><div>' +
    summaryRows(x).map((r) => row(r[0], r[1])).join('') + '</div>';
  h += '<div class="res"><span>Cross-check: string-out volume − displacement − string-in volume</span><span><b>' + U('volume', x.residual, 2) + '</b></span></div>';
  x.notes.forEach((n) => { h += '<div class="note">' + esc(n) + '</div>'; });
  { const sh = A.hydIn().shoe, td = num(w.tvd); if (sh && td > 0 && num(sh.tvd) > td + 1) h += '<div class="stop"><span class="ic">!</span><span>STOP: the casing shoe TVD (' + U('length', num(sh.tvd), 0) + ') is deeper than the TVD at TD (' + U('length', td, 0) + '). Check both depths.</span></div>'; }
  res.warnings.forEach((t) => { h += '<div class="warn"><span class="ic">!</span><span>' + esc(t) + A.why(t) + '</span></div>'; });
  h += '<div class="safe"><span class="ic">i</span><span>' + esc(SAFE) + '</span></div><div class="btns"><button class="btn" data-wact="save">Save to results</button>' + A.shareBtn('well') + '</div>';
  if (S.notice && S.notice.screen === 'well') h += '<div class="okb"><span class="ic">✓</span><span>' + esc(S.notice.text) + '</span></div>';
  h += '</div>';
  h += wellSchematicSVG(x);
  h += '<div class="card"><h2>String components</h2>' + x.components.map((c) => '<div class="res"><span>' + esc(c.name) + ' (' + esc(c.source) + (c.corrected ? ', with tool joints' : '') + ')</span><span><b>' + U('length', c.len, 0) + ', ' + U('lincap', c.cap, 5) + ' cap, ' + U('lincap', c.disp, 5) + ' disp</b></span></div>').join('') + '</div>';
  return h;
}
function opResults() {
  const w = W(), o = w.ops; let trip = '', spot = '';
  let props = null; const { res } = compute();
  if (o.pipe && o.pipe[0] === 's') { const c = res.ok ? res.r.components[Number(o.pipe.slice(2))] : null; if (c) props = { cap: c.cap, disp: c.disp }; }
  else if (o.pipe === 'custom') { const od = num(o.od), id = num(o.id); if (od && id && id < od) { const p = DF.stringProps({ kind: 'dc', od, id }, false); props = { cap: p.cap, disp: p.disp }; } }
  else if (o.pipe) { const [t, i] = o.pipe.split(':'), r = tbl(t)[Number(i)]; if (r) { const kind = t === 'hwdp' ? 'hwdp' : 'dc'; const p = DF.stringProps({ kind, od: r[0], id: r[2], dispPrinted: r[3] }, false); props = { cap: p.cap, disp: p.disp }; } }
  const vstk = res.ok ? res.r.vstk : undefined;
  if (props && num(o.len)) {
    const d = DF.displacementOp({ disp: props.disp, cap: props.cap, len: num(o.len), kind: o.kind, vstk });
    if (!d.ok) trip = '<div class="warn"><span class="ic">!</span><span>' + esc(d.errors[0]) + '</span></div>';
    else { const r = d.r; trip = '<div>' + row(r.label, bb(r.volume_bbl) + (r.strokes != null ? ' (' + fmt(r.strokes, 0) + ' stk, rounded up)' : '')) + row('Pipe metal displacement', bb(r.metal_bbl)) + row('Pipe capacity', bb(r.capacity_bbl)) + '</div><div class="note">Open end counts the metal only. Closed end and wet pipe add the capacity.</div>'; }
  } else trip = '<div class="note">Choose the pipe and enter a length.</div>';
  const from = num(o.from), to = num(o.to);
  if (Number.isFinite(from) && Number.isFinite(to)) {
    if (!res.ok) spot = '<div class="note">Complete the well data to size a pill.</div>';
    else {
      const sp = DF.spotPill({ from, to, excess: num(o.excess) || 0, stringCap: res.r.stringCapacity, vstk, segments: res.r.segments, bitDepth: res.r.bitDepth });
      if (!sp.ok) spot = '<div class="warn"><span class="ic">!</span><span>' + esc(sp.errors[0]) + '</span></div>';
      else { const r = sp.r; spot = '<div>' + row('Pill volume', bb(r.pillVolume) + ' (' + fmt(r.pillStrokes, 0) + ' stk, rounded up)') + row('Mud behind the pill', bb(r.behindVolume) + ' (' + fmt(r.behindStrokes, 0) + ' stk, rounded up)') + row('Total pumped to place the pill', bb(r.totalVolume) + ' (' + fmt(r.totalStrokes, 0) + ' stk, rounded up)') + '</div>' + sp.warnings.map((t) => '<div class="warn"><span class="ic">!</span><span>' + esc(t) + A.why(t) + '</span></div>').join(''); }
    }
  }
  return { trip, spot };
}
function refresh() {
  const w = W();
  document.querySelectorAll('[data-wbadge]').forEach((el) => {
    const [list, idx] = el.dataset.wbadge.split('.'), row = w[list] && w[list][Number(idx)]; if (!row) return;
    const usr = list === 'holes' ? (row.sel === 'custom' || !asTable(row.type === 'open' ? 'openHole' : 'casing', row)) : (row.sel === 'custom' || isBha(row.kind) || !asTable(KINDS[row.kind][1], row));
    const lbl = usr ? 'USER' : 'STANDARD'; el.className = 'b b-' + lbl; el.textContent = lbl;
  });
  const a = document.getElementById('wellResults'); if (a) a.innerHTML = resultsHTML();
  const fl = document.getElementById('wFlow'); if (fl && fl !== document.activeElement) fl.value = flowText();
  const fn = document.getElementById('wFlowNote'); if (fn) fn.textContent = flowNote();
  const pc = document.getElementById('pumpCheck'); if (pc) pc.innerHTML = pumpCheckHTML();
  const o = opResults(), t = document.getElementById('wellTrip'), s = document.getElementById('wellSpot'); if (t) t.innerHTML = o.trip; if (s) s.innerHTML = o.spot;
}

/* ---------- save ---------- */
function saveWell() {
  const { res, input } = compute(); if (!res.ok) return;
  const x = res.r, w = W(), inputs = {};
  const add = (id, name, text, label) => { inputs[id] = { id, name, q: 'text', v: null, u: '', text, label: label || 'F', rev: 0 }; };
  w.holes.forEach((h, i) => add('w.hole' + (i + 1), 'Hole interval ' + (i + 1), HTYPES[h.type] + ', ' + show('length', h.top) + ' to ' + show('length', h.bottom) + ' ' + uL('length') + ' MD, ID ' + show('dia', h.id) + ' ' + uL('dia') + (h.type === 'open' ? (h.caliper ? ', caliper ' + show('dia', h.caliper) + ' ' + uL('dia') : h.washout ? ', washout ' + h.washout + ' % volume' : ', gauge hole (estimate)') : ''), h.sel === 'custom' || !asTable(h.type === 'open' ? 'openHole' : 'casing', h) ? 'USER' : 'F'));
  input.string.forEach((c, i) => add('w.comp' + (i + 1), 'String component ' + (i + 1), c.name + ', OD ' + raw('dia', c.od) + ', ID ' + raw('dia', c.id) + ' ' + uL('dia') + ', ' + raw('length', c.len) + ' ' + uL('length') + ', source: ' + c.source + (c.tj && w.tjOn && c.kind === 'dp' ? ', connection OD ' + raw('dia', c.tj.od) + ' ID ' + raw('dia', c.tj.id) + ' ' + uL('dia') + ', TJ ' + raw('length', c.tj.len) + ' per ' + raw('length', c.tj.joint) + ' ' + uL('length') + ' joint' : ''), c.source === 'custom entry' ? 'USER' : 'F'));
  add('w.pump', 'Pump', x.pumpSource + ', output ' + U('pumpout', x.vstk, 5) + (w.spm ? ', ' + spmText() + ' spm' : ''), w.pump.mode === 'direct' ? 'TYPICAL' : 'STANDARD');
  add('w.surface', 'Surface system', U('volume', x.surfaceVolume, 1), 'F');
  add('w.tj', 'Tool-joint correction', x.tjOn ? 'ON, includes tool joints' : 'OFF, plain pipe', 'USER');
  if (w.tvd) add('w.tvd', 'TVD at TD', show('length', w.tvd) + ' ' + uL('length'), 'F');
  if (w.shoeTVD) add('w.shoeTVD', 'Casing shoe TVD', show('length', w.shoeTVD) + ' ' + uL('length'), 'F');
  const rec = { id: 'calc_' + A.pad(++S.job.seq.calc, 4), t: new Date().toISOString(), status: 'current', history: [], tab: 'well', title: 'Well volumes and circulation', type: 'volumes', formulaVersion: '1.0', inputs, constants: Object.assign({}, S.job.constants),
    tableVersions: { pipe: 'M-I Mud Manual Rev. A-0, Tables 2 to 6' }, flaggedRows: [], results: x, display: { head: null, rows: summaryRows(x) }, warnings: res.warnings, safety: SAFE, rounding: { note: 'Full precision stored; values are rounded only when shown.' },
    wellSnapshot: JSON.parse(JSON.stringify(w)) };
  S.job.calculations.push(window.DFA.mark(rec)); S.selCalc = rec.id; touch();
  S.notice = { screen: 'well', text: 'Saved to results as ' + rec.id + '. If you change the well later, the saved result shows STALE: save it again to update.' };
}

/* ---------- events ---------- */
function setPath(path, v) {
  const p = path.split('.'); let o = W();
  for (let i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) o[p[i]] = {}; o = o[p[i]]; }
  o[p[p.length - 1]] = v;
}
function onInput(ev) {
  const t = ev.target; if (!t.dataset) return;
  if (t.dataset.wflow !== undefined) {
    const v = stroke(), g = num(store('flow', t.value)); if (g > 0) W().flowTyped = String(g); else delete W().flowTyped; W().spm = v && g > 0 ? String(parseFloat((g / 42 / v).toPrecision(9))) : '';
    const s = document.querySelector('[data-w="spm"]'); if (s) s.value = spmText();
    touch(); refresh(); return;
  }
  if (t.dataset.w === undefined) return;
  setPath(t.dataset.w, store(t.dataset.q, t.value)); if (t.dataset.w === 'spm') delete W().flowTyped; else if (/^pump\./.test(t.dataset.w)) { keepFlow(); const s = document.querySelector('[data-w="spm"]'); if (s) s.value = spmText(); } touch(); refresh();
}
function fillFromTable(group, row) {
  if (group === 'bhaOds') {
    const od = P.bhaOds[Number(row.sel.slice(1))];
    if (od != null) { row.od = String(od); row.wt = undefined; }
    return;
  }
  const r = tbl(group)[Number(row.sel.slice(1))]; if (!r) return;
  row.od = String(r[0]); row.id = String(r[2]); row.wt = r[1];
}
function onChange(ev) {
  const t = ev.target; if (!t.dataset) return;
  if (t.dataset.wsel !== undefined) {
    const [list, idx] = t.dataset.wsel.split('.'), row = W()[list][Number(idx)]; row.sel = t.value;
    if (t.value && t.value[0] === 't') {
      if (list === 'holes') { const k = Number(t.value.slice(1)); if (row.type === 'open') { row.id = String(P.openHole[k]); } else { const r = P.casing[k]; row.id = String(r[2]); row.od = String(r[0]); row.wt = r[1]; } }
      else fillFromTable(KINDS[row.kind][1], row);
    } else if (t.value === 'custom') { row.id = ''; if (list === 'string') row.od = ''; }
    touch(); A.render(); return;
  }
  if (t.dataset.wopt !== undefined) {
    const path = t.dataset.wopt; setPath(path, t.value);
    const pit = /^surface\.pits\.(\d+)\.shape$/.exec(path); if (pit && t.value === 'rect') delete W().surface.pits[Number(pit[1])].shape; /* as saved by older versions */
    const m = /^(holes|string)\.(\d+)\.(type|kind)$/.exec(path);
    if (m) { const row = W()[m[1]][Number(m[2])]; row.sel = ''; row.id = ''; if (m[1] === 'string') { row.od = ''; row.wt = undefined; } else dropShoe(W()); }
    touch(); A.render();
  }
}
/* no casing or liner left: its shoe TVD must not come back with the next casing */
const dropShoe = (w) => { if (!w.holes.some((h) => h.type === 'casing' || h.type === 'liner')) delete w.shoeTVD; };
function onClick(ev) {
  const t = ev.target.closest ? ev.target.closest('[data-wact]') : null; if (!t) return;
  const a = t.dataset.wact, w = W(), i = Number(t.dataset.i);
  if (a === 'addhole') { const last = w.holes[w.holes.length - 1]; w.holes.push({ type: w.holes.length ? 'open' : 'casing', sel: '', id: '', top: last ? last.bottom || '' : '0', bottom: '', washout: '', caliper: '' }); }
  else if (a === 'delhole') { w.holes.splice(i, 1); dropShoe(w); }
  else if (a === 'addcomp') w.string.push({ kind: w.string.length ? 'dp' : 'dp', sel: '', od: '', id: '', len: '', tj: {} });
  else if (a === 'delcomp') w.string.splice(i, 1);
  else if (a === 'addpit') w.surface.pits.push({ L: '', W: '', H: '', level: '' });
  else if (a === 'delpit') w.surface.pits.splice(i, 1);
  else if (a === 'pumpmode') { w.pump.mode = t.dataset.m; keepFlow(); }
  else if (a === 'surfmode') w.surface.mode = t.dataset.m;
  else if (a === 'tj') w.tjOn = t.dataset.m === '1';
  else if (a === 'save') { saveWell(); A.persist(); }
  else return;
  touch(); A.render();
}
document.addEventListener('input', onInput); document.addEventListener('change', onChange); document.addEventListener('click', onClick);
document.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[role="button"][data-wact]')) { ev.preventDefault(); ev.target.click(); } });
A.wellScreen = wellScreen; A.wellRefresh = refresh; A.wellCompute = compute;
A.saversOf4 = { well: saveWell };
})();
