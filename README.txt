DRILLING FLUIDS APP, version 0.2.0 (Versions 1 and 2: mud math, solids, well volumes and displacement)
Hosting and install: see HOSTING.md

WHAT IT IS
A single-page web app that works with no internet. All calculations run on the device.
Open index.html in a browser to try it. To install it on a phone or laptop as an app, put the folder on a web host over
https (GitHub Pages or Cloudflare Pages is enough; HOSTING.md has the steps). The service worker (sw.js) then caches it for
offline use, and the browser can offer persistent storage.

CHANGES IN 0.2.0
- The bag follows the weighting agent: barite bag 1.5 MT, hematite bag 1.5 MT, calcium carbonate bag 1 MT (each editable on Job setup).
  Results say, for example, "Bags (1 MT calcium carbonate bag), rounded up". Other solid has an Agent bag size you set yourself.
- Result rows no longer say "barite" when another agent is chosen.

CHANGES IN 0.1.2
- Weight-up has a Weighting agent drop list. Dry agents: barite (API, SG 4.2), hematite (SG 5.0), calcium carbonate (SG 2.8),
  other solid (enter SG). Soluble salts: sodium chloride, calcium chloride, potassium chloride, ammonium chloride, potassium sulfate.
- Weight-up with a salt works on a clear fluid from the manual's tables: the water is conserved, the volume grows, and the
  result gives salt, bags, final volume, final concentration, crystallization point and a mass-balance check.
- The brine tab now has the same salt list. Magnesium chloride and potassium acetate (K-52E) are not offered: their printed tables
  are inconsistent. The manual has no tables for bromides or formates.
- Dump and weight stays dry agents only (a salt dissolves, so its volume is not additive).

CHANGES IN 0.1.1
- Bentonite volume follows the low-gravity solids density (lb/bbl divided by density x 0.42) instead of a fixed 9.1.
- Bentonite and drill solids are guarded: a drill-solids CEC at or above the bentonite CEC, zero or negative bentonite, and a
  zero ratio no longer divide by zero; each shows a warning.
- The SHA-256 checksum falls back to built-in code when Web Crypto is missing (plain http on a network address).
- A content security policy limits the page to its own files. The offline cache refreshes in the background.
- Hosting guide, _headers and .nojekyll added.

PRIVACY
All calculations run on the device. Nothing you enter is sent anywhere, and the page makes no requests to other addresses
(no analytics, fonts, CDN or third-party scripts). A content security policy (connect-src 'self') enforces this. The host only
serves the files. Data moves only when you export a file and send it yourself.

WHAT IS IN THIS VERSION
- Job setup: job label (with the no-identifiers reminder), mud system, active volume, pit capacity, sample age limits,
  pack sizes (1.5 MT barite bag, 1.5 MT hematite bag, 1 MT calcium carbonate bag, 25 kg sack, 55 US gal drum, 1 MT salt bag), per-field unit selectors.
- Mud samples: time, temperature, mud weight, rheology, MBT, retort, chloride (filtrate or whole mud), retort balance warning.
- Mud math: weight-up (dry agents or salts), dump and weight, dilution, mixing two muds (final weight or volume needed), brine (five salts).
- Solids analysis, water-based mud (M-I Mud Manual method): HGS, LGS, salt correction, retort solids comparison,
  bentonite and drill solids. Oil-based and synthetic is a DRAFT state with no results yet.
- Results and export: saved calculations with CURRENT/STALE status, recompute preview, PDF calculation sheet (print dialog,
  "Save as PDF"), Excel export, job file (.dfjob.json with SHA-256 checksum over RFC 8785 canonical JSON).
- Field mode and Learning mode (separate PRACTICE workspace, PRACTICE watermark and file prefix, practice problems).
- Every value carries a label (F, L, C, STANDARD, TYPICAL, TARGET, USER); the working can be shown for each calculation.

LIMITS OF THIS BUILD (read before relying on it)
- Engineering calculations for review, not an approved procedure. Check against the approved program.
- The solids method is the M-I Mud Manual method, not yet API RP 13B-1/13B-2. Oil-based solids are not available.
- One job per workspace (job and practice). Export the job file to keep a copy; browser storage can be cleared by the device.
- English only. FR and ES buttons are placeholders. No server, no sync: files move by email or USB.
- Excel export holds values, not formulas. PDF uses the browser print dialog.
- Version 2 (volumes and displacement) and Version 3 (hydraulics) are specified but not built.

CHECKS RUN
- node source/tests/run.js : 125 checks of the calculation engine: verified test cases 1 to 6, unit conversions, bentonite
  guards, and the built-in SHA-256 against Node's crypto.
- node source/tests/ui.js  : 80 browser checks (needs Playwright), run from file:// and from an http server: screens, saving,
  stale detection and recompute, exports, checksum with and without Web Crypto, import guards, reload persistence, phone
  layout, and no requests outside the app's own files.
- Offline test over http with the service worker: reload with the network off works and keeps the data.

SOURCES
Salt tables: M-I Mud Manual, Rev. A-0 (31 Mar 1998), Chapter 9, Tables 10, 11, 13, 15 and 16, 20 C, 100% purity.
Dry agent specific gravities: manual, Appendix A product cross-references (barite 4.2, hematite 5.0, sized calcium carbonate 2.8).
Constants: 8.345 lb/gal per kg/l, 42 gal/bbl, 0.45359237 kg/lb.
