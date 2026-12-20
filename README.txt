DRILLING FLUIDS APP, version 0.3.0 (Phase 0, Version 1, Version 2, Version 3)
Hosting and install: see HOSTING.md

WHAT IT IS
A single-page web app that works with no internet. All calculations run on the device.
Open index.html in a browser to try it. To install it on a phone or laptop as an app, put the folder on a web host over
https (GitHub Pages or Cloudflare Pages is enough; HOSTING.md has the steps). The service worker (sw.js) then caches it for
offline use, and the browser can offer persistent storage.

CHANGES IN 0.3.0 (Version 3: Hydraulics and ECD)
- Added TVD at TD input on the Well and volumes screen (validated against MD: TVD > MD stops with a clear message; volumes always use MD).
- Added the Hydraulics and ECD screen (Power Law only, API RP 13D / M-I Mud Manual Chapter 5; no Bingham):
  - Hydrostatic gradient (0.052 x MW) and hydrostatic pressure (0.052 x MW x TVD).
  - Power Law rheology from Fann dial readings R600/R300 (pipe) and optional R100/R3 (low-shear annular fit), plus one-tap fill from latest sample (MW and derived PV/YP).
  - Annular and drill-string pressure losses per segment/component with laminar, transitional and turbulent regime indicators.
  - Equivalent circulating density (ECD) and circulating bottomhole pressure.
  - Optional bit hydraulics: TFA (nozzles in 1/32 in., e.g. "3x12" or "12, 12, 14"), nozzle jet velocity, bit pressure drop (Cd 0.95 default, 12,031 constant), HHP, HSI, jet impact force, %HHP at bit, and required TFA for a target bit pressure drop.
  - Save to results with STALE detection (hydSnapshot tracks well, TVD and hydraulics inputs), working breakdown, and safety/quick-estimate disclaimers.
- Updated source/build.py to use relative paths (works on Windows, macOS and Linux).
- Bumped service worker cache to dfapp-v0.3.0.
- Updated README to reflect oil-based solids (v0.1.5), Version 2 (v0.2.0) and Version 3 (v0.3.0).
- Added V3-1 to V3-5 test cases and validation checks in source/tests/run.js.

CHANGES IN 0.2.0 (Version 2: Volumes and Displacement)
- Well and volumes screen using M-I Mud Manual Tables 2 to 6 (casing, liner, open hole, drill pipe, HWDP, drill collars, tubing).
- Capacities (1029.4 divisor), annular volumes, pipe displacement, trip/run operations (open/closed end, dry/wet), pill spotting, triplex pump output (4117.66 divisor, 96.5% default, 0.1194 bbl/stk reference), surface volume/rectangular pits, optional tool-joint correction (OFF by default).
- Pack follows the weighting agent (barite 1.5 MT, hematite 1.5 MT, calcium carbonate 1 MT, user bag size for Other solid).

CHANGES IN 0.1.5 and earlier (Version 1)
- Oil-based and synthetic solids analysis (M-I Chapter 11, CaCl2 single-salt method; whole-mud chloride).
- Water-based solids analysis (M-I Chapter 9, NaCl saltwater curve; filtrate chloride, bentonite/drill solids with guards).
- Weight-up (4 dry agents and 5 salts from Tables 10, 11, 13, 15, 16), dump and weight, dilution, mixing two muds, brine tables.
- SHA-256 checksum over RFC 8785 canonical JSON with pure-JS fallback (sha256Js).
- Content security policy (connect-src 'self') and stale-while-revalidate offline cache.

PRIVACY
All calculations run on the device. Nothing you enter is sent anywhere, and the page makes no requests to other addresses
(no analytics, fonts, CDN or third-party scripts). A content security policy (connect-src 'self') enforces this. The host only
serves the files. Data moves only when you export a file and send it yourself.

LIMITS OF THIS BUILD (read before relying on it)
- Engineering calculations for review, not an approved procedure. Check against the approved program.
- Hydraulics are Power Law quick estimates (API RP 13D / M-I Ch. 5). They exclude cuttings loading, hole eccentricity, pipe rotation, downhole temperature/pressure, surface equipment losses, and tool-joint/MWD/motor pressure drops.
- Bingham Plastic is not included (no Bingham source in the manual).
- Oil-based solids assume all chloride is CaCl2 (no NaCl-CaCl2 binary method yet). Neither API RP 13B-1 nor 13B-2 is implemented yet.
- Well and Hydraulics screens use fixed oilfield units (in, ft, bbl, ppg, gpm, psi). Duplex pumps, cylindrical tanks and cementing volumes are not yet built.
- One job per workspace (job and practice). Export the job file to keep a copy; browser storage can be cleared by the device.
- English only. FR and ES buttons are placeholders. Excel export holds values, not formulas. PDF uses the browser print dialog.

SOURCES
Salt tables: M-I Mud Manual, Rev. A-0 (31 Mar 1998), Chapter 9, Tables 10, 11, 13, 15 and 16, 20 C, 100% purity.
Pipe/casing/hole tables: M-I Mud Manual, Rev. A-0 (31 Mar 1998), Chapter 9, Tables 2 to 6.
Hydraulics: API RP 13D / M-I Mud Manual Chapter 5 (Power Law; Cd 0.95, bit constant 12,031, hydrostatic constant 0.052).
Constants: 8.345 lb/gal per kg/l, 42 gal/bbl, 0.45359237 kg/lb, 0.158987294928 m3/bbl, 1029.4, 4117.66, 5.6146 ft3/bbl.
