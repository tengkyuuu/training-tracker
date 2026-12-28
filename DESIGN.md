---
name: Training Line
description: A personal training tracker where the whole program is one metro line and progress is the train moving along it, built in Anda Soft / System.
colors:
  ink: "#242a32"
  paper: "#f4f1ea"
  panel: "#f3f0ea"
  raised: "#f9f7f3"
  soft: "#505966"
  faint: "#9299a3"
  rule: "#e3dfd6"
  well: "#ecebe9"
  accent: "#0758e8"
  accent-deep: "#0645bb"
  accent-ink: "#0645bb"
  accent-soft: "#e5edfa"
  danger: "#b53e36"
  signal: "#65aaff"
  lamp: "#f2c14e"
  ok: "#28744b"
  warn: "#866019"
  progress: "#0758e8"
  on-color: "#ffffff"
  phase-java-core: "#e8710a"
  phase-codility: "#d62839"
  phase-spring: "#2a9d5c"
  phase-microservices: "#0e8c8c"
  phase-fed-core: "#2563c9"
  phase-react: "#7b4bd1"
  phase-ai-comms: "#7a8291"
typography:
  display:
    fontFamily: "Plus Jakarta Sans Variable, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.045em"
    fontFeature: "\"tnum\""
  headline:
    fontFamily: "Plus Jakarta Sans Variable, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Plus Jakarta Sans Variable, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  metric:
    fontFamily: "Plus Jakarta Sans Variable, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.03em"
    fontFeature: "\"tnum\""
  body-lg:
    fontFamily: "Plus Jakarta Sans Variable, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "Plus Jakarta Sans Variable, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.375
  label:
    fontFamily: "Plus Jakarta Sans Variable, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.25
  tab-label:
    fontFamily: "Plus Jakarta Sans Variable, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.25
rounded:
  control: "12px"
  button: "14px"
  tile: "18px"
  sheet: "26px"
  dialog: "28px"
  full: "9999px"
spacing:
  hair: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  section: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-color}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "14px 0"
    width: "100%"
  button-primary-pill:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-color}"
    rounded: "{rounded.full}"
    padding: "12px 20px"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.button}"
    padding: "14px 0"
    width: "100%"
  chip:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.soft}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  chip-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-color}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  status-pill:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "6px 12px 6px 10px"
  input-field:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
  input-field-focus:
    backgroundColor: "{colors.panel}"
  sheet:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.sheet}"
    padding: "20px"
  segmented:
    backgroundColor: "{colors.well}"
    rounded: "{rounded.full}"
    padding: "4px"
  segmented-thumb:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.accent-ink}"
  tab-bar:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.dialog}"
    padding: "6px"
  logo:
    textColor: "{colors.ink}"
    size: "38px"
  check:
    size: "28px"
    rounded: "{rounded.full}"
---

# Design System: Training Line

## Overview

**Creative North Star: "The Metro Line, in Anda's soft relief"**

The whole program is one transit line drawn across the top of the Today view. Phases are colored line segments, days are stops, assessments are stations, and a small cobalt train with a warm lamp and a pale-blue halo marks where you are. Everything else (rings, checklists, milestones, problem log) sits below the line on softly raised ivory sheets and borrows its hue from the phase you are in.

The visual world is the user's own system, **Anda Soft / System** (source: `Projects/Anda/DESIGN.md` and `Anda/mobile/src/theme/*.ts`): ivory paper, surfaces lifted by a paired light-and-dark shadow, fields and tracks pressed into the paper, one cobalt for every action and selection, charcoal type in Plus Jakarta Sans. Dark mode is Anda's charcoal night: the same relief turned down, never black. Density is calm: one column on phones, a 232px sidebar plus a two-column content grid on laptops, 32px between sections.

Motion is the reward layer. The train glides to today on load, rings sweep closed, counts roll up, checks fill with a spring and draw their tick, and finishing a day fires a burst in the phase color while the train hops to the next stop. Reduced motion removes all of it and lands on final states.

**Key Characteristics:**
- The metro line is the hero of the first viewport; the charcoal headline above it names the next station, underlined in that station's phase color.
- Seven phase colors carry all wayfinding; cobalt carries all action and selection; warm neutrals carry everything else.
- Raised surfaces (sheets, pills, controls) and pressed surfaces (fields, tracks, today's cell) are the only two depths at rest.
- Plus Jakarta Sans at 700 for headlines and figures, tabular numerals everywhere.
- Spring and expo-out motion on every state change that means progress.

## Colors

Anda's warm ivory neutrals with a single cobalt action color, a seven-color transit palette for phases, and a pale signal blue plus a warm lamp for "you are here".

### Primary
- **Cobalt** (`accent` #0758e8, hover `accent-deep` #0645bb): the one action and selection color. Primary buttons, selected result chips, the train body, the caret, the focus ring (`--focus`). Cobalt fills always carry the Anda bevel (`--shadow-accent`: a soft blue drop plus an inner highlight and inner shade). Dark mode uses #2b6bef / #1f5bd6.
- **Cobalt Ink** (`accent-ink` #0645bb, dark #94c3ff): cobalt as text. Selected nav items, the segmented thumb's label, secondary buttons, inline links ("Review"), today's weekday letter.
- **Cobalt Soft** (`accent-soft` #e5edfa, dark 14% signal): reserved tint for cobalt-on-surface washes.

### Secondary
- **Transit Palette** (`phase-java-core` Signal Orange, `phase-codility` Line Red, `phase-spring` Garden Green, `phase-microservices` Deep Teal, `phase-fed-core` Route Blue, `phase-react` Violet, `phase-ai-comms` Slate Grey; defined in `src/lib/plan.ts`): one per phase, identical in both modes because they are data. Used solid for line segments, station rings, filled checks, today's ring, phase labels and the hero's station underline; used as `color-mix` tints for everything softer: 12% for the "stop complete" banner, 16% for pill backgrounds, ring and bar tracks, 22% mixed into paper for the untravelled line, 26% for the vertical spine behind a day's checks.

### Tertiary
- **Signal Blue** (`signal` #65aaff): the train's pulsing halo, text selection (40% mix), and a guest color in every burst. It means "now", never a category.
- **Lamp** (`lamp` #f2c14e): the train's headlamp only. The one warm note in the chrome.

### Neutral
- **Ivory Paper** (`paper` #f4f1ea): app ground; dark #14171c.
- **Panel** (`panel` #f3f0ea): every raised surface (sheets, pills, chips, nav indicators, dialog); dark #20252c. Panel sits almost on paper's value: the shadow, not a tone step, makes it a surface.
- **Raised** (`raised` #f9f7f3): the segmented-control thumb, one notch lighter than panel; dark #37404c.
- **Charcoal Ink** (`ink` #242a32): all primary text, the hero headline, terminus bars, station names; dark #f1efea.
- **Soft** (`soft` #505966): secondary text, unselected tabs and chips, placeholders; dark #b0b8c3.
- **Faint** (`faint` #9299a3): habit bullets, rest-day numerals, the scrollbar thumb, the Line ring's track; dark #7a8492.
- **Rule** (`rule` #e3dfd6): 1px dividers inside sheets and the dashed empty-state border; dark #353d48.
- **Well** (`well` #ecebe9): the fill of every pressed surface; dark #171b20 (darker than panel, so wells read as sunk in both modes).
- **Edge** (`--edge`, 90% ivory-white; dark 4.5% white): the 1px inset hairline on every raised surface.
- **Danger** (`danger` #b53e36): missed-stop dot, "Past due", delete actions, overdue flags; dark #f0857c.
- **On Color** (`on-color` #ffffff): text and ticks on cobalt or phase fills.

### Dark mode
Set by `data-theme` on `<html>`, from the saved choice (sun/moon button, or Light / Dark / System in the profile sheet) or the system. The seven line colors are tokens (`--line-java`, `--line-codility` and so on) with brighter dark values: java #ff9a4a, codility #ff7482, spring #55cf8c, micro #3cc7c4, fed #6fa8ff, react #b196ff, ai #aab4c3. Marks on top of a line color use `--on-phase` (white on ivory, charcoal at night). Unfilled rings and bars use `track()`: tinted on ivory, near neutral on charcoal, so they never turn brown.

### Status
Muted, Anda-tuned values, each darker in light mode for contrast on ivory and brighter in dark.
- **OK** (`ok` #28744b, dark #6ccb94): a problem solved, a milestone done, a live streak.
- **Warn** (`warn` #866019, dark #e3b25c): solved with help, problem pace behind.
- **Progress** (`progress`): equal to cobalt in this build; a milestone in progress.

Status colors appear as icon and dot color inside raised pills, as text, and as thin bars; never as large fills.

### Named Rules
**The One Cobalt Rule.** Cobalt is the only action and selection color. Anything you can press next, or anything currently chosen (nav item, segmented option, result chip), is cobalt fill or cobalt ink. Phases never act; cobalt never names a phase.

**The Phase Owns the Hue Rule.** Any other saturated color on screen names a phase or one of the status tokens. Day sheets, checks, labels, banners, the Today ring and the hero underline take the color of the relevant phase; practice problems wear the Codility phase color (`PROBLEMS_COLOR`). Components read a token or a phase, never a hard-coded hex.

**The Tint, Don't Invent Rule.** Softer phase variants are `color-mix` tints at the fixed steps above, never new hex values.

## Typography

**Display Font:** Plus Jakarta Sans Variable (`@fontsource-variable/plus-jakarta-sans`, with system-ui, sans-serif)
**Body Font:** Plus Jakarta Sans Variable
**Label/Mono Font:** Plus Jakarta Sans Variable; numerals are tabular app-wide (`font-variant-numeric: tabular-nums` on html).

**Character:** Anda's one humanist-geometric family. Hierarchy comes from size and weight (400 / 500 / 600 / 700) and tight negative tracking at the top of the ramp; nothing goes above 700.

### Hierarchy
- **Display** (700, 36px on phones, 52px from 640px, line-height 1.04, -0.045em, max 16ch on phones): one h1 per view. On Today it is the charcoal countdown sentence ("12 days to the Spring station."); the station name is underlined in its phase color (0.11em thick, 0.14em offset, skip-ink off), set like a map label.
- **Headline** (700, 22px, -0.03em): the Up next task title and the "All caught up." line.
- **Title** (700, 19px, -0.025em): section headings above sheets ("This week", "Next stop") and sheet headings; a 13px 500 soft aside sits on the baseline.
- **Metric** (700, 20px, -0.03em): ring legend values; the denominator drops to 14px 600 soft.
- **Body Large** (600, 16px, 1.375): the text of a checklist item; drops to 400 soft with a 1px line-through when checked.
- **Body** (400, 15px, 1.375): descriptions, notes, habits, secondary lines.
- **Label** (600, 13px): status pills, phase labels in phase color (12px on task parts and legends), chips. Sentence case.
- **Tab Label** (600, 11px): mobile tab bar; the week strip's narrow weekday letters use 11px 600 with 0.12em tracking.

### Named Rules
**The Seven Hundred Ceiling Rule.** 700 is the heaviest weight. Emphasis beyond that comes from size, tracking and the phase underline, not from 800 or a second face.

**The Departures Board Rule.** Every count, date and figure uses tabular numerals and rolls up to its value rather than appearing.

## Layout

Mobile-first single column inside a 1180px max container. Phones: 16px side padding (24px from 640px), a header row with the logo and the Backup button, content, and a floating tab bar 12px off the bottom edge with 144px of bottom padding reserved beneath content. From 1024px: a sticky 232px sidebar (logo, nav, Backup at the foot) beside the content column with a 40px gap, and the Today view splits into a 1.3fr / 1fr grid (Up next and the day sheet left; rings, readiness and next stop right).

Today's order: hero headline with status pills, the metro line, the week strip, then the two-column grid, then Daily habits. Rhythm: 32px between sections, 12px between a section heading and its sheet, 20px sheet inner padding (24px on Up next), 4px horizontal inset on headings so their text aligns with sheet content. Safe-area insets are honored at top and bottom.

The metro line goes full content width. Below 640px it switches to a compact geometry that windows 560 of the line's 1000 units around the train, pinning station labels to the window edge rather than clipping them.

## Elevation & Depth

Anda's soft relief: every surface is either **raised** (lifted off the paper by a paired shadow, dark bottom-right and white top-left, plus a 1px inset edge hairline) or **pressed** (sunk into the paper by the same pair turned inward over a well fill). There is no flat bordered card. Dark mode keeps both depths: the dark half deepens to black at 38-55%, the light half drops to 3-4% white, and the well goes darker than paper.

### Shadow Vocabulary
- **Soft** (`--shadow-soft`: `3px 3px 7px rgb(167 163 154 / 0.22), -3px -3px 7px rgb(255 255 255 / 0.94)`): small raised things via the `raised` utility: status pills, unselected chips, secondary buttons, nav indicators, segmented thumb.
- **Sheet** (`--shadow`: `6px 6px 14px ... / 0.25, -6px -6px 14px ...`): every `.sheet` (26px radius), phase jump pills.
- **Lift** (`--shadow-lift`: `8px 8px 20px ... / 0.3, -8px -8px 20px ...`): floating chrome only: mobile tab bar, dialogs, the floating mock button.
- **Inset** (`--inset`: `inset 3px 3px 7px rgb(164 164 164 / 0.24), inset -3px -3px 7px rgb(255 255 255 / 0.9)`): the `pressed` utility: inputs, segmented track, today's week-strip cell, review stat tiles.
- **Cobalt bevel** (`--shadow-accent`): the `cobalt` utility: a blue drop plus inner highlight and inner shade on every cobalt fill.

### Named Rules
**The Raised Acts, Pressed Holds Rule.** Things you read or press are raised; things that hold a value (fields, tracks, the current cell) are pressed. A selection indicator is a raised piece sliding inside a pressed or bare track.

**The Float Earns Glass Rule.** Backdrop blur and the lift shadow belong only to things that hover over scrolling content (tab bar at 90% panel with xl blur, dialog scrim). Resting sheets get the sheet shadow and nothing more.

## Shapes

Soft continuous corners scaled to the surface: 12px for fields and inline controls, 14px for full-width buttons, 18px for week-strip cells and inner tiles, 22px for the mobile tab indicator and empty-state boxes, 26px for sheets, 28px for the tab bar and dialogs. Everything state-like or navigational is a full pill: status pills, chips, inline buttons, the segmented track and thumb, the sidebar indicator, checks, stops, stations, progress bars. The metro line uses round caps; terminus bars are 10x52 pills in ink. Dashed borders appear only on empty states.

## Components

### Buttons
Raised and soft, pressed rather than hovered.
- **Primary:** `cobalt` fill with the bevel, white text, 700 weight; full width at 14px radius and 14px vertical padding in sheets and dialogs, or a 20px x 12px pill with a leading tick in Up next. Hover deepens to `accent-deep`.
- **Secondary:** `raised` panel pill or 14px block with cobalt-ink text and the soft shadow; a trailing arrow when it navigates.
- **States:** press scales to 0.98 (0.95-0.97 on pills); focus is a 2px `--focus` cobalt outline at 3px offset; disabled drops to 25% opacity.
- **Text / Destructive:** bold 13-15px text in soft or danger, no fill.

### Chips
- **Result chips (Problems):** pills at 13px; unselected are `raised` with soft text (ink on hover), selected are `cobalt` with 700 white text.
- **Status pills (`Pill`):** always a raised neutral pill with charcoal 600 text; the tone (ok, warn, danger, neutral) lives only in the 14px leading icon or 6px dot and in the words. Pace, streak and problem pace on Today use these.
- **Phase pills:** phase-colored text on a 16% tint ("Assessment" on a day sheet); phase jump pills on the Line are panel with the sheet shadow, a color dot and a 1px lift on hover.

### Cards / Containers
- **Corner Style:** 26px (`.sheet`).
- **Background:** panel.
- **Shadow Strategy:** sheet shadow plus the inset edge hairline.
- **Border:** none outside; internal 1px rule dividers between list rows and before the notes field.
- **Internal Padding:** 20px (24px on Up next, 16px on dense rows on phones).

### Inputs / Fields
- **Style:** `pressed` (well fill with the inset pair), 12px radius, 1px transparent border, 16px text (prevents iOS zoom), soft placeholder, cobalt caret.
- **Focus:** border turns cobalt and the fill lifts to panel over 200ms (some fields use a 2px cobalt ring instead).
- **Inline notes:** the day sheet's notes textarea is borderless and transparent, separated only by a rule.

### Navigation
- **Logo:** the bare mark (public/mark.png) at 38px in the ink color, no tile, beside "Training Line" (18px 700) and a 12px soft subline. App and tab icons need a solid ground, so there it is white on charcoal #14171c.
- **Desktop sidebar:** 44px pill rows (22px stroke icon, 15px label); a single `raised` pill indicator slides between rows over 500ms expo-out; the active row is 600 cobalt ink with a thicker icon stroke, others 500 soft. Number-key hints appear on hover. A button beside the logo (or the [ key) folds the sidebar from 232px to a 56px icon rail; names become tooltips and the choice is saved per device.
- **Mobile:** a floating tab bar (28px radius, 90% panel, xl blur, lift shadow) of four equal columns (icon over 11px label); a `raised` 22px indicator slides behind the active tab, whose label turns cobalt ink.
- **Segmented control:** a `pressed` pill track with a `raised` pill thumb sliding over 300ms; selected label 600 cobalt ink, others 500 soft.

### Week strip
Seven cells in one sheet. Today's cell is `pressed` with a cobalt-ink weekday letter; planned days hover to a 60% well; each cell ends in a state mark (phase-filled tick when done, rule dash on rest days).

### The Metro Line (signature)
Full-width SVG. Each phase is a 16px round-capped segment (14px compact): a 22% paper-mixed tint for the untravelled line, solid color clipped up to today. Daily stops are small white dots (solid done, 50% white upcoming, hollow ring if missed). Assessment stations are circles with a phase-color ring, panel inside until passed and solid after, labels alternating above and below (700 ink name, 600 date line in soft, phase color on the day). The train is a 52x34 cobalt capsule outlined in paper, with a paper window and a warm `lamp` headlamp, under a pulsing signal-blue halo (2.6s). On load the travelled clip and train sweep in; completing today's stop pops the stop, the train hops forward with a small arc, and a small burst fires.

### Check (signature)
Things-style 28px circle with a 2px inset ring in the phase color and a 14% tint on hover. On check: the fill springs in (0.32s back-out), the white tick draws itself (0.24s), the button settles from 0.92 with an elastic ease, and a small 10-particle burst fires in phase color plus signal blue. Checks in a day sheet sit on a 3px vertical spine tinted 26%.

### Rings (signature)
Fitness-style concentric rings: Today (phase color), The Line (segmented through all seven phase colors), Problems (Codility phase color). 16% tracks, round caps, sweep over 1.2s staggered 80ms on first sight, 0.8s from the previous value on change. 124px with a three-row legend in a sheet; 52px inline in the day sheet header on phones.

### Celebration
Finishing a day expands a 12% phase-tint banner with a filled tick ("Stop complete. Next: ...") and fires one big 36-particle burst (phase color, signal blue, white) that arcs up and falls.

### Smart layer
All reasoning lives in `src/lib/insights.ts` (pure functions), so every screen gives the same answers:
- **Pace** pill: past stops left open = behind; future stops already done = ahead. Finishing today never hides a missed day.
- **Streak**: consecutive finished plan days; today counts only once it is done.
- **Up next**: one action, in this order: today's first open task, the oldest missed stop, a problem to retry, then getting ahead. One cobalt tap marks it done.
- **This week** strip: Monday to Sunday, each day done / partial / missed / today / upcoming / rest, with a weekly review.
- **Readiness** for the next assessment.
- **Catch up**: up to three missed stops with inline checks.
- Laptop shortcuts: keys 1 to 4 switch sections.

### Motion rules
- Intros (train arrival, ring sweep, number roll-up) play once per visit, keyed in `motion.ts`; returning to a tab shows the finished state, and only real changes animate after that.
- Only transform and opacity animate. The train and its halo are an HTML layer above the static SVG line, so moving and pulsing them never repaints the line.
- Tab changes are a short fade-settle, not a staggered fly-in.
- Durations come from `DUR` (0.18 / 0.32 / 0.6 / 1.2s) with expo-out (`cubic-bezier(0.16, 1, 0.3, 1)`), power2 in-out for travel, and `back.out(1.6)` springs for checks. Buttons transition color, background, shadow and transform over 180ms.

## Do's and Don'ts

### Do:
- **Do** make every primary action and every selection cobalt (fill with the bevel, or cobalt-ink text on a raised piece), and nothing else cobalt.
- **Do** build surfaces from the two depths: `raised` / `.sheet` for things you read or press, `pressed` for fields, tracks and the current cell.
- **Do** keep status pills raised and neutral, with the tone in the icon and the words.
- **Do** take every other saturated color from the phase of the thing shown, as solid or as `color-mix` tints at 12%, 16%, 22% or 26%.
- **Do** set the hero in charcoal Plus Jakarta Sans 700 with the station name underlined in its phase color, and roll counts up rather than snapping them.
- **Do** keep dark mode as Anda's charcoal night (#14171c paper, #20252c panels, darker wells) with the same relief turned down.
- **Do** animate progress with expo-out and springs on checks, and land every animation on its final state under reduced motion.

### Don't:
- **Don't** use a phase color, ink, or a status color as an action fill; ink-filled buttons belong to the retired look.
- **Don't** tint a status pill's background or color its text; a pill's tone is its icon.
- **Don't** draw flat bordered cards or use a single drop shadow; relief is always the paired light/dark shadow plus the edge hairline.
- **Don't** go pure black in dark mode, or above weight 700, or introduce a second typeface.
- **Don't** use signal blue or the lamp for anything but "now" (the train, its halo, selection, bursts).
- **Don't** put blur or the lift shadow on resting sheets; they belong to floating chrome.
- **Don't** fire more than one burst per completion, or burst on anything that is not a completion.

Small uppercase tracked labels are Anda's overline style. They appear only as labels inside a control or tile (weekday letters in the week strip, the weekly review's tile labels), never as an eyebrow above a heading.
