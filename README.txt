DRILLING FLUIDS APP, version 0.23.4
Hosting and install: see HOSTING.md

WHAT IT IS
A single-page web app that works with no internet. All calculations run on the device.
Open index.html in a browser to try it. To install it on a phone or laptop as an app, put the folder on a web host over
https (GitHub Pages or Cloudflare Pages is enough; HOSTING.md has the steps). The service worker (sw.js) then caches it for
offline use, and the browser can offer persistent storage.

CHANGES IN 0.23.4 (fixes after a review of 0.23.3)
- Lost circulation, Zone holds: with the static level below the bit, the mud to fill the hole now includes the hole between the bit and the level. Before, that part was left out. Older results with this problem are marked STALE.
- OWR adjust: new box for the CaCl2 purity (100 % unless you change it). The product weight, the bags and the fresh water follow it. The brine crystallization point is shown, with a warning at high salinity.
- Tool-joint correction: impossible sizes are refused (joint length and pipe length swapped, connection ID not smaller than its OD, connection too large for the hole). Older results with them are marked STALE.
- Fann readings: a warning when the 600 reading is more than twice the 300 reading. Readings that no drilling fluid gives (n of 1.5 or more) are refused in Hydraulics and Swab/surge.
- LCM pill: step 3 says that step 2 is included, and a new line gives the total strokes from the start of the pill.
- The MWD/LWD and motor pressure-drop warning is now kept in saved results, the PDF and Share.
- PDF and Share give the reason why a result is STALE.
- Pilot test: a changed sack or drum size marks the saved result STALE.
- Swab and surge: says when the casing shoe check is skipped because one shoe depth is missing.

CHANGES IN 0.23.3 (LCM pill in a hole gap)
- Lost circulation, LCM pill: the card now refuses when the length to cover (the loss zone with 50 ft above and below) reaches into a gap between hole intervals below the bit. Before, the volume to cover was too small and the "pill is smaller than the hole" warning could be missing. The pill weights and strokes were not affected. LCM pills saved before 0.23.3 with this problem are marked STALE.
- The refusal message for a gap above the bit now reads "Part of the hole above the bit has no hole interval", which is also right when the first interval starts below surface.

CHANGES IN 0.23.2 (follow-up check on 0.23.1)
- Hole interval gaps above the bit (including a first interval starting below surface or a string ending inside a gap): Well and volumes keeps working with its gap warning, while Hydraulics (ECD), Swab and surge, Hole cleaning, Kill sheet, Well spot pill, Soak pill, LCM pill and Zone holds refuse until the gap is closed on Well and volumes. A gap only below the bit is allowed and not marked STALE.
- Saved results: older saved results are now marked STALE when they were saved on a well with a gap above the bit, when a pre-0.23.1 LCM pill used an automatic concentration that changed, when a pre-0.23.1 Well or Swab/surge result used an edited HWDP row, or when a pre-0.23.1 Free point result used any edited table pipe row.
- Lost circulation messages: "treat it as a complete loss" now shows only when the final class is Complete loss (never for Induced or Severe), and an induced fracture with a 200 to 499 ft static level no longer claims the class became Complete loss.
- Saved Kill sheet records now keep the hole-interval gap and overlap warnings shown on the screen.

CHANGES IN 0.23.1 (eighth review)
RESULTS THAT CHANGE
- Lost circulation, "How bad is the loss": when both a loss rate and a static mud level are entered, the worse class is used (200 ft or deeper is at least a complete loss; 500 ft or deeper, or a cavern, is a severe complete loss with 20 to 30 lb/bbl LCM). Pre-0.23.1 saved records whose class would change are marked STALE.
- Well: a depth gap between hole intervals no longer adds phantom annular volume from the bottom hole interval.
SCREENS AND SAVED RESULTS
- Saving Hole cleaning, Stuck pipe, Lost circulation or Kill sheet results on a well with overlapping holes no longer marks the new result STALE right away. Recomputing a pre-0.23.0 K2SO4 or NH4Cl brine result now clears STALE.
- Well: editing a table-selected ID or OD flips its badge from STANDARD to USER immediately, warns for a custom casing or liner ID, and stops reusing the old table weight or printed HWDP displacement.
- Swab and surge off bottom: the safe trip time fracture-gradient label now says "at the bit" or "at the shoe" instead of "at TD".
- Switching mud type on Job setup immediately updates the default diluent so a saved Dilution result marks STALE right away.
- Importing a job file whose ID matches another saved job now gives the imported copy a new ID so Saved jobs never holds duplicate IDs.

CHANGES IN 0.23.0 (seventh review)
RESULTS THAT CHANGE
- Well, spotting a pill: the mud pumped behind the pill is now the whole string volume, plus the annulus below the interval, so the pill leaves the bit. Before, it stopped inside the string. An interval below the bit is refused.
- Well: where hole intervals overlap, the overlap is counted once, with the inner casing or liner. This also corrects the annulus, bottoms-up, the kill sheet strokes and the ECD.
- Swab and surge with the bit off bottom: also given at the bit (or at the shoe when the bit is inside the casing). The margins and the safe trip time use that value.
- Dilution of oil-based and synthetic mud starts with a base oil of 7.0 ppg, not with water.
- A decimal comma is read as a decimal: 12,5 is 12.5. A comma before three digits is still a thousands mark: 12,500.
- Salt tables: sulfate and potassium of K2SO4 were in the wrong order; the chloride of NH4Cl was too low. The salt and water quantities do not change.
- 1 1/2 in. tubing has OD 1.900 in.
Results saved before this version that would be different now are marked STALE, with the reason. The saved numbers do not change.
JOB FILES AND SCREENS
- A damaged job file is refused, and a damaged stored job no longer locks the app. Text in a job file cannot run as code.
- Only the job file counts as a backup, not a PDF or Excel file.
- No bag size no longer stops the Brine screen. The lowest density of each salt table is accepted.
- A table size that you edit is marked USER. The mixing tab says never to mix oil-based with water-based mud.

CHANGES IN 0.22.1 (sixth review)
- Lesson 20, graph "Will the brine make crystals?": for KCl it also shows the warmer published value, and the message uses it, as in the Brine tool. The curves go to the last row of the salt table (KCl 9.69, NaCl 9.98 ppg).
- Lesson 13, graph "Does water go into the shale?": no green message when the mud water has a higher activity than the shale. With saturated NaCl it says to use CaCl2.
- Lesson 14: HTHP above 300 deg F (nitrogen and more back pressure), one name for the chloride colour, 1.3 and 1.295 explained. Lesson 20: where the tables of the app end.
- All 40 graphs of the lessons checked at every setting: the message now always agrees with the numbers beside it. Changed messages in lessons 1, 6, 7, 9, 14, 16, 18, 19 and 20.
- Lesson 1, mud weight window: it warns when the well is safe only while the pumps run, and when there is less than 0.2 ppg above the pore pressure.
- Hole cleaning on the ECD tab: at a very low flow rate it says that the annulus fills up, and no longer shows more than 100 % cuttings.
- Brine tool: the large number says "Pure" when the purity is below 100 %.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.22.0 (videos of the three new lessons)
- Learning: lessons 13 (Non-aqueous fluids), 14 (Testing non-aqueous mud) and 20 (Brines and completion fluids) have a Video tab. All 20 lessons have a video now.
- A video needs internet (5 to 6 MB) and loads only when you press play. From the PC folder all videos play without internet.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.21.0 (three new lessons)
- Learning has 20 lessons now. New: 13 Non-aqueous fluids, 14 Testing non-aqueous mud, 20 Brines and completion fluids.
- The old lessons 13 to 17 are now 15 to 19. What you have read and your quiz results stay.
- The new lessons have pages with pictures, graphs, calculations and a quiz. They have no video yet.
- The test equipment, the colours in the jars, the cuttings and the brine charts have their own pages, step by step.
- Video of lesson 12: one sentence with an old lesson number is out.
- Learn why: warnings about emulsifier and crystals open the new lessons.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.20.0 (videos of all 17 lessons)
- Learning: every lesson has a Video tab, 3 and a half to 5 minutes each, with voice and text. Lessons 1 and 2 have new videos too.
- The voice says only the title of each part. The number of the part shows on the picture.
- A video needs internet (4 to 11 MB) and loads only when you press play. From the PC folder all videos play without internet.
- The folder is now about 100 MB, because of the videos.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.19.0 (video of lesson 2)
- Learning, lesson 2 has a Video tab: The rock decides the mud, 3 min 52 s, with voice and text. It needs internet (about 7 MB) and loads only when you press play.
- From the PC folder the video plays without internet.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.18.1 (fifth independent review)
- Mud Test, Graphs: n in the pipe shows from the 600 and 300 readings, also when only one of the 100 and 3 readings is entered.
- Kill sheet: a note tells when the pit gain is not used (deviated well or bit off bottom).
- Kill sheet: when the final pressure is higher than the initial one, the line says rise, not a negative drop, and a note tells why.
- Well and volumes: the level warning of a round tank says tank diameter or tank height.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.18.0 (first lesson video)
- Learning, lesson 1 has a Video tab: The twelve jobs of the mud, 4 min 32 s, with voice and text. It needs internet (about 12 MB) and loads only when you press play.
- From the PC folder the video plays without internet. The files are in the folder videos.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.17.1 (crystallization point warning)
- KCl from about 19 to 23 % and NH4Cl from 13 to 24 %: a warning tells when another published table gives a warmer crystallization point, or when the salt table has no value. It shows in the Brine tool and in weighting up with salt.
- The salt table in Reference marks these rows with a star.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.17.0 (kill sheet, duplex pump, round tanks)
- New tool under Other tools: Kill sheet, Wait and Weight method. Kill mud weight (rounded up to 0.1 ppg), initial and final circulating pressure, highest casing pressure, strokes, a pressure table for every 100 strokes, and the barite needed.
- The pressure table is shown only for a vertical well with the bit on bottom.
- The kill sheet does not replace the rig's approved kill sheet or the well-control procedure.
- Well and volumes: duplex pump output from liner, rod, stroke and efficiency.
- Well and volumes: round tanks, standing or lying, beside rectangular pits.
- Older calculations and saved jobs are not changed.

CHANGES IN 0.16.0 (graphs, share, Learn why)
- Mud Test has a new page, Graphs: the viscometer curve of a Mud Test beside another one, and trends of mud weight, PV, YP, 10 min gel, fluid loss, low-gravity solids and MBT.
- Share button on every result, on Results and on saved Mud Tests: a text summary for WhatsApp or e-mail, always with the warnings. Nothing is sent by the app itself; you choose where it goes.
- Learn why on warnings opens the lesson page that explains it, with a button to go back.
- No calculation changed. Saved jobs are not changed.

CHANGES IN 0.15.0 (fourth independent review)
Three calculations are corrected. Saved results keep their numbers; the ones that are affected show STALE with the reason.
- Washed out or measured open hole: ECD, swab, surge and hole cleaning now use the real hole size, the same as the volumes on Well. A gauge hole gives the same numbers as before.
- Minimum safe trip time now also protects the casing shoe, and says what the limit is.
- CaCl2, MgCl2 and CaBr2 that are not 100 % pure: the rest is water. It is now taken off the water to add, and off the room in the tank when weighting up. 100 % pure salt gives the same numbers as before.
Screens:
- An emptied mud weight or flow rate box goes back to the automatic value. A new Mud Test with the same weight as the last one is not cleared after a reload.
- A brine is treated as water-based in Solids and Mud Test. The shoe TVD goes when the last casing goes.
- Learning links open the right tab of Mud math. A choice on a graph keeps an open table. A note tells users of other units that the lessons use US units.
- Another screen opens at its top. New job is now called Reset current job. The buttons for French and Spanish are removed.
- Saved ECD and swab results list the surface equipment, casing shoe, shoe fracture gradient, SPP and target. The labels of the mud weight window do not touch each other.

CHANGES IN 0.14.2 (four points of the third independent review)
- Lost circulation: the lesson and the tool now say that they use different limits for the loss rate. The LCM pill warning above 30 lb/bbl speaks of ordinary LCM and mentions special mixed pills.
- Lesson 11: the calculation is now called Pull to free a stuck pipe, as on the Stuck pipe screen. Lessons 7, 8 and 13 explain the rounded rig value 8.33 against 8.345 in the tools.
- HOSTING.md no longer mentions the removed "Offline ready" text.
- No formula or constant of the calculations changed. Bumped service worker cache to dfapp-v0.14.2.

CHANGES IN 0.14.1 (Learning, small corrections)
- Graphs and calculations of the same lesson now give the same number: corrosion ring, production with skin, annular velocity.
- Solids control: settling times of the finest particles corrected. Contamination: soda ash is not used for cement.
- No formula or constant of the calculations changed. Bumped service worker cache to dfapp-v0.14.1.

CHANGES IN 0.14.0 (Learning, lessons 12 to 17)
- Six new lessons: Mud contamination, Lost circulation, Corrosion, Solids control, Hole cleaning, Formation damage and drill-in fluids. All 17 lessons are now in the app.
- No formula or constant of the calculations changed. Bumped service worker cache to dfapp-v0.14.0.

CHANGES IN 0.13.0 (Learning, lessons 7 to 11)
- Five new lessons: Testing water-based mud, What mud is made of, Water-based mud systems, Shale inhibition, Filtration and filter cake. 42 pages, 10 graphs, 15 calculations, 50 quiz questions.
- No formula or constant of the calculations changed. Bumped service worker cache to dfapp-v0.13.0.

CHANGES IN 0.12.0 (Learning, lessons 2 to 6)
- Five new lessons: Introduction to geology, Basic chemistry, Clay chemistry, Polymers, Rheology and hydraulics. 51 pages, 10 graphs, 16 calculations, 50 quiz questions.
- Every lesson now has its own graphs and calculations. The list shows the progress of each lesson, and the quiz leads to the next lesson.
- No formula or constant of the calculations changed. Bumped service worker cache to dfapp-v0.12.0.

CHANGES IN 0.11.0 (Learning)
- New Learning section under Other tools. First lesson: Functions of drilling fluids.
- 13 short pages with drawings (one moves), 2 graphs with sliders, 4 calculations with a worked example and new numbers to try, and a quiz of 10 questions.
- Works without internet. It never reads or changes a job. Pages read and the best quiz result are kept on the device.
- No formula or constant of the calculations changed. Bumped service worker cache to dfapp-v0.11.0.

CHANGES IN 0.10.2 (Fixes from the second independent review)
- The Mud Test form is now empty after saving a new test, so no reading of the last test can be saved with the next one.
- ECD works when the 10 s gel is as high as the 100 rpm reading. It then uses the 600 and 300 readings and says so.
- OWR: filling from a Mud Test without a retort clears the old oil and water and says why. Contamination no longer names the wrong Mud Test after the contaminant is changed.
- STALE: Contamination, OWR and Solids results are marked when a newer Mud Test has different values. An older test chosen on purpose is not marked, and the screen says that a newer one exists.
- STALE: a Stuck pipe or Lost circulation result is marked only when something its own card uses has changed. A planned mud weight typed on Hydraulics and ECD no longer marks results that did not use it.
- Solids: choosing a Mud Test clears what that test did not measure. The chosen test is remembered after closing the app. A chloride with the wrong basis for the mud type gives a warning.
- Contamination, OWR and Solids say which boxes came from which Mud Test, how old it is, and whether it was edited since.
- Values are stored while you type, so closing the app right after typing does not lose them. An open edit of a Mud Test goes on after closing the app.
- Swab and surge says when the casing shoe check was skipped because of wrong shoe depths.
- No formula or constant changed. Bumped service worker cache to dfapp-v0.10.2.

CHANGES IN 0.10.1 (Fixes from an independent review)
- Stuck pipe and Lost circulation take the mud weight from the latest Mud Test. A planned weight typed on Hydraulics and ECD no longer replaces it. Each card says which mud weight and pore pressure it used, and warns when the Mud Test is old.
- The latest Mud Test is the one with the newest test time. The test time and the form are cleared after saving and when another job is opened. A test time in the future is refused.
- A casing shoe TVD deeper than the TVD at TD gives a red STOP. Other shoe depths can be typed on Hydraulics and ECD. A shoe fracture gradient with no shoe TVD gives a warning.
- PV and YP that you typed stay when you correct the 600 or 300 reading. A YP below zero is not filled in.
- A Mud Test with PV and YP only, or with only one of the two low readings, now gives an ECD.
- STALE: Contamination and OWR results are marked when the Mud Test values they used are edited. Results that do not use an edited value are no longer marked.
- The amber ECD card counts the hole cleaning and swab and surge warnings too. STOP stays red on Results and bold in the PDF.
- A flow rate typed on Well is kept when the pump output changes; the strokes are calculated again.
- Larger Open, Delete, Edit and Use in solids buttons. No formula or constant changed. Bumped service worker cache to dfapp-v0.10.1.

CHANGES IN 0.10.0 (New design)
- New look, dark and light. One button at the top switches between them; Job setup has Light, Dark and Auto.
- The main result of Mud math and Hydraulics and ECD is on a large amber card. On a phone it comes first on the page. If there are warnings, the card says how many, and one tap goes to them.
- An icon on every tab and menu line. Other tools shows four tiles.
- No calculation and no saved job changed. Bumped service worker cache to dfapp-v0.10.0.

CHANGES IN 0.9.1 (Less typing)
- Mud Test: PV and YP fill themselves from the 600 and 300 readings. A warning shows if the readings are the wrong way round or YP is below zero. PV and YP saved in older tests are not replaced.
- Well and volumes: the pump rate can be typed as strokes per minute or as a flow rate. Hydraulics and ECD takes the flow rate from there; "Type another flow rate" is there when needed.
- No calculation changed. Bumped service worker cache to dfapp-v0.9.1.

CHANGES IN 0.9.0 (Fixes from the user's test run)
- Hydraulics and ECD takes the mud weight and Fann readings from the latest Mud Test, and the depth, TVD and casing shoe from Well and volumes. Nothing is typed twice. "Type other values" is there when needed; typed values always win.
- A new Mud Test marks results that used the older one STALE. Stuck pipe, Losses and hole cleaning use the same mud weight and readings.
- Well and volumes: new optional box, Casing shoe TVD. In a vertical well it is filled for you; in a deviated well the app asks and never guesses.
- "Mud samples" is now "Mud Test". The lab timers are removed.
- Stuck pipe, Lost circulation, Mud math and Reference & units are now under one tab, Other tools.
- Removed: the status chips on every screen, the C mark beside results, the built-in tables card, the note under Job label, the book references, and the old Learning mode (a new Learning section is planned; practice jobs already stored are not deleted).
- If a job cannot be saved, a "Not saved" message still appears. The backup reminder is on Results and export.
- Fixed: blank gaps on Stuck pipe and Lost circulation. The language choice is now on Job setup.
- No calculation changed. Bumped service worker cache to dfapp-v0.9.0.

CHANGES IN 0.8.2 (Fixes from an independent review)
- Fixed: Stuck pipe boxes and the mud sample time overwrote each other (since 0.7.0). It could stop Save sample, give a sample a wrong date, or mark stuck pipe results STALE. Check the date of any mud sample saved with 0.7.0 to 0.8.1.
- Fixed: with the bit off bottom, the soak pill pressure check now uses the bit depth, so STOP is not missed; the cuttings load in deviated wells is no longer too high; the ECD screen says that ECD at the bit is higher.
- Fixed: "auto" hints in Losses clear when the value they come from is cleared. Switching units is now saved for practice jobs too. Messages without fixed feet or double units.
- Bumped service worker cache to dfapp-v0.8.2.

CHANGES IN 0.8.1 (Clearer names)
- Losses and Stuck pipe: "Formation" is now "Pore pressure", and "Mud weight" is now "Current MW". In Losses, "Fill weight" and "Fill volume" are now "Light weight" and "Light volume". No calculation changed.
- Bumped service worker cache to dfapp-v0.8.1.

CHANGES IN 0.8.0 (Lost circulation)
- New screen, Lost circulation (tab "Losses"), with five tools from the mud manual, Chapter 14:
  How bad is the loss: loss rate, class, LCM concentration and size, the manual's order of steps, and how long the spare mud lasts.
  Mud weight the zone can hold: from the static mud level, or from the light fluid used to fill the annulus. STOP if the bottom of the hole falls to the formation pressure.
  LCM pill: granular, fibre and flake with sacks, volume to cover the zone, strokes with the pipe pulled back, bridging size from permeability.
  Soft plug: diesel and bentonite for water mud, organoclay in water for oil mud.
  Squeeze limit: the lowest of the manual table, the overburden and the fracture gradient.
- Not included: cement plugs and blind drilling, which need an approved program.
- Bumped service worker cache to dfapp-v0.8.0.

CHANGES IN 0.7.1 (Stuck pipe tab)
- The tab "Hole" is now "Stuck pipe". The card for differential sticking is now called Pull needed, and buttons at the top jump to each of the four tools. No calculation changed.
- Fixed: the title at the top of this screen showed "undefined".
- Bumped service worker cache to dfapp-v0.7.1.

CHANGES IN 0.7.0 (Stuck pipe, and a safer ECD)
- ECD: in annular flow just above the change from laminar to turbulent, the app now uses the higher (laminar) friction. ECD, swab and surge, and hole cleaning follow. ECD no longer falls when the flow rate rises. A note gives the value of the manual's printed formula. Laminar and fully turbulent results are unchanged.
- Results saved earlier with turbulent annular flow show STALE, with a note to save them again. Other saved results are not affected.
- New screen, Hole problems (tab "Hole"), with four stuck pipe tools from the mud manual, Chapter 15:
  Likely cause: the manual's four-question worksheet and first actions.
  Free point from pipe stretch, for vertical wells and strings with more than one pipe size. It uses the steel area of the pipe body. The manual's example uses the nominal weight with tool joints, which gives a point about 11 % deeper for 4 1/2 in. 16.60 lb/ft pipe; that value is shown beside it when the weight is known.
  Differential sticking: overbalance, contact width from the cake thickness, and the pull needed as a range.
  Soak pill: pill, mud behind, strokes, additive drums, soak time, and the loss of bottomhole pressure with a light pill. STOP if it falls to the formation pressure.
- Not included: the U-tube technique and acid pills. They need an approved program.
- Bumped service worker cache to dfapp-v0.7.0.

CHANGES IN 0.6.5 (Hole cleaning rating: Good, Fair, Poor)
- Hole cleaning is now rated Good, Fair or Poor at every inclination, for the well and for each interval. "Not judged" is removed.
- Inclined hole (above 10 degrees) uses the critical transport velocity of Larsen, Pilehvari and Azar (1997): ROP, cutting size, mud weight, PV, YP, hole and pipe size, angle. It gives the velocity needed, the flow rate needed, the maximum ROP and an estimated cuttings bed.
- The method was built from tests at 55 to 90 degrees. From 30 to 55 degrees the app uses the most severe angle factor; from 10 to 30 degrees the method is extended below its test range and says so.
- New optional inputs: kick-off depth (the hole above it is rated as vertical) and pipe RPM (below about 50 RPM above 30 degrees, the rating cannot be better than Fair).
- The Fair limit, a bed of up to 10 % of the annulus, is a working limit of this app, not a standard.
- New ECD warning: the manual's friction formula drops suddenly where annular flow turns turbulent, so ECD can be shown too low. The app now shows the higher possible value. The ECD number itself still follows the manual.
- Vertical results are unchanged from 0.6.4.
- Bumped service worker cache to dfapp-v0.6.5.

CHANGES IN 0.6.4 (Hole cleaning)
- New optional card on the Hydraulics and ECD screen: enter ROP, cutting size, thickness and SG. It uses the well, mud weight, flow rate and Fann readings already entered.
- Gives, for every annulus interval: annular velocity, transport ratio and cuttings concentration. Also slip velocity, the minimum flow rate for 5 % cuttings and 50 % transport, the maximum ROP at the present flow rate, ECD with cuttings, and the low-shear yield point check.
- Method: mud manual Chapter 20B (Walker and Mayes). It is for vertical sections. From 10 to 30 degrees it warns; above 30 degrees it does not judge the cleaning and hides the flow and ROP limits, because cuttings form beds.
- ECD with cuttings is a separate line. The existing ECD result is unchanged.
- Bumped service worker cache to dfapp-v0.6.4.

CHANGES IN 0.6.3 (Contamination treatment)
- New Mud math tab, Contamination, for water-based mud: cement or lime, gypsum or anhydrite, carbonate or bicarbonate, magnesium, and hydrogen sulfide. Gives the dose, total and sacks, with purity.
- Method: mud manual Chapter 4C. Factors are calculated from molar masses because Tables 2 and 3 of the manual contain misprints. The two carbonate examples on pages 4C.12 and 4C.13 are reproduced.
- Carbonate: the pH decides between lime (below 10.3), lime and gypsum (10.3 to 11.3) and gypsum (above 11.3); 1,200 mg/l carbonate is left in the mud. Calcium: 150 mg/l is left. Both can be changed.
- SAPP for cement uses 1.498 lb per lb of excess lime (chemistry); the printed 1.150 is shown beside it.
- Refuses oil-based and synthetic mud, and does not run without the active volume. Not included: caustic soda or lime needed to raise the pH, and carbonate from Pf and pH charts (enter the measured carbonate).
- Bumped service worker cache to dfapp-v0.6.3.

CHANGES IN 0.6.2 (PDF without the print service)
- The PDF button now creates the PDF file in the app and downloads it. It no longer opens the device print dialog, which crashed on an Android phone ("Print Spooler keeps stopping"). To print, open the PDF.
- Job setup shows the app version.
- Bumped service worker cache to dfapp-v0.6.2.

CHANGES IN 0.6.1 (Bromide and formate brines)
- Brine and Weight-up now offer sodium bromide, potassium bromide, calcium bromide, sodium formate and potassium formate, also on Reference & units.
- These are supplementary tables, not from the mud manual, and are marked so on screen, in saved results and in exports. NaBr, KBr and sodium formate (to 40 % w/w) were checked against the Laliberte (2009) density model. Potassium formate (1 to 67 %) is calculated from that model. CaBr2 is confirmed by supplier sheets at 52 % only and is marked TYPICAL.
- Crystallization points of these brines are TYPICAL: confirm with the supplier certificate or a lab test. None is given for potassium formate.
- Not offered: cesium formate and zinc bromide blends (no reliable table). No extrapolation above the table range.
- Fixed: the "density is outside the table range" message now follows the chosen units.
- Bumped service worker cache to dfapp-v0.6.1.

CHANGES IN 0.6.0 (Unified units: US and Hybrid)
- Job setup, Units: choose US oilfield or Hybrid. In Hybrid each quantity has its own unit (length, diameter, volume, density, pressure, gradient, flow, velocity, capacity, pump output, concentration, mass, temperature, yield point, power). "Set all to metric" gives an all-metric app. The choice is kept on the device.
- Applies to typed values, results, messages, drawings, saved records, Excel and PDF on every screen. US mode shows the same numbers as 0.5.2.
- Display and typing only: the job file, stored values and calculations stay in oilfield units, so old jobs open unchanged and a unit switch never makes a result STALE.
- A saved result keeps the units it was saved in. Nozzles stay in 1/32 in. (mm shown beside), nominal pipe sizes in inches, pipe weights in lb/ft. "The working" stays in oilfield units and says so.
- New test: node source/tests/units.js compares every number on every screen, US against metric.
- Bumped service worker cache to dfapp-v0.6.0.

CHANGES IN 0.5.2 (Pilot Test safety label)
- Pilot Test results now carry the "Engineering calculation for review, not an approved procedure" label.
- Bumped service worker cache to dfapp-v0.5.2.

CHANGES IN 0.5.1 (Pipe Slug weighting material selector)
- Updated Pipe Slugging tab to support any dry weighting material (Barite, Hematite, Calcium carbonate, or Other solid custom SG) with "Weighting material SG (for building slug)" label, matching pack selector, and material-aware slug build rows.
- Bumped service worker cache to dfapp-v0.5.1.

CHANGES IN 0.5.0 (Pipe Slugging, OBM OWR/WPS Adjust, Pilot Test, 6-Speed Mud Lab + Timers, Shoe TVD & SVG Visuals)
- Added Pipe Slugging tab in Mud math (DF.pipeSlug): forward (slug volume from desired dry pipe) and reverse (dry pipe from slug volume), hydrostatic drop, U-tube pit gain, total surface gain, barite needed to build slug, and one-tap pull of top drill pipe ID from Well screen.
- Added OBM / SBM OWR & WPS Adjustment tab in Mud math (DF.adjustOWR): exact base oil volume to raise OWR or water/CaCl2 brine volume (with CaCl2 mass & sacks via mud manual Ch. 11 polynomial) to lower OWR, final retort breakdown, estimated final MW, and one-tap fill from latest sample.
- Added Pilot Test Converter tab in Mud math (DF.pilotTest): standard 350 mL API lab barrel (editable) for dry additives (g -> lb/bbl, kg/m3, total sacks) and liquid additives (mL -> % v/v, gal/bbl, L/m3, total drums).
- Upgraded Mud samples (API RP 13B-1 / 13B-2): added 6-speed Fann dial readings (600/300/200/100/6/3) with auto-derived PV/YP/AV/LSYP (fed directly into Hydraulics without estimating R100), funnel viscosity, 30-min gel, API & HTHP fluid loss, filter cake, pH, Pf/Mf/Pm(Pom) with live Excess Lime (WBM 0.26*(Pm - Fw*Pf), OBM 1.295*Pom), Ca2+, sand content, depth MD, and interactive Lab Countdown Timers (10 s gel, 10 min gel, 30 min API FL).
- Added Casing Shoe TVD check (Shoe MD, Shoe TVD, optional Shoe FG) on Hydraulics & ECD and Swab & Surge (auto-fill Shoe MD from deepest casing/liner, computes annular loss to shoe, Shoe ECD, Shoe Swab/Surge EMW, and fracture margin warning).
- Added zero-dependency inline SVG engineering visuals: Wellbore & Drill String Schematic on Well and volumes, and Mud Weight Window chart (PP / Swab / MW / ECD / Shoe / Surge / FG) on Hydraulics and ECD.
- Bumped service worker cache to dfapp-v0.5.0.

CHANGES IN 0.4.1 (Multi-Job Manager, Dark Mode, Reference & Unit Converter, Tier-0 Audit Fixes)
- Added Multi-Job Local Manager on Job setup: save, switch, add, clone, and delete multiple jobs/hole sections per workspace in IndexedDB (Field and Practice workspaces stay strictly isolated; backwards-compatible with single-job storage).
- Added Dark / Night-Tour Mode (Light / Dark / Auto toggle in top bar, persisted in prefs, print-to-PDF forced clean white).
- Added Reference & units screen (app6.js): instant Oilfield Unit Converter (Density + hydrostatic psi/ft, Volume, Length, Pressure, Mass, Concentration including g/350 mL pilot, Flow rate, Temperature), searchable mud manual + [API] Pipe/Casing/Collar/Hole tables with capacity & displacement, and browsable mud manual Salt/Brine tables (Tables 10, 11, 13, 15, 16).
- Tier-0 code-audit fixes:
  - Fixed saveSwab() to use dedicated swabSnapshot (excluding circulating flow rate q and bit nozzles) so changing pump rate no longer falsely marks saved Swab & Surge results STALE.
  - Wired active mud type (oil/synthetic) into DF.dilution so OBM OWR/salinity warnings display automatically.
  - Exposed DF.unweightedLGS as an "Unweighted freshwater mud check" card on the Water-based Solids screen.
  - Cleaned up stale "oil-based solids draft" copy and HOSTING.md cache reference.
- Bumped service worker cache to dfapp-v0.4.1.

CHANGES IN 0.4.0 (Bit Nozzle Optimizer + Swab & Surge — mud manual Ch. 5 pp. 5.27–5.31)
- Added Bit Nozzle Optimizer (DF.optimizeNozzles) on the Hydraulics and ECD screen: supports 2–8 jets and four goals (Target ΔP bit, 65% of SPP for Max HHP, 50% of SPP for Max Impact Force, or Available = SPP − parasitic losses), lists top 5 closest 1/32 in. nozzle combinations with TFA, ΔP, %SPP, jet velocity and HSI, one-tap "Use" button to apply a combination, and mud manual p. 5.27–5.29 advisories (jet velocity 250–450 ft/s, small nozzle < 10/32 in. LCM plugging risk).
- Added Swab and Surge tripping pressure module (DF.swabSurge, mud manual pp. 5.30–5.31): peak pipe speed 1.5x average, explicit open-end vs. closed-end choice (never assumed), per-interval Power Law annular velocity and pressure drop, Swab/Surge EMW and BHP, optional pore-pressure / fracture-gradient margin warnings, minimum safe trip time (sec/stand) solver, independent Save to results with STALE tracking, and works even when mud pumps are off.
- Expanded source/tests/run.js and source/tests/ui.js for Bit Nozzle Optimizer and Swab/Surge.
- Bumped service worker cache to dfapp-v0.4.0.

CHANGES IN 0.3.3 (Table 7a cross-check, verified p. 5.24 surface cases & critical velocity, Hydraulics live refresh, expanded tests)
- Verified mud manual p. 5.24 surface equipment table (Cases 1–4: 2,600 / 946 / 610 / 424 ft eq. of 3.826 in. ID pipe) against PDF page image; removed the pending-verification flag and noted top drives have no standard case.
- Verified mud manual p. 5.22–5.24 critical velocity equations against PDF page images (documenting the manual's misplaced equation blocks and old lb·s^n/100 ft² constants 38,727 / 25,818 vs poise constants 8,485.8 / 5,657.2) and added exact Re = 2,100 critical velocity (Vc, ft/min) and critical flow rate (Qc, gpm) to every annular and drill-string interval on Hydraulics and ECD.
- Added Table 7a triplex pump output cross-check (DF.pumpTable7aCheck) in the Pump card on Well and volumes: displays live 100% formula output and efficiency-adjusted output, and explicitly warns when stroke = 9.5 in. that the mud manual Manual p. 9.13 printed 9.5 in. column is ~2.6% low and matches a 9.25 in. stroke (likely manual misprint).
- Fixed Hydraulics and ECD live input-card refresh: "Measured depth (from Well screen)" now displays MD immediately even when the Well pump is blank, and live-updates along with flow-rate override, bit-diameter and Cd badges/placeholders during typing.
- Expanded source/tests/ui.js with Hydraulics and ECD (app5.js, V3-2 to V3-5, critical velocity, blank pump + override, TVD > MD guard, sample fill, working, STALE, mobile layout), BHA tools, [API] pipe/casing sizes, and Table 7a cross-check coverage, plus matching engine tests in source/tests/run.js; switched test temp/file paths to cross-platform os.tmpdir() and pathToFileURL().
- Bumped service worker cache to dfapp-v0.3.3.

CHANGES IN 0.3.2 (Expanded pipe/casing/BHA tables + Hydraulics custom-entry fix)
- Added 27 common API Spec 5CT casing/liner sizes (including 7 in. 29 lb/ft ID 6.184 in., 7 in. 20 lb/ft ID 6.456 in., 9 5/8 in. 32.3 lb/ft ID 9.001 in., etc.), 9 common API Spec 5DP drill pipe sizes, 7 drill collar sizes, and 8 open-hole sizes (including 26, 28, 36 in.). Original mud manual rows remain first in exact order; added rows are grouped and marked [API].
- Added MWD / LWD tool, Mud motor / RSS, and Stabilizer / Jar / Sub to the Drill string type dropdown with OD presets, optional tool label, and vendor ΔP warning (both on the Well screen and automatically on Hydraulics and ECD).
- Fixed Hydraulics and ECD UX when Well data is incomplete or custom entries are used: shows exact missing-field error + "Go to Well and volumes" button instead of the generic "supply annular segments" message, and allows Flow rate override (gpm) to run even if pump liner/stroke on Well setup is incomplete.
- Bumped service worker cache to dfapp-v0.3.2.

CHANGES IN 0.3.1 (Aligned to docs/V3_TEST_CASES.md)
- Hydraulics aligned to mud manual Chapter 5 / API RP 13D 3rd Ed. formulas:
  - Constants: 24.48 (velocity), 15.467 (Re), 92,916 (pressure loss), 0.3208 (jet velocity), 1,714.3 (hp for bit and system), 1,930.4 (impact force), 1.273 (4/pi), 0.052 (hydrostatic), 12,031 (bit), Cd 0.95 default.
  - Rheology: Kp = 5.11 x R600 / 1022^np and Ka = 5.11 x R3 / 5.11^na (poise); laminar/turbulent cutoff at Re = 2,100 with warning within 10% (1,890 to 2,310).
  - Added optional surface equipment connection cases 1 to 4 (2,600 / 946 / 610 / 424 ft eq. of 3.826 in. pipe, manual p. 5.24; pending page-image check).
  - Added impact force per in2, % of total pressure at bit, HSI > 5.0 hp/in2 advisory, and bit pressure < 65% advisory.
  - "Fill from latest sample" now also estimates R100 (= R300 - 2/3 PV) and uses initial gel as R3 when available.
- Replaced draft V3 tests in source/tests/run.js with exact V3-1 to V3-5 spec tests (Col A and Col B tolerances).
- Bumped service worker cache to dfapp-v0.3.1.
- Noted mud manual Table 7a cross-check finding: 14 of 17 values in the 9.5 in. stroke column are ~2.6% low and match 9.25 in. stroke (likely manual misprint).

CHANGES IN 0.3.0 (Version 3: Hydraulics and ECD)
- Added TVD at TD input on the Well and volumes screen (validated against MD: TVD > MD stops with a clear message; volumes always use MD).
- Added the Hydraulics and ECD screen (Power Law only, API RP 13D / mud manual Chapter 5; no Bingham):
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
- Well and volumes screen using mud manual Tables 2 to 6 (casing, liner, open hole, drill pipe, HWDP, drill collars, tubing).
- Capacities (1029.4 divisor), annular volumes, pipe displacement, trip/run operations (open/closed end, dry/wet), pill spotting, triplex pump output (4117.66 divisor, 96.5% default, 0.1194 bbl/stk reference), surface volume/rectangular pits, optional tool-joint correction (OFF by default).
- Pack follows the weighting agent (barite 1.5 MT, hematite 1.5 MT, calcium carbonate 1 MT, user bag size for Other solid).

CHANGES IN 0.1.5 and earlier (Version 1)
- Oil-based and synthetic solids analysis (mud manual Chapter 11, CaCl2 single-salt method; whole-mud chloride).
- Water-based solids analysis (mud manual Chapter 9, NaCl saltwater curve; filtrate chloride, bentonite/drill solids with guards).
- Weight-up (4 dry agents and 5 salts from Tables 10, 11, 13, 15, 16), dump and weight, dilution, mixing two muds, brine tables.
- SHA-256 checksum over RFC 8785 canonical JSON with pure-JS fallback (sha256Js).
- Content security policy (connect-src 'self') and stale-while-revalidate offline cache.

PRIVACY
All calculations run on the device. Nothing you enter is sent anywhere, and the page makes no requests to other addresses
(no analytics, fonts, CDN or third-party scripts). A content security policy (connect-src 'self') enforces this. The host only
serves the files. Data moves only when you export a file and send it yourself.

LIMITS OF THIS BUILD (read before relying on it)
- Engineering calculations for review, not an approved procedure. Check against the approved program.
- Hydraulics are Power Law quick estimates (API RP 13D / mud manual Ch. 5). They exclude hole eccentricity, pipe rotation, downhole temperature/pressure, and tool-joint/MWD/motor pressure drops. Surface equipment is included only when a case is chosen. The ECD with cuttings is on the Hole cleaning card.
- Bingham Plastic is not included (no Bingham source in the manual).
- Oil-based solids assume all chloride is CaCl2 (no NaCl-CaCl2 binary method yet). Neither API RP 13B-1 nor 13B-2 is implemented yet.
- The Reference unit converter and the manual's own notes keep their printed units. Cementing volumes are not built.
- Many jobs can be kept on one device. Export the job file to keep a backup copy; browser storage can be cleared by the device.
- English only. The lessons use US oilfield units. Excel export holds values, not formulas. PDF is an A4 file made in the app; letters outside the Latin alphabet print as "?".

SOURCES
Salt tables: published mud engineering manual, Chapter 9, Tables 10, 11, 13, 15 and 16, 20 C, 100% purity.
Pipe/casing/hole tables: published mud engineering manual, Chapter 9, Tables 2 to 6.
Hydraulics: mud manual Chapter 5 (API RP 13D 3rd Ed., Power Law; Cd 0.95, 12,031, 1,714.3, 0.052, Re 2,100 cutoff).
Table 7a cross-check: mud manual, p. 9.13 (PDF p. 280); 9.5 in. stroke column matches 9.25 in. stroke (14 of 17 rows flagged).
Constants: 8.345 lb/gal per kg/l, 42 gal/bbl, 0.45359237 kg/lb, 0.158987294928 m3/bbl, 1029.4, 4117.66, 5.6146 ft3/bbl.
