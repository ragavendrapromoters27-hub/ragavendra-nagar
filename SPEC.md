# Sri Ragavendra Nagar: 3D Site Map Spec

> **What this is.** A reusable spec for an interactive 3D site map of a plot layout (DTCP / RERA
> style residential layouts). Buyers can find a plot, see its size, facing and status, view it on a
> satellite map, and enquire on WhatsApp. Leads go to a Google Sheet.
>
> **How to use it.** Copy this file into a new, empty repo as `SPEC.md` (or point `CLAUDE.md` at it).
> Then run the **kick-off** in section 0 *before writing any code*. Every client-specific value
> (names, numbers, colours, GPS, plots, texts) comes from the client's data. None of it is in this file.
>
> Distilled from a finished v1 build: Vite + Three.js, data in JSON, leads to Google Sheets, hosted on Vercel.
> Section 14 lists what changed during that build and why.

---

## 0. Kick-off: ask these first

**For Claude:** before you scaffold anything, do these five steps in order, in the new repo's copy of this file:
1. Ask the **6 questions** in 0.1 with the question tool (up to 4 per call, so 2 rounds: Q1–Q4, then Q5–Q6),
   recommended option first.
2. Send the user the **15-item client checklist** in 0.2, marking which items this project needs.
3. Fill the **13-row answers table** in 0.3.
4. Run the **completeness gate** in 0.4. Do not write code until it passes.
5. As soon as the layout PDF (C1) and the plot sheet (C2) arrive, make the **confirmation workbook** in 0.5 (a local
   Excel file), send it for confirmation, and do not start M1 until it comes back confirmed.

Build only what was chosen.

### 0.1 Questions (6)

| # | Question | Options (recommended first) |
|---|---|---|
| Q1 | **Where does the site's project data come from?** | **A. Project Intake Google Sheet**, imported at build time (section 9.2) · B. JSON files edited by hand · C. Excel intake file + import script (the v1 way) |
| Q2 | **Which views?** | **A. 3D layout + Map View** (Google photorealistic 3D, with a 2D satellite fallback) · B. 3D layout only (no Google key or billing) · C. Map View only |
| Q3 | **Where is plot booking status kept?** | **A. `plot-status.json` in the repo**: we edit it and redeploy, and git history is the record (v1) · B. **Google Sheet, published by a button**: the client edits a Status tab and taps *Publish*, which triggers a Vercel rebuild · C. **Google Sheet, live**: the site reads the sheet at load, with no deploy (section 9.3) · D. No status (hide the Status mode) |
| Q4 | **How are leads captured?** | **A. Plot card goes straight to WhatsApp** (every tap counted anonymously); names and numbers are collected only by the **Offers form** → Google Sheet via Apps Script (current v1) · B. Skippable form before WhatsApp on the plot card too · C. Required form before WhatsApp · D. No form at all |
| Q5 | **Optional extras** (multi-select; the full list is in the table below) | E1–E12 |
| Q6 | **Layout drawing format?** | **A. Vector PDF exported from CAD** (the trace pipeline works) · B. DWG/DXF · C. Scanned image only (manual trace, slower) |

**Q5 extras: every optional feature in the code up to now.** The question tool shows at most 4 options, so ask Q5 as
"All of v1's extras (recommended)" / "Choose one by one" / "None". With "one by one", follow with multi-select
questions of up to 4 extras each.

| # | Extra | What it is | Needs checklist item |
|---|---|---|---|
| E1 | Offers | Offers button + offer-mode lead form, offers ticker (with pictures) on both loading screens, optional offer banner at the top of the Details panel | C13 |
| E2 | Promo badge | small round headline badge (e.g. a buy-back or discount) in the opening view, big badge on a tap | C14 |
| E3 | Highlights | star button → features of the layout with icons | C10 |
| E4 | Locality | pin button → nearby places by topic, colour-coded | C9 |
| E5 | Custom landmarks | promoter's chosen places (IT park, colleges, toll, station) with icons and travel-time arrows | C12 |
| E6 | Instagram button | footer button to the Instagram page | C4 |
| E7 | Real neighbourhood | wind turbines, roads, railway, power lines, water, villages from OpenStreetMap | C3 |
| E8 | Entrance arch + compound wall | branded arch with sign text, wall in brand colours | C1, C7 |
| E9 | Ground-height grid | Map View model follows a sloping site | C3, C5 |
| E10 | Local language | local-language name in the title and address line in the Details panel | C15 |
| E11 | Street View panel | nearest Google Street View photo (built, no button in v1) | C5 |
| E12 | Orbit chip | auto-rotate camera chip (built, no chip in v1) | none |

Not extras: contact rows (call, email, website, Facebook, office) appear when their data is given, and the logo can be
switched off with `logo: false`. `scene.plotHouses` is in v1's `project.json`, but nothing reads it, so leave it out.

**Fixed defaults (not asked; change only if the user raises them):**
- Analytics: Vercel Web Analytics + the leads sheet's Summary tab.
- Web address: `<project>.vercel.app` on a Vercel **Pro** team (commercial use). A custom domain only on request (also Pro).

### 0.2 Client checklist (15 items)

Send this to the user as a list, showing only the items this project needs; tick items off as they arrive.

| # | Item | Needed when | Status |
|---|---|---|---|
| C1 | Approved layout drawing (vector PDF or DWG) and the approval letter (number and year) | always | ✓ redrawn plan `review/plan.pdf` (used); signed DTCP plan on file, reference only |
| C2 | Plot table: plot no., area (sq.ft), facing, side dimensions, abutting road width, corner yes/no (Intake Sheet `Plots` tab if Q1 = A) | always | ✓ `review/plot-sheet-confirmed.csv` |
| C3 | GPS of 2–4 boundary corners, far apart (or a site visit, or we mark them with `?calibrate`) | Q2 = A/C, or E5, E7, E9 | ✓ 4 corners; check on satellite |
| C4 | WhatsApp number for enquiries, plus call number, contact person, email, website and socials (Instagram URL for E6) | always | ✓ one number for everything: 94433 20671 |
| C5 | Google Cloud project with **Maps JavaScript API** + **Map Tiles API**, billing on | Q2 = A/C, or E9, E11 | later |
| C6 | Gmail account that will own the leads sheet, and the email address(es) for lead alerts | Q4 = A/B/C | n/a: client wants no leads sheet |
| C7 | Logo (square PNG, 512 px), brand colours, preferred `<project>` name for the web address | always | part: we make the logo from blue / green / yellow; web address later |
| C8 | Texts for the Details tabs: Layout and Rules (or approval to draft them from the approval documents) | always | later: draft for approval |
| C9 | Locality list: nearby schools, transport, hospitals, temples, nature, workplaces (names, distances optional) | E4 | ✓ form + brochure |
| C10 | Highlights: the layout's selling features (e.g. EB line, water, black-top roads, avenue trees, parks, solar lights) | E3 | ✓ form amenities |
| C11 | Starting status list, and **the one person** allowed to send or make status changes | Q3 = A/B/C | part: list ✓, person to name |
| C12 | Custom landmarks: name, GPS from Google Maps, type (office/IT, college, toll, station), which are "major", short phone names, fixed travel times if needed, map places to hide | E5 | part: names ✓, GPS needed |
| C13 | Current offers: badges (each with a picture: registration, gold, phone, gift…) and the offer banner text | E1 | n/a for now |
| C14 | Promo badge wording (value, two short lines, terms for the *), approved by the client in writing | E2 | n/a for now |
| C15 | Local-language name and address line | E10 | n/a for now |

### 0.3 Answers (13 rows; fill in per project)

| # | Item | Value | Status |
|---|---|---|---|
| A1 | Client / promoter | Ragavendra Promoters (contact: Sathesh) | ✓ |
| A2 | Layout name / local name | Sri Ragavendra Nagar / Tamil name not given | ✓ |
| A3 | Approval line | DTCP Approved No. 182/2012 (20-12-2012) | ✓ (letter still to come) |
| A4 | Q1 data source | Intake form S261223-82B4DF + plot details sheet, written to JSON (15 plots) | ✓ |
| A5 | Q2 views | A. 3D layout + Map View | ✓ |
| A6 | Q3 status source | A. `plot-status.json` in the repo | ✓ |
| A7 | Q4 lead capture | A. Straight to WhatsApp (94433 20671); no leads sheet, so no sheet logging of taps | ✓ |
| A8 | Q5 extras (E-numbers) | E3, E4, E5, E7. E1, E2, E6, E10 wait for client data | ✓ |
| A9 | Q6 drawing | A. Vector PDF, but a redrawn schematic, not CAD | ✓ |
| A10 | Analytics | Vercel Web Analytics (fixed default) | ✓ |
| A11 | Web address | `ragavendra-nagar.vercel.app` (looked free on 25-12-2026), Pro team | ✓ |
| A12 | Intake Sheet ID | not used (no Intake Sheet import) | n/a |
| A13 | Leads Sheet owner | no leads sheet (client, 25-12-2026) | n/a |

Status values: **✓** filled · **later** (the user said it comes later) · **n/a** (not needed for this project).

**Open items** (anything marked *later*, with the milestone that needs it):
- **Built 25-12-2026:** M1-M3 done. Map View code is in place but untested until C5 (key) arrives. Client to approve: logo, Rules text, Locality list.
- **M1:** a metal shed appears to stand on plot 15 in the September 2026 drone photos: is it being removed?
- **M3:** C8 Details texts; C12 landmark GPS
- **M4:** C5 Google Maps key with billing
- **M5:** C11 person who sends status changes

**Client decisions** (from the workbook returned 25-12-2026):
- Plot numbers 10-15 (not the brochure's 2-7). Excel had turned the answer into a date (Oct 2015).
- Plots 1-9 are covered by 182/2012 and shown as sold.
- Plot 11: east side 30 ft; 1,703.5 sq.ft stays. Plot 15: 3,168 sq.ft / 7.27 cents.
- Sold plots 6, 7, 8: use the drawn sides. Plot 7's "7 cent" answer fits none of its figures, so we use the drawn area (1,737.5 sq.ft, 3.99 cents); client says sold plots are not important.
- Main road shown as 24 ft ("24 ft Road", client's instruction, December 2026; the plan and sheet say 23 ft); north-south road 30 ft ("30 ft Road").
- Entrance on the west: 10.691837, 77.006856 to 10.691834, 77.00690.
- Project details all marked ok. No Tamil name, no RERA number.

**Data source rule (decided 25-12-2026):** do NOT take plot details, plot numbers or road details from the signed DTCP
plan (`review/dtcp-approved-182-2012.pdf`). Use `review/plot-sheet-confirmed.csv` (client's sheet + workbook answers) and the
outlines in `review/plan.pdf`. The DTCP plan is kept for reference only.
- Known difference, for reference: plots 1-7 are outside the boundary on that plan. Until the client sends an approval for
  them, their plot cards leave out the "DTCP approved" text; the approval line stays in the header.

### 0.4 Completeness gate: re-ask with a micro-checklist

Before writing any code, and again at the start of each milestone:

1. From the answers to Q2–Q5, work out which of C1–C15 this project needs (the *Needed when* column).
   All 13 rows of 0.3 are always needed, except A12 when Q1 ≠ A and A13 when Q4 = D.
2. Check each needed item. It is **missing** if it is empty, still `[ ]`, or unusable. Examples of unusable:
   - a WhatsApp number without the country code
   - only one GPS corner
   - a drawing that is a photo when Q6 = A
   - a landmark without lat/lng
3. For every missing item, ask a **micro-checklist**: one short question per item, up to 4 per question-tool call.
   Name the item and its number (e.g. "C3 – GPS of the boundary corners"), and offer:
   - **Paste / attach it now**
   - **Client will send it later**
   - **Not needed for this project**
4. Record each answer in 0.2 / 0.3 (✓, *later* or *n/a*). Put every *later* item under **Open items**, with the
   milestone that needs it. Repeat steps 2–4 until nothing is missing.
5. **Do not start a milestone while an item it needs is missing or *later*:**
   - M1 needs C1, C2, C4, C7, A1–A9 and the **confirmed workbook** (0.5)
   - M2 needs C1, C2
   - M3 needs C8 plus the items of the chosen extras
   - M4 needs C3, C5
   - M5 needs C6, C11, A12, A13
   - M6 needs A11

   Say which item is blocking, and ask for it again.

### 0.5 Before you start: confirmation workbook (layout PDF + plot sheet → local Excel)

The drawing and the client's plot sheet never agree completely (v1: about 1 plot in 4 had something to check: a side
typed wrong, an area that doesn't match its own sides, a facing spelled two ways, a blank status). Find all of it
**before** the build, in one Excel file that the developer / promoter goes through and confirms, instead of
discovering it plot by plot after launch.

**Inputs**
- the layout PDF (C1, exported from CAD): plot outlines, plot numbers, side figures (`45'`, `38'-6"`), road labels
  (`30' WIDE ROAD`), common-use labels and areas, the title block (approval no., extent, total plots)
- the client's plot sheet (C2): the Intake Sheet `Plots` tab, or their own Google Sheet / Excel, downloaded as CSV
  (`https://docs.google.com/spreadsheets/d/<id>/export?format=csv&gid=<tab gid>`)

**Output:** `review/<project>-confirmation.xlsx`, **local only**. It holds client data, so `.gitignore` has
`review/`, `*.xlsx`, `*.xls` and `~$*` (the lock file Excel leaves while the file is open, which otherwise breaks
`git add -A`). Send it to the client directly (WhatsApp / email), never through the repo.

**Made by** `tools/review/confirm.mjs <plan.pdf> <sheet.csv>` (`npm i --no-save pdfjs-dist@4.10.38 xlsx`). It runs
after the trace (`tools/cad-import/` → `layout.json`) and the side figures (`tools/cad-sides/` → `plot-sides.json`)
and reuses their readers, so the workbook and the site use the same numbers.

**Sheets**

| Sheet | What it holds |
|---|---|
| `Read me` | what to do (fill only the ✎ columns, send it back), source file names and dates, and the reading rules below |
| `Summary` | plots on the drawing / in the sheet / in both / only in one; count per problem type; count per status; total area from the drawing vs the sheet; open items (C1–C15 still *later*) |
| `Project` | one row per project fact: name, local name, promoter, approval no. and year, extent (acres), number of plots, entrance, north. Columns: `Item \| From the drawing \| From the client \| ✎ Confirmed value \| ✎ Remarks` |
| `Plots to confirm` | only the plots with at least one problem, worst first (columns below) |
| `All plots` | every plot, same columns, so the client can check any plot |
| `Roads` | `Road \| Width on the drawing (ft) \| Width in the sheet (ft) \| Plots on it \| ✎ Confirmed width \| ✎ Name to show` |
| `Common use` | `ID \| Label on the drawing \| Area (m², sq.ft, cents) \| Use \| ✎ Confirmed use \| ✎ Show as (park / temple / shop / open)` |
| `Not matched` | plot numbers only in the sheet or only on the drawing, duplicate plot numbers, side figures on the PDF that could not be placed on a plot |

**Plot columns** (`Plots to confirm` and `All plots`):
`Plot | Problems found | Sides – sheet | Sides – CAD plan | Sides – drawn (ft) | Area sq.ft – sheet | Area cent – sheet |
Area – from sheet sides | Area – from CAD sides | Area – drawn shape | Facing – sheet | Facing – drawing | Corner – sheet |
Corner – drawing | Front road – sheet | Front road – drawing | Status – sheet | ✎ Correct sides | ✎ Correct area sq.ft |
✎ Correct facing | ✎ Status | ✎ Remarks`.
A ✎ cell left empty means "the sheet is right".

**Checks** (each one becomes a short phrase in *Problems found*):

| Problem | Rule |
|---|---|
| Plot not on the drawing / not in the sheet | plot number in only one of the two; duplicates |
| Sides not readable | a side that is not a number (or `n.5` / `n.6`) |
| Sides differ from the CAD plan | any side more than 0.5 ft from the plan's figure (*small* ≤ 2 ft, *big* > 2 ft) |
| Side count differs from the drawing | the sheet gives 4 sides, the drawn plot has 5 (corner cut) or 3; or a tapered plot where the sheet repeats one side |
| Sides don't fit the drawn shape | best fit (same order around the plot, any start and direction) still more than 2 ft out on a side |
| Area doesn't match its own sides | sheet area vs area from the sheet's sides, more than 2 % |
| Area differs from the drawing | sheet area vs the drawn shape, more than 10 % (area from the CAD sides: more than 5 %) |
| Cents don't match | sheet cents vs sq.ft ÷ 435.6, more than 0.01 |
| Area blank | sq.ft or cents missing |
| Facing spelling | anything other than North / East / South / West (or their pairs) written one way |
| Facing differs from the drawing | the sheet's facing has no road edge of 3 m or more on the drawing |
| Corner differs | sheet says corner, drawing has road on one side only (or the other way round) |
| Front road differs | sheet road width vs the nearest `WIDE ROAD` label |
| Status blank or unknown | not one of available / booked / sold (Q3 = A/B/C) |

**Reading rules** (also on `Read me`): `41.6` and `41.5` in a sheet both mean 41 ft 6 in (= 41.5 ft) and are shown as
typed; `38'-6"` on the plan = 38.5 ft; cents = sq.ft ÷ 435.6; area from four sides = `(side1 + side3) / 2 × (side2 + side4) / 2`
(other shapes: the drawn shape scaled to the given sides); 1 m = 3.28084 ft.

**Loop:** client fills the ✎ columns → we copy the confirmed values into the plot sheet (or the client fixes their
sheet) → run the tool again → repeat until `Plots to confirm` is empty, or every row left has a ✎ decision. Record the
date it was confirmed and by whom under **Open items** in 0.3 (then strike it off). **Which source wins** is part of the
confirmation; the v1 default: the CAD plan's figures for side lengths, the drawn shape for the 3D model (never moved to
fit the numbers), and for **available** plots the client's sheet is final for sides, sq.ft and cents (section 9.1).

---

## 1. Product in one page

**Who uses it:** buyers on mid-range Android phones who arrive from WhatsApp, Facebook or Instagram
links (mobile first). Sales staff share plot links. Desktop use is secondary but must work.

**What it does:**
1. Opens on a branded loading screen, then a 3D model of the layout with every plot coloured by **Status**
   (or by Size when there is no status data).
2. The buyer taps a plot → it lifts in yellow, its side lengths appear in ft, and a **plot card** shows
   status, area, sides, facing, frontage and road.
3. **Enquire on WhatsApp** opens the WhatsApp app straight away with a prefilled message naming the plot,
   and the tap is counted in the client's Google Sheet. The **Offers** button collects name and mobile
   (a lead in the sheet + an email to the client).
4. **Map View** places the same model at its real GPS position on Google's photorealistic 3D map,
   with nearby villages, highway and railway labelled with distances.
5. **Share this plot** sends a `?plot=N` link that opens the same plot on another phone.

**Out of scope by default** (change requests): prices, an admin panel or login, a language toggle,
a 360° drone view, house concept models.

---

## 2. Tech stack and rules

| Topic | Decision |
|---|---|
| Build | **Vite** (plain ES modules, no UI framework). Static output in `dist/`. |
| 3D | **Three.js** from npm (`three`), importing only what's used (OrbitControls, CSS2DRenderer, BufferGeometryUtils). Three.js goes in its own cached chunk (`manualChunks`). |
| Maps | Google Maps JS API, **loaded only when Map View is first opened** (no cost until then). `gmp-map-3d` (photorealistic) with a fallback to a 2D `google.maps.Map` satellite view. |
| Data | JSON in `public/data/`, fetched at runtime. **No client-specific text, number or colour in `src/`.** |
| Leads | Google Apps Script web app bound to a Google Sheet (`apps-script/leads.gs`). |
| Analytics | `@vercel/analytics` (cookie-free), production builds only. |
| Hosting | Vercel (Pro team for client sites), auto-deploy on push to `main`. |
| Dependencies | Runtime: `three`, `@vercel/analytics`. Dev: `vite`. Nothing else unless needed. |
| Code style | Small modules (< ~300 lines), one job each, a header comment saying what the module does. A tiny event bus + one shared state object instead of a framework. |
| Rendering | **Render on demand** (only when something changes), lower pixel ratio and shadow map on phones (`LOW` flag). |

---

## 3. Screen layout

### 3.1 Phone (< 900 px), portrait

```
┌─────────────────────────────────────┐
│ [logo] Layout name · local name  🔍 │  ← top bar (glass)
│        Approval line                │
├─────────────────────────────────────┤
│        [3D View|Map View]           │  ← top-right toolbar (see-through)
│   [Status|Facing|Size]              │
│   Status: ● Available (n) ● Booked… │  ← legend, one line
│                                     │
│            3D scene                 │
│                            (N)      │  ← compass
│ (30%)                      [⟳]      │  ← promo badge (opening view only) · rotate 45°
├╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┤  ← see-through footer (104 px + safe area)
│ [Aerial 3D][Top plan][Entrance][…]  │  ← row 1: camera chips (Map View: map bar)
│  (wa)(ig)(★)(📍)(🎁) [Site Details]  │  ← row 2: icon-only action buttons
└─────────────────────────────────────┘
 Plot card / Offers form / Highlights / Locality / details sheet slide up from the bottom over this.
```

### 3.2 Desktop / tablet landscape (≥ 900 px)

```
┌──────────────────┐                              [3D View|Map View] [Status|Facing|Size]
│ logo  Title  🔍 ⓘ│                                         legend
├──────────────────┤
│ Details panel    │          3D scene / map                         ┌──────────────┐
│ (380 px, left)   │                                                 │ Plot card /  │
│ stats · address  │                                                 │ Offers form /│
│ [Layout|Rules]   │                                     [WhatsApp]  │ Highlights / │
│  tabs            │                                     [Highlights]│ Locality     │
│ …contact table   │ (30%)                               [Locality]  │ (right)      │
└──────────────────┘   [chips centred between panels]    [Offers]    └──────────────┘
                                                              [⟳] (N)
```

- `ⓘ` toggles the left panel (closed by default below 1200 px wide). **Site Details** shows only while it is closed.
- The 3D view's centre shifts so the site sits in the open part of the screen, not under the panels.

---

## 4. Menus, controls and icons

All icons are **inline SVG** (no icon font, no image downloads), stroke 2 px, round caps, 20 px in 40 px buttons.
Every icon-only button has an `aria-label`.

### 4.1 Top bar
| Control | Icon | Behaviour |
|---|---|---|
| Logo | brand PNG, 38 px, rounded 10 px | From `project.logo`; hidden if it fails to load or if `logo: false` |
| Title | text | `name · nameLocal` on line 1; `approvalLine` on line 2 in the accent colour; ellipsis if long |
| Find plot | magnifier (circle + handle) | Opens a popover: a number input with range text from the data, e.g. "Plot number (1 – N)", plus **Go**. Flies to the plot and opens its card. Errors: "There is no plot X in this layout." |
| Details (desktop only) | circle with "i" | Toggles the left details panel (`aria-pressed`) |

### 4.2 Top-right toolbar (see-through, over the scene)
| Control | Behaviour |
|---|---|
| **3D View \| Map View** segment | Main view switch (radio group). Map View is greyed out with a tooltip when there is no API key or no GPS corners. **Each switch starts the other view afresh:** the selection clears, **every popup closes** (plot card, Offers form, Highlights, Locality, promo badge, and on phones the details sheet; one `closePopups` event), and the view goes back to its opening position (3D: the Aerial preset; Map: the opening camera, set at once with no flight). Tapping the view that is already on does nothing. |
| **Status \| Facing \| Size** segment | "Colour plots by". **Status is the default when status data exists**, otherwise Size. Status is hidden when no plot is booked or sold. |
| Legend | One line under the segments: `Status: ● Available (n) ● Booked (n) ● Sold (n)`, `Facing: ● North ● South ● East ● West`, `Size (sq.ft): ● < a ● a–b ● > b`. Short labels so it fits on a 360 px phone. |

### 4.3 Floating controls (3D view)
| Control | Behaviour |
|---|---|
| Compass | Needle turns with the camera; N/E/S/W letters move round the ring but stay upright; N in red. **Tap: Top plan, north up** (on the map: north up). Its `aria-label` says which direction is at the top. |
| Rotate button (arc arrow) | Turns the view 45° per tap (3D and map). |
| Camera chips | One per preset in `layout.json cameras`, labels from the data. Default order: `aerial, top, entrance, common, north, side, wide`, then any others. The active chip is highlighted until the user drags. Phones: solid white chips in the footer's first row. |
| Promo badge *(extra)* | Round red button with a gold rim showing only `promo.value` (e.g. "30%"), bottom left above the chips (Map View: above the map bar; desktop: just right of the side panel). Soft glow + a light sweep now and then. **Shown only in the opening (wide) view**: it fades out with the landmark arrows once the view zooms in, and hides while any dialog or the sheet is open. Tap → the big badge (section 4.9). |

**Tap hint** (`ui/tapHint.js`): once the opening view (Map View or 3D View) is up, a pointing hand taps on a real available plot near
the middle of the free part of the screen (clear of landmark arrows and buttons), with "Tap any plot to see its
details" above it. It goes after 3 s or at the first touch, click, wheel or key, and taps pass through it. Once per
browser tab; not when the page opens on a plot (`?plot=`). (It replaced v1's earlier full gesture-hint
overlay, which was removed.)

**Gestures (3D):** touch: one finger **pans**, two fingers **pinch-zoom**, and a **twist turns** the view
(only after ~7° of twist, so a plain pinch never turns it). No tilt by touch. Mouse: left-drag pans,
right-drag rotates and tilts, wheel zooms. Camera limits: polar angle < 88°, distance 10 m to 5× the site radius.

### 4.4 Bottom action buttons (footer row 2)
| Button | Icon (colour) | Behaviour |
|---|---|---|
| WhatsApp | WhatsApp glyph (green `#0e9f4a`) | Opens WhatsApp straight away with the **general** message; logged as an anonymous enquiry. Hidden if there is no number. |
| Instagram | gradient camera glyph | Opens `contact.instagram`. Hidden if empty. *(extra)* |
| Highlights | filled star (amber `#ffb300`, darker outline) | Opens the Highlights dialog (4.9). Hidden when `highlights.items` is empty. *(extra)* |
| Drone Video | drone with a play mark (violet) | Opens `contact.droneVideo` in a new tab. Hidden when empty. *(extra)* |
| Value for Investment | rising chart (green) | Opens the investment dialog (`investment.items`: from ➜ to, with an "expected" note). Hidden when empty. *(extra)* |
| Locality | map pin (blue `#1877f2`, darker outline) | Opens the Locality dialog (4.9). Hidden when `locality.groups` is empty. *(extra)* |
| Offers | gift box (orange `#ea4d0c`) | Opens the lead form in **offer mode** (no plot, no WhatsApp; it saves to the sheet and shows a thank-you). Label and `aria-label` from `offer.button`. *(extra)* |
| Site Details | text | Phones: opens the details sheet. Desktop: opens the side panel (shown only while it is closed). |

- **Phones:** every button except Site Details is **icon only** (23 px icons, `aria-label` on each), so the row fits a 360 px screen.
  Desktop: icon + label, stacked bottom right above the compass.
- Style: near-solid white pills (86 % + blur, 1.5 px white border, bold 800 text) so they stay readable over both the 3D scene and the satellite photo.
- The row fades out while a card, the sheet or any dialog is open.
- **Phone footer:** chips (or the map bar) and these buttons are docked at the bottom as one see-through footer, `--foot: 104px`.
  An empty `#footbar` element marks its area so the landmark arrows and the "free part of the screen" (camera framing) keep clear of it.

### 4.5 Map bar (Map View only)
| Button | Behaviour |
|---|---|
| Fit | Back to the opening view of the site |
| Top | Top-down camera |
| ⟳ Rotate | Turn 45° (hidden on the 2D fallback) |
| Show / Hide names | Switch SATELLITE ↔ HYBRID (Google labels) |
| **◎ Back to site** | Large accent pill that appears (and pulses 3×) only when the view has wandered off the site or zoomed far out |

Google's own map buttons are hidden; the app's compass stays. On phones the buttons sit above Google's logo, which must stay visible.

### 4.6 Details sheet
- **Phones:** hidden until Site Details is tapped; then a bottom sheet at 86 % height. Close with ✕, a tap outside (dim shade),
  a drag down on the grab handle, or Esc.
- **Desktop:** a 380 px left side panel.
- **Peek / summary row:** 3 stats from `project.peek` (e.g. plot count, total area, main road width) + the address line in the local language.
- **Tabs** from `project.tabs` (default: **Layout · Rules**; Locality has its own button and dialog). Each tab is a list of sections:
  `h` (heading), `sub`, `table` (2-column rows), `list` (bullets; only `<b>` allowed), `text`, `note`.
- The first tab also shows the offer banner (if `offer.show`) and a **Contact** table: WhatsApp, Call (person), Email, Website, Facebook, Instagram, office address.

### 4.7 Plot card (tap a plot)
| Row | Source / formula |
|---|---|
| Title | `Plot No. {n}`. A **sold** plot shows only this and a bold **SOLD OUT**: no details, buttons or note (client, December 2026) |
| Bulk block | Plots 10 to 15 are one plot in `layout.json` (`n: 10`, `members`, `bulk { title, sites, rows }`; built in `tools/build-layout.mjs`): its name lies on the plot, it is gold (`colors.bulk`) in Status colours while available, the card shows `bulk.rows`, any of its site numbers finds it, and counts include every site (client, December 2026) |
| Block / plots menu | Top menu **Bulk Block \| Plots 10 to 15** (`src/ui/plotTabs.js`): the same land as one block, or as its six plots (the block's `parts` in `layout.json`), each with its own number, sides, card and WhatsApp message; works in both views; `?tab=plots` opens on the plots and is part of their share links (client, December 2026) |
| Fence | Across the east end of the 24 ft road, towards the Sakthi Convention Centre (`fences` in `tools/build-layout.mjs`, drawn by `src/scene/fence.js`, both views) (client, December 2026) |
| Main road names | No name over the Pollachi Western Bypass (`mainRoads[].label: false` in `tools/build-layout.mjs`); the NH 83 label shows the client's 300 m (`landmarks.highwayDist`) (client, December 2026) |
| Layout roads on the map | Black with white centre lines (`colors.roadMap`) in Map View; asphalt picture in the 3D view (client, December 2026) |
| Sold plots on the map | See-through in Map View, in every colour mode: the satellite photo or road map shows under a light tint (`colors.soldOpacityMap`, 0 = clear, 1 = solid; now 0.3). Solid in the 3D view (client, December 2026) |
| Subtitle | `{facing} facing · Corner plot · {approvalShort}` |
| Look | Status pill under the title, then big bold tiles: cents, facing (red arrows, north up), dimensions; the block: cents and its two frontages. The rows below hold only what the tiles do not. Every tap on a plot moves the view close up to it (client, December 2026) |
| Status | coloured pill (only when status data exists) |
| Area (approx.) | `area_m2 × 10.7639` sq.ft · `sq.ft ÷ 435.6` cents; for an available plot in `plot-sheet.json`, the sheet's sq.ft and cents as given (`1,691.25 sq.ft · 3.883 cents`) |
| Sides (ft) | `a × b × c × d`: the sheet's sides (available plots), else the CAD plan's figures, else the drawn lengths (section 9.1) |
| Facing | every facing with ≥ 3 m frontage |
| Main frontage | the figure of the side along the road (no `≈`); `≈ front[0] × 3.28084` ft only when no figure fits |
| Abutting road | road name from `roads[]`, or `{roadFt} ft road` |
| **Enquire on WhatsApp** | Opens **WhatsApp straight away** (no form, Q4 = A) with the plot's message, and logs an anonymous enquiry for that plot. |
| **Share this plot** | `navigator.share` → else copy the link ("Link copied ✓") → else a prompt with the link |
| Note | `WhatsApp {number} · Areas are approximate.` |

**Selection in the scene:** the plot is raised 0.75 m in yellow with darker sides, an orange outline ribbon,
its number, and side lengths in ft along each edge, in both 3D and Map View. Numbers and side lengths always read
upright for the way the view faces (sections 7 and 8.1). If the card would hide the plot,
the camera slides so the plot sits in the open part of the screen. Tapping the same plot again, or empty
ground, deselects it. Swipe the card down to close it.

**Common-use card:** title, `Common use · {layout}`, rows from `commonUse[].rows` (area in m², sq.ft and cents;
use; what the model shows). No WhatsApp or Share buttons.

### 4.8 Lead form (bottom sheet; desktop: right panel)
With Q4 = A the form opens **only from the Offers button** (offer mode, below). The plot mode (title "Before we open
WhatsApp", Send / Skip buttons) stays in the code for Q4 = B or C.

| Field | Rule |
|---|---|
| Name | required, 2–60 characters |
| Mobile | required, `+91` prefix shown, `^[6-9]\d{9}$`; strips a leading 91 or 0 and non-digits as the buyer types |
| Best time to call | optional chips: Morning / Afternoon / Evening (from `leadForm.bestTimes`) |
| Consent line | from `leadForm.consent` |
| Buttons | **Send & open WhatsApp** (main) · **Skip, open WhatsApp** (text link) · × close |

Offer mode (from the Offers button): title "Offers & prices", offer badges as a list, button **Get offer**,
then a ✓ thank-you that closes itself after 2.8 s. No WhatsApp.

### 4.9 Other panels
- **Highlights dialog** *(extra)*: title from `highlights.title`; a **2-column grid of tiles**, each a 54 px round
  icon on the soft accent colour above a bold line of text. Built-in icons: `power` (transmission tower: EB line),
  `water` (tap with drop), `road` (black-top road), `trees` (avenue trees), `park` (bench + tree),
  `solar` (solar street light); unknown icon → `star`. Bottom sheet on phones, 330 px right panel on desktop.
- **Locality dialog** *(extra)*: title, optional intro, then one **tinted card per topic**, each with its own icon
  and colour: `school` (graduation cap, indigo), `road` (transport, blue), `hospital` (red cross on a white disc,
  red), `temple` (orange), `nature` (trees, green), `work` (briefcase, slate). Place names are compact wrapping tags;
  distances are shown only when `locality.showDistance` is true. Optional note at the end. Sticky header; 62 % height
  on phones, 360 px right panel on desktop.
- **Promo badge (big)** *(extra)*: grows out of the small badge over a dimmed, warm radial background: huge gold
  `value`, a red ribbon with `line1` (white) and `line2` (gold, `*` added when there are terms), gold laurel branches
  each side, slowly turning light rays behind, and `*terms` in small print. Closes by itself after `promo.seconds`
  (default 2 s), or sooner on a tap or Esc. Respects `prefers-reduced-motion`.
- **One dialog at a time** (`ui/dialogs.js`: `showDialog(id)` / `hideDialog(id)`): opening one emits `closePopups`,
  so the others close first. The shared dimming (`lead-open`) goes only when no dialog is left open, so a late close
  never brings the footer buttons back over another dialog. On close, the page scroll is reset to 0, because a phone
  keyboard can leave it shifted. Closed panels are also `visibility: hidden`, not only moved off screen. On desktop
  they wait faded just below their place rather than off the right edge, which on a touch tablet would widen the page.
- All dialogs (Offers form, Highlights, Locality) dim the view, hide the footer buttons, and close with ×, Esc, a tap
  outside, or the `closePopups` event.
- **Loading screen:** brand `loading` colour background, the logo turning like a coin inside a spinning ring,
  "Loading layout…", and an **offers ticker** (one badge every 2.2 s, slide-in, each with its own 24 px picture from
  `public/brand/offers/<icon>.svg`; the same pictures replace the ✓ in the Offers form's badge list). An inline script in `index.html`
  shows it before the JS bundle arrives. The same screen is reused while the satellite map loads (with the nearby places of `project.json loadingPlaces` shown one by one, 2 s each), and stays up
  until Google's 3D tiles are steady (max 6 s). Respects `prefers-reduced-motion`.
- **Map messages:** a centred white card for setup or key problems, in plain words, with a **Back to 3D view** button.
- **Street View panel** *(extra)*: nearest Google photo to the entrance, "Open in Google Maps ↗", ×.
- **`?calibrate` panel:** our setup tool (section 8.4).
- **OSM credit:** "© OpenStreetMap contributors" in a corner whenever `surroundings.json` is used (licence requirement).

### 4.10 URL parameters
| URL | Effect |
|---|---|
| `?plot=N` | Opens with plot N selected and flown to (Share this plot links). The URL updates as plots are selected (`history.replaceState`). |
| `?view=map` / `?view=3d` | Opens straight on Map View / 3D View (without it: `map.json openFirst`) |
| `?calibrate` | Opens the GPS corner tool on the map |
| `?utm_source=&utm_medium=&utm_campaign=` | Kept for the session and sent with every enquiry |

### 4.11 Keyboard and accessibility
Esc closes (in order) the open dialog (lead form, Highlights, Locality, promo badge), the card, the sheet, popovers and Street View. Focus ring: 3 px in the highlight colour.
Radio groups use `role="radio"` / `aria-checked`; the card and legend are `aria-live="polite"`; the lead form is `role="dialog" aria-modal`.

---

## 5. User flows

### 5.1 Enquire about a plot, and the Offers lead
```
tap plot ─► card ─► "Enquire on WhatsApp" ─► POST anonymous enquiry {type:"skip", plot, status} (fire and forget)
                                           ─► open WhatsApp with the plot message

🎁 Offers ─► form (offer mode) ─► validate ─► save name+mobile to localStorage
                                ─► queue lead in localStorage ─► POST (≤ 4 s) ─► ✓ thank-you (2.8 s) ─► close
```
- **Opening WhatsApp** (`openWhatsApp` in `plotCard.js`), always inside the tap:
  - **Android:** `intent://send?phone=…&text=…#Intent;scheme=whatsapp;S.browser_fallback_url=<wa.me link>;end`
    opens WhatsApp (or WhatsApp Business) directly; Chrome falls back to `wa.me` if neither is installed.
  - **iPhone / iPad:** `whatsapp://send?phone=…&text=…`; if the page is still visible after 1.6 s (app not
    installed), go to `wa.me`.
  - **Computers:** `https://wa.me/<number>?text=…` in a new tab (same tab if the pop-up is blocked).
- **Never lose a lead:** it is queued before sending and removed only after a successful send. Leftovers are
  retried 2.5 s after the next page load (`retry: true`, 6 s timeout, queue capped at 20).
- The form is pre-filled next time. With Q4 = B, the plot card opens the form first (Send → lead + WhatsApp,
  Skip → anonymous enquiry + WhatsApp); the buyer is never blocked.

### 5.2 WhatsApp message templates (`project.messages`)
Placeholders: `{name} {n} {layout} {place} {promoter}`. **WhatsApp messages carry no page link**: a `{link}`
left in a template is removed and the spaces tidied (`clean()`), so the message is just the plot and the question.
Share this plot still sends the `?plot=N` link.

| Key | Used when |
|---|---|
| `skip` | plot card's Enquire on WhatsApp (Q4 = A), or form skipped |
| `lead` | form sent for a plot (Q4 = B/C), plot available or booked |
| `soldSkip` / `soldLead` | plot is sold ("Do you have similar plots?") |
| `general` | bottom WhatsApp button, no plot |
| `offerLead` | offer-mode form with a name |
| `shareTitle` / `shareText` | Share this plot |

### 5.3 Other flows
- **Find:** 🔍 → number → Go → fly to the plot + card (or Map View: fly on the map).
- **Switch view:** Map View → waiting screen → Google loads (first time only) → 3D tiles; failure → 2D fallback; key problem → readable message.
  Each switch clears the selection, closes every popup (card, dialogs, promo badge, phone details sheet) and resets the view being opened to its opening position
  (3D → Aerial preset, Map → opening camera, no flight). Colour mode changes repaint both views.
- **Deep link to the map:** `?plot=N` together with `?view=map` (or a plot picked before the map is first built) opens the map
  already framed on that plot.
- **Status update:** depends on Q3 (section 9.3).

---

## 6. Look and feel

| Token | Default | Source |
|---|---|---|
| `--acc` accent | brand colour | `colors.accent` |
| `--acc2` soft accent (banners, tick) | light tint of the accent | `colors.accentSoft` |
| `--hi` highlight (focus ring, spinner, ticker) | yellow `#f6b80d` | `colors.highlight` |
| `--load` loading background, `theme-color` | dark shade of the accent | `colors.loading` |
| `--ink` text / `--mut` muted / `--line` borders | `#1d2430` / `#5b6575` / `#e3e6ea` | fixed |
| Card background | `rgba(255,255,255,.96)` + 10 px backdrop blur ("glass") | fixed |
| Font | Segoe UI, system-ui, -apple-system, Roboto, **Noto Sans {local script}** | fixed |
| Radius | 12 px buttons, 14–16 px panels, 20 px sheet tops, pills 18–22 px | fixed |

- Plot colours: `colors.status` {available green, booked amber, sold red}, `colors.facing` {N, S, E, W},
  `colors.size` [3 blues, light → dark], `colors.commonUse` {park, temple, shop, open}.
  Default size bands are `[1345, 1615]` sq.ft; set them per layout so the three bands split the plots roughly evenly.
- Action pills are near-solid white (86 % + blur, 1.5 px white border, weight 800) with bright, solid icon colours,
  so they read over the satellite photo as well as the 3D scene. Camera chips on phones are solid white.
- Promo badge: red radial gradient with a gold rim and gold gradient text ("Arial Black" weight 900); the big badge
  adds a red ribbon, laurels and light rays.
- Motion: sheet 320 ms ease-out cubic; camera moves 1.3–1.6 s with easing. Nothing essential is animated only.
- Safe areas: `env(safe-area-inset-*)` on the top bar and bottom controls (iPhone notch and home bar).

---

## 7. 3D scene (what the model shows)

All geometry is in **metres**, `x = east`, `z = south` (so north is −z), from `layout.json`.

| Layer | Detail |
|---|---|
| Ground | procedural canvas textures (grass, asphalt, lawn); no image downloads |
| Roads | the whole site as an asphalt slab; centre lines; kerbs in `scene.kerb` colours; street lights; the public road outside (`extRoads`) |
| Plots | **one merged mesh** for all plots (fast with 500+), per-vertex colour from the colour mode, picked by triangle; raised 0.32 m (kerb height); plot numbers painted on top. **Numbers never read upside down:** when the camera looks south (e.g. the Entrance view) every number turns half round about its own plot centre, by a shared shader uniform (no rebuild), with a margin so east/west views don't flicker |
| Common use | parks (lawn + trees), temple, shop, open space, tappable |
| Entrance *(extra)* | arch with sign text and colours from `scene.arch`, compound wall from `scene.wall` |
| Labels | road names (CSS2D), N/E/S/W ground markers, survey numbers of neighbouring land |
| Surroundings | seeded procedural farmland, groves and houses (looks the same every visit) |
| Trees | instanced broadleaf, coconut palm and bush |
| Real neighbourhood *(extra)* | from `surroundings.json` (OSM): wind turbines, highway and village roads, railway, power lines, water, village names with distances; **edge pointers** for landmarks off screen, faded when zoomed in |
| Custom landmarks *(extra)* | from `project.landmarks` (GPS → layout metres with the map corners), placed **before** the OSM places so they win any overlap. Label in the scene: icon + `name · distance` (or `name · N min` with a fixed time). Icons: `it` (office block), `college` (cap), `toll` (booth + barrier), `rail` (train). **Major** ones (`showName`) in colour: blue, purple for colleges; a toll is dark like the highway with a yellow icon. `hide` drops named OSM places. |

**Edge pointers (both views):** arrow + **travel time**, not distance: straight-line distance × 1.3 for road bends at
30 km/h, rounded up to whole minutes (min 1), or the landmark's fixed `mins`. Major landmarks show `name · time` on the
arrow (`arrowName`, and on phones `phoneName`, if shorter). A tap shows `name · time (distance)` for 2 s. `arrow: false`
(or `highwayArrow` / `railArrow: false`) keeps the label but drops the arrow. A landmark counts as on screen only
inside the free area, so one under a panel still gets its arrow. Tags on the same edge are pushed apart (and step
inwards if they still don't fit). Sizes come from the visible viewport, not `innerWidth`.
The 1.3 factor and 30 km/h are constants in `neighbourhood.js`, tuned for village roads. Check them for each site.

Camera presets (`layout.json cameras.{key}: {label, pos[x,y,z], target[x,y,z]}`), made per layout. On portrait
screens a preset pulls back (up to 2.3×, entrance 1.5×) so the same area fits. Orbit exists but has no chip by default.

---

## 8. Map View

### 8.1 Behaviour
- Opens **740 m out, 40° tilt**, heading along the layout, with the whole layout in the middle of the free part of the screen
  and its surroundings in view. Zooming out (up to ~4.7 km) brings the villages, highway and railway into view; from
  ~800 m out the site is marked by a **name banner** (SVG: accent gradient, name + local name).
- Park, temple and road labels appear only when closer than ~800 m. Landmarks off screen get edge pointers
  (same travel-time arrows as the 3D view); custom landmarks get the same colours (blue / purple for major ones,
  dark for the highway and toll). On desktop a landmark counts as seen down to the map bar.
- **Plot view on the map:** selecting a plot flies to a close view (range ~120 m on portrait phones, ~90 m elsewhere,
  40° tilt, keeping the current heading). The camera then slides sideways so the plot sits in the middle of the
  **free part of the screen**: below the top bar and toolbar, above the plot card on phones, and left of the card on
  desktop. The opening view and Top view are centred the same way, so nothing important sits under a panel.
- The camera is held within `areaRadiusM` of the site, and zooming out is capped; **Back to site** appears when away.
- **Welcome arch** (`layout.json gateArch`, `scene/gateArch.js`): blue, over the 30 ft road just after the PAP Canal bridge (coming from the bypass), away from the plots, in both views.
- `openFirst`: the page opens on Map View (client, December 2026); without a key or GPS corners it opens on 3D View.
- `mapType`: the map opens on `SATELLITE` (earth view); the Map / Satellite button switches to the road map and back.
- **Directions** (chip in 3D View, button in Map View): moving arrows along `layout.json directions` (a list of ways): from NH 83 along the bypass to the west entrance, and from NH 83 along the north road to the north entrance (client, December 2026).
- The layout model is exported from the Three.js scene as a **GLB data URL** (core glTF only: Google accepts no
  extensions), anchored at the layout centre, in the current plot colours. Google only loads a model while its anchor
  is on screen, so:
  - **Plot numbers** are their own small GLB, drawn in quarter turns so they read upright for the map's heading;
    they switch to the next quarter only once the heading is more than ~55° off, so they don't flip back and forth.
    A tap on a number selects its plot.
  - **The selected plot** is a separate small GLB **anchored at that plot's centre**, with its side lengths turned
    the same way as the numbers.
- **Far-out lift:** from far away Google draws a rougher ground that can stand above the real one and swallow parts of
  the layout. The model and boundary line are lifted by 0 / 6 / 14 / 24 m at camera ranges < 900 / < 1800 / < 3000 /
  ≥ 3000 m (unnoticeable from that far), and set back down when zoomed in.
- Screen-position maths uses the map element's own size, and the "free part of the screen" also keeps clear of the
  phone footer and the promo badge.
- **Ground grid** *(extra)*: on sloping sites, `map.json ground` (a height grid) bends the model so no part sits
  under Google's ground. Without it, one flat `groundAltitudeM` is used.
- **2D fallback**: plot polygons and road quads on a satellite `google.maps.Map`; plot numbers only when zoomed in.
  Used when 3D fails or when `renderer: "2d"`.

### 8.2 Georeference
`map.json corners` = `{ boundaryVertexIndex: [lat, lng] }` (2–4 far apart). Rotation and translation are fitted by
least squares; the scale is fixed at 1 (the layout is already in true metres). The fit reports each corner's error in
metres and a **scale check**: more than 3 % off means a corner is on the wrong vertex.

### 8.3 Key problems → readable messages
Missing key → "setup needed" card. Google errors (`InvalidKeyMapError`, `ApiNotActivatedMapError`,
`RefererNotAllowedMapError`, `BillingNotEnabledMapError`, `ExpiredKeyMapError`, `ApiProjectMapError`) are caught
from `gm_authFailure` and the console, and shown in plain words with the fix. The 3D view always keeps working.

### 8.4 `?calibrate` (our tool)
Type the lat, lng and Go → click a boundary corner on the photo → press its vertex number (shown on the map;
red = not set, green = set) → repeat for 2–4 far-apart corners → **Copy settings** → paste into `map.json`.
It shows the ground height at each click (for `groundAltitudeM`).

---

## 9. Data

### 9.1 Files in `public/data/`

| File | Holds | Made by |
|---|---|---|
| `layout.json` | `units, source, boundary[[x,z]], entrance[x,z], entranceWidth, entranceDir, frontage, plots[], roads[], extRoads[], commonUse[], surroundings[], cameras{}` | CAD trace + plot table (`tools/cad-import/`). **Generated: don't edit by hand.** |
| `project.json` | `name, nameLocal, promoter, approvalLine, approvalShort, place, addressLocal, lang, logo, peek[], contact{}, locality{}, highlights{}, messages{}, leadForm{}, sizeBands[], colors{}, scene{}, promo{}, offer{}, disclaimer, tabs[]` | Intake Sheet import (Q1 = A) or by hand |
| `map.json` | `corners{}, cornerNames{}, approxCenter, streetView, streetViewHeading, groundAltitudeM, ground{x0,z0,step,nx,nz,h}, areaRadiusM, mapType, openFirst, rotationDeg, renderer` (**no API key**) | `?calibrate`, `tools/ground/` |
| `plot-status.json` | `{ "12": "sold", "14": "booked" }`; a missing plot is available; keys starting with `_` are comments | Q3 |
| `surroundings.json` *(optional)* | `turbines, roads, rail, power, water, places` in layout metres | `tools/surroundings/osm.mjs` |
| `plot-sides.json` *(optional)* | `{ sides: { "12": [45, 30, null, 30] } }`: the figure written on the CAD plan for each drawn side, in the order of `poly` (`null` = no figure on the plan) | `tools/cad-sides/build.mjs <plan.pdf>` |
| `plot-sheet.json` *(optional)* | `{ plots: { "12": { sides, labels, sqft, cent, edges?, edgeLabels? } } }`: **available** plots only, from the client's sheet (final for them); `labels` = sides as typed (`"41.6"`); `edges` = the same figures laid on the drawn sides (left out when the side counts differ) | `tools/plot-sheet/build.mjs <sheet.csv>` |

**Plot object:** `{ n, poly[[x,z]…], area (m²), c [x,z] label point, facing ["North"…], front [m…] (one per facing),
road (road id), roadFt, corner (bool), dims "a / b / c / d" (ft text), areaSqft? (override) }`.

**Panel and badge blocks in `project.json`** (each optional; empty or missing hides its button):
```jsonc
"highlights": { "title": "…", "items": [ { "icon": "power|water|road|trees|park|solar", "text": "…" } ] },
"locality":   { "title": "…", "intro": "…", "showDistance": false, "note": "…",
                "groups": [ { "icon": "school|road|hospital|temple|nature|work", "h": "…", "items": [ ["name", "distance"] ] } ] },
"promo":      { "show": true, "value": "30%", "line1": "…", "line2": "…", "terms": "…", "seconds": 2 },
"offer":      { "badges": [ { "icon": "registration|gold|iphone|gift", "text": "…" } ],   // a plain string → gift
                "show": false, "text": "…", "button": "Offers" },
"landmarks":  { "highwayArrow": true, "railArrow": true, "hide": ["<OSM place name>"],
                "items": [ { "name": "…", "lat": 0, "lng": 0, "icon": "it|college|toll|rail", "mins": 0,
                             "showName": true, "arrowName": "…", "phoneName": "…", "arrow": true } ] }
```
Offer pictures are SVGs in `public/brand/offers/` (`registration`, `gold`, `iphone`, `gift` in v1). Add a file there for any new icon name.

**Validation** (`src/data/validate.js`, shared by the app and `npm run validate`): unique positive plot numbers,
polygons with 3+ points, area > 0, cameras.aerial present, WhatsApp as 11–15 digits with country code, `messages.lead`
and `messages.skip` present, colours as 6-digit hex, rising size bands, corners on real boundary vertices, status
values in {available, booked, sold} and plots that exist. Fatal errors stop the load with a readable message; the rest are console warnings.

**Which numbers a buyer sees** (`src/data/sides.js`; the drawing in `layout.json` is never changed, only the
numbers shown): available plot with a `plot-sheet.json` entry → the sheet's sides as typed, its sq.ft and cents;
otherwise each side's CAD-plan figure from `plot-sides.json`, or the drawn length rounded to ½ ft where the plan has
none; with neither file, drawn lengths to 0.1 ft and the drawn area. A booked or sold plot never uses the sheet.

**Loading:** all files load in parallel. `plot-status.json` is fetched with `cache: "no-store"`. A missing `map.json`
only turns the map off; a missing `surroundings.json` falls back to generic countryside.

### 9.2 Project Intake Google Sheet (site data from a sheet), new in the template

> **How v1 did it (for reference):** v1 did **not** read the site from a Google Sheet at runtime. It read the
> client's **Excel** plot table at build time (`plots2json.py`, columns by letter), joined it with the CAD trace by
> plot number, and wrote JSON. The only Google Sheet in v1 is the **leads sheet**, which the site *writes* to (9.4).
> The template keeps "JSON at runtime" (fast, no Google dependency on page load) and moves the *source* of
> site data into a Google Sheet that a script imports.

**One Intake Sheet per client**, owned by us and shared with the client as an editor. Tabs:

| Tab | Columns | Becomes |
|---|---|---|
| `Project` | `key \| value` (name, nameLocal, promoter, approvalLine, approvalShort, place, addressLocal, lang, disclaimer, sizeBand1, sizeBand2) | `project.json` top level |
| `Brand` | `key \| value` (accent, accentSoft, highlight, loading, logo, arch sign text, arch / wall colours) | `project.colors`, `project.scene` |
| `Contact` | `key \| value` (whatsapp, whatsappDisplay, phone, phoneDisplay, person, email, website, facebook, instagram, office) | `project.contact` |
| `Peek` | `value \| label` (3 rows; `{plots}` allowed) | `project.peek` |
| `Plots` | `Plot No \| Area sq.ft \| Facing \| Side N ft \| Side E ft \| Side S ft \| Side W ft \| Road width ft \| Corner (Y/N) \| Notes` | joined with the CAD trace by plot no. → `layout.json plots[]` |
| `Status` | `Plot No \| Status` (dropdown: available / booked / sold) `\| Changed by \| Date` | `plot-status.json` (Q3 = B or C) |
| `CommonUse` | `ID \| Title \| Kind (park/temple/shop/open) \| Use \| Model shows` | `layout.json commonUse[].rows` (geometry from CAD) |
| `Corners` | `Vertex no \| Name \| Lat \| Lng` | `map.json corners` |
| `Details` | `Tab (Layout/Rules) \| Section heading \| Type (table/list/text/note) \| A \| B` | `project.tabs` |
| `Highlights` | `Icon (power/water/road/trees/park/solar) \| Text` | `project.highlights.items` |
| `Locality` | `Group icon (school/road/hospital/temple/nature/work) \| Group heading \| Place name \| Distance` (+ `title`, `intro`, `note`, `showDistance` as key/value rows) | `project.locality` |
| `Messages` | `key \| template` (skip, lead, soldSkip, soldLead, general, offerLead, shareTitle, shareText) | `project.messages` |
| `Offers` | `Icon \| Badge text` rows + `show (Y/N)`, `text`, `button` | `project.offer` |
| `Landmarks` | `Name \| Lat \| Lng \| Icon (it/college/toll/rail) \| Fixed mins \| Major (Y/N) \| Arrow name \| Phone name` (+ `hide`, `highwayArrow`, `railArrow` as key/value rows) | `project.landmarks` |
| `Promo` | `key \| value` (show Y/N, value, line1, line2, terms, seconds) | `project.promo` |

**Reading it:** `tools/sheet-import.mjs <SHEET_ID>` downloads each tab as CSV and writes the JSON files, then runs
`npm run validate`. URL per tab:
```
https://docs.google.com/spreadsheets/d/<SHEET_ID>/gviz/tq?tqx=out:csv&sheet=<TabName>
```
- The sheet must be shared **"Anyone with the link: Viewer"** for this URL to work. Alternatively use
  *File → Share → Publish to web → CSV* per tab, or an Apps Script `doGet` if it must stay private.
- Format the `Plot No`, `Status` and `Lat/Lng` columns as **Plain text**. The CSV export guesses column types,
  and mixed-type columns can come back empty.
- The import fails loudly on unknown plot numbers, bad statuses, non-hex colours or a malformed WhatsApp number,
  and prints a **diff report** (drawing vs sheet: area, road width, facing), as `build-report.json` did in v1.
- **Never put leads in the Intake Sheet.** It is link-readable. Leads live in a separate private sheet (9.4).

### 9.3 Plot status: three options (Q3)

| | A. JSON in repo (v1) | B. Sheet → publish button | C. Sheet, live |
|---|---|---|---|
| Who edits | us only (client sends WhatsApp) | client, in the `Status` tab | client, in the `Status` tab |
| How it goes live | edit `plot-status.json`, `npm run validate`, push; Vercel redeploys in ~1 min | sheet menu **Site map → Publish status** (Apps Script) calls a **Vercel Deploy Hook**; the build's `prebuild` step runs the import | page load fetches `VITE_STATUS_ENDPOINT` |
| Delay | same working day (our turnaround) | ~1–2 min | ≤ 1 min (Apps Script cache) |
| Record of changes | git history | sheet version history + a `Log` tab written by the publish script | sheet version history + `Log` tab |
| Failure mode | none at runtime | build fails → the old site stays live | endpoint slow or down → fall back to the bundled `plot-status.json` |
| Extra code | none | `apps-script/status.gs` (menu + deploy hook), `prebuild` script | `doGet?type=status` in Apps Script + 3 s timeout + fallback in `loadStatus()` |

**Option C details:** Apps Script `doGet(e)` returns `{ "12": "sold", … }` read from the `Status` tab, cached with
`CacheService` for 60 s, so the spreadsheet itself stays private. The site fetches it with a 3 s `AbortController` timeout,
keeps the same `available | booked | sold` validation, and on any failure uses `/data/plot-status.json`, which is rebuilt on each deploy.
Apps Script answers simple GET requests to "Anyone" deployments with CORS headers, so no proxy is needed.

Whatever the source: status values are `available | booked | sold`, unknown plots are ignored with a warning,
and Status mode, legend counts and the plot card all update from the same data.

### 9.4 Leads sheet (Apps Script web app), as v1

**Separate, private spreadsheet** owned by the client's Gmail. `apps-script/leads.gs` is bound to it.

- **Transport (browser):** `POST` with `mode: "no-cors"`, `Content-Type: text/plain;charset=utf-8`, `keepalive: true`, body = JSON.
  text/plain keeps it a "simple" request; Apps Script does not answer CORS preflights. The response is opaque, so
  "sent" means the request left the browser. Server-side de-duplication by `id` makes retries safe.
- **Payload:** `{ type: "lead"|"skip", id (uuid), name?, mobile?, bestTime?, plot, status, page, utm_source…utm_content, timestamp, retry? }`.
  Skips carry **no personal data**.
- **Server (`doPost`):** validate type and id; for leads validate the name (≥ 2) and mobile (`^[6-9]\d{9}$`, strips a leading 91);
  `LockService` (20 s); de-duplicate by `id` (CacheService 6 h + a search of the hidden ID column) and by **same
  mobile + same plot within 10 min**; append to `Enquiries` (every WhatsApp tap: plot cards and the WhatsApp button,
  plus every form lead) and `Leads` (leads only; with Q4 = A these come from the Offers form); email alert via `MailApp`
  (subject `{project} – new enquiry for plot {n}: {name}`, with a `wa.me` link to the buyer). Text starting with `= + - @` is
  stored as plain text (formula-injection guard). The mobile is stored as text.
- **`doGet`** returns `{ ok: true }` so the `/exec` URL can be checked in a browser.
- **`setup()`** (run once): creates the tabs, date formats, hidden ID columns, and the **Summary** tab: total leads, leads today,
  last 7 days, all WhatsApp taps, skips, form fill rate, top 25 plots by enquiries, taps by UTM source, daily count for 30 days.
- `CONFIG`: `SHEET_ID` (empty when bound), `NOTIFY_EMAIL` (comma-separated), `PROJECT_NAME`, `REPEAT_MINUTES: 10`.

| Tab | Columns |
|---|---|
| Leads | Time, Name, Mobile, Best time, Plot, Plot status, Source (UTM), Page, ID (hidden) |
| Enquiries | Time, Plot, Plot status, Type (Lead/Skip), Source, ID (hidden) |
| Summary | formulas only; "Do not type in this tab" |

Deploy: *Deploy → New deployment → Web app, Execute as Me, Access: Anyone* → copy the `/exec` URL into `VITE_LEAD_ENDPOINT`.
After code changes, use *Manage deployments → edit → New version* (the URL stays the same).

### 9.5 Analytics
- Vercel Web Analytics, injected only in production. `beforeSend` strips every query parameter except `plot` and `utm_*`, and the hash.
  **No names or phone numbers ever go to analytics.**
- UTM parameters from the landing URL are kept in `sessionStorage` and sent with every enquiry.
- Monthly one-page report for the client (on WhatsApp): visitors, top sources, top 10 plots by enquiries, leads collected,
  plots sold or booked this month (from git history or the `Log` tab).

---

## 10. Project structure

```
<project>-site-map/
├─ index.html              shell markup + inline loading-screen script (no client text except the fallback <title>)
├─ vite.config.js          three.js in its own chunk, target es2020
├─ vercel.json             cache + security headers
├─ .env.example            VITE_GMAPS_KEY=, VITE_LEAD_ENDPOINT=, (VITE_STATUS_ENDPOINT=)
├─ public/
│  ├─ favicon.png, brand/logo-192.png, brand/logo-512.png, brand/offers/*.svg (offer badge pictures)
│  ├─ brand/og.jpg          link-preview picture, 1200 × 630 (og:image / twitter:card in index.html)
│  └─ data/ layout.json, project.json, map.json, plot-status.json, (surroundings.json, plot-sides.json, plot-sheet.json)
├─ src/
│  ├─ main.js              boot order, select/deselect, URL params, view offset
│  ├─ state.js             shared state S + event bus (on/emit) + $ / esc helpers
│  ├─ data/                load.js, validate.js, status.js (colour modes, legend), units.js, sides.js (which side figures to show)
│  ├─ scene/               renderer, cameras, plots, roads, commonUse, entrance, labels, highlight,
│  │                       surroundings, neighbourhood, pointers, trees, textures, util, index
│  ├─ map/                 index (view switch, map bar), google-loader, geo, map3d, map2d, model (GLB),
│  │                       glb (writer), ground, shared, streetview, calibrate
│  ├─ ui/                  topbar, findPlot, layers, legend, chips, compass, sheet, plotCard (+ openWhatsApp),
│  │                       leadForm, actions, viewSwitch, waiting (+ offer badges), highlights, locality,
│  │                       promo, dialogs (one dialog at a time), tapHint
│  ├─ analytics/           vercel.js, leads.js (queue, retry, UTM)
│  └─ styles/              base.css, sheet.css (+ phone footer), card.css (+ Highlights, Locality), map.css, promo.css
├─ apps-script/            leads.gs, (status.gs)
└─ tools/
   ├─ validate-data.mjs    npm run validate
   ├─ sheet-import.mjs     Intake Sheet → public/data/*.json (Q1 = A)
   ├─ cad-import/          PDF → layout.json pipeline (+ work/ intermediates, README)
   ├─ cad-sides/           side figures written on the plan → plot-sides.json (work/ = the PDF, not committed)
   ├─ plot-sheet/          client's sheet (CSV) → plot-sheet.json (work/ = the download, not committed)
   ├─ review/              confirm.mjs → review/<project>-confirmation.xlsx (section 0.5; the .xlsx stays local)
   ├─ ground/              Google 3D ground height sampling → map.json ground
   └─ surroundings/        OpenStreetMap → surroundings.json
```

**Events on the bus:** `select, tapPlot, tapCommon, tapEmpty, cardClosed, mode, recolor, camera, interact, heading,
mapHeading, mapMode, mapNorthUp, mapAway, layout, orbit, closePopups`. Every dialog and the promo badge listen
to `closePopups`, so one emit closes them all.

**Body classes driving the layout:** `card-open, sheet-up, lead-open (any dialog: dims the view, hides the footer
buttons), hl-open, map-mode, side-hidden, no-3d, sv-open, touch`.

---

## 11. Tools and pipeline

| Step | Tool | Notes |
|---|---|---|
| 1. Trace the drawing | `tools/cad-import/` | `extract.mjs` (pdfjs: vector paths + text) → `faces.mjs` (closed faces + labels) → `boundary.mjs` (flood fill, road mouths closed) → `bclean.mjs` / `bnotch.mjs` (simplify) → `roads.mjs` (centre lines and widths from "WIDE ROAD" labels) → `build-layout.mjs`. Constants per drawing: `K` metres per PDF point (check it against the written dimensions), `GPS` corners (same as `map.json`), main-road vertices. Expect to adjust them for each drawing. |
| 1b. Side figures | `node tools/cad-sides/build.mjs <plan.pdf>` | needs `pdfjs-dist@4.10.38` (`--no-save`). Matches the plan's plot numbers to the plot centres (least squares, residual printed), gives each figure (`45'`, `38'-6"`) to the nearest side running the same way, copies a shared side's figure to the neighbour. Lists sides more than 2.5 ft off the drawn length: check them on the plan. |
| 1c. Confirmation workbook | `node tools/review/confirm.mjs <plan.pdf> <sheet.csv>` | section 0.5; **before M1**; output stays local |
| 2. Plot attributes | `sheet-import.mjs` (or `plots2json.py` for Excel) | joined by plot number; facing from the sheet is used only if it matches a road edge ≥ 3 m, otherwise the drawing decides and the report lists the plot |
| 2b. Sheet figures *(available plots)* | `curl -L -o tools/plot-sheet/work/sheet.csv "https://docs.google.com/spreadsheets/d/<id>/export?format=csv"` then `node tools/plot-sheet/build.mjs tools/plot-sheet/work/sheet.csv` | columns found by heading: Plot number, Dimension (`a / b / c / d`), Sq.ft, Cent, Status. Run again whenever the client changes the sheet or a plot is booked. |
| 3. Check | `npm run validate` | exit code 1 on anything that would break the site |
| 4. GPS | `?calibrate` | 2–4 far-apart corners |
| 5. Ground *(sloping sites)* | `tools/ground/sample.mjs` + `grid.mjs --write` | needs Chrome + `puppeteer-core`, a key allowing `localhost:4173`, ~8 min |
| 6. Neighbourhood *(extra)* | `node tools/surroundings/osm.mjs [--cached]` | 2.4 km around the site; retries Overpass mirrors; keeps the old copy on failure. **Google map data must not be copied** (its terms forbid it). |

Tools reuse the app's own modules (`geo.js`, `validate.js`) so the tools and the site agree exactly.

---

## 12. Configuration, hosting and keys

| Env var | What | If empty |
|---|---|---|
| `VITE_GMAPS_KEY` | Google Maps key | Map View greyed out; 3D still works |
| `VITE_LEAD_ENDPOINT` | Apps Script `/exec` URL | WhatsApp still opens and the Offers form still thanks the buyer, but nothing is saved or counted |
| `VITE_STATUS_ENDPOINT` *(Q3 = C)* | Apps Script `/exec?type=status` | bundled `plot-status.json` is used |

All `VITE_*` values end up in public JS, so lock each one down where it is issued.

**Google key:** enable the Maps JavaScript API + Map Tiles API; restrict to websites `https://<project>.vercel.app/*`
(+ custom domain; `localhost:5173/4173` only while testing); restrict to those two APIs; set a daily quota cap and a budget alert.

**`vercel.json`:** `plot-status.json` → `no-store`; `/data/*` → `max-age=0, must-revalidate`; `/assets/*` → 1 year immutable;
all pages: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy: camera=(), microphone=(), geolocation=()`.

**Vercel:** import the repo (detected as Vite: `npm run build` → `dist`), add the env vars, redeploy, turn on Analytics.
Client sites are commercial, so they need a **Pro** team (Hobby is non-commercial only); include the cost in the client's price or maintenance fee.

---

## 13. Quality bar

- **Mobile first.** Test on a mid-range Android (Chrome), iPhone Safari and desktop Chrome.
- Usable within **4 s on 4G**: render on demand, Three.js in its own chunk, procedural textures, Google only on demand,
  lower pixel ratio and shadows on phones.
- Every failure has a plain-words message: data errors on the loading screen, key problems on the map, sheet unreachable → WhatsApp still opens.
- Disclaimer visible: areas are approximate; the approved plan and sale deed govern.
- Accessibility: labels on all icon buttons, Esc and × close everything, visible focus, readable contrast, reduced motion respected.
- Privacy: personal data only in the client's private leads sheet. Nothing personal in analytics, URLs or the Intake Sheet.

### Milestones
| # | Milestone | Done when |
|---|---|---|
| M0 | Kick-off | 6 questions answered; 15-item checklist sent; 13-row answers table filled; completeness gate (0.4) passed, with any *later* items listed under Open items; confirmation workbook (0.5) sent and returned confirmed |
| M1 | Scaffold + data | Vite runs; data files (or Intake Sheet import) load and validate |
| M2 | 3D scene | plots, roads, labels, common use, surroundings, chips, compass, gestures |
| M3 | UI | top bar, find, colour modes, legend, sheet, card, share, `?plot=`, phone footer, chosen extras (Highlights, Locality, promo badge, Offers) |
| M4 | Map View | 3D + 2D fallback, GPS fit, banner, Back to site, `?calibrate` (+ ground grid if sloping) |
| M5 | Leads + analytics + status source | rows land in Leads/Enquiries; Summary works; analytics shows visits; Q3 path works end to end |
| M6 | QA + launch | device pass, key restricted, live on the Pro team, handover note |

### Acceptance checklist
- [ ] Every control in section 4 is present and works on a phone and on desktop
- [ ] Changing the status source updates plot colours, legend counts and the plot card
- [ ] `?plot=N` opens plot N; a shared link opens the same plot on another phone
- [ ] An Offers-form lead lands in the sheet; with the endpoint unreachable the buyer still sees the thank-you, and the queued lead arrives on the next visit
- [ ] Enquire on WhatsApp opens the **WhatsApp app directly** on Android and iPhone (falls back to `wa.me` without the app; new tab on desktop), with no page link in the text, and logs an anonymous Enquiries row
- [ ] The same mobile + plot within 10 min gives one row; a retried request gives one row
- [ ] No personal data in Vercel Analytics (check an event's URL)
- [ ] Map View: wrong or missing key shows a readable message; a 3D failure falls back to 2D
- [ ] Switching 3D View ↔ Map View closes the card and every dialog, and opens the other view at its starting position
- [ ] A plot selected on the map sits fully clear of the card and panels (phone portrait and desktop)
- [ ] Plot numbers and side lengths read upright from every direction (3D Entrance view; map turned round)
- [ ] The phone footer fits a 360 px screen; the promo badge shows only in the opening view and never covers a dialog
- [ ] Highlights / Locality / promo buttons are hidden when their data is empty
- [ ] Only one dialog is ever open; after the Offers form closes on a phone (keyboard used) the page is not left shifted,
      and no closed panel peeks in; no sideways scroll on a tablet held sideways
- [ ] Custom landmarks sit at their real GPS spot in both views; arrows show a sensible travel time; major ones are named
      (short names on phones); hidden places stay hidden
- [ ] Offer badges show their pictures on both loading screens and in the Offers form
- [ ] `npm run validate` passes; no client-specific text in `src/` (`grep` the client name)
- [ ] API key restricted to the live address only

---

## 14. Decisions from the v1 build (keep unless the client asks otherwise)

These changed during the v1 build, so they are the defaults now:

1. **Touch gestures:** one finger pans (not rotates); two fingers pinch-zoom and twist to turn after a ~7° threshold;
   no touch tilt; a separate **Rotate 45°** button.
2. **3D View | Map View** moved to a top-right segment (it was in the map bar) and is the main view switch.
3. **Status is the default colour mode** when status data exists; the legend sits under the mode buttons on one line, with counts.
4. **The details sheet is hidden on phones** until Site Details is tapped (it used to peek). The phone footer docks
   two rows at the bottom: camera chips (or the map bar), then icon-only WhatsApp · Instagram · Highlights · Locality ·
   Offers and a Site Details pill.
5. **Keep the selected plot in view:** when the card opens, the camera slides so the plot isn't under the card or panels.
6. **Map View opens 740 m out** (it was ~3.5 km out); zoomed out it has a name banner, distance labels for villages, highway and railway, detail
   labels only when zoomed in, a capped zoom-out, and a **Back to site** pill.
7. **Branded waiting screens** (coin-spin logo + offers ticker) on first load and while the map loads; the first one
   runs from inline HTML before the JS bundle arrives.
8. **Offers button** opens the lead form without a plot and saves to the sheet only (no WhatsApp), then thanks the buyer.
9. **Street View and Orbit** are built but have no button by default.
10. **WhatsApp opens inside the tap** (pop-up blockers), straight into the app on phones (Android intent with a `wa.me`
    fallback; `whatsapp://` on iOS with a 1.6 s `wa.me` fallback). The lead form pre-fills from the last submission.
11. **Switching 3D View ↔ Map View starts fresh:** the selection clears, every popup closes, and the opened view is
    reset to its opening position, so a camera position or popup from one view never carries over to the other
    ("swap view" fix).
12. **On the map, a selected plot is centred in the free part of the screen**, worked out from the real card and panel
    sizes each time. The earlier fixed offset (30 % of the range, phones only) did not adapt to the card's real height
    or to desktop.
13. **The plot card's Enquire on WhatsApp goes straight to WhatsApp, with no form.** The tap is still counted
    (anonymous Enquiries row). Names and numbers are collected only by the Offers form.
14. **No page link in WhatsApp messages**: just the plot and the question. Share this plot still sends the link.
15. **The full gesture-hint overlay was removed**; a small one-time **tap hint** on a real plot replaced it (section 4.3).
16. **Locality became its own button and dialog** (grouped, colour-coded, place names as tags) instead of a Details
    tab, and a **Highlights** dialog lists the layout's features with icons. Details keeps Layout and Rules.
17. **Promo badge** for one headline offer: small in the opening view, big when tapped, gone when zoomed in.
18. **Plot numbers and side lengths always read upright**: half-turn flip in 3D when looking south, quarter turns
    on the map, with a margin so they don't flicker.
19. **On the map, the layout is lifted slightly when seen from far out**, because Google's rough far-away ground can hide it.
20. **Landmark arrows show travel time, not distance** (distance is still in the scene label and on a tap).
21. **Custom landmarks from the promoter** (from client feedback in v1): their own GPS list, with icons, colour for
    major ones, short phone names, and switches to drop the highway / railway arrows or hide map places.
22. **Offer badges carry pictures** instead of a 🎁 or ✓ (from client feedback in v1).
23. **One dialog at a time**, with the page scroll reset after a dialog closes, and closed panels fully hidden (fixes
    from v1 testing on phones and tablets: a keyboard-shifted page and a widened page).

### Client edits, December 2026 ("Edit Works" PDF)
- **Approvals per plot:** `project.json approvals` (plots, layout, approval): 10–15 Sri Ragavendra Nagar, DTCP; 1–9 Extension,
  no approval text shown (removed at the client's request, December 2026). The page header stays "DTCP Approved No. 182/2012" on the promoter's instruction.
- **Plots 7 and 8:** sides from the client's papers, areas unchanged; plot 8 counts as West facing (`FIX` in `tools/build-layout.mjs`).
- **Landmarks:** `tools/landmarks.mjs` -> `layout.json landmarkModels` (3D models, `src/scene/landmarks.js`) and `surroundings` (names, both views).
- **Roads A, B, C**, the 30 ft road from the Western Bypass, a second entrance on the north, and water in the PAP canal.
