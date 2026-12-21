# Version 3 test cases V3-1 to V3-5 (from the Version 3 specification)

Source: "Drilling Fluids App: Version 3 Specification, Hydrostatic Pressure, ECD and Hydraulics" (Claude Docs, dated 2026-12-19). Formulas follow M-I Mud Manual Chapter 5, which states it is consistent with API RP 13D, Third Edition (verify the current edition).

**Status: these numbers were recomputed by hand and in scratch calculations when the spec was written. Version 3 is not built, so no app test has run against them yet.** The worked example in the user's PDF copy ends partway through annular interval 2. Annular intervals 2 and 3 and the annulus total are computed, not printed in the manual.

## Formulas the tests rely on

Units: Q gpm, diameters in., velocity ft/min (V) or ft/s (jet), density ppg, length ft, pressure psi.

- Hydrostatic: `P = 0.052 × MW × TVD` (exact 0.05195 lowers results by 0.1 %).
- Readings: `Θ300 = PV + YP`, `Θ600 = Θ300 + PV`, `Θ100 = Θ300 − (2/3)·PV` (used only when 100 rpm was not measured). Θ3 = measured 3 rpm, or the initial gel (as in the manual example).
- Pipe: `np = 3.32·log10(Θ600/Θ300)`, `Kp = 5.11·Θ600 / 1022^np`.
- Annulus: `na = 0.657·log10(Θ100/Θ3)`, `Ka = 5.11·Θ3 / 5.11^na`.
- Velocity: `Vp = 24.48·Q/D²`, `Va = 24.48·Q/(D2² − D1²)`.
- Effective viscosity: `μep = 100·Kp·(1.6·Vp/D)^(np−1)·((3np+1)/(4np))^np`; `μea = 100·Ka·(2.4·Va/(D2−D1))^(na−1)·((2na+1)/(3na))^na`.
- Reynolds: `NRe,p = 15.467·Vp·D·ρ/μep`; `NRe,a = 15.467·Va·(D2−D1)·ρ/μea`. Laminar if ≤ 2,100, turbulent above. Warn within 10 % of 2,100.
- Friction factor: laminar pipe `16/NRe`, laminar annulus `24/NRe`; turbulent `f = ((log10 n + 3.93)/50) / NRe^((1.75 − log10 n)/7)`.
- Loss: `Ppipe = f·Vp²·ρ·L / (92,916·D)`; `Pann = f·Va²·ρ·L / (92,916·(D2−D1))`. Each interval of different diameter separately, then summed.
- Surface equipment: equivalent length of 3.826 in. pipe: case 1 = 2,600 ft, case 2 = 946 ft, case 3 = 610 ft, case 4 = 424 ft (**verified against M-I manual Rev. A-0, p. 5.24 / PDF p. 190**; top drives have no standard case).
- Bit: `TFA = Σ π/4·(dn/32)²`; `Pbit = ρ·Q² / (12,031·Cd²·TFA²)`, Cd 0.95 (STANDARD, editable); jet velocity `0.3208·Q/TFA` ft/s; hydraulic hp `Q·P/1,714.3` (the same constant for bit and system); hp/in² `1.273·bit hp / bit size²`; impact force `ρ·Q·Vj/1,930.4` lb, per in² `1.273·force/bit size²`; % at bit = bit loss / total.
- Required TFA: `TFAreq = Q·sqrt(ρ / (12,031·Cd²·Ptarget))`.
- ECD: `ECD = ρ + Pann / (0.052 × TVD)`, TVD of the point of interest (bit by default).

## V3-1: hydrostatic pressure

| Case | App | Manual |
|---|---|---|
| 17,800 ft at 16.3 ppg (the Version 2 problem) | 15,087 psi | 15,087 |
| 12,031 ft at 12.8 ppg | 8,008 psi | not printed |
| Same, with 0.05195 | 8,000 psi | |

## V3-2: the manual's hydraulics problem

Given: MD and TVD 12,031 ft. Intermediate casing to 10,786 ft, ID 8.835 in. Open hole 8.625 in. Drill pipe 4 1/2 in., ID 3.826 in., 11,641 ft. Drill collars 7 in. OD by 2.25 in. ID, 390 ft. Surface connection case 3 (610 ft of 3.826 in.). Mud weight 12.8 ppg, PV 19, YP 15, initial gel 8, flow 335 gpm. Three 11/32 in. nozzles, 8 5/8 in. bit, surface pressure 3,000 psi.

Column A repeats the manual's rounding (Θ100 rounded to 21, n and K to the printed digits). Column B carries full precision.

| Value | Manual | App A (manual rounding) | App B (full precision) |
|---|---|---|---|
| Theta 300, 600, 100 | 34, 53, 21 | 34, 53, 21 | 34, 53, 21.33 |
| Pipe n and K | 0.64, 3.21 | 0.64, 3.21 | 0.640, 3.209 |
| Annulus n and K | 0.275, 26.1 | 0.275, 26.1 | 0.280, 25.9 |
| Surface connection loss | 41.53 psi | 41.54 | 41.54 |
| Drill pipe loss, Reynolds number | 792.52 psi, 8,667 | 792.66, 8,665 | 792.77, 8,663 |
| Drill collar loss | 277.84 psi | 277.84 | 277.90 |
| Drillstring total | 1,070.36 psi | 1,070.50 | 1,070.67 |
| Annular interval 1 loss, Reynolds number | 177.94 psi, 927.82 | 178.44, 927.8 | 180.83, 915.5 |
| Annular interval 2 loss | not printed | 15.34 | 15.56 |
| Annular interval 3 loss, turbulent | not printed | 16.67 | 16.98 |
| Annulus total | not printed | 210.45 | 213.36 |

Tolerance: 0.5 % on column A, except annular interval 1 where the manual's printed value is 0.28 % below its own arithmetic. For column B: 0.5 % on drillstring and surface losses, 2 % on annular losses (the annular exponent is sensitive to the rounded 100 rpm reading).

## V3-3: bit hydraulics in the same problem

Three 11/32 in. nozzles, 335 gpm, 12.8 ppg, bit 8 5/8 in., Cd 0.95.

| Result | App | With the manual's constants |
|---|---|---|
| TFA | 0.278 in.² | |
| Bit pressure drop | 1,707 psi | 1,701 psi (nozzle form with 156) |
| Jet velocity | 386.0 ft/s | 385.0 (constant 417.2) |
| Bit horsepower | 333.5 hp | 328.6 (constant 1,740) |
| Horsepower per square inch | 5.69 | 5.61 |
| Impact force | 857 lb, 14.6 psi | 855 lb |
| Total system pressure | 3,029 to 3,032 psi | against 3,000 psi given |
| Percent of pressure at the bit | 56.3 % | |

Advisories shown: horsepower per square inch above 5.0, and bit pressure below 65 %.

## V3-4: required TFA

Target 65 % of 3,000 psi = 1,950 psi at 335 gpm and 12.8 ppg gives a required TFA of **0.2605 in.²**.

| Nozzles (32nds) | TFA | Bit pressure drop | Percent of 3,000 psi |
|---|---|---|---|
| 11, 11, 10 | 0.2623 | 1,923 psi | 64.1 % |
| 12, 10, 10 | 0.2638 | 1,900 psi | 63.3 % |
| 11, 11, 11 | 0.2784 | 1,707 psi | 56.9 % |

## V3-5: ECD and the cost of using MD

With the annulus total of 213.36 psi (column B): ECD = 12.8 + 213.36 ÷ (0.052 × 12,031) = **13.14 ppg**. Column A gives 13.136. If the same friction loss applied to a deviated well with TVD 10,500 ft, ECD would be **13.19 ppg**, and using MD (12,031 ft) in the denominator would understate it by **0.05 ppg**.

## Known source discrepancies

- The manual uses 1,740 (bit hp) and 1,714 (system hp); the app uses 1,714.3 for both.
- Manual jet velocity constant 417.2; the exact value is 418.3 for 32nds, 0.26 % higher.
- The manual's two bit pressure equations (156 nozzle form and the 10,858 TFA form) differ by 0.36 %. The app uses the TFA form with Cd shown.
- The manual's hydraulics chapter gives no Bingham plastic pressure-loss equations. Bingham is excluded until you name a source.
- Verified against PDF page images (`references/MI Mud Manual.pdf`, PDF p. 188–190 / manual p. 5.22–5.24):
  - Surface equipment table (p. 5.24): Cases 1–4 (`2,600 / 946 / 610 / 424 ft` eq. of `3.826 in.` ID) confirmed verbatim.
  - Critical velocity equations (p. 5.22–5.24): the two equation blocks for `Vcp` and `Vca` are misplaced onto p. 5.22 right column and print constants `38,727` (pipe) and `25,818` (annulus) — legacy `lb_f·s^n/100 ft²` (`Re ≈ 2,000`) constants that give `Re = 9,584` when used with Chapter 5's poise `K`. The app computes `Vc` and `Qc` by exact inversion of `NRe = 2,100` (`8,485.8` pipe / `5,657.2` annulus for poise `K`), and p. 5.23–5.24 prints `24.51` in `Qcp`/`Qca` while p. 5.22 prints `24.48` in `Vp`/`Va`.
