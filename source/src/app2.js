/* Drilling Fluids App: UI part 2 (calculation tabs, results, saved calculations). */
(function () {
'use strict';
const { S, FIELDS, esc, fmt, pad, entry, val, setValue, touch } = window.DFA;
const { U, uL, unitOf, mass, conv, workNote } = window.DFA.U;
const tct = (F, limit) => (F == null ? 'not available' : (limit ? '≤ ' : '') + U('temp', F, 1));
const perVol = () => (unitOf('conc') === 'lb/bbl' ? 'bbl' : 'm³');
const C = DF.C;
const SAMPLE_KEYS = ['depth', 'temp', 'MW', 'fv', 'r600', 'r300', 'r200', 'r100', 'r6', 'r3', 'PV', 'YP', 'g10s', 'g10m', 'g30m', 'flApi', 'flHthp', 'cake', 'pH', 'Pf', 'Mf', 'Pm', 'Ca', 'MBT', 'sand', 'oil', 'water', 'solids', 'Cl', 'ES'];
const AGENTS = [
  { key: 'barite', name: 'Barite (API)', short: 'barite', sg: 'sg', note: 'The API minimum for standard barite is 4.20. Enter the product data sheet value if different.' },
  { key: 'hematite', name: 'Hematite', short: 'hematite', sg: 'sg.hematite', note: 'The usual value for hematite is SG 5.0. Enter the product data sheet value if different.' },
  { key: 'caco3', name: 'Calcium carbonate (sized)', short: 'calcium carbonate', sg: 'sg.caco3', note: 'The usual value for sized calcium carbonate is SG 2.8. Enter the product data sheet value if different.' },
  { key: 'other', name: 'Other solid (enter SG)', short: 'agent', sg: 'sg.other', note: 'Enter the specific gravity from the product data sheet.' }
];
const isSalt = () => String(S.agent).indexOf('salt:') === 0;
const saltKey = () => S.agent.slice(5);
const dryAgent = () => AGENTS.find((a) => a.key === S.agent) || AGENTS[0];
const agentShort = () => (isSalt() ? DF.saltInfo(saltKey()).name.toLowerCase() : dryAgent().short);
const agentSgId = () => dryAgent().sg;
const curTab = () => (S.tab === 'weightUp' && isSalt() ? 'weightUpSalt' : S.tab);
const packKind = () => (S.packChoice === 'none' ? 'none' : S.packChoice === 'sack' ? 'sack' : dryAgent().key);
const packEntry = () => { const k = packKind(); return k === 'none' ? null : entry('pack.' + k); };
const packVal = () => { const e = packEntry(); return e && Number.isFinite(e.v) ? { size: e.v, unit: 'lb' } : null; };
const BAG_LABEL = { barite: 'barite bag', hematite: 'hematite bag', caco3: 'calcium carbonate bag', other: 'bag', sack: 'sack', salt: 'salt bag' };
const packText = (k) => { const kind = k || packKind(); const e = entry('pack.' + kind); return e.text + ' ' + e.u + ' ' + (BAG_LABEL[kind] || 'bag'); };
const bagRow = (x, kind) => (x.pack ? ['Bags (' + packText(kind) + '), rounded up', String(x.pack.count)] : null);
const rowsClean = (a) => a.filter(Boolean);
const mbRow = (target, resid) => ['Mass-balance check', U('density', target + resid, 2)];

const TABS = {
  weightUp: {
    name: 'Weight-up', get title() { return 'Weight-up with ' + agentShort(); }, pack: true,
    desc: 'Adds dry material to the active volume. If the pits are full, use dump and weight.',
    ids: () => ['V1', 'W1', 'W2', agentSgId()], req: () => ['V1', 'W1', 'W2', agentSgId()],
    run() { return DF.weightUpAdd({ V1: val('V1'), W1: val('W1'), W2: val('W2'), sg: val(agentSgId()), pit: val('pit'), pack: packVal() }); },
    head: (r) => ({ big: U('conc', r.r.lbPerBbl, 1), note: agentShort() + ' per ' + perVol() + ' of initial mud' }),
    rows: (r) => rowsClean([['Total ' + agentShort(), mass(r.r.totalMass_MT, r.r.totalMass_lb)], bagRow(r.r), ['Volume of ' + agentShort() + ' added', U('volume', r.r.volumeAdded_bbl, 1)], ['Final volume', U('volume', r.r.finalVolume_bbl, 1)], mbRow(val('W2'), r.r.massBalanceResidual_ppg)]),
    diff: [['Agent (lb/bbl)', 'lbPerBbl', 1], ['Total agent (MT)', 'totalMass_MT', 2], ['Bags', 'pack.count', 0], ['Final volume (bbl)', 'finalVolume_bbl', 1]],
    work(r) { const x = r.r, W1 = val('W1'), W2 = val('W2'), sg = val(agentSgId()), V1 = val('V1');
      return 'Agent density = ' + fmt(sg, 2) + ' × 8.345 = ' + fmt(x.agentDensity_ppg, 3) + ' ppg\nlb/bbl = 42 × ' + fmt(x.agentDensity_ppg, 3) + ' × (' + fmt(W2, 1) + ' − ' + fmt(W1, 1) + ') ÷ (' + fmt(x.agentDensity_ppg, 3) + ' − ' + fmt(W2, 1) + ')\n       = ' + fmt(x.lbPerBbl, 2) + ' lb/bbl\nTotal  = ' + fmt(V1, 1) + ' bbl × ' + fmt(x.lbPerBbl, 2) + ' = ' + fmt(x.totalMass_lb, 0) + ' lb = ' + fmt(x.totalMass_MT, 2) + ' MT' +
        (x.pack ? '\nBags   = ' + fmt(x.pack.countExact, 2) + ', rounded up to ' + x.pack.count : '') + '\nAdded  = ' + fmt(x.totalMass_lb, 0) + ' ÷ (42 × ' + fmt(x.agentDensity_ppg, 3) + ') = ' + fmt(x.volumeAdded_bbl, 1) + ' bbl\nFinal  = ' + fmt(V1, 1) + ' + ' + fmt(x.volumeAdded_bbl, 1) + ' = ' + fmt(x.finalVolume_bbl, 1) + ' bbl'; }
  },
  weightUpSalt: {
    name: 'Weight-up', get title() { return 'Weight-up with ' + DF.saltInfo(saltKey()).name.toLowerCase() + ' (' + DF.saltInfo(saltKey()).formula + ')'; }, pack: 'salt', table: true,
    get desc() { return 'Raises the density of a clear fluid with a soluble salt. Salt and water per bbl come from ' + DF.saltRef(saltKey()) + ' (20 °C, 100% purity); the water is conserved and the volume grows.'; },
    ids: () => ['V1', 'W1', 'W2', 'wu.purity'], req: () => ['V1', 'W1', 'W2', 'wu.purity'],
    run() { return DF.weightUpSalt({ salt: saltKey(), V1: val('V1'), W1: val('W1'), W2: val('W2'), purity: val('wu.purity') / 100, pack: { size: entry('pack.salt').v, unit: 'lb' } }); },
    head: (r) => ({ big: U('conc', r.r.saltPerBblInitial_lb, 1), note: DF.saltInfo(saltKey()).formula + ' per ' + perVol() + ' of initial fluid' + (r.interpolated ? ' (interpolated)' : '') }),
    rows: (r) => { const x = r.r; return [['Total salt', mass(x.totalSalt_MT, x.totalSalt_lb)], bagRow(x, 'salt'), ['Volume increase', U('volume', x.volumeIncrease_bbl, 1)], ['Final volume', U('volume', x.finalVolume_bbl, 1)], ...(x.saltWater_bbl > 0 ? [['Water that comes with the salt', U('volume', x.saltWater_bbl, 1)]] : []),
      ['Final concentration', fmt(x.finalWeightPct, 2) + ' % w/w (' + fmt(x.finalDensity_kgL, 3) + ' kg/l)'], ['Crystallization point' + (DF.saltInfo(saltKey()).supplement ? ' (TYPICAL)' : ''), tct(x.finalCrystallization_F, x.crystallizationLimit)], ['Mass-balance check', fmt(x.massBalanceResidual_pct, 3) + ' % of final mass']].filter(Boolean); },
    diff: [['Salt (lb/bbl)', 'saltPerBblInitial_lb', 1], ['Total salt (MT)', 'totalSalt_MT', 2], ['Final volume (bbl)', 'finalVolume_bbl', 1]],
    work(r) { const x = r.r; return (x.saltWater_bbl > 0 ? 'The salt brings ' + fmt(x.saltWater_bbl, 2) + ' bbl of water, so Vf = (V1 × water per bbl (start) + water in the salt) ÷ water per bbl (target)\n' : 'The water in the fluid is conserved, so Vf = V1 × water per bbl (start) ÷ water per bbl (target)\n') + '   = ' + fmt(val('V1'), 1) + ' × ... = ' + fmt(x.finalVolume_bbl, 2) + ' bbl\nSalt = Vf × salt per bbl (target) − V1 × salt per bbl (start)\n     = ' + fmt(x.totalSalt_lb * x.purity, 0) + ' lb at 100% purity\nDivided by the purity ' + fmt(x.purity, 2) + ' = ' + fmt(x.totalSalt_lb, 0) + ' lb = ' + fmt(x.totalSalt_MT, 2) + ' MT'; }
  },
  dump: {
    name: 'Dump and weight', title: 'Weight-up at fixed volume (dump and weight)', pack: true,
    desc: 'Use when the pits are full. Mud is dumped and replaced by agent so the final volume stays the same.',
    ids: () => ['V1', 'W1', 'W2', agentSgId()], req: () => ['V1', 'W1', 'W2', agentSgId()],
    run() { return DF.dumpAndWeight({ V1: val('V1'), W1: val('W1'), W2: val('W2'), sg: val(agentSgId()), pack: packVal() }); },
    head: (r) => ({ big: U('volume', r.r.volumeDumped_bbl, 1), note: 'to dump and replace with agent' }),
    rows: (r) => rowsClean([['Mud kept', U('volume', r.r.volumeKept_bbl, 1)], ['Total ' + agentShort(), mass(r.r.totalMass_MT, r.r.totalMass_lb)], bagRow(r.r), mbRow(val('W2'), r.r.massBalanceResidual_ppg)]),
    diff: [['Volume dumped (bbl)', 'volumeDumped_bbl', 1], ['Total agent (MT)', 'totalMass_MT', 2], ['Bags', 'pack.count', 0]],
    work(r) { const x = r.r; return 'V agent = V1 × (W2 − W1) ÷ (agent density − W1)\n       = ' + fmt(val('V1'), 1) + ' × (' + fmt(val('W2'), 1) + ' − ' + fmt(val('W1'), 1) + ') ÷ (' + fmt(x.agentDensity_ppg, 3) + ' − ' + fmt(val('W1'), 1) + ') = ' + fmt(x.volumeDumped_bbl, 2) + ' bbl\nMass   = 42 × ' + fmt(x.agentDensity_ppg, 3) + ' × ' + fmt(x.volumeDumped_bbl, 2) + ' = ' + fmt(x.totalMass_lb, 0) + ' lb'; }
  },
  dilution: {
    name: 'Dilution', title: 'Dilution and mud weight reduction',
    desc: 'Lowers mud weight with a base fluid (water for water-based mud, base oil for oil-based or synthetic mud).',
    ids: () => ['V1', 'W1', 'W2', 'Wd'], req: () => ['V1', 'W1', 'W2', 'Wd'],
    run() { window.DFA.autoDiluent(); return DF.dilution({ V1: val('V1'), W1: val('W1'), W2: val('W2'), Wd: val('Wd'), oilBased: S.job.mud.type === 'oil' || S.job.mud.type === 'synthetic' }); },
    head: (r) => ({ big: U('volume', r.r.diluentVolume_bbl, 1), note: 'diluent to add' }),
    rows: (r) => [['Final volume', U('volume', r.r.finalVolume_bbl, 1)], mbRow(val('W2'), r.r.massBalanceResidual_ppg)],
    diff: [['Diluent (bbl)', 'diluentVolume_bbl', 1], ['Final volume (bbl)', 'finalVolume_bbl', 1]],
    work(r) { return 'Vd = V1 × (W1 − W2) ÷ (W2 − Wd)\n   = ' + fmt(val('V1'), 1) + ' × (' + fmt(val('W1'), 1) + ' − ' + fmt(val('W2'), 1) + ') ÷ (' + fmt(val('W2'), 1) + ' − ' + fmt(val('Wd'), 3) + ') = ' + fmt(r.r.diluentVolume_bbl, 2) + ' bbl'; }
  },
  mix: {
    name: 'Mix two muds', title: 'Mixing two muds',
    desc: 'Mass and volume balance. The contraction defaults to 0 and is flagged as an assumption.',
    ids: () => (S.mixMode === 'target' ? ['mix.V1', 'mix.W1', 'mix.W2', 'mix.Wt'] : ['mix.V1', 'mix.W1', 'mix.V2', 'mix.W2', 'mix.dV']),
    req() { return this.ids().filter((i) => i !== 'mix.dV'); },
    run() { return S.mixMode === 'target' ? DF.mixTwo({ mode: 'target', V1: val('mix.V1'), W1: val('mix.W1'), W2: val('mix.W2'), Wt: val('mix.Wt') })
      : DF.mixTwo({ V1: val('mix.V1'), W1: val('mix.W1'), V2: val('mix.V2'), W2: val('mix.W2'), dV: val('mix.dV') || 0, pit: val('pit') }); },
    head: (r) => (S.mixMode === 'target' ? { big: U('volume', r.r.volumeOfSecond_bbl, 1), note: 'of mud 2 needed' } : { big: U('density', r.r.finalWeight_ppg, 2), note: 'final mud weight' }),
    rows: (r) => (S.mixMode === 'target' ? [['Final volume', U('volume', r.r.finalVolume_bbl, 1)], ['Final weight', U('density', r.r.finalWeight_ppg, 2)]] : [['Final volume', U('volume', r.r.finalVolume_bbl, 1)]]),
    diff: [['Final weight (ppg)', 'finalWeight_ppg', 2], ['Final volume (bbl)', 'finalVolume_bbl', 1], ['Mud 2 needed (bbl)', 'volumeOfSecond_bbl', 1]],
    work(r) { return S.mixMode === 'target' ? 'V2 = V1 × (Wt − W1) ÷ (W2 − Wt)\n   = ' + fmt(val('mix.V1'), 1) + ' × (' + fmt(val('mix.Wt'), 2) + ' − ' + fmt(val('mix.W1'), 2) + ') ÷ (' + fmt(val('mix.W2'), 2) + ' − ' + fmt(val('mix.Wt'), 2) + ') = ' + fmt(r.r.volumeOfSecond_bbl, 2) + ' bbl'
      : 'Wf = (V1 × W1 + V2 × W2) ÷ (V1 + V2 − ΔV)\n   = (' + fmt(val('mix.V1'), 1) + ' × ' + fmt(val('mix.W1'), 2) + ' + ' + fmt(val('mix.V2'), 1) + ' × ' + fmt(val('mix.W2'), 2) + ') ÷ ' + fmt(r.r.finalVolume_bbl, 1) + ' = ' + fmt(r.r.finalWeight_ppg, 3) + ' ppg'; }
  },
  brine: {
    name: 'Brine', get title() { return DF.saltInfo(S.brineSalt).name + ' brine'; }, pack: 'salt', table: true,
    get desc() { return 'Quantities come from ' + DF.saltRef(S.brineSalt) + ' (20 °C, 100% purity), read by density. Density is not additive in volume.'; },
    ids: () => ['brine.d', 'brine.V', 'brine.purity'], req: () => ['brine.d', 'brine.V', 'brine.purity'],
    run() { return DF.brineSalt({ salt: S.brineSalt, density_ppg: val('brine.d'), volume_bbl: val('brine.V'), purity: val('brine.purity') / 100, temp_F: val('brine.T'), pack: { size: entry('pack.salt').v, unit: 'lb' } }); },
    head: (r) => ({ big: U('conc', r.r.saltPerBbl_lb, 1), note: (r.r.purity < 1 ? 'Pure ' : '') + DF.saltInfo(S.brineSalt).formula + ' per ' + perVol() + ' of brine' + (r.interpolated ? ' (interpolated)' : '') }),
    rows: (r) => { const x = r.r, rows = [['Table row', fmt(x.weightPct, 2) + ' % w/w, ' + fmt(x.density_kgL, 3) + ' kg/l'], ['Water per ' + (unitOf('volume') === 'bbl' ? 'bbl' : 'm³') + ' of brine', fmt(x.waterPerBbl_bbl, 4) + (unitOf('volume') === 'bbl' ? ' bbl' : ' m³')], [DF.anionName(S.brineSalt), fmt(x.anion_mgL, 0) + ' mg/l'],
      ['Total salt', mass(x.totalSalt_MT, x.totalSalt_lb)], bagRow(x, 'salt'), ...(x.saltWater_bbl > 0 ? [['Water to add', U('volume', x.totalWater_bbl, 1)], ['Water that comes with the salt', U('volume', x.saltWater_bbl, 1)]] : [['Total water', U('volume', x.totalWater_bbl, 1)]])];
      if (x.crystallization_F != null || DF.saltInfo(S.brineSalt).supplement) rows.push(['Crystallization point' + (DF.saltInfo(S.brineSalt).supplement ? ' (TYPICAL)' : ''), tct(x.crystallization_F, x.crystallizationLimit)]); return rows.filter(Boolean); },
    diff: [['Salt (lb/bbl)', 'saltPerBbl_lb', 1], ['Total salt (MT)', 'totalSalt_MT', 2], ['Water (bbl)', 'totalWater_bbl', 1]],
    work(r) { const x = r.r; return 'Brine density ' + fmt(val('brine.d') / C.PPG_PER_SG, 4) + ' kg/l' + (r.interpolated ? ' lies between two table rows: values are interpolated.' : ' matches a table row.') + '\nSalt per bbl = ' + fmt(x.saltPerBbl_lb, 2) + ' lb, water per bbl = ' + fmt(x.waterPerBbl_bbl, 4) + ' bbl\nSalt  = ' + fmt(val('brine.V'), 1) + ' × ' + fmt(x.saltPerBbl_lb, 2) + ' ÷ ' + fmt(x.purity, 2) + ' = ' + fmt(x.totalSalt_lb, 0) + ' lb' + (x.saltWater_bbl > 0 ? '\nWater in the salt = ' + fmt(x.totalSalt_lb, 0) + ' × (1 − ' + fmt(x.purity, 2) + ') ÷ (8.345 × 42) = ' + fmt(x.saltWater_bbl, 2) + ' bbl\nWater to add = ' + fmt(val('brine.V'), 1) + ' × ' + fmt(x.waterPerBbl_bbl, 4) + ' − ' + fmt(x.saltWater_bbl, 2) + ' = ' + fmt(x.totalWater_bbl, 2) + ' bbl' : ''); }
  },
  slug: {
    name: 'Pipe slug', get title() { return S.slugMode === 'dryPipe' ? 'Pipe slugging (dry pipe from volume)' : 'Pipe slugging (slug volume)'; }, pack: true,
    desc: 'Heavy mud slug pumped into drill pipe before tripping out dry. Uses hydrostatic U-tube balance (0.052 × MW × Ldry).',
    ids: () => (S.slugMode === 'dryPipe' ? ['W1', 'slug.Ws', 'slug.vol', 'slug.pipeId', agentSgId()] : ['W1', 'slug.Ws', 'slug.Ldry', 'slug.pipeId', agentSgId()]),
    req() { return this.ids().filter((i) => i !== agentSgId()); },
    run() {
      return DF.pipeSlug({
        mode: S.slugMode, MW: val('W1'), Ws: val('slug.Ws'), Ldry: val('slug.Ldry'), slugVol_bbl: val('slug.vol'),
        pipeId: val('slug.pipeId'), sg: val(agentSgId()), pack: packVal()
      });
    },
    head: (r) => (S.slugMode === 'dryPipe' ? { big: U('length', r.r.dryPipe_ft, 0), note: 'dry pipe length' } : { big: U('volume', r.r.slugVol_bbl, 1), note: 'heavy slug volume' }),
    rows: (r) => {
      const x = r.r, out = [
        ['Slug length in pipe', U('length', x.slugLen_ft, 0) + ' (pipe cap ' + U('lincap', x.pipeCap_bblFt, 5) + ')'],
        [S.slugMode === 'dryPipe' ? 'Slug volume' : 'Dry pipe length', S.slugMode === 'dryPipe' ? U('volume', x.slugVol_bbl, 1) : U('length', x.dryPipe_ft, 0)],
        ['Hydrostatic drop needed', U('pressure', x.hydroDrop_psi, 0)],
        ['Expected U-tube pit gain (after pumping stops)', U('volume', x.utubeGain_bbl, 1)],
        ['Total pit gain (if pumped from separate slug tank)', U('volume', x.totalPitGain_bbl, 1)]
      ];
      if (x.build) {
        out.push(['To build slug: base mud + ' + agentShort() + ' (SG ' + fmt(x.build.sg, 2) + ')', U('volume', x.build.baseMud_bbl, 1) + ' + ' + mass(x.build.totalMass_MT, x.build.totalMass_lb)]);
        const b = bagRow(x.build);
        if (b) out.push(b);
      }
      return out;
    },
    diff: [['Slug volume (bbl)', 'slugVol_bbl', 1], ['Dry pipe (ft)', 'dryPipe_ft', 0], ['U-tube gain (bbl)', 'utubeGain_bbl', 1]],
    work(r) {
      const x = r.r;
      return 'Pipe capacity = ' + fmt(val('slug.pipeId'), 3) + '² ÷ 1,029.4 = ' + fmt(x.pipeCap_bblFt, 5) + ' bbl/ft\n' +
        'Hydrostatic drop = 0.052 × ' + fmt(x.MW, 2) + ' × ' + fmt(x.dryPipe_ft, 0) + ' = ' + fmt(x.hydroDrop_psi, 1) + ' psi\n' +
        'Slug length = ' + fmt(x.MW, 2) + ' × ' + fmt(x.dryPipe_ft, 0) + ' ÷ (' + fmt(x.Ws, 2) + ' − ' + fmt(x.MW, 2) + ') = ' + fmt(x.slugLen_ft, 1) + ' ft\n' +
        'Slug volume = ' + fmt(x.slugLen_ft, 1) + ' × ' + fmt(x.pipeCap_bblFt, 5) + ' = ' + fmt(x.slugVol_bbl, 2) + ' bbl\n' +
        'U-tube pit gain = ' + fmt(x.dryPipe_ft, 0) + ' × ' + fmt(x.pipeCap_bblFt, 5) + ' = ' + fmt(x.utubeGain_bbl, 2) + ' bbl';
    }
  },
  owr: {
    name: 'OWR adjust', title: 'OBM / SBM oil-water ratio adjustment', pack: 'salt',
    desc: 'Calculates base oil (to raise OWR) or water/CaCl2 brine (to lower OWR) needed to reach a target oil:water ratio.',
    ids: () => ['V1', 'owr.oil', 'owr.water', 'owr.target', 'owr.cacl2', 'owr.purity', 'W1', 'sol.rhoOil'],
    req: () => ['V1', 'owr.oil', 'owr.water', 'owr.target'],
    run() {
      return DF.adjustOWR({
        V1: val('V1'), oilPct: val('owr.oil'), waterPct: val('owr.water'), targetOWR: val('owr.target'),
        cacl2WtPct: val('owr.cacl2') || 0, purity: val('owr.purity') === undefined ? NaN : val('owr.purity') / 100, MW: val('W1'), rhoOil: val('sol.rhoOil') || 7.0,
        pack: { size: entry('pack.salt').v, unit: 'lb' }
      });
    },
    head: (r) => (r.r.oilAdd_bbl > 0 ? { big: U('volume', r.r.oilAdd_bbl, 1), note: 'base oil to add' } : { big: U('volume', r.r.brineAdd_bbl, 1), note: r.r.cacl2WtPct > 0 ? 'CaCl2 brine to add' : 'water to add' }),
    rows: (r) => {
      const x = r.r, out = [
        ['Current OWR → Target OWR', fmt(x.curOWR, 1) + ':' + fmt(100 - x.curOWR, 1) + ' → ' + fmt(x.targetOWR, 1) + ':' + fmt(100 - x.targetOWR, 1)]
      ];
      if (x.oilAdd_bbl > 0) out.push(['Base oil to add', U('volume', x.oilAdd_bbl, 1)]);
      else {
        out.push(['Fresh water needed', U('volume', x.freshWater_bbl, 1)]);
        if (x.cacl2WtPct > 0) {
          out.push(['CaCl2 product, ' + fmt(x.purity * 100, 1).replace(/\.0$/, '') + ' % pure', mass(x.cacl2_MT, x.cacl2_lb)]);
          if (x.pack) out.push(['Salt bags (' + packText('salt') + '), rounded up', String(x.pack.count)]);
          out.push(['Total CaCl2 brine added', U('volume', x.brineAdd_bbl, 1)], ['Brine strength', fmt(x.cacl2WtPct, 1) + ' % w/w, SG ' + fmt(x.brineSG, 3)]);
          if (x.crystallization_F != null) out.push(['Crystallization point of the brine', tct(x.crystallization_F)]);
        }
      }
      out.push(['Final mud volume', U('volume', x.finalVol_bbl, 1)]);
      out.push(['New retort oil / water / solids', fmt(x.newOilPct, 1) + ' / ' + fmt(x.newWaterPct, 1) + ' / ' + fmt(x.newSolidsPct, 1) + ' % v/v']);
      if (x.estFinalMW_ppg != null) out.push(['Estimated final mud weight', U('density', x.estFinalMW_ppg, 2)]);
      return out;
    },
    diff: [['Base oil add (bbl)', 'oilAdd_bbl', 1], ['Brine/water add (bbl)', 'brineAdd_bbl', 1], ['Final volume (bbl)', 'finalVol_bbl', 1]],
    work(r) {
      const x = r.r, V1 = val('V1');
      return 'Current OWR = ' + fmt(x.curOWR, 1) + ':' + fmt(100 - x.curOWR, 1) + ' (Vo = ' + fmt(V1 * val('owr.oil') / 100, 1) + ' bbl, Vw = ' + fmt(V1 * val('owr.water') / 100, 1) + ' bbl)\n' +
        (x.oilAdd_bbl > 0 ? 'Oil to add = Vw × ' + fmt(x.targetOWR, 1) + ' ÷ ' + fmt(100 - x.targetOWR, 1) + ' − Vo = ' + fmt(x.oilAdd_bbl, 2) + ' bbl\n' : 'Water to add = Vo × ' + fmt(100 - x.targetOWR, 1) + ' ÷ ' + fmt(x.targetOWR, 1) + ' − Vw = ' + fmt(x.waterAdd_bbl, 2) + ' bbl\n') +
        (x.cacl2_lb > 0 ? 'Pure CaCl2 = brine × SG × 350.5 × ' + fmt(x.cacl2WtPct, 1) + ' % = ' + fmt(x.cacl2Pure_lb, 0) + ' lb; product = ' + fmt(x.cacl2Pure_lb, 0) + ' ÷ ' + fmt(x.purity, 3) + ' = ' + fmt(x.cacl2_lb, 0) + ' lb\n' + (x.saltWater_bbl > 0 ? 'The product brings ' + fmt(x.saltWater_bbl, 2) + ' bbl of water, so fresh water = ' + fmt(x.waterAdd_bbl, 2) + ' − ' + fmt(x.saltWater_bbl, 2) + ' = ' + fmt(x.freshWater_bbl, 2) + ' bbl\n' : '') : '') +
        'Final volume = ' + fmt(x.finalVol_bbl, 1) + ' bbl';
    }
  },
  pilot: {
    name: 'Pilot test', get title() { return S.pilotMode === 'liquid' ? 'Pilot test converter (liquid)' : 'Pilot test converter (dry)'; }, get pack() { return !(val('V1') > 0) ? false : S.pilotMode === 'liquid' ? 'drum' : 'sack'; }, /* the count of sacks or drums needs the volume */
    desc: 'Scales a lab pilot test (standard 350 mL API lab barrel) to field treatment concentration and total sacks or drums.',
    ids: () => ['pilot.amt', 'pilot.labVol', 'V1'],
    req: () => ['pilot.amt', 'pilot.labVol'],
    run() {
      return DF.pilotTest({
        mode: S.pilotMode, labAmt: val('pilot.amt'), labVol_mL: val('pilot.labVol') || 350, sysVol_bbl: val('V1'),
        pack: { size: entry('pack.sack').v, unit: 'lb' }, drum_gal: entry('pack.drum').v * 42
      });
    },
    head: (r) => (r.r.mode === 'dry' ? { big: U('conc', r.r.lbPerBbl, 2), note: (perVol() === 'bbl' ? fmt(r.r.kgPerM3, 2) + ' kg/m³' : fmt(r.r.lbPerBbl, 2) + ' lb/bbl') + ' field dosage' } : { big: fmt(r.r.galPerBbl, 3) + ' gal/bbl', note: fmt(r.r.volPct, 2) + ' % v/v (' + fmt(r.r.LPerM3, 1) + ' L/m³)' }),
    rows: (r) => {
      const x = r.r, out = [];
      if (x.mode === 'dry') {
        out.push(['Field concentration', U('conc', x.lbPerBbl, 2) + ' (' + (perVol() === 'bbl' ? fmt(x.kgPerM3, 2) + ' kg/m³' : fmt(x.lbPerBbl, 2) + ' lb/bbl') + ')']);
        if (x.total_lb != null) {
          out.push(['Total for ' + U('volume', x.sysVol_bbl, 1), fmt(x.total_kg, 1) + ' kg (' + fmt(x.total_lb, 0) + ' lb, ' + fmt(x.total_MT, 3) + ' MT)']);
          if (x.pack) out.push(['Sacks (' + packText('sack') + '), rounded up', String(x.pack.count)]);
        }
      } else {
        out.push(['Volume fraction', fmt(x.volPct, 2) + ' % v/v (' + fmt(x.LPerM3, 1) + ' L/m³)']);
        out.push(['Dosage per barrel', fmt(x.galPerBbl, 3) + ' US gal/bbl']);
        if (x.total_gal != null) {
          out.push(['Total for ' + U('volume', x.sysVol_bbl, 1), fmt(x.total_gal, 1) + ' gal (' + U('volume', x.total_bbl, 2) + ', ' + fmt(x.total_L, 0) + ' L)']);
          if (x.drums) out.push(['Drums (' + fmt(x.drums.size, 0) + ' gal), rounded up', String(x.drums.count)]);
        }
      }
      return out;
    },
    diff: [['lb/bbl', 'lbPerBbl', 2], ['gal/bbl', 'galPerBbl', 3]],
    work(r) {
      const x = r.r;
      return x.mode === 'dry'
        ? 'lb/bbl = ' + fmt(x.labAmt, 2) + ' g × (350 ÷ ' + fmt(x.labVol_mL, 0) + ' mL) = ' + fmt(x.lbPerBbl, 3) + ' lb/bbl\nkg/m³ = ' + fmt(x.lbPerBbl, 3) + ' × 2.853 = ' + fmt(x.kgPerM3, 2) + ' kg/m³'
        : 'gal/bbl = 42 × ' + fmt(x.labAmt, 2) + ' ÷ ' + fmt(x.labVol_mL, 0) + ' = ' + fmt(x.galPerBbl, 4) + ' gal/bbl\n% v/v = 100 × ' + fmt(x.labAmt, 2) + ' ÷ ' + fmt(x.labVol_mL, 0) + ' = ' + fmt(x.volPct, 3) + ' %';
    }
  },
  contam: {
    name: 'Contamination', get title() { return 'Contamination: ' + DF.CONTAM[S.conType].name.toLowerCase().replace('co2', 'CO2').replace('h2s', 'H2S'); }, pack: 'sack',
    desc: 'Chemical needed to treat a contaminant in water-based mud. Factors are calculated from the chemistry of each product.',
    inputs: () => ({ cement: ['con.Pm', 'con.Pf'], gypsum: ['con.Ca', 'con.CaLeave'], carbonate: ['con.pH', 'con.CO3', 'con.HCO3', 'con.CO3Leave'], magnesium: ['con.Mg'], h2s: ['con.S'] }[S.conType]),
    reagent: () => { const L = DF.CONTAM[S.conType].reagents; return L.includes(S.conReagent[S.conType]) ? S.conReagent[S.conType] : L[0]; },
    products() { if (S.conType !== 'carbonate') return [this.reagent()]; const p = val('con.pH'); return p === undefined ? ['lime', 'gyp'] : p < 10.3 ? ['lime'] : p <= 11.3 ? ['gyp', 'lime'] : ['gyp']; },
    ids() { return ['V1', 'con.water'].concat(this.inputs(), this.products().map((k) => 'pur.' + k)); },
    req() { return this.ids().filter((i) => i !== 'con.HCO3'); },
    run() {
      const purity = {}; Object.keys(DF.REAGENTS).forEach((k) => { purity[k] = val('pur.' + k) === undefined ? NaN : val('pur.' + k) / 100; });
      return DF.contamination({ type: S.conType, reagent: this.reagent(), oilBased: S.job.mud.type === 'oil' || S.job.mud.type === 'synthetic', V: val('V1'), waterPct: val('con.water'), Pm: val('con.Pm'), Pf: val('con.Pf'), pH: val('con.pH'),
        Ca: val('con.Ca'), CaLeave: val('con.CaLeave'), CO3: val('con.CO3'), HCO3: val('con.HCO3'), CO3Leave: val('con.CO3Leave'), Mg: val('con.Mg'), S: val('con.S'), purity, pack: { size: entry('pack.sack').v, unit: 'lb' } });
    },
    head: (r) => ({ big: r.r.doses.map((d) => U('conc', d.lbPerBbl, 3)).join(' + '), note: r.r.doses.map((d) => d.name.replace(/ \(.*/, '').toLowerCase().replace('sapp', 'SAPP')).join(' + ') + ' per ' + perVol() + ' of mud' }),
    rows: (r) => { const x = r.r, o = [];
      if (x.excessLime_lbPerBbl != null) o.push(['Excess lime, 0.26 × (Pm − Pf × water fraction)', U('conc', x.excessLime_lbPerBbl, 3)]);
      if (x.method) o.push(['Method from the pH', x.method], ['Carbonate to remove', fmt(x.removedCO3_mgL, 0) + ' mg/l'], ['Measured carbonate / bicarbonate', fmt(x.CO3_mmol, 1) + ' / ' + fmt(x.HCO3_mmol, 1) + ' mmol/l']);
      if (x.removed_mgL != null) o.push(['Ion to remove from the filtrate', fmt(x.removed_mgL, 0) + ' mg/l']);
      x.doses.forEach((d) => { const n = d.name.replace(/ \(.*/, ''); if (x.doses.length > 1) o.push([n + ' dose', U('conc', d.lbPerBbl, 3)]); o.push(['Total ' + n, fmt(d.total_kg, 0) + ' kg (' + fmt(d.total_lb, 0) + ' lb)']); if (d.pack) o.push(['Sacks of ' + n + ' (' + packText('sack') + '), rounded up', String(d.pack.count)]); });
      if (x.manualFactor_lbPerBbl != null) o.push(['For comparison, with the commonly printed factor 1.150', U('conc', x.manualFactor_lbPerBbl, 3)]);
      return o; },
    diff: [['Dose, first product (lb/bbl)', 'dose1_lbPerBbl', 3], ['Total, first product (MT)', 'total1_MT', 3], ['Dose, second product (lb/bbl)', 'dose2_lbPerBbl', 3], ['Total, second product (MT)', 'total2_MT', 3]],
    work(r) { const x = r.r, F = x.waterFraction, K = '0.00035051', d = x.doses, end = d.map((q) => q.name.replace(/ \(.*/, '') + ': ' + fmt(q.pure_lbPerBbl, 4) + ' lb/bbl pure ÷ ' + fmt(q.purity, 2) + ' = ' + fmt(q.lbPerBbl, 4) + ' lb/bbl × ' + fmt(x.sysVol_bbl, 1) + ' bbl = ' + fmt(q.total_lb, 1) + ' lb').join('\n');
      const ratio = { sodaash: '105.99 ÷ 40.08', sapp: '221.94 ÷ (2 × 40.08)', bicarb: '84.01 ÷ 40.08' }, lr = { bicarb: '84.01 ÷ 74.09', sapp: '221.94 ÷ (2 × 74.09)', citric: '2 × 210.14 ÷ (3 × 74.09)', citricA: '2 × 192.12 ÷ (3 × 74.09)' };
      const h = S.conType === 'cement' ? 'Excess lime = 0.26 × (' + fmt(val('con.Pm'), 2) + ' − ' + fmt(val('con.Pf'), 2) + ' × ' + fmt(F, 2) + ') = ' + fmt(x.excessLime_lbPerBbl, 4) + ' lb/bbl\nProduct per lb of lime = ' + lr[d[0].key]
        : S.conType === 'gypsum' ? 'Calcium to remove = ' + fmt(val('con.Ca'), 0) + ' − ' + fmt(val('con.CaLeave'), 0) + ' = ' + fmt(x.removed_mgL, 0) + ' mg/l\nDose = mg/l × ' + fmt(F, 2) + ' × ' + ratio[d[0].key] + ' × ' + K
        : S.conType === 'carbonate' ? 'Carbonate to remove = ' + fmt(x.removedCO3_mgL, 0) + ' mg/l = ' + fmt(x.removedCO3_mgL / 60.008, 2) + ' mmol/l; bicarbonate = ' + fmt(x.HCO3_mmol, 2) + ' mmol/l\n' + x.method + '\nLime alone: 1 lime per carbonate and per bicarbonate. Lime and gypsum: 1 gypsum per carbonate, half lime and half gypsum per bicarbonate, which keeps the pH steady.\nDose = mmol/l × molar mass (lime 74.09, gypsum 172.17) × ' + fmt(F, 2) + ' × ' + K
        : S.conType === 'magnesium' ? 'Dose = ' + fmt(x.removed_mgL, 0) + ' mg/l × ' + fmt(F, 2) + ' × (2 × 40.00 ÷ 24.31) × ' + K : 'Dose = ' + fmt(x.removed_mgL, 0) + ' mg/l × ' + fmt(F, 2) + ' × 0.00091';
      return h + '\n' + end; }
  },
  solids: {
    name: 'Solids analysis', title: 'Solids analysis', table: false,
    ids: () => ['sol.MW', 'sol.Cl', 'sol.oil', 'sol.water', 'sol.solids', 'sol.rhoOil', 'sol.rhoLGS', S.hgsMode === 'override' ? 'sol.rhoHGSo' : 'sg', 'sol.MBT', 'sol.cecDS', 'sol.cecB'],
    req: () => ['sol.MW', 'sol.Cl', 'sol.oil', 'sol.water', 'sol.rhoOil', 'sol.rhoLGS'],
    run() {
      const hgs = S.hgsMode === 'override' ? val('sol.rhoHGSo') : (val('sg') || 4.2) * C.PPG_PER_SG;
      if (S.solSys !== 'water') return DF.solidsOilBased({ MW: val('sol.MW'), Cl: val('sol.Cl'), oil: val('sol.oil'), water: val('sol.water'), rhoOil: val('sol.rhoOil'), rhoHGS: hgs, rhoLGS: val('sol.rhoLGS'), retortSolids: val('sol.solids') });
      return DF.solidsWBM({ MW: val('sol.MW'), Cl: val('sol.Cl'), oil: val('sol.oil'), water: val('sol.water'), rhoOil: val('sol.rhoOil'), rhoHGS: hgs, rhoLGS: val('sol.rhoLGS'),
        retortSolids: val('sol.solids'), MBT: val('sol.MBT'), cecDS: val('sol.cecDS'), cecBent: val('sol.cecB') });
    },
    head: null,
    rows(r) { const x = r.r;
      if (r.type === 'solids.oilBased') return [['Oil:water ratio', fmt(x.OWR_oil, 0) + ':' + fmt(x.OWR_water, 0)], ['CaCl2 in water phase', fmt(x.saltWeightPct, 2) + ' % w/w (' + fmt(x.saltMgPerL, 0) + ' mg/l)'], ['Brine density', fmt(x.brineSG, 4) + ' SG (' + U('density', x.brineDensity_ppg, 2) + ')'], ['CaCl2 in whole mud', U('conc', x.saltLbPerBbl, 1)], ['Water-phase chloride', fmt(x.waterPhaseChloride_mgl, 0) + ' mg/l'], ['Dissolved salt volume', fmt(x.saltVol_pct, 2) + ' % v/v'], ['High-gravity solids', fmt(x.HGS_pct, 2) + ' % v/v (' + U('conc', x.HGS_lbPerBbl, 1) + ')'], ['Low-gravity solids', fmt(x.LGS_pct, 2) + ' % v/v (' + U('conc', x.LGS_lbPerBbl, 1) + ')'], ['Suspended solids (HGS + LGS)', fmt(x.suspendedSolids_pct, 2) + ' % v/v']];
      const a = [['Saltwater specific gravity', fmt(x.saltwaterSG, 4)], ['NaCl in saltwater', fmt(x.naclWeightPct, 2) + ' % w/w'], ['Salt', fmt(x.saltVol_pct, 2) + ' % v/v (' + U('conc', x.naclLbPerBbl, 2) + ')'],
      ['High-gravity solids', fmt(x.HGS_pct, 2) + ' % v/v (' + U('conc', x.HGS_lbPerBbl, 1) + ')'], ['Low-gravity solids', fmt(x.LGS_pct, 2) + ' % v/v (' + U('conc', x.LGS_lbPerBbl, 1) + ')'], ['Suspended solids (HGS + LGS)', fmt(x.suspendedSolids_pct, 2) + ' % v/v']];
      if (x.bentonite_lbPerBbl != null) a.push(['Bentonite', U('conc', x.bentonite_lbPerBbl, 1) + ' (' + fmt(x.bentonite_pct, 2) + ' % v/v)'], ['Drill solids', fmt(x.drillSolids_pct, 2) + ' % v/v (' + U('conc', x.drillSolids_lbPerBbl, 1) + ')'], ...(Number.isFinite(x.dsBentRatio) ? [['Drill solids to bentonite ratio', fmt(x.dsBentRatio, 2)]] : []));
      return a; },
    diff: [['HGS (% v/v)', 'HGS_pct', 2], ['LGS (% v/v)', 'LGS_pct', 2], ['Salt (% v/v)', 'saltVol_pct', 2]],
    work(r) { const x = r.r;
      if (r.type === 'solids.oilBased') return 'Ag = chloride ÷ 10,000 = ' + fmt(x.ag, 3) + ' ml of 0.282 N AgNO3 per cm3 mud\nCaCl2 % w/w = Ag × 1.565 ÷ (Ag × 1.565 + retort water) × 100 = ' + fmt(x.saltWeightPct, 2) + ' %\nBrine SG from the CaCl2 polynomial = ' + fmt(x.brineSG, 4) + '\nSalt volume = retort water × (100 ÷ (SG × (100 − wt%)) − 1) = ' + fmt(x.saltVol_pct, 2) + ' % v/v\nCorrected solids = 100 − water − oil − salt volume = ' + fmt(x.correctedSolids_pct, 2) + ' % v/v\nHGS from the mud weight, oil and brine balance = ' + fmt(x.HGS_pct, 2) + ' % v/v; LGS = corrected solids − HGS = ' + fmt(x.LGS_pct, 2) + ' % v/v';
      return 'Saltwater SG from the chloride curve = ' + fmt(x.saltwaterSG, 4) + ' (' + fmt(x.saltwaterDensity_ppg, 3) + ' ppg)\nNaCl = Cl × 1.65 ÷ (SG × 10,000) = ' + fmt(x.naclWeightPct, 2) + ' % w/w\nSalt volume = retort water × (1 ÷ (SG × (100 − wt%) ÷ 100) − 1) = ' + fmt(x.saltVol_pct, 2) + ' % v/v\nHGS from the mud, oil, water and salt balance = ' + fmt(x.HGS_pct, 2) + ' % v/v; LGS = 100 − water − salt − oil − HGS = ' + fmt(x.LGS_pct, 2) + ' % v/v'; }
  }
};

/* ---------- samples ---------- */
function sampleAge(s) { return (Date.now() - new Date(s.time).getTime()) / 3.6e6; }
function ageText(s) {
  const h = sampleAge(s), w = val('age.warn') || 12, st = val('age.strong') || 24;
  if (h < -0.2) return { txt: 'Mud Test ' + s.n + ', test time in the future', cls: 'warn', h, msg: 'is dated in the future. Check its test time.' };
  const txt = 'Mud Test ' + s.n + ', ' + (h < 1 ? 'under 1' : fmt(h, 0)) + ' hr old', cls = h >= st ? 'stop' : h >= w ? 'warn' : '';
  return { txt, cls, h, msg: cls ? 'is ' + fmt(h, 0) + ' hours old. Consider a fresh test.' : '' };
}
/* the newest test by its test time, not by the order of saving; the later one saved wins a tie */
/* with a field: the newest test that measured it */
function latestTest(k) { return (S.job.samples || []).filter((s) => !k || (s.fields[k] && Number.isFinite(s.fields[k].v))).reduce((b, s) => (!b || !(new Date(s.time) < new Date(b.time)) ? s : b), null); }
function currentSample() { return S.solSample ? S.job.samples.find((x) => x.id === S.solSample.id) : null; }
/* fill boxes from a Mud Test and remember which test it was. What the test did not measure is cleared: an older value must not stay under its name. */
function fillFrom(s, map) {
  S.job.fill = Object.assign({}, S.job.fill);
  Object.keys(map).forEach((k) => { const f = s.fields[k], id = map[k], e = entry(id), A = window.DFA;
    if (f && Number.isFinite(f.v)) { e.v = f.v; e.text = String(parseFloat(DF.fromCanon(e.q, f.v, e.u).toPrecision(8))); if (f.label) e.label = f.label; S.job.fill[id] = { id: s.id, k, v: f.v, top: latestTest(k).id }; if (k === 'Cl') S.job.fill[id].basis = s.basis || 'filtrate'; }
    else { delete S.job.fill[id]; A.onInput(id, ''); }
    A.commit(id); });
  touch();
}
const SOL_MAP = { MW: 'sol.MW', Cl: 'sol.Cl', oil: 'sol.oil', water: 'sol.water', solids: 'sol.solids', MBT: 'sol.MBT' };
function useSample(id) {
  const s = S.job.samples.find((x) => x.id === id); S.solSample = s ? { id: s.id, rev: s.rev } : null; S.job.solSample = S.solSample; touch(); if (s) fillFrom(s, SOL_MAP);
}
/* what to say above the boxes: where the values came from, how old that is, and whether it still holds */
function fillInfo(tab) {
  const T = TABS[tab], F = testLinks(tab, T.ids()) || {}, by = {}, out = []; Object.keys(F).forEach((id) => { (by[F[id].id] = by[F[id].id] || []).push(id); });
  Object.keys(by).forEach((sid) => { const s = S.job.samples.find((x) => x.id === sid); if (!s) return; const a = ageText(s), n = latestTest();
    out.push({ chip: by[sid].map((id) => FIELDS[id].name.replace('Current retort', 'Retort').replace('Initial mud weight', 'Mud weight')).join(', ') + ': from ' + a.txt }); if (a.msg) out.push({ warn: 'This Mud Test ' + a.msg });
    if (by[sid].some((id) => movedOn(Object.assign({}, F[id], { top: undefined })))) out.push({ warn: n && n.id !== sid ? 'Mud Test ' + n.n + ' is newer than Mud Test ' + s.n + ' and has other values. Fill again if you want the mud as it is now.' : 'Mud Test ' + s.n + ' was edited after it was used here. Fill again.' });
    const miss = tab === 'owr' ? ['oil', 'water'].filter((k) => !s.fields[k] && val('owr.' + k) == null) : []; if (miss.length) out.push({ warn: 'Mud Test ' + s.n + ' has no retort ' + miss.join(' and ') + ', so nothing older was kept here. Enter the retort values, or add them to the Mud Test.' });
    if (tab === 'solids' && F['sol.Cl'] && F['sol.Cl'].id === sid && (F['sol.Cl'].basis === 'whole') !== (S.solSys !== 'water')) out.push({ warn: 'The chloride of Mud Test ' + s.n + ' is in mg/l of ' + (F['sol.Cl'].basis === 'whole' ? 'whole mud, but water-based mud needs the filtrate' : 'filtrate, but oil-based and synthetic mud need the whole mud') + ' value. Check the mud type or enter the right chloride.' }); });
  return out;
}

/* ---------- saved calculations ---------- */
function snapshot(ids) { const o = {}; ids.forEach((id) => { const e = entry(id); o[id] = { id, name: FIELDS[id].name, q: e.q, v: e.v, u: e.u, text: e.text, label: e.label, rev: e.rev }; }); return o; }
function isStale(rec) {
  if (window.DFA.oldEcd(rec)) return true;
  if (rec.linked) {
    let L = Object.assign({}, rec.linked); if (rec.hydSnapshot) delete L.r6; /* the ECD does not use R6 */
    if ((rec.stuckSnapshot || rec.lossSnapshot) && 'mw' in L && !('toolMw' in L)) L = /force|soakPill|squeeze/.test(rec.type) ? { toolMw: L.mw } : rec.type === 'loss.zone' ? Object.assign({ toolMw: L.mw }, L) : {}; /* saved by 0.9.0 to 0.10.0: keep only what the tool uses */
    if (JSON.stringify(L) !== JSON.stringify(window.DFA.linked(L))) return true;
  } /* values taken from the Mud Test and Well (0.9.0) */
  if (rec.killSnapshot) return window.DFA.killStale(rec);
  if (rec.lossSnapshot) return window.DFA.lossStale(rec);
  if (rec.stuckSnapshot) return window.DFA.stuckStale(rec);
  if (rec.hcSnapshot) return window.DFA.hcStale(rec);
  if (rec.swabSnapshot) return JSON.stringify(rec.swabSnapshot) !== JSON.stringify(window.DFA.swabSnap ? window.DFA.swabSnap() : {});
  if (rec.hydSnapshot) return JSON.stringify(rec.hydSnapshot) !== JSON.stringify({ hyd: S.job.hyd || {}, well: S.job.well || {} });
  if (rec.wellSnapshot) return JSON.stringify(rec.wellSnapshot) !== JSON.stringify(S.job.well || {});
  for (const id of Object.keys(rec.inputs)) { const e = entry(id), i = rec.inputs[id]; if (e.rev !== i.rev || (e.v !== i.v && !(e.v == null && i.v == null))) return true; }
  if (rec.tab === 'pilot' && !rec.packKind) { const r = rec.results || {}, off = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) > 1e-6 * Math.max(1, b); if ((r.pack && off(r.pack.size, val('pack.sack'))) || (r.drums && off(r.drums.size, val('pack.drum') * 42))) return true; } /* before 0.23.4 the sack or drum size was kept only in the result */
  if (rec.fromTest) return Object.values(rec.fromTest).some(movedOn);
  if (rec.sampleId) { const s = S.job.samples.find((x) => x.id === rec.sampleId); if (s && s.rev !== rec.sampleRev) return true; return Object.keys(SOL_MAP).some((k) => { const n = latestTest(k), i = rec.inputs[SOL_MAP[k]]; return s && n && n.id !== s.id && i && s.fields[k] && s.fields[k].v === i.v && n.fields[k].v !== i.v; }); }
  return false;
}
/* why a saved result is STALE, in words, for the PDF and the shared text */
const staleWhy = (rec) => window.DFA.oldEcd(rec) || 'The values were changed after this was worked out.';
/* is a value taken from a Mud Test out of date: the test was edited, or a newer one measured something else?
   top = the newest test when the boxes were filled: an older test chosen on purpose is not out of date at once */
function movedOn(f) {
  const s = S.job.samples.find((x) => x.id === f.id); if (!s) return false; const g = s.fields[f.k];
  if ((g ? g.v : null) !== f.v || (f.basis && f.basis !== (s.basis || 'filtrate'))) return true;
  const n = latestTest(f.k); return !!n && n.id !== f.id && n.id !== f.top && (n.fields[f.k].v !== f.v || (!!f.basis && f.basis !== (n.basis || 'filtrate')));
}
/* on Results: which test a Solids analysis belongs to */
function newerTest(rec) {
  const s = rec.sampleId && S.job.samples.find((x) => x.id === rec.sampleId), n = latestTest(); if (!s) return '';
  return 'Worked out from Mud Test ' + s.n + '.' + (n.id !== s.id ? ' Mud Test ' + n.n + ' is newer.' : '');
}
/* boxes filled from a Mud Test and not typed over since: { box: { id: test, k: field, v: value } } */
function testLinks(tab, ids) {
  const F = S.job.fill || {}, o = {}; if (tab === 'owr' || tab === 'contam' || tab === 'solids') ids.forEach((id) => { const v = entry(id).v; if (F[id] && Number.isFinite(v) && Math.abs(v - F[id].v) <= 1e-9 * Math.max(1, Math.abs(v))) o[id] = Object.assign({}, F[id]); });
  return Object.keys(o).length ? o : null;
}
function build(tab, res) {
  const T = TABS[tab];
  const ids = T.ids().concat(T.pack ? ['pack.' + (T.pack === true ? packKind() : T.pack)].filter((x) => x !== 'pack.none') : []);
  return { tab, title: T.title, type: res.type, agent: S.agent, brineSalt: S.brineSalt, formulaVersion: T.table ? '1.1' : '1.0', mode: tab === 'mix' ? S.mixMode : (tab === 'slug' ? S.slugMode : (tab === 'pilot' ? S.pilotMode : (tab === 'contam' ? S.conType + ':' + TABS.contam.reagent() : undefined))), packKind: T.pack ? (T.pack === true ? packKind() : T.pack) : undefined, hgsMode: tab === 'solids' ? S.hgsMode : undefined,
    solSys: tab === 'solids' ? S.solSys : undefined, sampleId: tab === 'solids' && S.solSample ? S.solSample.id : null, sampleRev: tab === 'solids' && S.solSample ? S.solSample.rev : null,
    fromTest: testLinks(tab, ids), inputs: snapshot(ids), constants: Object.assign({}, S.job.constants), tableVersions: T.table ? { salt: DF.saltSource(tab === 'brine' ? S.brineSalt : saltKey()) } : {}, flaggedRows: [],
    results: res.r, display: (() => { const hd = T.head ? T.head(res) : null; const rows = T.rows(res); if (hd) rows.unshift([hd.note.replace(/^./, (c) => c.toUpperCase()), hd.big]); return { head: hd, rows }; })(), warnings: res.warnings, safety: res.safety || null, rounding: { note: 'Full precision stored; values are rounded only when shown.' } };
}
function saveCalc(tab) {
  const T = TABS[tab]; const res = T.run(); if (!res.ok) return null;
  const rec = Object.assign({ id: 'calc_' + pad(++S.job.seq.calc, 4), t: new Date().toISOString(), status: 'current', history: [] }, build(tab, res));
  S.job.calculations.push(window.DFA.mark(rec)); S.selCalc = rec.id; touch(); return rec;
}
function withContext(rec, fn) {
  const keep = { m: S.mixMode, sl: S.slugMode, pl: S.pilotMode, p: S.packChoice, h: S.hgsMode, s: S.solSys, a: S.agent, b: S.brineSalt, ct: S.conType, cr: S.conReagent };
  if (rec.agent) S.agent = rec.agent; else if (rec.packKind === 'barite') S.agent = 'barite'; if (rec.brineSalt) S.brineSalt = rec.brineSalt;
  if (rec.mode) { if (rec.tab === 'slug') S.slugMode = rec.mode; else if (rec.tab === 'pilot') S.pilotMode = rec.mode; else if (rec.tab === 'contam') { const m = rec.mode.split(':'); S.conType = m[0]; S.conReagent = Object.assign({}, S.conReagent, { [m[0]]: m[1] }); } else S.mixMode = rec.mode; }
  if (rec.packKind && rec.packKind !== 'salt') S.packChoice = (rec.packKind === 'sack' || rec.packKind === 'none') ? rec.packKind : 'bag'; if (rec.hgsMode) S.hgsMode = rec.hgsMode; if (rec.solSys) S.solSys = rec.solSys;
  try { return fn(); } finally { S.mixMode = keep.m; S.slugMode = keep.sl; S.pilotMode = keep.pl; S.packChoice = keep.p; S.hgsMode = keep.h; S.solSys = keep.s; S.agent = keep.a; S.brineSalt = keep.b; S.conType = keep.ct; S.conReagent = keep.cr; }
}
function previewRecompute(rec) {
  const T = TABS[rec.tab]; const res = withContext(rec, () => T.run());
  const flat = (o) => { const f = {}; Object.keys(o || {}).forEach((k) => { if (o[k] && typeof o[k] === 'object') Object.keys(o[k]).forEach((j) => { f[k + '.' + j] = o[k][j]; }); else f[k] = o[k]; }); return f; };
  const a = flat(rec.results), b = res.ok ? flat(res.r) : {};
  const rows = T.diff.filter((d) => d[1] in a || d[1] in b).map((d) => {
    const q = { bbl: 'volume', ppg: 'density', ft: 'length', 'lb/bbl': 'conc' }[(/\(([^()]*)\)$/.exec(d[0]) || [])[1]], cv = (v) => (q && Number.isFinite(v) ? conv(q, v) : v);
    return { label: q ? d[0].replace(/\([^()]*\)$/, '(' + uL(q) + ')') : d[0], dp: q ? window.DFA.U.dpOf(q, d[2]) : d[2], before: cv(a[d[1]]), after: cv(b[d[1]]) };
  });
  const changed = Object.keys(rec.inputs).map((id) => { const e = entry(id), i = rec.inputs[id]; return (e.v !== i.v) ? { name: FIELDS[id].name, before: i.text + ' ' + i.u, after: e.text + ' ' + e.u } : null; }).filter(Boolean);
  return { id: rec.id, tab: rec.tab, res, rows, changed };
}
function confirmRecompute(id) {
  const rec = S.job.calculations.find((x) => x.id === id); if (!rec) return;
  const T = TABS[rec.tab]; const res = withContext(rec, () => T.run()); if (!res.ok) return;
  rec.history.push({ t: rec.t, results: rec.results, inputs: rec.inputs });
  const fresh = withContext(rec, () => build(rec.tab, res)); Object.assign(rec, fresh, { t: new Date().toISOString(), status: 'current' }); window.DFA.mark(rec); touch();
}

/* ---------- results panel ---------- */
const stopBox = (t) => '<div class="stop"><span class="ic">!</span><span>' + esc(t) + window.DFA.why(t) + '</span></div>';
const warnBox = (t) => '<div class="' + (/^STOP/.test(t) ? 'stop' : 'warn') + '"><span class="ic">!</span><span>' + esc(t) + window.DFA.why(t) + '</span></div>';
function unweightedCard() {
  if (S.solSys !== 'water') return '';
  const mw = val('sol.MW'), rhoL = val('sol.rhoLGS');
  if (mw === undefined || rhoL === undefined) return '';
  const u = DF.unweightedLGS({ MW: mw, rhoLGS: rhoL });
  if (!u.ok) return '';
  return '<div class="card"><h2>Unweighted freshwater mud check</h2>' +
    '<div class="res"><span>Estimated low-gravity solids (no barite, salt or oil)</span><b>' + fmt(u.r.LGS_pct, 2) + ' % v/v</b></div>' +
    '<div class="note">' + esc(u.warnings[0]) + ' Formula: 100 × (MW − 8.345) ÷ (ρ_LGS − 8.345), in ppg.</div></div>';
}
function resultsHTML(tab) {
  const T = TABS[tab];
  const ids = T.req(); const missing = ids.filter((id) => val(id) === undefined).map((id) => FIELDS[id].name.toLowerCase());
  if (missing.length) {
    let empty = '<div class="card"><h2>Result</h2><div class="note">Enter ' + esc(missing.join(', ')) + ' to see the result.</div></div>';
    if (tab === 'solids') empty += unweightedCard();
    return empty;
  }
  const res = T.run();
  if (!res.ok) return '<div class="card"><h2>Result</h2>' + res.errors.map(stopBox).join('') + '</div>';
  let h = '';
  if (T.head) { const hd = T.head(res); h += hero({ label: hd.note.replace(/^./, (c) => c.toUpperCase()), big: hd.big, keys: heroKeys(T.rows(res)), warnings: res.warnings.length }); }
  h += '<div class="card"><h2>Result</h2>';
  h += '<div>' + T.rows(res).map((r) => '<div class="res"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join('') + '</div>';
  res.warnings.forEach((w) => { h += warnBox(w); });
  if (res.safety) h += '<div class="safe"><span class="ic">i</span><span>' + esc(res.safety) + '</span></div>';
  h += '<div class="btns"><button class="btn" data-act="save" data-tab="' + tab + '">Save to results</button>' + window.DFA.shareBtn('mud', tab) + '<button class="btn btn-2" data-act="working">' + (S.showWorking ? 'Hide the working' : 'Show the working') + '</button></div>';
  if (S.notice && S.notice.tab === tab) h += '<div class="okb"><span class="ic">✓</span><span>' + esc(S.notice.text) + '</span></div>';
  h += '</div>';
  if (tab === 'solids') h += solidsExtra(res) + unweightedCard();
  if (S.showWorking) h += '<div class="card"><h2>The working</h2><div class="wk">' + esc(workNote() + T.work(res)) + '</div>' + '</div>';
  return h;
}
/* the amber card with the main result. keys: up to three [label, value]; warnings: how many are written in the card below. */
function hero(o) {
  const n = o.warnings || 0, k = (o.keys || []).slice(0, 3);
  return '<div class="hero"><div class="hero-l"><span>' + esc(o.label) + '</span>' + (o.tag ? '<span class="hero-t">' + esc(o.tag) + '</span>' : '') + '</div><div class="hero-v' + (o.big.length > 15 ? ' long' : '') + '">' + esc(o.big) + '</div>' +
    (k.length ? '<div class="hero-k">' + k.map((r) => '<span>' + esc(r[0]) + '<b>' + esc(r[1]) + '</b></span>').join('') + '</div>' : '') +
    (n ? '<button class="hero-w" data-act="towarn"><span class="ic">!</span><span>' + n + (n > 1 ? ' warnings' : ' warning') + ' to read below</span></button>' : '') + '</div>';
}
/* chosen by name only, so the same rows show in every unit system */
function heroKeys(rows) {
  const c = rows.map((r) => [String(r[0]).replace(/ \(.*?\)/g, '').replace(', rounded up', ''), String(r[1]).split(' (')[0]]).filter((r) => r[0].length <= 24 && !/balance|check|table row/i.test(r[0]));
  const first = c.filter((r) => /^(Total|Bags|Final volume)/.test(r[0])); return first.concat(c.filter((r) => !first.includes(r))).slice(0, 3);
}
function solidsExtra(res) {
  const x = res.r; if (x.retortSolids_pct == null) return '';
  return '<div class="card"><h2>Why HGS + LGS is not the retort solids</h2><div><div class="res"><span>Retort solids, as read</span><b>' + fmt(x.retortSolids_pct, 2) + ' % v/v</b></div>' +
    '<div class="res"><span>Solids implied by oil and water (100 − oil − water)</span><b>' + fmt(x.impliedRetortSolids_pct, 2) + ' % v/v</b></div>' +
    '<div class="res"><span>Suspended solids ' + fmt(x.suspendedSolids_pct, 2) + ' + salt ' + fmt(x.saltVol_pct, 2) + '</span><b>' + fmt(x.suspendedSolids_pct + x.saltVol_pct, 2) + ' % v/v</b></div></div>' +
    '<div class="why">Retort solids include the dissolved salt, so retort solids should equal HGS + LGS + salt. The reading is ' + fmt(Math.abs(x.retortSolidsGap_pct), 2) + '% ' + (x.retortSolidsGap_pct < 0 ? 'below' : 'above') + ' the ' + fmt(x.impliedRetortSolids_pct, 2) + '% implied by oil and water. The results above use mud weight, chloride, oil and water, not the solids reading.</div></div>';
}

Object.assign(window.DFA, { hero, packKind, AGENTS, isSalt, saltKey, dryAgent, agentShort, agentSgId, curTab, TABS, SAMPLE_KEYS, packVal, packText, sampleAge, ageText, latestTest, newerTest, fillFrom, fillInfo, currentSample, useSample, snapshot, isStale, staleWhy, saveCalc, previewRecompute, confirmRecompute, resultsHTML, build, withContext });
})();
