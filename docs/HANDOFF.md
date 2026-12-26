# Drilling Fluids App — Handoff (v0.10.1)

Owner: Mohamed Almustafa Alsheikh Khojali, Drilling Fluids Engineer.
Current version: **0.10.1** (published 26 Dec 2026). The dated list below is the current state; section 2 is the history by version.
GitHub repo: `MohAlmustafa/Fluids-app` (public, GitHub Pages, files at the repo root).

## REVIEW REQUEST FOR ANTIGRAVITY (26 Dec 2026, version 0.10.1): REVIEW ONLY
**Do not edit, create, delete, build, commit or push any file.** Claude is the only one changing the code. Write the report in your chat; the owner gives it to Claude. The owner is a drilling fluids engineer, not a programmer: use simple words. First check that line 1 of `README.txt` says 0.10.1. If not, stop and say so.

This is a second check. Your 11 points on 0.10.0 were all confirmed, and 0.10.1 is the fix. The next section and the 0.10.1 part of `README.txt` say what changed. The code changes are in `app1.js` to `app9.js`, `core.js` (one new warning only) and `style.css` in `source/src`.

**A. Are your 11 points really fixed?** Repeat your own steps from the first report and answer FIXED, PARTLY or NOT FIXED for each:
1. Mud weight typed on ECD replaced a newer Mud Test in Stuck pipe and Lost circulation.
2. Old test time stayed in the form; wrong "latest" Mud Test.
3. Shoe TVD deeper than TVD at TD was accepted.
4. PV and YP typed by hand were overwritten; negative YP was filled in.
5. A Mud Test with only one of the 100 and 3 rpm readings, or with PV and YP only, gave no ECD.
6. No warning for an old Mud Test in Stuck pipe and Lost circulation.
7. No way to type other shoe depths on ECD; no warning for a shoe fracture gradient without a shoe TVD.
8. STALE marks missing (Contamination, OWR) or wrong.
9. Warnings on the ECD page not counted on the amber card; STOP not red in Results and not bold in the PDF.
10. Typed flow rate lost when the pump output changed.
11. Small Open, Delete, Edit and Use in solids buttons.

**B. Did the fixes break something new?** This matters most. Try:
- `latestTest()`: two tests with the same time, a test saved with an earlier time, editing the time of an old test, no time.
- Changing jobs, copying a job, starting a new job or importing a file while a Mud Test is being edited or half typed.
- `fillPV()`: type 600 and 300, correct one, clear one, type PV yourself, clear PV, open an old test and edit it, in US and metric yield point units.
- `flowTyped`: type a flow rate, change the pump output, clear it, type strokes, change units, close and open the app again.
- `shoeTyped`: type other shoe depths, go back to Well, change the shoe on Well.
- STALE: results saved in 0.9.0, 0.9.1 and 0.10.0 opened in 0.10.1; a result that used an old Mud Test when a newer one is added.
- No Mud Test at all: do Stuck pipe and Lost circulation still work with a typed mud weight, and do they say where it came from?

**C. Calculations.** Compare `core.js` with 0.10.0 (commit ecbd03f). Confirm that no formula or constant changed.

**Numbers to check by hand**
- ECD: casing ID 8.681 in. 0 to 9,000 ft, pipe 5 in. OD and 4.276 in. ID to 9,000 ft, TVD 9,000 ft, 12 ppg, 400 gpm, R600 53, R300 34, R100 21, R3 8: ECD 12.428 ppg, hydrostatic 5,616 psi, annular loss 200.28 psi, circulating bottomhole pressure 5,816.3 psi. With 12.5 ppg: 12.928 ppg.
- Soak pill: same pipe and casing to 10,000 ft, TVD 10,000 ft, zone top 9,000 ft, pill 7.0 ppg, pore pressure 11.8 ppg, Mud Test 12.0 ppg, ECD screen typed 13.5 ppg: a red STOP and 11.45 ppg at the bit.
- Squeeze limit: zone TVD 9,000 ft, fracture gradient 13.5 ppg, Mud Test 13.0 ppg: 234 psi.

**Already known, do not report again:** typing in one card of Stuck pipe or Lost circulation marks saved results of the other cards of that tool STALE (safe side).

**Already decided by the owner, do not propose to reverse:** solids control and dilution, daily mud report, cement and spacer are cancelled; inventory is on hold; ECD uses the higher friction near the change to turbulent flow; SAPP 1.498 with 1.150 beside it; no manual references in visible text; the design and the 7 bottom tabs; no company, well, field or rig names; no data leaves the device. The new Learning section comes next and is not in this version.

Claude's last test run, all 0 failed: `run.js` 595, `ui.js` 217, `units.js` 981, `findings.js` 64, `design.js` 61, `review.js` 57, `upgrade.js` 505. Do not trust these alone.

**Report format:** first line "safe to continue" or "fix first". Then part A. Then new points, most serious first, each with: number and level (HIGH: wrong result or lost data; MEDIUM: can mislead; LOW: small), screen, file and line, exact steps with the numbers typed, what happens and what should happen, and PROVEN (you ran or calculated it) or SUSPECTED (from reading only). Then what you could not check. No style preferences or new feature ideas.

## Review of 0.10.0 by Antigravity (26 Dec 2026) and what 0.10.1 changed
All 11 points were confirmed in the code and fixed. `tests/review.js` repeats the reviewer's steps and numbers.
- `A.latestTest()` (app2) picks the newest Mud Test by test time. Use it everywhere, never the last item of `job.samples`.
- `A.toolMw()` and `A.mwSource()` (app5): Stuck pipe and Lost circulation use the latest Mud Test, not a weight typed on the ECD screen. Any card that uses a mud weight must show it.
- `linked` holds only what a result uses (`toolMw` for the tools). `isStale` reads the wider `linked` of 0.9.0 to 0.10.0 records by type.
- `job.fill` remembers which Mud Test filled a Contamination or OWR box; records carry `fromTest`.
- `job.well.flowTyped` keeps a typed flow rate; strokes follow it. Typing strokes removes it.
- `job.hyd.shoeTyped` means the shoe depths are typed on the ECD screen.
- In `core.js` only one warning was added (shoe TVD deeper than TVD at TD). No formula or constant changed.
- Known and left: typing in another card of Stuck pipe or Lost circulation still marks saved results of that tool STALE (the snapshot covers the whole tool). This is on the safe side.

## v0.6.0 unit layer (built by Claude, 22 Dec 2026): read before editing any screen
- `source/src/units.js` (built between app1 and app2) is the only place that decides display units. `S.prefs.units = { sys: 'us'|'hybrid', h: { quantity: unit } }`, stored per device, never in the job file.
- Stored values stay canonical (bbl, ft, in., ppg, psi, gpm, lb/bbl, deg F). Never store a display value.
- Output: `U('pressure', psi, dp)` gives number and unit; `N(...)` number only; `uL('pressure')` label only; `mass(MT, lb)`. In a range such as "0 to 10,786 ft" the first number needs `N`, otherwise it stays in feet.
- Input on the Well and Hydraulics screens: `inp(path, v, 'Label, ' + uL('length'), { q: 'length' })` or `hydInp(...)`. `show`/`store` convert on display and typing.
- Engine messages: `UF('density', v, dp)` in `core.js`, never a hard-coded unit.
- New quantities go in `UNITS` in `core.js` and, if the user may choose them, in `QS` in `units.js`.
- `setValue(id, number, unit)`: `unit` is the unit of the number passed in, not the unit to show.
- Tests, all must pass before a push: `tests/run.js`, `tests/ui.js`, `tests/units.js`, `tests/findings.js`, `tests/design.js`, `tests/review.js`, `tests/upgrade.js` (0 failed). `upgrade.js` saves a job in every older release found in the git history, opens it in the current build and checks that nothing is lost or changed.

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
- Next: the new Learning section. The user wants it after the design. Agree the topics and who supplies videos and notes first.
- Daily mud report: CANCELLED by the user (22 Dec). Inventory and cost: on hold. The app is for calculations and engineering problem solving. The user chose 1.498 for SAPP on cement, with the manual's 1.150 shown beside it.
Local workspace: `C:\Users\DELL\.gemini\antigravity\scratch\Fluids-app\DrillingFluidsApp`
Companion doc: `docs/V3_TEST_CASES.md` (verbatim V3-1 to V3-5 test cases & M-I Ch. 5 formulas).

---

## 0. Architecture, build & tests

Single-file offline PWA for drilling fluids calculations. Vanilla JS, no framework, no server, no accounts, no external network calls. Job data stays strictly on the device (IndexedDB, `localStorage` fallback). Exchange is manual file only: `.dfjob.json`, Excel (`.xlsx`) and PDF made in the app.

```text
DrillingFluidsApp/
  index.html              # built single-file app
  sw.js                   # cache name: dfapp-v0.10.1 (stale-while-revalidate; bump every release)
  manifest.webmanifest
  icon-192.png, icon-512.png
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
      style.css, style.base.css, index.template.html
      tables.js           # M-I salt tables (Tables 10, 11, 13, 15, 16)
      brines.js           # bromide and formate tables (generated, supplementary)
      units.js            # display units (US and Hybrid)
      pipes.js            # M-I Tables 2–6 + appended common [API] sizes & bhaOds
      core.js             # pure calculation engine (window.DF), SHA-256 + RFC 8785 JCS, XLSX writer
      app1.js             # APP_VERSION='0.10.1', storage, state S, multi-job lists, expanded API 13B + slug/owr/pilot FIELDS
      app2.js             # V1+V5 mud math (weight-up, dump, dilution, mix, brine, slug, OWR, pilot) & solids tabs, STALE, recompute diff
      app3.js             # shell, nav (10 screens), Dark/Light/Auto theme, Multi-Job manager, Mud Test, exports, init
      app4.js             # V2 Well and volumes screen (+ Table 7a check, inline SVG wellbore schematic)
      app5.js             # V3–V5 Hydraulics, ECD, Nozzle Optimizer, Swab/Surge, Casing Shoe TVD & SVG MW Window chart
      app7.js             # V6.4 Hole cleaning card and results (job.hc)
      app8.js             # V7.0 Stuck pipe screen (job.stuck)
      app9.js             # V8.0 Lost circulation screen (job.loss)
      app6.js             # V4.1 Quick Reference (M-I + [API] pipe/salt tables) & Oilfield Unit Converter screen
    tests/
      run.js              # engine tests (V1 + V2 + V3 + Table 7a + API + BHA; cross-platform os.tmpdir())
      ui.js               # Playwright browser tests (V1 + V2 + V3 + Table 7a + BHA + API; cross-platform URL/tmpdir)
      units.js            # US against metric, every number on every screen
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
- **Workspaces:** Field mode and Learning (practice) mode live in separate multi-job stores (`jobs:field`, `jobs:practice`, mirroring active job to `job:field` / `job:practice` for backwards compatibility). Practice exports carry `PRACTICE` watermark, `PRACTICE_` filename prefix, and import guard blocking import into real jobs without explicit conversion.
- **Value badges:** `F` (field), `L` (lab), `C` (calculated), `STANDARD`, `TYPICAL`, `TARGET`, `USER`.
- **Per-field unit switching** on V1 register; all screens follow the unit layer (section v0.6.0 above).
- **Languages:** English only now; `FR` and `ES` buttons are placeholders. Arabic was removed. Stored keys stay English.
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
