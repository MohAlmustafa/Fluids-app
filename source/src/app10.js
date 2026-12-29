/* Drilling Fluids App: UI part 10 (Learning). This file holds the screen and lesson 1; the next lessons are in app11.js. Lessons are plain data plus drawings made here, so they work offline.
   Nothing on this screen reads or changes a job. Progress is kept in S.prefs.learn. */
(function () {
'use strict';
const A = window.DFA;
const { S, esc, fmt, parseNum } = A;
const K = 0.052, VK = 24.48, STEEL = 65.5; /* same hydrostatic and velocity constants as the engine */

/* ---------- drawings (320 x 190). Classes take their colours from style.css, so they follow light and dark ---------- */
const svg = (label, inner) => '<svg class="pic" viewBox="0 0 320 190" role="img" aria-label="' + esc(label) + '">' + inner + '</svg>';
const T = (x, y, t, a) => '<text x="' + x + '" y="' + y + '"' + (a ? ' text-anchor="' + a + '"' : '') + '>' + t + '</text>';
const R = (c, x, y, w, h, r) => '<rect class="' + c + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (r ? ' rx="' + r + '"' : '') + '/>';
const P = (c, d) => '<path class="' + c + '" d="' + d + '"/>';
const O = (c, x, y, r) => '<circle class="' + c + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
const arrow = (x1, y1, x2, y2, c) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (s) => (x2 - 8 * Math.cos(a + s)).toFixed(1) + ' ' + (y2 - 8 * Math.sin(a + s)).toFixed(1); return P(c || 'p-ar', 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'M' + p(0.5) + 'L' + x2 + ' ' + y2 + 'L' + p(-0.5)); };
/* a vertical well: rock, mud, pipe and bit, centre at x */
const well = (x, top, bot) => R('p-rock', x - 70, top, 140, 190 - top) + R('p-mud', x - 32, top, 64, bot - top) + R('p-steel', x - 12, top, 24, bot - top - 14) + R('p-mud', x - 6, top, 12, bot - top - 14) + P('p-steel', 'M' + (x - 18) + ' ' + (bot - 14) + 'h36l-6 12h-24z');
const CUT = [[-23, 60], [24, 78], [-20, 98], [21, 118], [-25, 136], [25, 50], [-21, 40], [20, 146]];
const move = (path, dur, begin) => '<animateMotion dur="' + dur + 's" begin="' + begin + 's" repeatCount="indefinite" path="' + path + '"/>';
const PICS = {
  loop: () => { const down = 'M0 0V128', up = [], dn = [];
    for (let i = 0; i < 5; i++) dn.push('<circle class="p-flow" cx="0" cy="0" r="3" transform="translate(110 30)">' + move(down, 4, -i * 0.8) + '</circle>');
    for (let i = 0; i < 6; i++) up.push('<g transform="translate(' + (i % 2 ? 134 : 86) + ' 160)">' + (i % 3 ? '<rect class="p-cut" x="-4" y="-3" width="8" height="6" rx="1">' : '<circle class="p-flow" r="3">') + move('M0 0V-130', 6, -i) + (i % 3 ? '</rect>' : '</circle>') + '</g>');
    return svg('Mud goes down the pipe, out of the bit and brings cuttings up the annulus to the shaker and the pits', well(110, 24, 172) + dn.join('') + up.join('') + P('p-line', 'M142 32H200') + R('p-steel', 200, 26, 44, 10, 2) + T(222, 20, 'Shaker', 'middle') + R('p-mud', 192, 62, 110, 40, 4) + T(247, 86, 'Mud pits', 'middle') + arrow(222, 38, 222, 58) + P('p-line', 'M302 82H312V6H110V24') + T(250, 130, 'Down the pipe,', 'middle') + T(250, 146, 'up the annulus', 'middle')); },
  clean: () => svg('Cuttings in the annulus: the mud lifts them, their weight pulls them down', well(110, 0, 172) + CUT.map((c) => R('p-cut', 110 + c[0] - 4, c[1] - 3, 8, 6, 1)).join('') + arrow(196, 150, 196, 62, 'p-ar a1') + T(208, 100, 'Annular velocity') + T(208, 116, '(mud, up)') + arrow(196, 22, 196, 46, 'p-ar a2') + T(208, 32, 'Slip velocity') + T(208, 48, '(cutting, down)')),
  press: () => svg('Mud pressure pushes out against the pore pressure of the rock', well(160, 0, 172) + [60, 100, 140].map((y) => arrow(186, y, 222, y, 'p-ar a1') + arrow(134, y, 98, y, 'p-ar a1') + arrow(268, y + 12, 234, y + 12, 'p-ar a2') + arrow(52, y + 12, 86, y + 12, 'p-ar a2')).join('') + T(282, 30, 'Mud', 'middle') + T(282, 44, 'pushes out', 'middle') + T(40, 30, 'Rock fluid', 'middle') + T(40, 44, 'pushes in', 'middle')),
  gel: () => { const X = (m) => 48 + m * 6.2, Y = (v) => 160 - v * 3.3, L = (c, a) => P(c, 'M' + a.map((q) => X(q[0]) + ' ' + Y(q[1])).join('L')) + a.map((q) => O(c + ' dot', X(q[0]), Y(q[1]), 4)).join('');
    return svg('Example gels: flat gels stay near 10, progressive gels climb to 35 after 30 minutes', [0, 10, 20, 30, 40].map((v) => P('p-grid', 'M48 ' + Y(v) + 'H236') + T(42, Y(v) + 4, v, 'end')).join('') + L('l1', [[0.17, 8], [10, 10], [30, 11]]) + L('l2', [[0.17, 8], [10, 22], [30, 35]]) + T(242, Y(35) + 4, 'Progressive') + T(242, Y(11) + 4, 'Flat (good)') + T(48, 176, '10 s', 'middle') + T(X(10), 176, '10 min', 'middle') + T(X(30), 176, '30 min', 'middle') + T(8, 13, 'Gel strength, lb/100 ft² (example numbers)')); },
  damage: () => { const g = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) g.push(O('p-grain', 126 + c * 36 + (r % 2) * 16, 34 + r * 40, 17)); const s = [[104, 52], [106, 90], [105, 132], [122, 56], [127, 92], [140, 130], [146, 52], [118, 12]];
    return svg('Small solids from the mud block the pores of the reservoir rock near the well', R('p-rock', 96, 0, 224, 190) + g.join('') + R('p-mud', 0, 0, 96, 190) + s.map((q) => O('p-fine', q[0], q[1], 4.5)).join('') + [[30, 40], [60, 80], [26, 120], [68, 150], [50, 20]].map((q) => O('p-fine', q[0], q[1], 4.5)).join('') + T(48, 104, 'Mud', 'middle') + R('p-tag', 214, 158, 100, 22, 6) + T(264, 173, 'Reservoir rock', 'middle')); },
  cake: () => svg('A thin filter cake on the wall lets only a little filtrate into the rock', R('p-rock', 150, 0, 170, 190) + R('p-wet', 150, 0, 54, 190) + R('p-mud', 0, 0, 150, 190) + R('p-cake', 140, 0, 12, 190) + [40, 95, 150].map((y) => arrow(156, y, 190, y, 'p-ar a1')).join('') + [40, 95, 150].map((y) => arrow(96, y, 134, y)).join('') + T(50, 99, 'Mud', 'middle') + T(212, 60, 'Filtrate') + P('p-line', 'M146 176H222') + R('p-tag', 214, 164, 72, 22, 6) + T(250, 179, 'Filter cake', 'middle')),
  cool: () => svg('Mud jets cool and clean the bit, and mud reduces friction where the pipe touches the wall', well(110, 0, 160) + arrow(98, 158, 78, 178, 'p-ar a1') + arrow(122, 158, 142, 178, 'p-ar a1') + T(196, 60, 'Mud film: less') + T(196, 76, 'torque and drag') + T(196, 140, 'Jets take the heat') + T(196, 156, 'away from the bit') + P('p-line', 'M144 66H190M144 150H190')),
  pulse: () => svg('Mud flow turns the motor, and pressure pulses in the mud carry data to surface', well(110, 0, 172) + R('l1f', 102, 96, 16, 34, 4) + T(196, 116, 'Mud motor') + P('p-line', 'M120 112H190') + P('l2', 'M196 50h12v-18h10v18h14v-18h10v18h8v-18h16v18h14') + T(196, 70, 'Pressure pulses carry') + T(196, 84, 'MWD data to surface')),
  env: () => svg('Liquid and cuttings are treated, then reused or disposed of safely', [['Used mud', 6], ['Treat', 116], ['Use again', 226]].map((q) => R('p-box', q[1], 34, 88, 40, 8) + T(q[1] + 44, 58, q[0], 'middle')).join('') + [['Cuttings', 6], ['Clean and test', 116], ['Safe disposal', 226]].map((q) => R('p-box', q[1], 116, 88, 40, 8) + T(q[1] + 44, 140, q[0], 'middle')).join('') + arrow(96, 54, 114, 54) + arrow(206, 54, 224, 54) + arrow(96, 136, 114, 136) + arrow(206, 136, 224, 136) + arrow(160, 76, 160, 114)),
  info: () => svg('Cuttings, gas and logs tell which rock is being drilled', well(80, 0, 172) + CUT.slice(0, 5).map((c) => R('p-cut', 80 + c[0] - 4, c[1] - 3, 8, 6, 1)).join('') + [['Cuttings', 'which rock?'], ['Gas', 'is oil or gas there?'], ['Logs', 'need the right mud resistivity']].map((q, i) => R('p-cut', 166, 34 + i * 46, 10, 10, 2) + '<text class="tb" x="184" y="' + (40 + i * 46) + '">' + q[0] + '</text>' + T(184, 55 + i * 46, q[1].length > 22 ? 'need mud resistivity' : q[1])).join('')),
  rust: () => svg('Oxygen, carbon dioxide and hydrogen sulphide in the mud attack the steel', R('p-mud', 0, 0, 320, 120) + R('p-steel', 0, 120, 320, 70) + P('p-pit', 'M60 120q18 34 40 0zM150 120q22 46 46 0zM250 120q12 24 28 0z') + [['O₂', 80], ['CO₂', 172], ['H₂S', 264]].map((q) => O('p-box', q[1], 56, 24) + '<text class="tb" x="' + q[1] + '" y="61" text-anchor="middle">' + q[0] + '</text>' + arrow(q[1], 82, q[1], 112, 'p-ar a2')).join('') + '<text class="ts" x="160" y="178" text-anchor="middle">Drill pipe steel</text>'),
  buoy: () => svg('The mud pushes the drill string up, so the hook carries less weight', well(110, 24, 172) + P('p-line', 'M110 24V6') + arrow(110, 80, 110, 146, 'p-ar a2') + arrow(78 + 9, 166, 78 + 9, 100, 'p-ar a1') + arrow(133, 166, 133, 100, 'p-ar a1') + T(196, 60, 'Mud pushes up') + T(196, 76, '(buoyancy)') + T(196, 124, 'Weight of the') + T(196, 140, 'steel pulls down') + O('l1 dot', 188, 56, 4) + O('l2 dot', 188, 120, 4)),
  cost: () => svg('Mud is about 5 to 10 percent of the well cost', R('p-box', 20, 60, 280, 34, 8) + R('l1f', 20, 60, 28, 34, 6) + P('p-line', 'M34 96V118') + '<text class="tb" x="20" y="134">Mud: about 5 to 10 %</text>' + T(174, 81, 'Rest of the well cost', 'middle') + T(20, 40, 'What the well costs') + T(20, 160, 'Good mud saves rig days, and that is the big part.'))
};

/* ---------- lesson 1 ---------- */
const go = (s, t, tab) => ({ s, t, tab }); /* screen, name on the link, tab of Mud math */
const FN = { id: 'functions', name: 'Functions of drilling fluids', about: 'What the mud must do in the well, and what goes wrong when it does not.', pages: [
  { t: 'Why mud matters', pic: 'loop', anim: 1, b: ['Mud does for the well what blood does for the body. It goes around all the time, and when it is bad everything else suffers.', 'It goes down inside the pipe, out of the bit, and up the annulus. At surface it is cleaned and pumped again.', 'It has many jobs at the same time. They are connected: changing one property to help one job can hurt another.'], x: 'Example: more viscosity carries cuttings better, but it also raises the ECD.' },
  { t: '1. Clean the hole', pic: 'clean', b: ['The mud must carry the cuttings to surface as fast as the bit makes them.', 'Annular velocity is the speed of the mud going up. It is the most important factor.', 'Slip velocity is the speed of the cutting falling through the mud. It depends on the size, shape and weight of the cutting and on the mud.', 'Cutting speed going up = annular velocity − slip velocity.', 'A usual guide is 100 ft/min or more, and higher in deviated holes. In a very large hole it can be as low as 20 ft/min, so the mud must be thicker.'], x: 'Deviated and horizontal holes are harder. Cuttings fall only a short distance to the low side and make a bed. Pipe rotation helps to move it.', go: go('hyd', 'Hydraulics and ECD') },
  { t: '2. Control the pressure', pic: 'press', b: ['The weight of the mud column holds back the fluids in the rock.', 'Hydrostatic pressure (psi) = 0.052 × mud weight (ppg) × TVD (ft).', 'In metric: pressure (bar) = 0.0981 × density (SG) × TVD (m).', 'When the pumps run, friction in the annulus adds pressure. This total, written as a mud weight, is the ECD.'], x: 'Too low: a kick, or the hole falls in. Too high: lost circulation and differential sticking. An uncontrolled kick can become a blowout.', go: go('hyd', 'Hydraulics and ECD') },
  { t: '3. Hold and release solids', pic: 'gel', b: ['When the pumps stop, the mud must hold the cuttings and the barite. This is the job of the gel strength.', 'Gels grow with time while the mud stands still.', 'Good gels are flat: strong enough, but easy to break. Progressive gels keep growing.', 'At surface the mud must let the solids go, so that shakers, desanders, desilters and centrifuges can remove them.'], x: 'Weak gels: cuttings settle, fill on bottom, stuck pipe, barite sag. Gels too high: a pressure surge when the pumps start, and this can break the formation.', go: go('sample', 'Mud Test') },
  { t: '4. Protect the formation', pic: 'damage', b: ['On the way to the reservoir: clay can swell and salt can dissolve. The hole then washes out or gets tight.', 'A washed-out hole is hard to clean and hard to steer, uses more mud and cement, and gives a poor cement job.', 'In the reservoir: mud solids, emulsion drops, swelling clay and scale can block the pores. The well then produces less.', 'Inhibition (for example salt or polymer) keeps the clay from swelling.'], x: 'Damage goes deeper with more overbalance and more time in open hole.' },
  { t: '5. Seal the wall', pic: 'cake', b: ['The mud pressure is higher than the pore pressure, so liquid is pushed into permeable rock.', 'Solids in the mud build a filter cake on the wall. The cake slows the liquid down.', 'A good cake is thin, tough and has low permeability.', 'Bridging solids of the right size close the pores first. Then the cake can build.'], x: 'A thick cake makes the hole smaller: tight hole, high drag and differential sticking.', go: go('hole', 'Stuck pipe') },
  { t: '6. Cool and lubricate', pic: 'cool', b: ['The bit and the pipe make heat. The mud carries it to surface.', 'We do not normally change the mud to cool better. The flow does the work.', 'Lubrication matters most in directional and horizontal wells, where the pipe lies on the wall.', 'Oil-based mud or a liquid lubricant reduces torque and drag. Solid lubricants such as graphite are used sometimes.'], x: 'If the mud gets very hot, watch the flash point of oil-based mud and cool it at surface.' },
  { t: '7. Power tools and send data', pic: 'pulse', b: ['Mud flow turns mud motors and turbines, and it powers MWD and LWD tools.', 'MWD sends its data to surface as pressure pulses in the mud.', 'The bit nozzles turn pump pressure into jet power that cleans the bottom of the hole.'], x: 'Keep the sand low (a usual target is below ¼ %, and never above ½ %) and keep LCM within the limit of the tool supplier. Too much can plug or wear the tools.', go: go('hyd', 'Hydraulics and ECD') },
  { t: '8. Protect people and nature', pic: 'env', b: ['The mud must be safe for the people who work with it and for the environment.', 'Offshore, the main questions are: is it toxic to sea life, does it break down, does it leave an oil sheen?', 'On land, the main questions are chlorides, heavy metals, oil content, pH and solids.', 'Treat and use the mud again where you can. Send the rest to approved disposal.'], x: 'Read the safety data sheet before you handle a product, and follow the local rules.' },
  { t: '9. Give information', pic: 'info', b: ['Cuttings must arrive whole, so that the geologist can see which rock is being drilled.', 'Gas must separate easily from the mud at surface, so that it can be measured.', 'Logging tools need a mud with a known resistivity.'], x: 'Changes in cuttings and gas are also an early warning of hole problems.' },
  { t: '10. Limit corrosion', pic: 'rust', b: ['Mud touches the drill string, the casing and the pumps all the time.', 'Oxygen, carbon dioxide and hydrogen sulphide dissolve in the mud and attack steel.', 'Water-based mud conducts electricity, so corrosion is faster. In oil-based mud it is very low.', 'Control it with pH, oxygen and H₂S scavengers and inhibitors.'], x: 'Corrosion leads to washouts, twist-offs and pump failure. H₂S can also kill people: follow the H₂S plan of the rig.' },
  { t: '11. Carry part of the string', pic: 'buoy', b: ['The mud pushes up on the drill string and the casing. This is buoyancy.', 'Heavier mud pushes up more, so the hook carries less.', 'Buoyancy factor = 1 − mud weight (ppg) ÷ 65.5.'], x: 'We never raise the mud weight only to get more buoyancy. The pressure decides the mud weight.', go: go('well', 'Well and volumes') },
  { t: '12. Drill fast and save money', pic: 'cost', b: ['Fewer solids and lower overbalance help the bit to drill faster. Stay inside the safe limits.', 'Good jet cleaning takes the cuttings away before the bit drills them again.', 'Mud is a small part of the cost of the well, but it controls much of the time.'], x: 'The cheapest mud is not the one with the lowest price per barrel. It is the one that gives a well without problems.' }],
quiz: [
  { q: 'The pumps are running. What makes the bottomhole pressure higher than the hydrostatic pressure?', o: ['The full pump pressure', 'Friction in the annulus', 'The weight of the drill string', 'The bit nozzles'], a: 1, w: 'Only the annular pressure loss acts on the bottom. This is why the ECD is higher than the mud weight.' },
  { q: 'Annular velocity is 90 ft/min and the slip velocity of a cutting is 30 ft/min. How fast does the cutting go up?', o: ['120 ft/min', '90 ft/min', '60 ft/min', '30 ft/min'], a: 2, w: 'Cutting speed = annular velocity − slip velocity = 90 − 30 = 60 ft/min.' },
  { q: 'Which gels are best?', o: ['Flat gels that are easy to break', 'Progressive gels that keep growing', 'No gels at all', 'The highest gels possible'], a: 0, w: 'They hold the solids, and the pumps can start without a large pressure surge.' },
  { q: 'What is a good filter cake?', o: ['Thick and soft', 'Thin with low permeability', 'Thick with high permeability', 'No cake is best'], a: 1, w: 'A thin, tight cake keeps the liquid out and does not make the hole smaller.' },
  { q: 'The mud pressure is lower than the pore pressure. What is the first danger?', o: ['Lost circulation', 'Differential sticking', 'Formation fluid comes into the well (a kick)', 'High ECD'], a: 2, w: 'Nothing holds the formation fluid back, so it flows into the well.' },
  { q: 'The annular velocity is too low to clean a large hole, and the pumps are at their limit. What can you do with the mud?', o: ['Make it thinner', 'Increase the viscosity', 'Add water', 'Remove the barite'], a: 1, w: 'More viscosity lowers the slip velocity, so the cuttings fall more slowly. Watch the ECD.' },
  { q: 'Why is hole cleaning harder in a horizontal well?', o: ['The mud is lighter there', 'Cuttings fall only a short distance and make a bed', 'There is no annulus', 'The bit makes no cuttings'], a: 1, w: 'The cuttings settle on the low side. Flow and pipe rotation must move them.' },
  { q: 'What is the reason to raise the mud weight?', o: ['To get more buoyancy', 'To cool the bit', 'To control the formation pressure', 'To drill faster'], a: 2, w: 'Pressure control decides the mud weight. More weight than needed usually slows the drilling.' },
  { q: 'In which mud is corrosion of the drill pipe usually lowest?', o: ['Oil-based mud', 'Salt water mud', 'Fresh water mud with oxygen', 'Polymer mud with CO₂'], a: 0, w: 'Oil does not conduct electricity, and it keeps the steel wet with oil.' },
  { q: 'What happens when mud solids block the pores of the reservoir?', o: ['The ECD goes down', 'The well produces less', 'The mud gets lighter', 'Nothing important'], a: 1, w: 'This is formation damage. It costs production, or it needs an extra treatment.' }],
videos: [{ name: 'The twelve jobs of the mud', file: 'lesson1', time: '4 min 4 s', mb: 11 }] /* files: videos/<file>.mp4 and .jpg beside index.html. The Video tab shows only when there is one. */ };
const LESSONS = [FN];
const CALCS = () => LESSONS.reduce((a, l) => a.concat(l.calcs), []);

/* ---------- calculations: example first, then the same with other numbers ---------- */
const n0 = (v) => fmt(v, 0), n1 = (v) => fmt(v, 1), n2 = (v) => fmt(v, 2);
FN.calcs = [
  { id: 'hydro', t: 'Hydrostatic pressure', f: 'Pressure = 0.052 × mud weight × TVD', u: 'psi', dp: 0, ask: (v) => 'Mud weight ' + n1(v[0]) + ' ppg, TVD ' + n0(v[1]) + ' ft. What is the hydrostatic pressure?', get: (v) => K * v[0] * v[1], steps: (v, r) => ['0.052 × ' + n1(v[0]) + ' × ' + n0(v[1]), '= ' + n0(r) + ' psi'], sets: [[12, 10000], [10, 8000], [13.5, 9500], [9.2, 6000], [15, 12000]] },
  { id: 'av', t: 'Annular velocity', f: 'Velocity = 24.48 × flow rate ÷ (hole ID² − pipe OD²)', u: 'ft/min', dp: 1, ask: (v) => 'Flow rate ' + n0(v[0]) + ' gpm, hole ' + v[1] + ' in., pipe ' + v[2] + ' in. What is the annular velocity?', get: (v) => VK * v[0] / (v[1] * v[1] - v[2] * v[2]), steps: (v, r) => ['Hole² − pipe² = ' + n2(v[1] * v[1]) + ' − ' + n2(v[2] * v[2]) + ' = ' + n2(v[1] * v[1] - v[2] * v[2]), '24.48 × ' + n0(v[0]) + ' ÷ ' + n2(v[1] * v[1] - v[2] * v[2]), '= ' + n1(r) + ' ft/min'], sets: [[800, 12.25, 5], [450, 8.5, 5], [1000, 17.5, 5], [250, 6, 3.5], [900, 12.25, 5.5]] },
  { id: 'ecd', t: 'ECD', f: 'ECD = mud weight + annular pressure loss ÷ (0.052 × TVD)', u: 'ppg', dp: 2, ask: (v) => 'Mud weight ' + n1(v[0]) + ' ppg, annular pressure loss ' + n0(v[1]) + ' psi, TVD ' + n0(v[2]) + ' ft. What is the ECD?', get: (v) => v[0] + v[1] / (K * v[2]), steps: (v, r) => ['0.052 × ' + n0(v[2]) + ' = ' + n1(K * v[2]), n0(v[1]) + ' ÷ ' + n1(K * v[2]) + ' = ' + n2(v[1] / (K * v[2])) + ' ppg', n1(v[0]) + ' + ' + n2(v[1] / (K * v[2])) + ' = ' + n2(r) + ' ppg'], sets: [[12, 260, 10000], [10.5, 200, 8000], [14, 350, 12000], [9.5, 150, 7000], [13, 300, 9000]] },
  { id: 'buoy', t: 'Weight of the string in mud', f: 'Weight in mud = weight in air × (1 − mud weight ÷ 65.5)', u: 'lb', dp: 0, ask: (v) => 'The string weighs ' + n0(v[0]) + ' lb in air. Mud weight ' + n1(v[1]) + ' ppg. What does it weigh in the mud?', get: (v) => v[0] * (1 - v[1] / STEEL), steps: (v, r) => ['Buoyancy factor = 1 − ' + n1(v[1]) + ' ÷ 65.5 = ' + fmt(1 - v[1] / STEEL, 4), n0(v[0]) + ' × ' + fmt(1 - v[1] / STEEL, 4), '= ' + n0(r) + ' lb'], sets: [[200000, 12], [150000, 10], [250000, 14], [180000, 9.5], [300000, 16]] }];

/* ---------- state ---------- */
const V = { id: null, part: 'read', page: 0, calc: {}, quiz: {}, g: {} };
const lesson = () => LESSONS.find((l) => l.id === V.id);
const prog = (id) => { const p = S.prefs.learn || (S.prefs.learn = {}); return p[id] || (p[id] = { seen: [], best: null }); };
const saveProg = () => A.store.set('prefs', S.prefs);
const btn = (k, t, extra, cls) => '<button type="button" class="btn ' + (cls || '') + '" data-lrn="' + k + '"' + (extra || '') + '>' + t + '</button>';
const card = (h, b, id) => '<div class="card"' + (id ? ' id="' + id + '"' : '') + '><h2>' + h + '</h2>' + b + '</div>';
const box = (c, t) => '<div class="' + c + '"><span class="ic">' + (c === 'okb' ? '✓' : c === 'info' ? 'i' : '!') + '</span><span>' + t + '</span></div>';
const res = (k, v) => '<div class="res"><span>' + k + '</span><b>' + v + '</b></div>';

/* ---------- screens ---------- */
function list() {
  return '<div class="col lrn">' + card('Lessons', '<div class="lst">' + LESSONS.map((l, i) => { const p = prog(l.id), done = p.seen.length;
    return '<button type="button" class="li les" data-lrn="open" data-id="' + l.id + '"><span class="tb">Lesson ' + (i + 1) + ': ' + l.name + '</span><span class="note">' + l.about + (l.videos.length ? ' With video.' : '') + '</span><span class="bar" role="img" aria-label="Read ' + done + ' of ' + l.pages.length + ' pages"><i style="width:' + Math.round(100 * done / l.pages.length) + '%"></i></span><span class="note">Read ' + done + ' of ' + l.pages.length + ' pages. ' + (p.best === null ? 'Quiz not done yet.' : 'Best quiz result: ' + p.best + ' of ' + l.quiz.length + '.') + '</span></button>'; }).join('') + '</div>') +
    '<div class="note">Lessons work without internet. Videos need internet. They never change your jobs.</div></div>';
}
const table = (t) => '<div class="tbl-wrap"><table class="ref-tbl txt"><tr>' + t[0].map((h) => '<th>' + h + '</th>').join('') + '</tr>' + t.slice(1).map((q) => '<tr>' + q.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table></div>';
function read(l) {
  const p = l.pages[V.page], last = V.page === l.pages.length - 1, still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return card(p.t, (p.pic ? '<div class="fig">' + (typeof p.pic === 'function' ? p.pic() : PICS[p.pic]()) + '</div>' : '') + (p.anim ? '<div class="btns">' + btn('play', V.stop || still ? 'Play' : 'Pause', '', 'btn-2 sm') + '</div>' : '') +
    '<ul class="pts">' + p.b.map((x) => '<li>' + x + '</li>').join('') + '</ul>' + (p.tbl ? table(p.tbl) : '') + (p.x ? box('warn', p.x) : '') +
    (p.go ? '<button type="button" class="link go" data-act="nav" data-screen="' + p.go.s + '"' + (p.go.tab ? ' data-tab="' + p.go.tab + '"' : '') + '>Open ' + p.go.t + '</button>' : '') +
    '<div class="pager">' + btn('page', 'Back', ' data-d="-1"' + (V.page ? '' : ' disabled'), 'btn-2') + '<span class="note">' + (V.page + 1) + ' of ' + l.pages.length + '</span>' + (last ? btn('part', 'Go to the graphs', ' data-p="graph"') : btn('page', 'Next', ' data-d="1"')) + '</div>') +
    card('All pages', '<div class="lst">' + l.pages.map((q, i) => '<button type="button" class="li pg' + (i === V.page ? ' sel' : '') + '" data-lrn="goto" data-i="' + i + '"><span>' + q.t + '</span><span class="note">' + (prog(l.id).seen.includes(i) ? 'read' : '') + '</span></button>').join('') + '</div>');
}
/* The file loads only when the user presses play. */
const video = (l) => l.videos.map((v) => card(v.name, '<video class="vid" controls playsinline preload="none" poster="videos/' + v.file + '.jpg" aria-label="' + v.name + '"><source src="videos/' + v.file + '.mp4" type="video/mp4"></video>' +
  '<div class="vfail" hidden>' + box('warn', 'The video could not be loaded. Check the internet, then open this page again. The lesson itself works without internet.') + '</div>' +
  '<div class="note">Length: ' + v.time + '. With voice and text on the picture. It needs internet and uses about ' + v.mb + ' MB of data.</div>')).join('') + '<div class="btns">' + btn('part', 'Go to the lesson', ' data-p="read"') + '</div>';
document.addEventListener('error', (e) => { const v = e.target && e.target.closest && e.target.closest('video.vid'); if (v) v.parentNode.querySelector('.vfail').hidden = false; }, true); /* error does not bubble */
document.addEventListener('playing', (e) => { if (e.target.matches && e.target.matches('video.vid')) e.target.parentNode.querySelector('.vfail').hidden = true; }, true);
/* A graph: { id, t title, note, ctl controls, st start values, out(state) -> html, end }. A control is a slider { k, l, min, max, step, u } or a choice { k, l, o: [[value, name]] }. */
/* graph 1: speed of mud and cuttings against flow rate */
const PIPE = 5, DEPTH = 10000, AV = (q, h) => VK * q / (h * h - PIPE * PIPE);
function hcOut({ q, hole, slip }) {
  const av = AV(q, hole), up = av - slip, Qm = 1200, top = Math.ceil(AV(Qm, hole) / 50) * 50, X = (v) => 44 + v / Qm * 262, Y = (v) => 168 - v / top * 146, step = top > 400 ? 200 : top > 200 ? 100 : 50, g = [];
  for (let v = 0; v <= top; v += step) g.push(P('p-grid', 'M44 ' + Y(v) + 'H306') + T(38, Y(v) + 4, v, 'end'));
  const s0 = slip * (hole * hole - PIPE * PIPE) / VK, below = Y(slip) > 150;
  const pic = '<svg class="pic" viewBox="0 0 320 206" role="img" aria-label="Annular velocity against flow rate, with the slip velocity as a limit">' + g.join('') + [0, 400, 800, 1200].map((v) => T(X(v), 184, v, 'middle')).join('') + P('p-ref', 'M44 ' + Y(slip) + 'H306') + T(306, Y(slip) + (below ? -6 : 14), 'Slip velocity ' + slip, 'end') + P('l1', 'M' + X(0) + ' ' + Y(0) + 'L' + X(Qm) + ' ' + Y(AV(Qm, hole))) + P('p-line', 'M' + X(q) + ' ' + Y(0) + 'V' + Y(av)) + O('l1 dot', X(q), Y(av), 5) + '<text class="tb" x="' + (q > 900 ? X(q) - 10 : X(q) - 8) + '" y="' + Math.max(12, Y(av) - 9) + '" text-anchor="' + (q < 250 ? 'start' : 'end') + '">' + n0(av) + ' ft/min</text>' + T(4, 13, 'Annular velocity, ft/min') + T(175, 201, 'Flow rate, gpm', 'middle') + '</svg>';
  return '<div class="fig">' + pic + '</div>' + res('Annular velocity', n1(av) + ' ft/min') + res('Cutting speed going up', n1(up) + ' ft/min') + (up > 0 ? res('Time to lift a cutting from ' + n0(DEPTH) + ' ft', n0(DEPTH / up) + ' min') : '') +
    (up <= 0 ? box('stop', 'The cuttings do not come up. The flow rate must be above ' + n0(s0) + ' gpm just to hold them.') : av < 100 ? box('warn', 'The cuttings come up, but slowly. A usual guide is 100 ft/min or more. In a very large hole this is not always possible, so the mud must be thicker (lower slip velocity).') : up < av / 2 ? box('warn', 'The mud is fast enough, but the cuttings fall too fast in it: they go up at less than half the speed of the mud. Make the mud thicker (lower slip velocity), or raise the flow.') : box('okb', 'Good lifting in a vertical hole. A deviated hole needs more.')) +
    '<details><summary>Show the numbers</summary><div class="tbl-wrap"><table class="ref-tbl"><tr><th>Flow, gpm</th><th>Mud, ft/min</th><th>Cutting, ft/min</th></tr>' + [200, 400, 600, 800, 1000, 1200].map((v) => '<tr><td>' + n0(v) + '</td><td>' + n1(AV(v, hole)) + '</td><td>' + n1(AV(v, hole) - slip) + '</td></tr>').join('') + '</table></div></details>';
}
/* graph 2: mud weight window of an invented well */
const W = { shoe: 5000, td: 10000, pp: [9, 11.5], fg: [13.5, 16], apl: 0.03 }; /* ppg at the shoe and at TD; annular loss in psi per ft */
const at = (a, d) => a[0] + (a[1] - a[0]) * (d - W.shoe) / (W.td - W.shoe);
function mwOut({ w, pump }) {
  const e = w + (pump ? W.apl / K : 0), X = (v) => 44 + (v - 8) / 10 * 262, Y = (d) => 24 + (d - W.shoe) / (W.td - W.shoe) * 132;
  const kick = e < W.pp[1], loss = e > W.fg[0], dK = kick ? Math.max(W.shoe, W.shoe + (e - W.pp[0]) / (W.pp[1] - W.pp[0]) * (W.td - W.shoe)) : null, dL = loss ? Math.min(W.td, W.shoe + (e - W.fg[0]) / (W.fg[1] - W.fg[0]) * (W.td - W.shoe)) : null;
  const line = (c, a) => P(c, 'M' + X(a[0]) + ' ' + Y(W.shoe) + 'L' + X(a[1]) + ' ' + Y(W.td));
  const pic = '<svg class="pic" viewBox="0 0 320 206" role="img" aria-label="Mud weight window: pore pressure, mud and fracture gradient against depth">' + [5000, 7500, 10000].map((d) => P('p-grid', 'M44 ' + Y(d) + 'H306') + T(38, Y(d) + 4, n0(d), 'end')).join('') + [8, 10, 12, 14, 16, 18].map((v) => T(X(v), 172, v, 'middle')).join('') + P('p-ok', 'M' + X(W.pp[0]) + ' ' + Y(W.shoe) + 'L' + X(W.pp[1]) + ' ' + Y(W.td) + 'H' + X(W.fg[1]) + 'L' + X(W.fg[0]) + ' ' + Y(W.shoe) + 'z') +
    (kick ? P('p-bad', 'M' + X(e) + ' ' + Y(dK) + 'V' + Y(W.td)) : '') + (loss ? P('p-bad', 'M' + X(e) + ' ' + Y(W.shoe) + 'V' + Y(dL)) : '') + line('l3', W.pp) + line('l2', W.fg) + P('l1', 'M' + X(e) + ' ' + Y(W.shoe) + 'V' + Y(W.td)) + O('l1 dot', X(e), Y(W.td), 5) + T(4, 13, 'TVD, ft') + T(175, 188, 'Equivalent mud weight, ppg', 'middle') +
    '</svg><div class="leg"><span><i class="k3"></i>Pore pressure</span><span><i class="k1"></i>' + (pump ? 'ECD' : 'Mud') + ' ' + n2(e) + ' ppg</span><span><i class="k2"></i>Fracture</span></div>';
  return '<div class="fig">' + pic + '</div>' + res(pump ? 'ECD (pumps on)' : 'Mud weight (pumps off)', n2(e) + ' ppg') + res('Pressure at ' + n0(W.td) + ' ft', n0(K * e * W.td) + ' psi') + res('Pore pressure at ' + n0(W.td) + ' ft', n0(K * W.pp[1] * W.td) + ' psi') +
    (kick ? box('stop', 'Kick: from ' + n0(Math.round(dK / 100) * 100) + ' ft down, the pressure in the well is lower than the pore pressure. Formation fluid comes in.') : '') + (loss ? box('stop', 'Losses: from the shoe down to ' + n0(Math.round(dL / 100) * 100) + ' ft, the pressure in the well is higher than the fracture pressure. The rock breaks and takes mud.') : '') + (kick || loss ? '' : pump && w < W.pp[1] ? box('warn', 'Safe only while the pumps run. When they stop, the well has only ' + n2(w) + ' ppg, but the pore pressure at the bottom needs 11.50 ppg: the well can kick. Raise the mud weight.') : w < W.pp[1] + 0.2 ? box('warn', 'Inside the window, but with less than 0.2 ppg above the pore pressure. A trip out can start a kick. Keep a margin.') : box('okb', 'Inside the window: 11.5 ppg at the bottom is the lowest, 13.5 ppg at the shoe is the highest.'));
}
FN.graphs = [
  { id: 'hc', t: 'Can the mud lift the cuttings?', note: 'Move the sliders. Pipe OD is ' + PIPE + ' in.', st: { q: 800, hole: 12.25, slip: 30 }, ctl: [{ k: 'hole', l: 'Hole size', o: [[8.5, '8½ in.'], [12.25, '12¼ in.'], [17.5, '17½ in.']] }, { k: 'q', l: 'Flow rate', min: 0, max: 1200, step: 10, u: 'gpm' }, { k: 'slip', l: 'Slip velocity', min: 5, max: 100, step: 5, u: 'ft/min' }], out: hcOut },
  { id: 'mw', t: 'Stay inside the mud weight window', note: 'Invented example well: casing shoe at 5,000 ft, open hole to 10,000 ft. The mud must stay between the two lines at every depth.', st: { w: 12, pump: false }, ctl: [{ k: 'w', l: 'Mud weight', min: 8.5, max: 16, step: 0.1, u: 'ppg' }, { k: 'pump', l: 'Pumps', o: [[false, 'Off'], [true, 'On']] }], out: mwOut, end: 'Try this: set 13.2 ppg with the pumps off, then switch them on. The mud weight is fine, but the ECD is too high.' }];
const GR = (id) => LESSONS.reduce((a, l) => a || l.graphs.find((g) => g.id === id), null);
const gs = (g) => V.g[g.id] || (V.g[g.id] = Object.assign({}, g.st));
function control(g, c) {
  const v = gs(g)[c.k], id = g.id + '_' + c.k;
  if (!c.o) return '<div class="fld"><label class="lab" for="lr_' + id + '">' + c.l + ' <b id="lv_' + id + '">' + v + ' ' + c.u + '</b></label><input type="range" class="rng" id="lr_' + id + '" data-g="' + g.id + '" data-rng="' + c.k + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + v + '"></div>';
  return '<div class="fld"><div class="lab">' + c.l + '</div><div class="picks" role="group" aria-label="' + c.l + '">' + c.o.map((o, i) => '<button type="button" class="pill' + (o[0] === v ? ' on' : '') + '" aria-pressed="' + (o[0] === v) + '" data-lrn="pick" data-g="' + g.id + '" data-k="' + c.k + '" data-i="' + i + '">' + o[1] + '</button>').join('') + '</div></div>';
}
function graph(l) {
  return l.graphs.map((g) => card(g.t, (g.note ? '<div class="note">' + g.note + '</div>' : '') + g.ctl.map((c) => control(g, c)).join('') + '<div id="go_' + g.id + '" class="out">' + g.out(gs(g)) + '</div>' + (g.end ? '<div class="note">' + g.end + '</div>' : ''), 'lg_' + g.id)).join('') +
    '<div class="btns">' + btn('part', 'Go to the calculations', ' data-p="calc"') + '</div>';
}
const cs = (id) => V.calc[id] || (V.calc[id] = { n: 1, text: '', state: '' });
function calcMsg(c) {
  const s = cs(c.id), v = c.sets[s.n], r = c.get(v); if (!s.state) return '';
  const sol = '<div class="wk">' + c.steps(v, r).join('\n') + '</div>';
  return s.state === 'right' ? box('okb', 'Correct.') + sol : s.state === 'show' ? sol : s.state === 'none' ? box('warn', 'Type your answer first.') : box('warn', 'Not yet. Check the units and try again, or tap Show the solution.');
}
function calc(l) {
  return '<div class="note">Read the example, then do the same with new numbers. An answer within 1 % is correct. The numbers here are for training only.</div>' + l.calcs.map((c) => { const v = c.sets[0], s = cs(c.id);
    return card(c.t, '<div class="wk">' + c.f + '</div><div class="h3">Example</div><div>' + c.ask(v) + '</div><div class="wk">' + c.steps(v, c.get(v)).join('\n') + '</div><div class="h3">Your turn</div><label for="la_' + c.id + '">' + c.ask(c.sets[s.n]) + '</label><div class="row"><input class="inp" id="la_' + c.id + '" data-la="' + c.id + '" inputmode="decimal" autocomplete="off" placeholder="Your answer" value="' + esc(s.text) + '"><span class="unit">' + c.u + '</span></div><div class="btns">' + btn('check', 'Check', ' data-id="' + c.id + '"') + btn('show', 'Show the solution', ' data-id="' + c.id + '"', 'btn-2') + btn('newnum', 'New numbers', ' data-id="' + c.id + '"', 'btn-2') + '</div><div class="out" id="lm_' + c.id + '" aria-live="polite">' + calcMsg(c) + '</div>', 'lc_' + c.id); }).join('') +
    '<div class="btns">' + btn('part', 'Go to the quiz', ' data-p="quiz"') + '</div>';
}
function quiz(l) {
  const done = l.quiz.filter((q, i) => V.quiz[i] !== undefined).length, right = l.quiz.filter((q, i) => V.quiz[i] === q.a).length, best = prog(l.id).best;
  return (done === l.quiz.length ? card('Your result: ' + right + ' of ' + l.quiz.length, '<div class="note">' + (right === l.quiz.length ? 'Excellent. All answers are correct.' : right >= 0.8 * l.quiz.length ? 'Good. Read again the pages of the questions you missed.' : 'Read the notes again, then try once more.') + ' Best result: ' + best + ' of ' + l.quiz.length + '.</div><div class="btns">' + btn('again', 'Try again', '', 'btn-2') + (LESSONS[LESSONS.indexOf(l) + 1] ? btn('open', 'Next lesson', ' data-id="' + LESSONS[LESSONS.indexOf(l) + 1].id + '"') : '') + '</div>', 'quizRes') : '<div class="note">' + l.quiz.length + ' questions. Answered: ' + done + '.</div>') +
    l.quiz.map((q, i) => { const a = V.quiz[i], d = a !== undefined; return card((i + 1) + '. ' + q.q, '<div class="ans">' + q.o.map((o, j) => '<button type="button" class="opt' + (d && j === q.a ? ' good' : d && j === a ? ' bad' : '') + '" data-lrn="ans" data-i="' + i + '" data-j="' + j + '"' + (d ? ' aria-disabled="true"' : '') + '>' + o + (d && j === q.a ? ' <b>✓ correct</b>' : d && j === a ? ' <b>✗ your answer</b>' : '') + '</button>').join('') + '</div>' + (d ? '<div class="note">' + q.w + '</div>' : ''), 'lq_' + i); }).join('');
}
/* the user has other units: say once why the lessons do not follow them */
const unitNote = () => (A.U.QS.some((q) => A.U.unitOf(q[0]) !== DF.UNITS[q[0]].canon) ? '<div class="info" id="lrnUnits"><span class="ic">i</span><span>The lessons use US oilfield units (ppg, ft, psi, gpm). Your own units stay on all other screens.</span></div>' : '');
function screen() {
  const l = lesson(); if (!l) return list().replace('<div class="col lrn">', '<div class="col lrn">' + unitNote());
  if (V.part === 'read' && !prog(l.id).seen.includes(V.page)) { prog(l.id).seen.push(V.page); saveProg(); }
  const tabs = [['read', 'Lesson']].concat(l.videos.length ? [['video', 'Video']] : [], [['graph', 'Graphs'], ['calc', 'Calculations'], ['quiz', 'Quiz']]).map((t) => '<button type="button" class="pill' + (V.part === t[0] ? ' on' : '') + '" data-lrn="part" data-p="' + t[0] + '"' + (V.part === t[0] ? ' aria-current="true"' : '') + '>' + t[1] + '</button>').join('');
  return '<div class="col lrn">' + (V.from ? '<div class="btns">' + btn('back', 'Back to ' + A.titles[V.from.s], '', 'btn-2') + '</div>' : '') + '<div class="lhead"><div class="lname">' + l.name + '</div><button type="button" class="link" data-lrn="list">All lessons</button></div><div class="pills">' + tabs + '</div>' + unitNote() + (V.part === 'graph' ? graph(l) : V.part === 'calc' ? calc(l) : V.part === 'quiz' ? quiz(l) : V.part === 'video' && l.videos.length ? video(l) : read(l)) + '</div>';
}
const $ = (s) => document.querySelector(s);
const top = () => window.scrollTo(0, 0);
/* only the drawing and the results change: the focus, the sliders and an open table stay */
function redraw(g) { const out = $('#go_' + g.id), open = !!out.querySelector('details[open]'); out.innerHTML = g.out(gs(g)); const d = out.querySelector('details'); if (open && d) d.open = true; }
function check(c) { const s = cs(c.id), x = parseNum(s.text), r = c.get(c.sets[s.n]); s.state = !Number.isFinite(x) ? 'none' : Math.abs(x - r) <= Math.abs(r) * 0.01 ? 'right' : 'wrong'; }
document.addEventListener('click', (ev) => {
  if (ev.target.closest && ev.target.closest('[data-act="nav"]')) V.from = null;
  const t = ev.target.closest ? ev.target.closest('[data-lrn]') : null; if (!t || t.disabled) return; const k = t.dataset.lrn, l = lesson(), c = CALCS().find((q) => q.id === t.dataset.id);
  if (k === 'play') { const e = $('.lrn .pic'); V.stop = !e.animationsPaused(); if (V.stop) e.pauseAnimations(); else e.unpauseAnimations(); t.textContent = V.stop ? 'Play' : 'Pause'; return; }
  if (k === 'check' || k === 'show') { if (k === 'check') check(c); else cs(c.id).state = 'show'; $('#lm_' + c.id).innerHTML = calcMsg(c); return; }
  if (k === 'ans') { const i = Number(t.dataset.i); if (V.quiz[i] !== undefined) return; V.quiz[i] = Number(t.dataset.j); let end = false;
    if (Object.keys(V.quiz).length === l.quiz.length) { const n = l.quiz.filter((q, j) => V.quiz[j] === q.a).length, p = prog(l.id); end = true; if (p.best === null || n > p.best) { p.best = n; saveProg(); } }
    A.render(); if (end) top(); return; }
  if (k === 'newnum') { const s = cs(c.id); s.n = s.n % (c.sets.length - 1) + 1; s.text = ''; s.state = ''; A.render(); return; }
  if (k === 'pick') { const g = GR(t.dataset.g); gs(g)[t.dataset.k] = g.ctl.find((q) => q.k === t.dataset.k).o[t.dataset.i][0]; redraw(g);
    t.parentElement.querySelectorAll('.pill').forEach((e) => { const on = e === t; e.classList.toggle('on', on); e.setAttribute('aria-pressed', String(on)); }); return; }
  /* from a warning on another screen: remember where to go back to */
  if (k === 'why') { V.from = { s: S.screen, y: window.scrollY }; if (V.id !== t.dataset.id) V.quiz = {}; Object.assign(V, { id: t.dataset.id, part: 'read', page: Number(t.dataset.i) }); S.screen = 'learn'; A.render(); top(); return; }
  if (k === 'back') { const f = V.from; V.from = null; S.screen = f.s; A.render(); window.scrollTo(0, f.y); return; }
  if (k === 'open' || k === 'list') V.from = null;
  if (k === 'open') { const p = LESSONS.find((q) => q.id === t.dataset.id), un = p.pages.findIndex((q, i) => !prog(p.id).seen.includes(i)); Object.assign(V, { id: p.id, part: 'read', page: un < 0 ? 0 : un, quiz: {} }); }
  else if (k === 'list') V.id = null;
  else if (k === 'part') V.part = t.dataset.p;
  else if (k === 'page') V.page = Math.max(0, Math.min(l.pages.length - 1, V.page + Number(t.dataset.d)));
  else if (k === 'goto') V.page = Number(t.dataset.i);
  else if (k === 'again') V.quiz = {};
  A.render(); top();
});
document.addEventListener('keydown', (ev) => { const t = ev.target; if (!t.dataset) return; if (t.dataset.la && ev.key === 'Enter') { const c = CALCS().find((q) => q.id === t.dataset.la); check(c); $('#lm_' + c.id).innerHTML = calcMsg(c); } else if (t.dataset.lrn && t.tagName === 'SPAN' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); t.click(); } });
document.addEventListener('input', (ev) => {
  const t = ev.target; if (!t.dataset) return;
  if (t.dataset.la) { const s = cs(t.dataset.la); s.text = t.value; if (s.state) { s.state = ''; $('#lm_' + t.dataset.la).innerHTML = ''; } return; }
  if (!t.dataset.rng) return; const g = GR(t.dataset.g), k = t.dataset.rng, v = Number(t.value);
  gs(g)[k] = v; $('#lv_' + g.id + '_' + k).textContent = v + ' ' + g.ctl.find((c) => c.k === k).u; redraw(g);
});
/* a redraw starts the moving picture again: keep it still when the user stopped it or the phone asks for less motion */
function afterRender() { const p = S.screen === 'learn' && $('.lrn .pic'); if (p && p.querySelector('animateMotion')) { if (V.stop === undefined) V.stop = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); if (V.stop) p.pauseAnimations(); } }
A.learnScreen = screen; A.learnAfter = afterRender; A.learnData = { LESSONS };
A.learnKit = { LESSONS, svg, T, R, P, O, arrow, well, box, res, go, n0, n1, n2 };
})();
