# v0.6.0 plan review (Claude, 22 Dec 2026)

Review of the Antigravity plan: unified units (US/SI/CA/Hybrid on V2-V4), contamination and chemical dosing, chemical inventory and daily mud cost, daily mud report export.
Baseline: v0.5.2 (commit 2a756c8). Standing rules still apply: no operator, company, well or field identifiers, no data leaves the device, every result carries the review label, nothing invented.

## 1. Corrections to the plan

1. **Wrong citation.** Contamination and treatment is **Chapter 4C** of the M-I manual (PDF pages 150-166, manual pages 4C.1-4C.21), not Chapter 10/11. Chapter 10 is Water-Base Systems; Chapter 11 is oil-base. The treatment factor tables are **Table 2 (US units, PDF p.165, manual 4C.20)** and **Table 3 (metric, PDF p.166, manual 4C.21)**.
2. **Do not type factors from Table 2 or Table 3.** Both tables contain decimal misprints. Derive each factor from stoichiometry (molar mass; 1 mg/l = 0.000350 lb/bbl = 0.001 kg/m3), cross-check against both tables, and store the derived value.

| Treatment | Table 2 (US) | Table 3 (metric) | Stoichiometric (US) | Verdict |
|---|---|---|---|---|
| Gyp, carbonate | 0.00100 | 0.00285 | 0.00100 | both OK |
| Lime, carbonate | 0.000432 | not listed | 0.000432 | OK, metric row missing |
| Lime, bicarbonate | **0.00424** | 0.00121 | 0.000424 | **US printed 10x high** |
| Soda ash, Ca | 0.000928 | 0.00265 | 0.000928 | OK |
| SAPP, Ca | 0.000971 | 0.00277 | 0.000971 | OK |
| Sodium bicarbonate, Ca | **0.00735** | 0.002097 | 0.000735 | **US printed 10x high** |
| Caustic, hard water | 0.00116 | **0.00285** | Mg only: 0.001154 | **metric repeats the gyp figure; should be about 0.0033. The factor is the magnesium one: apply it to Mg, not to Ca + Mg (for Ca as Ca(OH)2 it would be 0.000700, so 0.00116 overdoses by 66 %)** |
| Zinc oxide, sulfide | 0.00091 | 0.002596 | 0.000890 | OK, table is 2 % higher (conservative) |
| Excess lime (US) = 0.26 (Pm - Pf x Fw) | 0.26 | **0.074178** | 0.26 | **metric printed 10x low (0.742)** |
| Lime/cement: sodium bicarbonate per lb excess lime | 1.135 | **3.23** | 1.134 | US OK; **metric wrongly multiplied by 2.85, ratio is dimensionless** |
| Lime/cement: SAPP per lb excess lime | **1.150** | **3.281** | 1.498 (1 SAPP : 2 Ca, the same basis as the 0.000971 row) | **UNRESOLVED: printed value is 23 % below stoichiometry and disagrees with the manual's own SAPP/Ca row. Do not ship until the user decides** |
| Lime/cement: citric acid per lb excess lime | 1.893 | **5.4** | 1.891 monohydrate, 1.729 anhydrous | US OK for monohydrate; **metric wrongly multiplied by 2.85**. Label the product form |

Flag these rows in the app help text and keep them in the table workbook next to the other flagged rows. The stoichiometric basis for the first-principles values is TYPICAL (pure product); say so, and let the user enter product purity.

3. **Graphical charts (lime/gyp for pH adjustment in carbonate treatment, pp. 4C.12-4C.14) cannot be digitised reliably.** Implement only the table factors and the excess-lime equation; do not approximate the charts.
4. **Product names.** Table 2 uses brand names (SULF-X etc.). Use generic names (zinc oxide, SAPP, sodium bicarbonate, soda ash, caustic soda, gypsum, lime, citric acid) so the report stays neutral.
5. **Needs from the mud sample:** Fw (retort water fraction), Pm, Pf, Mf, Ca, Cl. Stale-sample warning must apply. Treatments are active-volume based: require system volume, never a flat sack count.

6. **Reagent choice for carbonates depends on pH (Table 4, p. 4C.21):** pH below 10.3 lime; 10.3 to 11.3 lime and gyp; above 11.3 gyp. Require pH and show this rule.

Check basis: factors recomputed from molar masses (1 mg/l = 0.00035051 lb/bbl) and both tables read from the page images. The first issue of this review had compared only Table 2 with Table 3, so the SAPP and hard-water rows were wrong; this issue replaces it.

## 2. Test cases (hand-checked)

* Carbonate 400 mg/l, Fw 0.80: gyp 400 x 0.80 x 0.00100 = **0.320 lb/bbl** = 0.913 kg/m3 (x 2.853).
* Excess lime, Pm 1.2, Pf 0.6, Fw 0.85: 0.26 x (1.2 - 0.51) = **0.1794 lb/bbl** = 0.512 kg/m3.
  Sodium bicarbonate for that cement: 1.135 x 0.1794 = **0.2036 lb/bbl**; citric acid monohydrate 1.893 x 0.1794 = 0.3396. SAPP: 0.2063 with the printed 1.150, 0.2687 with stoichiometric 1.498; no accepted value until the row above is resolved.
* Gypsum Ca 600 mg/l, Fw 0.85: soda ash 600 x 0.85 x 0.000928 = **0.4733 lb/bbl**; SAPP 0.4952; sodium bicarbonate (stoichiometric 0.000735) 0.3748.
* Hard water Mg 300 mg/l, Fw 0.9: caustic 300 x 0.9 x 0.00116 = **0.3132 lb/bbl**.
* Sulfide 50 mg/l, Fw 0.85: zinc oxide 50 x 0.85 x 0.00091 = **0.0387 lb/bbl**, plus caustic to hold pH above 10.5.

## 3. Unified units: what is missing from the plan

* Define the four systems explicitly before coding. Proposed: US = bbl, ft, in, ppg, psi, gpm, lb/bbl, deg F. SI = m3, m, mm, kg/m3, kPa, L/min, kg/m3 additive, deg C. CA = SI with kPa and kg/m3 as Canadian practice (confirm with the user). Hybrid = per-quantity choice, remembered.
* Keep the canonical stored units (bbl, ft, in, ppg, lb, psi, ...) so the `.dfjob.json` schema and existing saved jobs do not change. Unit choice is display only. Switching units must convert the value, never relabel it.
* The M-I pipe and hole tables are US only. SI display is a conversion, not a new table; state that sizes are shown rounded (e.g. 9 5/8 in = 244.5 mm nominal).
* Pump output in SI (m3/stroke, L/stroke), TFA (mm2), nozzles stay in 1/32 in. with mm shown, pressure losses in kPa (or bar), temperatures in deg C.
* Tests: round-trip every unit pair for every V2-V4 field; whole-screen results identical to 1e-9 after a unit switch; Excel and PDF show the unit used; saved results record the unit they were shown in.
* Re-run the saved-data migration test (0.3.2 job opens in the new build) because the unit state is new persisted data.

## 4. Inventory and daily mud cost

* Prices, currency and product names are entered by the user. No default prices, no supplier names. Currency is a free label.
* Cost per foot needs footage drilled in the period (user entered); show "not available" when blank, never zero.
* Inventory balance = start + received - used - returned, per product, in the product's own pack unit; link treatments to usage so the same sack is not counted twice; negative stock is a warning.
* Round packs up for orders, but cost uses actual quantity used.

## 5. Daily mud report

* Do not call it "API standard". There is no API form I can cite; label it "Daily mud report (neutral layout)". Do not invent a standard or a form number.
* Exclude well name, field, rig, operator and contractor names. Free-text fields get an on-screen warning and a text-length limit.
* Include: depth MD/TVD, MW (F), FV, PV, YP, gels, filtrate, HTHP, cake, solids, oil/water, ES, Cl, Ca, Pm/Pf/Mf, MBT, pH, volumes (active, hole, losses), treatments, inventory, cost. Show F/L/C badges, the sample age, and the file hash.
* Output through the browser print dialog and the Excel export (values only, as today).

## 6. Still open from earlier (not in the v0.6.0 plan)

API RP 13B-1/13B-2 solids methods (needs the user's licensed text); the two-salt oil-based method; bromide/formate tables; FR/ES translation; the nozzle optimiser's 2/32 in. spread limit (app heuristic, not from the manual); 6-speed lab, dark mode and the added API size rows (verify against API tables); a physical-device test of 0.5.x and later.

## 7. Suggested release order

0.6.0 units only (largest regression risk) -> 0.6.1 contamination -> 0.6.2 inventory and cost -> 0.6.3 daily mud report. One screen-test and migration run per release.
