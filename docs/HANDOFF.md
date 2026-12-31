# Drilling Fluids App — Handoff (v0.23.4)

Owner: Mohamed Almustafa Alsheikh Khojali, Drilling Fluids Engineer.
Current version: **0.23.4** ( `sw.js` on `main` shows what is live). The dated list below is the current state; section 2 is the history by version.
GitHub repo: `MohAlmustafa/Fluids-app` (public, GitHub Pages, files at the repo root).

## Phase 2 plan (agreed with the user, 27 Dec 2026)
- 0.16.0: Mud Test graphs, share a summary, Learn why. 0.17.0: kill sheet (show the user the inputs, formulas and a worked example before building), duplex pump output, round tank volumes.
- Not to build, the user said no: CSV export, ready-made well sections, lab timers.
- Phase 3 is not agreed yet. The brine workbook is corrected (27 Dec 2026, see the fourth review).

## v0.23.4 Nine fixes after Antigravity's review of 0.23.3 (checked and built by Claude, 31 Dec 2026)

- `core.js` `zoneSupport`: needs `holes`; with the level below the bit it adds `holeVol(holes, bit, L)` (`fillBelow_bbl`). Over a hole gap there, `fill_bbl` is null and a warning says why.
- `core.js` `adjustOWR`: `purity` (field `owr.purity`, default 100 %). `cacl2_lb` is the product, `cacl2Pure_lb` the pure salt, `waterAdd_bbl` all the water of the brine, `freshWater_bbl` the water to add. `tctAt()` reads the crystallization point by strength. Older OWR results are right for pure salt, so they are not STALE.
- `core.js` `wellVolumes`: refuses impossible connection sizes when the tool-joint correction is ON.
- `core.js` `powerLawParams`: warning when R600 is more than twice R300; refusal at n of 1.5 or more (`N_MAX`), pipe or annulus.
- `core.js` `swabSurge`: same message as Hydraulics when only one shoe depth is entered.
- `app5.js` `TOOL_DP` is in `res.warnings`, so it is saved, printed and shared. `app2.js` `staleWhy(rec)` gives the reason for the PDF and Share. `TABS.pilot.pack` is the sack or the drum.
- `app8.js` `oldEcd`, before 0.23.4: `loss.zone` with the level below the bit, n of 1.5 or more, impossible tool joints (`A.wellCompute({ well })` runs the saved well).
- Tests: `0.23.4` block at the end of `source/tests/run.js`, and `h4` in `source/tests/review.js`.

## v0.23.3 LCM pill in a hole gap (found by Antigravity in 0.23.2, confirmed and fixed by Claude, 31 Dec 2026)

- `core.js` `holeUncovered(holes, a, b)`: true when any depth between a and b has no hole interval. `lcmPill` refuses when the length to cover (zone with 50 ft above and below, limited to surface and TD) is not fully inside hole intervals. Before, `cover_bbl` left out the gap (0.0 bbl instead of 51.3 for 7,200 to 7,800 ft in a 7,000 to 8,000 ft gap) and the small-pill warning was missing. A gap below the bit that the cover length does not reach is still allowed.
- `app8.js` `oldEcd`: `loss.lcmPill` records saved before 0.23.3 are STALE when their saved cover length (`results.a` to `results.b`) reaches into a gap of the saved well.
- `GAP_MSG` reworded: also right when the first interval starts below surface.
- Tests: end of `source/tests/run.js`, and `h3` in `source/tests/review.js`.

## v0.23.2 Follow-up review on 0.23.1 (Claude check, 31 Dec 2026)

All findings from the independent check on 0.23.1 fixed:
- Gaps above the bit (`core.js` `hasAnnulusGap`, `app4.js`, `app5.js`, `app7.js`, `app8.js`, `app9.js`, `app16.js`): Well and volumes keeps working with its `Gap of` warning; Hydraulics (ECD), Swab/surge, Hole cleaning, Kill sheet, Well spot pill, Stuck-pipe soak pill, LCM pill, and Zone holds (light fluid and annulus-fill static level) refuse with a message to close the gap on Well and volumes whenever any depth from surface to the bit has no hole interval (including starting below surface or string ending inside a gap). A gap only below the bit is allowed and not marked STALE.
- Saved Kill sheet (`app16.js`): `save()` now keeps the `Gap of` / `Hole intervals` well warnings displayed on the screen.
- STALE flags (`app8.js` `oldEcd`):
  - Pre-0.23.1 `loss.lcmPill` with blank concentration compares old vs new automatic concentration and flags STALE only when they differ (e.g., flags induced 600 bbl/hr 600 ft: 22.5 -> 25; does not flag induced 100 bbl/hr 300 ft: 22.5 both).
  - Pre-0.23.1 edited table HWDP flags Well volumes and Swab/surge only; any edited table pipe flags Free point; ECD, Hole cleaning, and Kill sheet are not flagged for edited pipe.
  - Gaps above the bit flag pre-0.23.1 Well volumes and pre-0.23.2 annulus tools (never when the gap is only below the bit).
  - Excluded `stuck.mechanism`, `loss.severity`, and `loss.squeeze` from pre-0.23.0 overlapping-hole STALE checks.
- Loss severity messages (`core.js`): `"treat it as a complete loss"` shows only when the final class is `complete` (not `induced` or `severe`); `induced` with 200–499 ft level no longer says `"counts as a complete loss, so the worse class is used"`.
- Tests: fixed `source/tests/ui.js` (`pill result` 25.0 lb/bbl / 25 sacks) and `source/tests/units.js` (`lb/bbl` range conversion factor for `kg/m³`); added gap/loss tests to `source/tests/run.js` and `h2` to `source/tests/review.js`.
- Kept unchanged: `5 1/2 in. 26.80 lb/ft` in `pipes.js`, Larsen 1997 note and formulas, `style.base.css` untracked, `references/` and brine workbook off GitHub.

## v0.23.1 Eighth independent review (Antigravity checked 0.23.0, 31 Dec 2026)

Checked all source modules, build sync, offline cache, screen rules, plus two specific engineering questions. CALCULATIONS CHANGED in `lossSeverity` and `wellVolumes` gaps.
- `lossSeverity` (`core.js`, `app8.js`, `app9.js`, `app13.js`): takes the worse of loss rate and static mud level (plus cavern cause) even when some returns remain — `level >= 200 ft` upgrades to at least `'complete'`, `level >= 500 ft` or `cause === 'cavern'` upgrades to `'severe'` (20–30 lb/bbl LCM), while `cause === 'induced'` still overrides `'partial'`/`'complete'` (not `'severe'`). Pre-0.23.1 `loss.severity` records that would change class are flagged STALE in `oldEcd`.
- Larsen (1997) printed sources documented in `core.js` (`larsenCritical` comment, formulas unchanged): primary paper T. I. Larsen, A. A. Pilehvari & J. J. Azar (1997), *SPE Drilling & Completion* 12(2), 129–135 (SPE-25872-PA; originally SPE-25872-MS 1993), also printed in Azar & Samuel (2007) *Drilling Engineering*, Samuel (2010/2018) *Formulas and Calculations for Drilling Operations*, and Guo & Liu (2011) *Applied Drilling Circulation Systems*. Continuity at 53 cP (`0.00516 * 53 + 3.006 = 3.2795 ~ 3.28 ft/s`) verified; bed-porosity convention caveat noted.
- `mark(rec)` (`app2.js`, `app7.js`, `app8.js`, `app9.js`, `app16.js`): added to Hole cleaning, Stuck pipe, Lost circulation, and Kill sheet savers, and to `confirmRecompute()` so newly saved results on overlapping-hole wells and recomputed pre-0.23.0 `K2SO4`/`NH4Cl` brine results are not stuck STALE.
- `app4.js`: `stringFrom` gates `wt` and HWDP `dispPrinted` on `asTable`; `compute` warns on edited casing/liner ID (`!asTable('casing', h)`); `refresh()` updates `STANDARD` ↔ `USER` badges live while typing.
- `wellVolumes` (`core.js`): `holeAt(mid)` no longer falls back to `H[H.length - 1]` inside a depth gap between hole intervals; refuses a string completely inside a gap.
- `app5.js`: `swabSummaryRows` fracture-gradient limit label uses `at the bit` / `at the shoe` when off bottom.
- `app3.js`: `mudtype` click calls `A.autoDiluent()` when `Wd` is in the register so saved Dilution marks STALE immediately; `importJob` assigns a fresh ID if the imported job ID collides with another saved job.
- `README.txt`: removed outdated note claiming duplex pumps and cylindrical tanks are not yet built.
- User decision kept: `5 1/2 in. 26.80 lb/ft` stays in `drillPipe` (`pipes.js`); `docs/Oilfield_Brine_Tables_with_TCT.xlsx` and `references/` remain untracked/ignored.
- Tests added in `source/tests/run.js` and `h1` in `source/tests/review.js` (run with Node + Playwright in an environment with Node.js installed).

## v0.23.0 Seventh independent review (another chat checked 0.22.1)

All points checked in the code. All were right. CALCULATIONS CHANGED, see "RESULTS THAT CHANGE" in README.txt.
- `spotPill`: behind = string + annulus from the bottom of the interval to the bit; total = pill + behind. The old test V2-4 (behind = string - pill) had the fault written into it and was corrected.
- `innerHoles` in `core.js` cuts overlapping hole intervals into one hole per depth: cased before open, then the smaller ID. TD is the deepest bottom.
- `swabSurge`: `offBottom` holds the values at the highest open depth at or below the bit. TVD of the bit is taken as bit MD x TVD / MD, which is on the safe side for a build-up well.
- `parseNum`: 8,681 is still read as 8681, because it cannot be told from a thousands mark. A hole ID above 100 in. is refused.
- `autoDiluent`: 8.345 or 7.0 until the user types a value (`rev` 0).
- `mixTwo.oilBasedMix` is still not used by a screen: the app does not ask the type of each mud. The tab has a fixed warning instead.
- `importJob`: `clean` changes < > " ' ` to look-alikes in every text and name, `missing` checks the main parts, `tryAll` draws every screen before the old job is replaced. `init` opens another job when the stored one is damaged.
- `mark` writes `rec.app`; `oldEcd` uses it to mark older results that would differ.
- Table changes: K2SO4 and NH4Cl ion columns, 1.900 in. tubing. These differ from the printed manual on purpose.
- Not checked by that reviewer: offline use, PDF layout, Excel, tables against the manual.
- Tests: new block after V2-4 in `run.js`; `g1` and `g2` in `review.js`.

## v0.22.1 Sixth independent review (Antigravity checked 0.22.0, 29 Dec 2026)

Result: 3 errors, 7 ideas. All checked in the code; the 3 errors were right. Nothing is open for Antigravity now.
- E1, graph `tctg`: uses `DF.tctOther`, so for KCl the warmer published value decides, as in the Brine tool. At the crystal point itself the box is red.
- E2, graph `actw`: the message follows the two numbers on the screen. A little above the shale is amber, more than 0.03 is red.
- E3 and I6: the crystal and activity curves are drawn through the rows of `DF.TABLES` (`tctRows`, `seq2pts`), not in steps, so the last row is never lost. The NaCl activity curve had the same fault.
- I1 to I5: text only. Saturated NaCl says use CaCl2; 1.3 and 1.295; orange (salmon pink); HTHP above 300 deg F; where the app tables end; "Pure" on the Brine card below 100 % purity.
- I7, not changed: (1) video `brines` says KCl and NaCl go to "about ten": correct as a round number, and the lesson page gives 9.7 and 10. (2) Lesson 12 and its video say calcium goes down with H2S: the slide of the user says "slight decrease". Changing the video needs a new voice.
- Own check after the review (the user asked for it before publishing). Every graph was swept over all settings and the messages compared with the numbers. Found and fixed: `conc` could show more than 100 % cuttings and was green below 50 % transport ratio; `mw` was green with the pumps on when the static weight was below the pore pressure, and with no margin; `hc` was green when the cuttings almost did not rise; `wps` was green, and its blue band too wide, outside the 25 to 30 % that it names; `tctg` spoke of salt crystals and of pressure on the ice side of the curve; `skn`, `ring`, `split`, `flow`, `nrt` compared unrounded numbers, so the message could differ from the number shown.
- Hole cleaning tool (`app7.js`): display only. At 100 % cuttings or more it says that the annulus fills up, and gives no ECD with cuttings. `core.js` is not changed.
- `core.js` checked with random inputs against separate mass and volume balances (weight-up, dilution, OWR, solids, brines, kill sheet, hole cleaning): no fault.
- For new graphs: compare the rounded numbers, and add the graph to `f1` in `tests/review.js`.
- Tests: `f1` (messages follow the numbers at every setting), `f2` (Hole cleaning), and `e1` in `tests/review.js` compares the graph with the Brine tool at every weight, and the activity message with its numbers at every setting.
- No calculation changed.

## v0.22.0 Videos of lessons 13, 14 and 20

- `videos/nonaq.mp4` (3 min 42 s), `nonaqtest.mp4` (4 min 22 s) and `brines.mp4` (3 min 46 s) with their pictures; entries in `videos` of the three lessons in `app17.js`; pictures added to `FILES` in `sw.js`. The user approved the videos. Sources: `source/video/nonaq/`, `nonaqtest/`, `brines/`.
- All 20 lessons have a video now. `tests/video.js` plays all 20 and checks length and size; it also takes one video away to check that the tab goes with it.
- No calculation changed.

## v0.21.0 Three new lessons

- `source/src/app17.js` (data and drawings only, built after `app14.js`): `nonaq` is put after `contam` as lesson 13, `nonaqtest` is 14, `complet` is the last one, 20. The old lessons 13 to 17 are 15 to 19. Progress is stored by lesson id, so nothing is lost.
- The files keep their names: `videos/lesson13` to `lesson17` belong to lessons 15 to 19 (lost circulation, corrosion, solids control, hole cleaning, formation damage).
- Video of lesson 12: "Lesson fifteen shows how" is cut from the voice and the picture, because the number changed. No new voice was bought.
- The user asked for more detail where the slides had only pictures: balance, viscometer, HTHP, retort, colours, ES meter, activity meter, cuttings, price, crystal charts, depth charts, surfactant, scraper and brush each have a page in our own drawings.
- Different from the slides on purpose: (1) 1,200 bbl of 11.4 ppg CaCl2: the slide multiplies the lb/bbl by 840 bbl of water; it must be 1,200 bbl of brine. The lesson uses the app table: about 279,000 lb of 77 % product, not 186,480 lb. (2) Adding brine lowers the oil/water ratio; the slide says it raises it. (3) Water activity of CaCl2: the lesson uses the app salt table (0.90 at 15 %, 0.85 at 19 %); the slide table shows less salt (10.4 and 14.8 %). (4) Spacer weight: the slide and its notes do not agree; the lesson says between the two muds. (5) ES numbers in the slides are not given as limits.
- `app15.js`, Learn why: emulsifier warnings open `nonaq`, crystallization warnings open `complet`.
- No calculation changed.

## v0.20.0 Videos of all 17 lessons

- `videos/lesson1.mp4` to `lesson17.mp4` (98 MB together) with their pictures; every lesson has its entry in `videos` (`app10.js` to `app14.js`); all pictures are in `FILES` in `sw.js`. Lessons 1 and 2 were replaced. The user watched and approved the videos.
- One voice for all lessons. It does not say the part numbers; the numbers stay on the picture. Sources: `source/video/lesson1/` to `lesson17/`.
- `tests/video.js` plays all 17 files and checks the length and size shown on the screen.
- No calculation changed.

## v0.19.0 Video of lesson 2

- `videos/lesson2.mp4` (7 MB, 3 min 52 s) and `videos/lesson2.jpg`; entry in `videos` of GEO in `app11.js`; picture added to `FILES` in `sw.js`. Source: `source/video/lesson2/`. The user approved the video before it went in.
- `tests/video.js` now goes through every lesson that has a video. For the next one, only change its list `WITH`.
- No calculation changed.

## Fifth review by Antigravity (0.16.0 to 0.18.0, 27 Dec 2026) and what 0.18.1 changed

One error and three ideas, all four accepted and fixed:
1. Mud Test, Graphs: `n in the pipe` was empty when only one of the 100 and 3 rpm readings was entered (also when 100 was not above 3). The pipe value now needs only 600 and 300 (`pl()` in `app15.js`).
2. Kill sheet: a typed pit gain in a deviated or off-bottom well now gives a note that it is not used.
3. Kill sheet: with FCP above ICP the line says "Pressure rise" with a positive number, and a note tells why. `drop100` in the record keeps its sign.
4. Round tanks: the level warning says "tank diameter" (lying) or "tank height" (standing).
Everything else in the check passed: three kill sheets by hand, duplex pump, round tanks, crystallization warning, old jobs, the video. The browser checks that could not be run on that PC (older jobs, no internet) are covered here by `upgrade.js` and `video.js`.

## v0.18.0 First lesson video

- `videos/lesson1.mp4` (12 MB) and `videos/lesson1.jpg`, beside `index.html`. In `app10.js` a lesson has `videos: [{ name, file, time, mb }]`; the Video tab shows only when there is one.
- `preload="none"`: nothing is loaded until the user presses play. `sw.js` leaves `.mp4` alone (streamed, not stored); only the picture is cached.
- If the file cannot be loaded, a warning shows and the lesson still works. Test: `tests/video.js`.

## v0.17.1 Crystallization point warning

- `TCT_OTHER`, `tctOther()` and `tctWarn()` in `core.js`: published values from the user's corrected workbook, used for a warning only. The result still shows the salt table value. Used in `brineSalt` and `weightUpSalt`; the salt table in Reference marks the rows with a star.
- Only KCl and NH4Cl: for NaCl and CaCl2 the table is within 2 deg F of the workbook or warmer on every row, so it is on the safe side.

## v0.17.0 Kill sheet, duplex pump, round tanks
- The user saw the inputs, formulas and a worked example and agreed (27 Dec 2026). Those numbers are the first check in `tests/kill.js`. Do not change the method without the user.
- `DF.killSheet` in core.js, screen `kill` in app16.js, data in `job.kill`. Wait and Weight. Kill mud weight rounded up to 0.1 ppg, no extra safety margin.
- The pressure table is shown only with the bit on bottom and TVD within 1 % of MD. Every other result still shows.
- Pit gain is optional. It gives only a rough kick height and gradient, never used in another number.
- `killSnapshot` keeps all numbers that went into the sheet, so any change on Well, Mud Test or Hydraulics and ECD makes the saved sheet STALE.
- Pump mode `duplex` (double acting, `pump.rod`): (2 x liner² - rod²) x stroke / 6176.5. Pits have an optional `shape` (`vert`, `horiz`) and `D`. A rectangular pit has no `shape`, as before.

## v0.16.0 Mud Test graphs, share, Learn why
- All in `source/src/app15.js`. It changes no job and no formula. `S.testView` and `S.curve` live only in memory.
- `A.shareText(kind, id)` makes the text. For a result that is not saved, `draft()` runs the save function of that screen on an empty list and puts everything back. A new screen with a Save button adds its save function to `A.savers` (see `A.saversOf4` and so on) and `A.shareBtn()` beside the button.
- A shared text always has every warning, before the inputs, and the safety line.
- `A.why(text)` goes in every warning box. `WHY` is the list of [words, lesson, words in the page title]; the first match is used. `tests/graphs.js` fails if a page title no longer exists.

## Fourth review by Antigravity (0.14.2, 27 Dec 2026) and what 0.15.0 changed
Every Phase 1 point was checked in the code. `tests/audit.js` repeats the screen points, the last block of `tests/run.js` the calculations.

Calculations (records keep their numbers; `oldEcd()` in app8 returns the reason why an old record is STALE):
- `wellVolumes` segments have `holeId` (gauge: bit, drawing) and `holeEff` (caliper, or gauge x sqrt(1 + washout/100)). Every annulus calculation uses `flowDia(s)`. Never use `holeId` for flow.
- `swabSurge`: the minimum trip time also respects the shoe fracture gradient; `minSafeLimit` is `shoe`, `pp` or `fg`.
- `HYDRATED` salts (CaCl2, MgCl2, CaBr2): the impure part is water. `totalWater_bbl` is the water to add, `saltWater_bbl` the water in the salt. For the other salts the rest counts as inert, and a note says so.
- Versions of the formulas: ECD and swab 1.2, hole cleaning 1.3, salt calculations 1.1.

Screens: `[data-tab]` on a `nav` button opens that tab; `render()` starts another screen at its top; `#fillNotes`, `hydMwBox`, `hydQBox` and `redraw()` (app10) change one part of the page so that the focus stays. The practice screens and the language buttons are gone; the `practice` store and the import guard stay, so no stored job is lost.
Tests: `helper.js` has the shared contrast check, `tallLetters` (letters as high as on Windows) and `stored`. `node learn.js tall` is the lesson test with those letters.

Not changed, with the reason:
- `kPa/m` in the unit converter is a pure conversion of psi/ft and goes through the same 0.052, so it was not wrong. Its label now says 0.052.
- NaBr is not treated as a hydrated salt: the product sold for brines is nearly dry.
- `Oilfield_Brine_Tables_with_TCT.xlsx` stays out of GitHub (supplier names). The user uploaded it on 27 Dec 2026 and got a corrected copy; section 5 of its Check Report lists every change. The app tables never had these errors. Review point B26 ("What forms first") was not right: the formula takes the upper row of the step on purpose, and the proposed -1 gives Ice on the salt side just above the lowest TCT. Not changed.
- 0.14.2 was already published when the review was written.

## Third review by Antigravity (0.14.1, 26 Dec 2026) and what 0.14.2 changed
The review ran the app in Chrome and read the Node wrappers. The 17 older points are still fixed. Four new points, all confirmed and fixed; text only, no formula or constant changed. `tests/review.js` repeats them (d1 to d4).
- d1: lesson 13 uses field limits (25/100 and 10/30 bbl/hr), the Lost circulation tool 10 and 500 bbl/hr for both muds. Both are kept on purpose and both now say so. The LCM pill warning above 30 lb/bbl means ordinary LCM and names special mixed pills of 50 to 100 lb/bbl (text in `lcmPill`, core.js).
- d2: overbalance x area is the force to the wall; times friction it is the pull. Lesson 11 now asks for the pull.
- d3: lessons 7, 8 and 13 use the rig values 8.33 and 35 ppg; the tools use 8.345. The cards say so.
- d4: HOSTING.md no longer waits for "Offline ready" and does not name the manual.

## v0.14.1 Small corrections in lessons 12 to 17
- Graph and calculation of a lesson use the same constants: corrosion 534, production 7 / (7 + skin), annular velocity 24.48. `tests/learn.js` compares them.
- Settling time for 1 m in water worked out again with Stokes: 0.01 mm about 3 hours, 0.001 mm about 13 days (slide: 108 minutes and 180 hours, which does not follow the square of the size).
- Cement: do not use soda ash (same as the Contamination tool).

## v0.14.0 Learning, lessons 12 to 17
- `source/src/app13.js`: 12 contamination, 13 lost circulation, 14 corrosion. `source/src/app14.js`: 15 solids control, 16 hole cleaning, 17 formation damage and drill-in fluids. All 17 lessons of the owner are in. The calculations in the solids control lesson are exercises only; the owner cancelled a solids control or dilution tool.
- Different from the slides on purpose: corrosion rate is 534 x mg / (g/cm3 x in2 x h), not 543 with square metres; partial losses start at 25 bbl/hr (one slide says 30); the seepage pill has calcium carbonate in lb/bbl, not bbl; asbestos LCM and trichloroethane cleaning are left out (health); hole angle ranges are 0-30, 30-60, 60-90; the square root of the permeability is used as the size of the opening, with bridging solids from one third of it upwards; new screens are compared by API number.
- Treatment factors agree with the Contamination tool (excess lime 0.26, zinc oxide 0.00091, pH limits 10.3 and 11.3).

## v0.13.0 Learning, lessons 7 to 11
- Lessons 7 to 11 are in `source/src/app12.js` (testing, composition, systems, inhibition, filtration), same format as `app11.js`.
- Different from the slides on purpose: a retort reads oil and water, solids are calculated; API filter area is about 7.1 in2 (slide 7.5); seawater magnesium about 1,300 mg/l; potassium stops swelling because it fits between the clay layers and holds little water, not because the ion is much smaller; high salt fluid systems and supplier products use general names; the fluid loss guide had the 3,000 to 7,000 ft line twice (the 'below 6 mL' line was put after 12,000 ft).
- `source/tests/learn.js` works out every lesson calculation a second time with its own formulas.

## v0.12.0 Learning, lessons 2 to 6
- The owner sent slides for lessons 2 to 17. Lessons 2 to 6 are in `source/src/app11.js` (data and drawings only). Still to make, in this order: 7 water-based mud testing, 8 composition, 9 water-based systems, 10 inhibition, 11 filtration, 12 contamination, 13 lost circulation, 14 corrosion, 15 solids control, 16 hole cleaning, 17 formation damage and drill-in fluids.
- A lesson is `{ id, name, about, pages, graphs, calcs, quiz, videos }`. A page may have `pic` (a function or a name in `PICS`), `tbl` (first row is the heading) or both. A graph is `{ id, t, note, ctl, st, out(state), end }`; ids of graphs and calculations must be unique over all lessons. Helpers come from `A.learnKit`.
- Later slides have product names of suppliers. Do not use them: write the generic name.
- Slides corrected: dolomite reaction needs one Mg2+ (slide shows two); salt flocculation raises the fluid loss (one slide says it lowers it); attapulgite keeps its viscosity in salt water (the table says it flocculates); carbonic acid is H2CO3 (typing error); Reynolds number depends on hole size, not on hole stability; xanthan is not placed above CMC and PAC for temperature, because the usual limits do not show that.
- `tests/learn.js` walks through every page, choice and slider end of every lesson and works out every calculation again. A new calculation needs its own formula there (`F`).

## v0.11.0 Learning (first lesson)
- `source/src/app10.js`, screen key `learn`, tile under Other tools. `LESSONS` is plain data: pages (`t` title, `pic` drawing, `b` points, `x` warning, `go` link to a screen), `quiz`, `videos`. `CALCS` holds the calculations. Add a lesson by adding data.
- The text follows the owner's own slides, reworded. The drawings are made in code: do not copy pictures from the slides (their source is unknown and the repository is public).
- Two slides were corrected: slip velocity = annular velocity minus cutting velocity; the pressure pushes fluid into the formation, not the wellbore.
- `videos`: since 0.18.0 a file in the app folder, see that section.
- It must never read or change a job. Progress is in `S.prefs.learn`. It uses the engine's 0.052 and 24.48. Units are oilfield units only.
- Inputs use `data-lrn`, `data-la`, `data-g` and `data-rng`. Chart colours are `--c1` to `--c3` (checked for colour blindness).

## Second review by Antigravity (0.10.1, 26 Dec 2026) and what 0.10.2 changed
All 6 points were confirmed in the code and fixed, then the same kinds of fault were searched for everywhere. `tests/review.js` repeats the points (b1 to b6) and the extra ones (c1 to c3).
- `saveSample()` empties the form after a new test as well as after an update.
- `fromTest()` (app5): a 10 s gel used as R3, or an estimated R100, that crosses the other reading is dropped with it (`cross`). A measured R3 at or above a measured R100 stays an error.
- `A.fillFrom(s, map)` (app2) is the only way to fill boxes from a Mud Test (OWR, Contamination, Solids). It clears what the test did not measure and writes `job.fill[box] = { id, k, v, top, basis }`. `A.fillInfo(tab)` gives the text and warnings above the boxes.
- `movedOn(f)` decides STALE for a filled value: the test was edited, or a newer test that measured the same field has another value. `top` is the newest test when the box was filled, so an older test chosen on purpose is not STALE at once. Records without `fromTest` use the older rules.
- `A.stuckStale` and `A.lossStale` compare only what the card uses (`USES`, `ALSO`). If a card starts to read another value, add it there: test c3 changes every value and fails if one is missed.
- `job.form = { edit, time, basis }` lets a half typed or half edited Mud Test go on after a reload. `job.solSample` remembers the test chosen on Solids. Both are optional.
- `store.setAll()` writes job, list and settings in one transaction. `persistSoon()` writes at once and then at most every 250 ms.
- In `core.js` only two messages were added to `swabSurge` (shoe check skipped). No formula or constant changed.

## Review of 0.10.0 by Antigravity (26 Dec 2026) and what 0.10.1 changed
All 11 points were confirmed in the code and fixed. `tests/review.js` repeats the reviewer's steps and numbers.
- `A.latestTest()` (app2) picks the newest Mud Test by test time. Use it everywhere, never the last item of `job.samples`.
- `A.toolMw()` and `A.mwSource()` (app5): Stuck pipe and Lost circulation use the latest Mud Test, not a weight typed on the ECD screen. Any card that uses a mud weight must show it.
- `linked` holds only what a result uses (`toolMw` for the tools). `isStale` reads the wider `linked` of 0.9.0 to 0.10.0 records by type.
- `job.fill` remembers which Mud Test filled a Contamination or OWR box; records carry `fromTest`.
- `job.well.flowTyped` keeps a typed flow rate; strokes follow it. Typing strokes removes it.
- `job.hyd.shoeTyped` means the shoe depths are typed on the ECD screen.
- In `core.js` only one warning was added (shoe TVD deeper than TVD at TD). No formula or constant changed.

## v0.6.0 unit layer (built by Claude, 22 Dec 2026): read before editing any screen
- `source/src/units.js` (built between app1 and app2) is the only place that decides display units. `S.prefs.units = { sys: 'us'|'hybrid', h: { quantity: unit } }`, stored per device, never in the job file.
- Stored values stay canonical (bbl, ft, in., ppg, psi, gpm, lb/bbl, deg F). Never store a display value.
- Output: `U('pressure', psi, dp)` gives number and unit; `N(...)` number only; `uL('pressure')` label only; `mass(MT, lb)`. In a range such as "0 to 10,786 ft" the first number needs `N`, otherwise it stays in feet.
- Input on the Well and Hydraulics screens: `inp(path, v, 'Label, ' + uL('length'), { q: 'length' })` or `hydInp(...)`. `show`/`store` convert on display and typing.
- Engine messages: `UF('density', v, dp)` in `core.js`, never a hard-coded unit.
- New quantities go in `UNITS` in `core.js` and, if the user may choose them, in `QS` in `units.js`.
- `setValue(id, number, unit)`: `unit` is the unit of the number passed in, not the unit to show.
- Tests, all must pass before a push: `tests/run.js`, `tests/ui.js`, `tests/units.js`, `tests/findings.js`, `tests/design.js`, `tests/review.js`, `tests/learn.js` (also `learn.js tall`), `tests/audit.js`, `tests/graphs.js`, `tests/kill.js`, `tests/upgrade.js` (0 failed). `upgrade.js` saves a job in every older release found in the git history, opens it in the current build and checks that nothing is lost or changed.

## v0.6.1 bromide and formate brines (built by Claude, 22 Dec 2026)
- Data: `source/src/brines.js` (generated from `docs/brine_tables_v06.json`, do not edit by hand). It adds rows and `meta` entries with `supplement: true` to `SALT_TABLES`, so `brineSalt` and `weightUpSalt` use them unchanged. Column 9 = 1 means the crystallization point is an upper limit.
- Always use `DF.saltSource(key)` or `DF.saltRef(key)` for the source text. Never label these tables as M-I.
- v0.6.2: `DF.makePdf({ blocks, footer, watermark })` in `core.js` writes the PDF; `exportPdf()` in `app3.js` builds the blocks. Never call `window.print()`: it crashed the Android print service. Superscripts are raised digits because some viewers lack those characters.
- v0.6.3: `DF.contamination()`, `CONTAM` and `REAGENTS` in `core.js`; tab `contam` in `app2.js` and `app3.js`; state `S.conType`, `S.conReagent`. Never type a factor from the manual's Tables 2 or 3: they are calculated from molar masses. Zinc oxide keeps the manual's 0.00091 because it is the safer side.
- v0.6.4: `DF.holeCleaning()` and `DF.slipVelocity()` in `core.js` (M-I Ch. 20B, vertical wells); UI in `app7.js`, drawn inside the Hydraulics screen. Data is in `job.hc`, separate from `job.hyd`, so saved ECD results do not turn STALE. Saved records carry `hcSnapshot`. v0.6.5: rating good/fair/poor (`r.rating`, `segments[].rating`); inclined intervals use `DF.larsenCritical()` (Larsen, Pilehvari and Azar 1997, checked against three published copies; one copy misprints 3.28 as 3.26 and 0.0333 as 0.333). Never rate an inclined interval with the vertical method alone.
- **Order chosen by the user (22 Dec): 1. hole cleaning (done), 2. stuck pipe (done), 3. lost circulation (done), 4. solids control and dilution: CANCELLED by the user (22 Dec), do not build. The list is complete. Cement and spacer: REMOVED, do not build. Wait for the user before starting anything new.**
- v0.7.0 ECD (user decision): `annFriction()` uses max(turbulent, 24/Re) in turbulent annular flow. `ECD_ppg` is the safer value; `ECD_printed_ppg` and `dPprinted_psi` keep the manual's value, and the manual's worked examples are tested against those. Pipe losses still follow the manual. `A.oldEcd(rec)` marks older turbulent records STALE.
- v0.7.0 stuck pipe: `stuckMechanism`, `freePoint`, `stickingForce`, `contactWidth`, `soakPill` in `core.js`; UI in `app8.js` (screen key `hole`, tab name "Stuck pipe" chosen by the user), data in `job.stuck`, records carry `stuckSnapshot`. Do not switch the main free point to nominal weight.
- v0.8.0 lost circulation: `lossSeverity`, `zoneSupport`, `lcmPill`, `gunkPlug`, `squeezeLimit`, `capacityAt`, `holeVol` in `core.js`; UI in `app9.js` (screen `loss`), data in `job.loss`, records carry `lossSnapshot`. `wellVolumes` now also returns `holes` with capacities. Well segments have `from` and `to`, not `len`: always test new tools with a real `wellVolumes` result.
- v0.8.2 fixes from the Antigravity review. Every screen needs its own `data-` tag on inputs, because all screens listen on `document` (`reg`, `stime` app3; `w` app4; `h` app5; `hc` app7; `st` app8; `ls` app9). `tests/ui.js` checks this. TVD belongs to the bottom of the hole: use the bit depth when the bit is off bottom.
- **v0.9.0 (26 Dec 2026), user's test findings.** User rules for the screens: no mention of the M-I manual in any visible text, message or export (code comments and `tableVersions` in records keep the source); no C badge; no status chips row (only "Not saved" when saving fails); "Mud Test", never "Mud sample"; bottom tabs are Job, Mud Test, Well, ECD, Solids, Results, Other tools (`TOOLS` in `app3.js`).
- v0.9.0 values typed once: `A.hydIn()` in `app5.js` gives the mud weight, Fann readings and casing shoe to use. A typed value in `job.hyd` wins; otherwise the latest Mud Test and Well are used. Rheology is taken as one group. Always read these through `A.hydIn()`, never from `job.hyd`, and never write the automatic values into `job.hyd`. New records carry `linked` (values used), which `isStale` compares; older records have none and behave as before. `job.well.shoeTVD` is optional and stored only when typed; never estimate it in a deviated well.
- v0.9.0 Learning: the switch and practice screens have no entry point. The code, the `practice` stores and the import guard stay so that no stored job is lost. The user wants a new Learning section (short videos, notes, lectures, maths, graphs): agree the content first. After that, the design change comes last.
- v0.9.1 (user request): `fillPV()` in `app3.js` writes PV and YP from the 600 and 300 readings while they are typed, and only fills empty boxes when a form is opened. The flow rate box on Well (`data-wflow`) is only another way to type `well.spm`; the flow rate itself is never stored. ECD shows the Well flow rate unless `job.hyd.q` is typed.
- **v0.10.0 design (approved by the user from pictures).** All colours are variables at the top of `style.css` (light and dark); never write a colour in a rule. `A.hero()` in `app2.js` draws the amber result card; its values come from the same rows as the list below. On a phone `.body>.col` uses `display:contents` so the card can come first. `ICONS` and `icon()` are in `app3.js`. `tests/design.js` checks the numbers, contrast (at least 4.5) and fit on every screen. `style.base.css` is not used by the build.
- All 20 lessons are in and all have a video (0.22.0). Sources: `source/video/`.
- Daily mud report: CANCELLED by the user (22 Dec). Inventory and cost: on hold. The app is for calculations and engineering problem solving. The user chose 1.498 for SAPP on cement, with the manual's 1.150 shown beside it.
Local workspace: `C:\Users\DELL\.gemini\antigravity\scratch\Fluids-app\DrillingFluidsApp`
Companion doc: `docs/V3_TEST_CASES.md` (verbatim V3-1 to V3-5 test cases & M-I Ch. 5 formulas).

---

## 0. Architecture, build & tests

Single-file offline PWA for drilling fluids calculations. Vanilla JS, no framework, no server, no accounts, no external network calls. Job data stays strictly on the device (IndexedDB, `localStorage` fallback). Exchange is manual file only: `.dfjob.json`, Excel (`.xlsx`) and PDF made in the app.

```text
DrillingFluidsApp/
  index.html              # built single-file app
  sw.js                   # cache name: dfapp-v0.23.0 (stale-while-revalidate; bump every release)
  manifest.webmanifest
  icon-192.png, icon-512.png
  videos/                 # lesson videos and their pictures
  _headers, .nojekyll
  HOSTING.md, README.txt
  docs/
    HANDOFF.md
    V3_TEST_CASES.md
    V6_PLAN_REVIEW.md
    brine_tables_v06.json, three M-I table workbooks
  source/
    build.py              # relative paths (Windows/macOS/Linux safe) -> outputs ../index.html
    src/
      style.css, index.template.html
      tables.js           # M-I salt tables (Tables 10, 11, 13, 15, 16)
      brines.js           # bromide and formate tables (generated, supplementary)
      units.js            # display units (US and Hybrid)
      pipes.js            # M-I Tables 2–6 + appended common [API] sizes & bhaOds
      core.js             # pure calculation engine (window.DF), SHA-256 + RFC 8785 JCS, XLSX writer
      app1.js             # APP_VERSION='0.23.0', storage, state S, multi-job lists, expanded API 13B + slug/owr/pilot FIELDS
      app2.js             # V1+V5 mud math (weight-up, dump, dilution, mix, brine, slug, OWR, pilot) & solids tabs, STALE, recompute diff
      app3.js             # shell, nav (12 screens), Dark/Light/Auto theme, Multi-Job manager, Mud Test, exports, init
      app4.js             # V2 Well and volumes screen (+ Table 7a check, inline SVG wellbore schematic)
      app5.js             # V3–V5 Hydraulics, ECD, Nozzle Optimizer, Swab/Surge, Casing Shoe TVD & SVG MW Window chart
      app7.js             # V6.4 Hole cleaning card and results (job.hc)
      app8.js             # V7.0 Stuck pipe screen (job.stuck)
      app9.js             # V8.0 Lost circulation screen (job.loss)
      app10.js            # Learning screen and lesson 1; app11 lessons 2-6, app12 7-11, app13 12-14, app14 15-17
      app15.js            # Mud Test graphs, share a summary, Learn why
      app16.js            # Kill sheet
      app17.js            # Lessons 13, 14 and 20: non-aqueous fluids, testing them, brines and completion fluids
      app6.js             # V4.1 Quick Reference (M-I + [API] pipe/salt tables) & Oilfield Unit Converter screen
    tests/
      run.js              # engine tests (V1 + V2 + V3 + Table 7a + API + BHA; cross-platform os.tmpdir())
      ui.js               # Playwright browser tests (V1 + V2 + V3 + Table 7a + BHA + API; cross-platform URL/tmpdir)
      units.js            # US against metric, every number on every screen
      findings.js, review.js, audit.js, graphs.js, kill.js, video.js   # the points of the user and of the reviews
      design.js, learn.js  # contrast, layout; every lesson page, graph and calculation
      upgrade.js          # saves a job in every older release and opens it in this one
      helper.js           # shared by the browser tests
    video/                # how the lesson videos are made (README.md)
```

Build command on Windows:
```powershell
py source\build.py
```
Node.js is not installed on the local Windows PC, so run them in a Node/Playwright environment.

CSP: `connect-src 'self'`. Phones pick up a new `sw.js` cache on next online load (may require two opens because of stale-while-revalidate; saved jobs remain untouched).

---

## 1. Confirmed hard rules & UX decisions

### Privacy & scope
- No operator or company documents, well names, field names, rig names, or identifying labels anywhere in the app or data.
- Data never leaves the device. No server, analytics, telemetry, fonts, CDN, or accounts.
- Neutral report layout (no company branding).
- Safety label on calculations/exports: `"Engineering calculation for review, not an approved procedure."` (Hydrostatics, ECD, displacement, cementing, completion are safety-critical.)

### UX & data model
- **Workspaces:** only Field is used. The old practice screens were removed in 0.15.0; the `jobs:practice` store is still read and kept, and practice files are refused on import.
- **Value badges:** `F` (field), `L` (lab), `STANDARD`, `TYPICAL`, `TARGET`, `USER`.
- **Per-field unit switching** on V1 register; all screens follow the unit layer (section v0.6.0 above).
- **Languages:** English only. The `FR` and `ES` buttons were removed in 0.15.0. Arabic was removed. Stored keys stay English.
- **Sample age limits:** editable settings, default **12 hr warn / 24 hr strong warn**.
- **Job file:** `.dfjob.json`, schema `dfjob/1`, full value history, English keys, SHA-256 over RFC 8785 canonical JSON (`canonicalize` in `core.js`) with Web Crypto + pure-JS fallback (`sha256Js`).
- **Exports:** PDF made in the app (`DF.makePdf`), Excel (values only, no formulas), `.dfjob.json`.
- **Backup:** `"Backup due"` chip, `navigator.storage.persist()` requested on startup.

---

## 2. Exact constants & implemented formulas

### Core constants
- `PPG_PER_SG = 8.345` lb/gal per kg/l (conversion factor, not 60 °F water density)
- `GAL_PER_BBL = 42`, `KG_PER_LB = 0.45359237`, `M3_PER_BBL = 0.158987294928`
- Capacity divisor: **`1029.4`** (bbl/ft, ID in inches; manual prints 1,029)
- Triplex pump divisor: **`4117.66`** (`liner² × stroke × eff / 4117.66`; manual prints 4,116). Default efficiency **`96.5%`**, reference output **`0.1194 bbl/stk`**. Triplex only.
- Pit volume: `L × W × (level in. / 12) / 5.6146` ft³/bbl.
- Pack sizes (editable on Job setup): barite 1.5 MT, hematite 1.5 MT, calcium carbonate 1 MT, sack 25 kg, drum 55 gal, salt bag 1 MT; *Other solid* bag size is user-entered only.
- Weighting agent SG defaults: barite `4.2`, hematite `5.0`, CaCO₃ `2.8`, other user-entered. Oil density default `7.0 ppg` (`USER`). LGS density `21.7 ppg` (SG 2.6, `TYPICAL`).

### Version 1 (done — v0.1.x)
- Mud math: weight-up (4 dry agents + 5 soluble salts from tables, no extrapolation), dump and weight (dry agents only), dilution, mix two muds (final weight or volume needed), brine tables.
- Water-based solids (M-I Ch. 9, NaCl curve, filtrate Cl⁻ 0–190,000 mg/l): HGS, LGS, salt correction, retort sum tolerance **2%** (retort solids shown for comparison only), bentonite/drill solids (`Vb = bent / (ρ_LGS × 0.42)`, full guards for `F >= 1`, `CEC_bent = 0`, negative/zero bentonite).
- Oil-based / synthetic solids (M-I Ch. 11, single-salt **CaCl₂**, whole-mud Cl⁻): stops if CaCl₂ ≥ 40 wt% or retort water = 0; warns if retort sum off > 2% or OWR < 50%. Marked as M-I method (not yet API RP 13B-1/13B-2).

### Version 2 (done — v0.2.0, expanded in v0.3.2)
- Screen: **Well and volumes** (`app4.js`).
- Hole intervals (casing, liner, open hole) in **MD**; optional **TVD at TD** (`well.tvd`) for Version 3 (validated: `TVD > MD` warns/blocks hydraulics).
- Open hole: gauge default (flagged estimate), washout as **% excess of volume** (`gauge × (1 + x/100)`), or caliper diameter.
- Drill string components: `dp` (drill pipe), `hwdp`, `dc` (drill collar), `tubing`, plus **v0.3.2 BHA tools**: `mwd` (**MWD / LWD tool**), `motor` (**Mud motor / RSS**), `bha` (**Stabilizer / Jar / Sub**) with OD presets, editable vendor ID, optional tool label, and vendor ΔP warning.
- Optional tool-joint correction (`tjOn`, **OFF by default**, applies to drill pipe only, deducts from annulus so cross-check closes to 0.0 bbl; HWDP uses printed displacement including tool joints).
- Trip/run operations (dry/wet pull, open/closed run — never assumes open vs. closed), pill spotting (excess % of volume, strokes rounded up).
- Circulation strokes round to nearest; operation strokes (displacement, spotting) round **up** and are labelled.
- Verified against M-I Problem 1 (V2-1 to V2-5).

### Version 3 (done — v0.3.0 / v0.3.1, fixed UX in v0.3.2)
- Screen: **Hydraulics and ECD** (`app5.js`; mobile tab **`ECD`**).
- Aligned exactly to `docs/V3_TEST_CASES.md` (M-I Mud Manual Ch. 5 / API RP 13D 3rd Ed., **Power Law ONLY — no Bingham**):
  - Hydrostatic: `0.052 × MW × TVD` (blocks `TVD > MD`).
  - Rheology: `Θ300 = PV+YP`, `Θ600 = Θ300+PV`, `Θ100 = Θ300 − (2/3)·PV` (estimated when not measured), `Θ3` = measured 3 rpm or initial gel.
  - Pipe: `np = 3.32·log10(Θ600/Θ300)`, `Kp = 5.11·Θ600 / 1022^np` (poise).
  - Annulus: `na = 0.657·log10(Θ100/Θ3)`, `Ka = 5.11·Θ3 / 5.11^na` (poise); falls back to `R600/R300` with warning if `R100/R3` omitted.
  - Velocity `24.48·Q/D²` (ft/min), `Re = 15.467·V·D·MW/μe`, **cutoff `Re ≤ 2,100` laminar / `> 2,100` turbulent** (warns within ±10%, `1,890–2,310`).
  - Loss `f·V²·MW·L / (92,916·D)` (`16/Re` pipe laminar, `24/Re` annulus laminar, Dodge–Metzner turbulent `((log10 n + 3.93)/50) / Re^((1.75 − log10 n)/7)`).
  - Surface equipment cases 1–4: `2,600 / 946 / 610 / 424 ft` eq. of `3.826 in.` ID pipe (**verified against M-I manual p. 5.24 / PDF p. 190**; top drives have no standard case per p. 5.24).
  - Critical velocity & flow rate (`vc_fpm`, `qc_gpm`): exact closed-form inversion of $N_{Re} = 2,100$ (`8,485.8` pipe / `5,657.2` annulus for $K$ in poise) displayed per annular and drill-string interval. *(Note: M-I manual p. 5.22 misplaced the two critical-velocity blocks from p. 5.23–5.24 and printed legacy `lb_f·s^n/100 ft²` / $Re=2,000$ constants `38,727` and `25,818`, which yield $Re = 9,584$ if used with poise $K$.)*
  - Bit hydraulics: `TFA`, `Pbit = MW·Q² / (12,031·Cd²·TFA²)` (`Cd = 0.95` default, editable), `Vj = 0.3208·Q/TFA`, `hp = Q·P / 1,714.3` (same for bit & system), `HSI = 1.273·hp / Dbit²`, `Fj = MW·Q·Vj / 1,930.4` (`1.273·Fj/Dbit²` psi), `%` at bit, `TFAreq`.
  - Advisories: `HSI > 5.0 hp/in²`, bit pressure `< 65%`, turbulent annular interval, MWD/LWD/motor vendor ΔP excluded, `QUICK ESTIMATE`.
  - **v0.3.2 fixes:** specific missing-field errors + `"Go to Well and volumes"` button (replaced generic annular segments error); Flow rate override (gpm) runs even if Well pump liner/stroke is blank.
  - **v0.3.3 fixes:** `"Measured depth (from Well screen)"` shows MD immediately even when Well pump is blank (`getWellGeom`) and live-refreshes along with Flow rate override, bit diameter, and `Cd` badges/placeholders during typing.

### Version 4.0 (done — v0.4.0)
- **Bit Nozzle Optimizer** (`DF.optimizeNozzles` in `core.js`, UI in `app5.js`, M-I Ch. 5 pp. 5.27–5.29):
  - 2–8 jets, 4 goals (`Target ΔP bit`, `65% of SPP (Max HHP)`, `50% of SPP (Max Impact)`, `Available = SPP − parasitic losses`).
  - Top 5 closest 1/32-in. nozzle combinations (field spread ≤ 2 thirty-seconds) with TFA, ΔP, %SPP, jet velocity, HSI, and one-tap **Use** button.
  - Advisories: jet velocity outside `250–450 ft/s` (p. 5.27) and nozzle `< 10/32 in.` LCM plugging caution (pp. 5.28–5.29).
- **Swab and Surge** (`DF.swabSurge` in `core.js`, UI in `app5.js`, M-I Ch. 5 pp. 5.30–5.31):
  - Peak pipe speed `Vmax = 1.5 × (stand_ft / sec) × 60` (ft/min); annular trip velocity `Va = Vmax × disp / annCap` per interval (uses V2 segment `disp`/`cap`/`annCap`).
  - Explicit **open-end vs. closed-end** selector (never assumed). Works even when mud pumps are off (`Q` blank).
  - Power Law annular losses per interval -> `±ΔP`, `±ΔEMW`, Swab EMW/BHP (POOH), Surge EMW/BHP (RIH), optional pore pressure & fracture gradient margin checks, binary-searched **minimum safe trip time (sec/stand)**, and independent Save to results (`hydraulics.swabSurge`) with `hydSnapshot` STALE tracking.
  - Method note: follows M-I pp. 5.30–5.31 (excludes pipe-wall clinging factor and gel-breaking inertia).

### Version 4.1 (done — v0.4.1)
- **Multi-Job Local Manager** (`app1.js`, `app3.js`): create, clone, switch, and delete multiple local jobs per workspace (`jobs:field`, `jobs:practice`) with backwards-compatible migration from `job:field`/`job:practice`.
- **Dark / Night-Tour Mode** (`style.css`, `app3.js`): `Light` / `Dark` / `Auto` toggle in top bar persisted in `prefs.theme`.
- **Reference & Units Screen** (`app6.js`): Oilfield Unit Converter (8 categories incl. `psi/ft` gradient and `g/350 mL` pilot), searchable M-I + `[API]` Pipe/Casing/Collar/Hole tables, and browsable M-I Salt/Brine tables.
- **Tier-0 Code-Audit Fixes:** `saveSwab()` uses dedicated `swabSnapshot` (ignores circulating `q`/nozzles for STALE), `DF.dilution` receives active `oilBased` mud-type flag, `DF.unweightedLGS` exposed as "Unweighted freshwater mud check" card on Solids screen, stale draft copy and `HOSTING.md` cleaned up.

### Version 5.0 (done — v0.5.0)
- **Everyday Mud Math Additions** (`core.js`, `app2.js`, `app3.js`):
  - **Pipe Slugging** (`DF.pipeSlug`): forward (volume from dry pipe) & reverse (dry pipe from volume), U-tube gain, total surface gain, barite build mass/bags, one-tap pull of top drill pipe ID from Well screen.
  - **OBM/SBM OWR & WPS Adjustment** (`DF.adjustOWR`): base oil to raise OWR or fresh water / CaCl₂ brine (M-I Ch. 11 polynomial) to lower OWR, final retort breakdown, estimated final MW, one-tap fill from latest sample.
  - **Pilot Test Converter** (`DF.pilotTest`): 350 mL API lab barrel (editable) for dry (`g` → `lb/bbl`, `kg/m³`, total sacks) and liquid (`mL` → `% v/v`, `gal/bbl`, `L/m³`, total drums).
- **Expanded Mud Samples & Lab Timers** (`app1.js`, `app3.js`, `app5.js`):
  - 6-speed Fann (`600/300/200/100/6/3`) with live derived `PV`, `YP`, `AV`, `LSYP` and direct exact dial import into Hydraulics (`fillFromSample`).
  - API RP 13B lab fields: funnel viscosity, 30-min gel, API/HTHP fluid loss, filter cake, pH, `Pf/Mf/Pm(Pom)` with live Excess Lime (WBM `0.26×(Pm−Fw·Pf)`, OBM `1.295×Pom`), `Ca²⁺`, sand content, depth MD, plus countdown timers (`10 s Gel`, `10 min Gel`, `30 min API FL`).
- **Casing Shoe TVD Check & Inline SVG Visuals** (`core.js`, `app4.js`, `app5.js`):
  - Optional Shoe MD / Shoe TVD / Shoe FG on Hydraulics & Swab/Surge (`annLossToDepth` computes exact annular loss to shoe, Shoe ECD, Shoe Swab/Surge EMW, and fracture margin alert).
  - Pure inline SVG **Wellbore & String Schematic** (`app4.js`) and **Mud Weight Window chart** (`app5.js`) — zero external libraries, Dark Mode + print safe.
  - Save to results uses `hydSnapshot` for STALE tracking (re-save to update).

---

## 3. Extracted tables, `[API]` additions & flagged items

### Salt tables (`SALT_TABLES`, 20 °C, 100% purity)
- Offered: `NaCl` (T10, 26 rows), `CaCl2` (T11, 30 rows), `KCl` (T13, 22 rows), `NH4Cl` (T15, 22 rows), `K2SO4` (T16, 20 rows).
- Excluded (printed source errors): `MgCl2` (T14), `K-52E` potassium acetate (T17).
- Table 12 (NaCl–CaCl₂ blends): in workbook only, not in app. **Flagged row: `10.1 lb/gal`** (printed water `0.887 bbl` implies `10.17 lb/gal`; `0.877` would close mass balance).

### Pipe, casing & hole tables (`PIPE_TABLES`)
Original **M-I Mud Manual (Rev. A-0, 1998) Tables 2–6** rows stay first in exact order (`miCounts`):
- `casing`: **29 M-I** + **27 [API]** = **56 total** (includes `7 in. 29 lb/ft ID 6.184`, `7 in. 20 lb/ft ID 6.456`, `9 5/8 in. 32.3 lb/ft ID 9.001`, etc.).
- `drillPipe`: **16 M-I** + **9 [API]** = **25 total**.
- `hwdp`: **7 M-I** (printed displacement includes tool joints). **3 flagged capacities**: `3.5 in. 25.3 lb/ft (ID 2.063)`, `3.5 in. 23.2 lb/ft (ID 2.25)`, `5.5 in. 57 lb/ft (ID 3.375)`.
- `collar`: **12 M-I** + **7 [API]** = **19 total**.
- `tubing`: **6 M-I**.
- `openHole`: **35 M-I** + **8 [API]** = **43 total** (includes `26, 28, 36 in.`).
- `bhaOds`: 13 preset ODs (`3.125` to `9.5 in.`) for MWD/LWD, mud motor/RSS, stabilizer/jar/sub.
- **Note on `[API]` rows:** passed steel plain-end weight checks (`10.68·(OD−t)·t`) and spot-checks (`7 in. 29 lb/ft = 6.184`, `13 3/8 in. 72 lb/ft = 12.347`), labelled typical values in README until checked line-by-line against API Spec 5CT/5DP or vendor sheets.

### Table 7a (triplex pump output at 100%, manual p. 9.13 / PDF p. 280)
- **Finding:** 14 of 17 rows in the **`9.5 in.` stroke column** fail the `4117.66` formula (~2.6% low) and all 17 match **`9.25 in.` stroke** (likely manual misprint). The other 153 values agree within `0.0006 bbl/stk`.
- **Wired in v0.3.3:** `DF.pumpTable7aCheck` in `core.js` + live `#pumpCheck` panel in `app4.js` Pump card (shows 100% and efficiency-adjusted output, and warns in both `#pumpCheck` and `wellVolumes` when `stroke = 9.5 in.`).

---

## 4. Known limits & next steps

1. The user tests on real jobs and sends a list. Do not start new calculations without the user's decision.
2. Waiting for source documents: API RP 13B-1/13B-2 solids methods, two-salt oil mud method, cesium formate and zinc bromide tables.
3. FR and ES are placeholders. `[API]` pipe rows are TYPICAL. The nozzle spread limit is an app choice.
4. Only one of Claude or Antigravity edits the code at a time.
