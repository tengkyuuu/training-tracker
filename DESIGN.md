---
name: Training Line
description: A personal training tracker where the whole program is one metro line and progress is the train moving along it.
colors:
  ink: "#1c1c1e"
  paper: "#f2f2f7"
  panel: "#ffffff"
  raised: "#ffffff"
  soft: "#6c6c72"
  faint: "#aeaeb2"
  rule: "#e3e3e8"
  well: "#ebebf0"
  danger: "#c4001a"
  signal: "#ffcc00"
  ok: "#1f7a36"
  warn: "#975400"
  progress: "#0058c4"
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
    fontFamily: "Overpass Variable, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.03em"
    fontFeature: "\"tnum\""
  title:
    fontFamily: "Overpass Variable, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  metric:
    fontFamily: "Overpass Variable, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\""
  body-lg:
    fontFamily: "Overpass Variable, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "Overpass Variable, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.375
  label:
    fontFamily: "Overpass Variable, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.25
  tab-label:
    fontFamily: "Overpass Variable, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.25
rounded:
  control: "12px"
  button: "14px"
  row: "16px"
  sheet: "22px"
  floating: "24px"
  dialog: "28px"
  full: "9999px"
spacing:
  hair: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  section: "36px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "14px 0"
    width: "100%"
  button-secondary:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "14px 0"
    width: "100%"
  chip:
    backgroundColor: "{colors.well}"
    textColor: "{colors.soft}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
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
    rounded: "{rounded.control}"
    padding: "4px"
  segmented-thumb:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
  tab-bar:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.floating}"
    padding: "6px"
  check:
    size: "28px"
    rounded: "{rounded.full}"
---

# Design System: Training Line

## Overview

**Creative North Star: "The Metro Line"**

The whole program is one transit line drawn across the top of the app. Phases are colored line segments, days are stops, assessments are stations, and a small dark train with a yellow halo marks where you are. Everything else (rings, checklists, milestones, problem log) sits below the line on quiet rounded sheets and borrows its color from the phase you are in.

The craft bar is Apple Fitness and Things 3: a cool off-white ground with white sheets in light mode, true black with graphite sheets in dark mode, one sans family set heavy for headlines and numbers, round Things-style checks, and Fitness-style concentric rings. Density is calm: one column on phones, a 232px sidebar plus a two-column content grid on laptops, 36px between sections.

Motion is the reward layer. The train glides to today on load, rings sweep closed, counts roll up, checks fill with a spring and draw their tick, and finishing a day fires a confetti burst in the phase color while the train hops to the next stop. Reduced motion removes all of it and lands on final states.

**Key Characteristics:**
- The metro line is the hero of the first viewport; nothing competes with it for saturation.
- Seven phase colors carry all wayfinding; neutrals carry everything else.
- Ink-filled buttons, well-filled secondary controls, white sheets with a whisper shadow.
- Heavy Overpass (800) for headlines and figures, tabular numerals everywhere.
- Spring and expo-out motion on every state change that means progress.

## Colors

A neutral Apple-system ground with a seven-color transit palette for phases and a single signal yellow for "you are here".

### Primary
- **Near-Black Ink** (`ink`): text, primary buttons, selected chips, terminus bars, the train body, and the focus ring. The system's action color is ink, not a hue. Dark mode flips it to #f5f5f7.

### Secondary
- **Transit Palette** (`phase-java-core` Signal Orange, `phase-codility` Line Red, `phase-spring` Garden Green, `phase-microservices` Deep Teal, `phase-fed-core` Route Blue, `phase-react` Violet, `phase-ai-comms` Slate Grey): one per phase. Used solid for line segments, station rings, filled checks, today's ring, and the phase name; used as `color-mix` tints for everything softer: 14-16% for pill backgrounds and the "stop complete" banner, 18% for ring and bar tracks, 24% mixed into paper for the untravelled line, 30% for the vertical spine behind a day's checks.

### Tertiary
- **Signal Yellow** (`signal`): the train's pulsing halo and headlamp, the today marker ring on the Line view, text selection (55% mix), and a guest color in every confetti burst. It means "now", never a category.

### Neutral
- **Cool Paper** (`paper`): app ground; true black (#000000) in dark mode.
- **Sheet White** (`panel`): every card, dialog, sidebar indicator, tab bar; graphite #1c1c1e in dark.
- **Raised** (`raised`): the segmented-control thumb, lifted one step above panel; #48484c in dark.
- **Soft Grey** (`soft`): secondary text, unselected tabs and chips, placeholders; #9a9aa1 in dark.
- **Faint Grey** (`faint`): habit bullets and the scrollbar thumb; #5a5a5f in dark.
- **Rule** (`rule`): 1px dividers inside sheets and the dashed empty-state border; #2c2c2e in dark.
- **Well** (`well`): recessed fills for inputs, secondary buttons, unselected chips, segmented track, the mobile tab indicator; #2c2c2e in dark.
- **Danger Red** (`danger`): missed-stop dot, "Past due", delete and erase actions, the "Not yet" problem result; #ff6b6b in dark.
- **On Color** (`on-color`): white ticks and lit stops drawn on top of a phase fill.

### Status
The only saturated hues that do not name a phase. Each has a darker light-mode value tuned for 4.5:1 on white and a brighter dark-mode value.
- **OK Green** (`ok`): a problem solved, a milestone done; #3ddc6a in dark.
- **Warn Amber** (`warn`): a problem solved with help; #ffb340 in dark.
- **Progress Blue** (`progress`): a milestone in progress; #6aa8ff in dark.

Status colors appear as text, dots and 16-18% tinted pills, never as large fills.

### Named Rules
**The Phase Owns the Hue Rule.** A saturated color on screen names a phase or one of the three status tokens. Day sheets, checks, labels, banners, and the Today ring take the color of the day's phase; practice problems wear the Codility phase color because they are Codility prep (`PROBLEMS_COLOR` in plan.ts). Nothing picks a hue for decoration, and components never hard-code a hex value: they read a token or a phase.

**The Tint, Don't Invent Rule.** Softer variants are `color-mix` tints of the phase color at the fixed steps above, never new hex values.

**The Ink Acts Rule.** Primary actions are ink on paper text. Color marks progress; ink marks what you can press next.

## Typography

**Display Font:** Overpass Variable (with system-ui, sans-serif)
**Body Font:** Overpass Variable
**Label/Mono Font:** Overpass Variable; numerals are tabular app-wide (`font-variant-numeric: tabular-nums` on html).

**Character:** One transit-signage family, from 400 body to 800 headlines. The weight jump, not a second face, carries hierarchy; numbers sit heavy and aligned like a departures board.

### Hierarchy
- **Display** (800, 32px on phones, 44px from 640px up, line-height 1.05, -0.03em): one per view as the h1; on Today it is the countdown sentence with the number and station name set in the station's phase color. Balanced wrapping.
- **Title** (800, 19px, -0.01em): section headings above sheets ("Next stop", "Every day") and the day sheet's heading, often followed by a 700 soft-grey date aside.
- **Metric** (800, 20px, -0.01em): ring legend values; the denominator drops to 15px 600 soft. Larger metric figures appear at 24px (milestone day number) and 30px (problems solved count).
- **Body Large** (600, 17px, 1.375): the text of a checklist item; drops to 400 soft with a 1px line-through when checked.
- **Body** (400, 15px, 1.375): descriptions, notes, habits, secondary lines.
- **Label** (700, 13px): task-part labels in phase color, ring legend names, pills, chips. Sentence case.
- **Tab Label** (700, 11px): mobile tab bar only.

### Named Rules
**The Weight Carries It Rule.** Hierarchy comes from weight (400 / 600 / 700 / 800) and size inside one family. No second typeface.

**The Departures Board Rule.** Every count, date and figure uses tabular numerals and rolls up to its value rather than appearing.

## Layout

Mobile-first single column inside a 1180px max container. Phones: 16px side padding (24px from 640px), a header row with the logo and a Backup text button, content, and a floating tab bar 12px off the bottom edge with 144px of bottom padding reserved beneath content. From 1024px: a sticky 232px sidebar (logo, nav, Backup at the foot) beside the content column with a 40px gap, and the Today view splits into a 1.3fr / 1fr grid (day sheet left; rings and next stop right).

Rhythm: 36px between sections, 12px between a section heading and its sheet, 20px sheet inner padding, 4px horizontal inset on headings so their text aligns with sheet content. Safe-area insets are honored at top and bottom.

The metro line goes full content width. Below 640px it switches to a compact geometry that windows 560 of the line's 1000 units around the train (a little behind, mostly ahead), pinning station labels to the window edge rather than clipping them. On the Line view, phase headers stick to the top on a blurred 85% paper bar.

## Elevation & Depth

Light mode is lifted-but-quiet: sheets float on the paper ground with a two-layer ambient shadow, and floating chrome (mobile tab bar, dialog) gets a deeper lift. Dark mode drops ambient shadow for a 1px white hairline at 4-6% and lets the black-versus-graphite tone step carry depth. Glass appears only on things that float over content: the tab bar (85% panel, xl backdrop blur), sticky phase headers (85% paper), and the dialog scrim (2px blur).

### Shadow Vocabulary
- **Sheet** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px -12px rgb(0 0 0 / 0.12)`; dark `0 0 0 1px rgb(255 255 255 / 0.04)`): every sheet, the sidebar selection indicator, phase jump pills, today's and expanded rows on the Line.
- **Lift** (`box-shadow: 0 2px 6px rgb(0 0 0 / 0.06), 0 18px 40px -16px rgb(0 0 0 / 0.22)`; dark adds a 0.06 hairline and an 0.8 black drop): the mobile tab bar and the Backup dialog.
- **Thumb** (`box-shadow: 0 1px 3px rgb(0 0 0 / 0.12)`): segmented-control thumb only.

### Named Rules
**The Float Earns Glass Rule.** Blur and the lift shadow belong to things that hover over scrolling content. Resting sheets get the sheet shadow and nothing more.

## Shapes

Soft continuous corners throughout, scaled to the size of the surface: 12px for controls and nav items, 14px for full-width buttons, 16px for Line rows, 22px for sheets, 24px for the floating tab bar, 28px for the dialog. Nested shapes keep concentric corners (segmented track 12px with a 9px thumb at 4px inset; tab bar 24px with an 18px indicator at 6px inset). Everything state-like is a full circle or pill: checks, stops, stations, chips, status buttons, progress bars, phase dots. The metro line itself uses round caps; terminus bars are 12x56 pills. Dashed borders appear only on the empty problems list.

## Components

### Buttons
Confident and flat, pressed rather than hovered.
- **Shape:** gently rounded (14px) when full width; pill when inline.
- **Primary:** ink fill, paper text, 700 weight, 14px vertical padding, full width in sheets and dialogs. Inline variant is an ink pill at 14px x 6px.
- **Hover / Focus / Active:** press scales to 0.98 (0.95 on pills); focus is a 2px ink outline at 3px offset; disabled drops to 25% opacity.
- **Secondary:** well fill, ink text, same geometry.
- **Text / Destructive:** bold 13-15px text in soft or danger, no fill; header text buttons gain a panel fill on hover.

### Chips
- **Style:** pills, 13px label; unselected are well fill with soft text (ink on hover), selected are ink fill with paper text and 700 weight.
- **Phase pills:** phase-colored text on a 14-16% tint (Assessment, Line row tags); phase jump pills on the Line are white with the sheet shadow, a 10px color dot, and a 1px lift on hover.
- **Status pills (Milestones):** cycle through states on tap: well/soft when not started, a 16% `progress` tint in progress, an 18% `ok` tint with an inline tick when done.

### Cards / Containers
- **Corner Style:** 22px.
- **Background:** panel.
- **Shadow Strategy:** Sheet shadow (see Elevation & Depth).
- **Border:** none outside; internal 1px rule dividers between list rows and before the notes field.
- **Internal Padding:** 20px (16px on dense milestone rows on phones).

### Inputs / Fields
- **Style:** well fill, 12px radius, 1px transparent border, 16px text (prevents iOS zoom), soft placeholder.
- **Focus:** border turns ink and the fill lifts to panel over 200ms.
- **Inline notes:** the day sheet's notes textarea is borderless and transparent, separated only by a rule.

### Navigation
- **Desktop:** sidebar list of 44px rows (22px stroke icon, 15px 700 label); a single white indicator with the sheet shadow slides between rows over 500ms expo-out; active icon stroke thickens from 1.8 to 2.3.
- **Mobile:** floating glass tab bar of four equal columns (icon over 11px label); a well-filled indicator slides behind the active tab.
- **Segmented control:** well track, raised thumb sliding over 300ms; selected text 700 ink, others soft.

### The Metro Line (signature)
Full-width SVG. Each phase is an 18px round-capped segment (16px compact): a 24% paper-mixed tint for the untravelled line, solid color clipped up to today. Daily stops are small white dots (4.6px done, 3.4px at 50% white upcoming, hollow white ring if missed). Assessment stations are 24px circles with a 10px phase-color ring, filled solid once passed, scale 1.1 on hover and focus, labels alternating above and below (800 name, 700 date line, which turns phase color on the day). The train is a 52x34 ink capsule with a paper window, a yellow headlamp, a paper outline, and a pulsing signal halo (2.4s). On load the travelled clip and train sweep in over 1.5s; completing today's stop pops the stop, the train hops forward with a small arc, and a small burst fires.

### Check (signature)
Things-style 28px circle with a 2px inset ring in the phase color, a 14% tint on hover. On check: fill springs in (back-out, 0.42s), the white tick draws itself (0.3s), the button bounces from 0.86, and a small 12-particle burst fires in phase color plus yellow. Checks in a day sheet sit on a 3px vertical spine tinted 30%.

### Rings (signature)
Fitness-style concentric rings: Today (phase color), The Line (segmented through all seven phase colors over a faint-grey track), Problems (Codility phase color). 18% tracks, round caps, sweep over 1.1s staggered 90ms, re-sweeping from the previous value on change. 132px with a three-row legend in a sheet; 56px inline in the day sheet header on phones.

### Celebration
Finishing a day expands a 14% phase-tint banner with a spinning-in filled tick ("Stop complete. Next: ...") and fires a big 46-particle burst (phase color, yellow, white) that arcs up and falls. One burst per completion.

### Smart layer
All reasoning lives in `src/lib/insights.ts` (pure functions), so every screen gives the same answers:
- **Pace** pill: past stops left open = behind; future stops already done = ahead. Finishing today never hides a missed day.
- **Streak**: consecutive finished plan days; today counts only once it is done.
- **Up next**: one action, in this order: today's first open task, the oldest missed stop, a problem to retry (3+ days old, not solved), then getting ahead. One tap marks it done.
- **This week** strip: Monday to Sunday, each day done / partial / missed / today / upcoming / rest.
- **Readiness** for the next assessment: the average of stops done since the last station, problems solved (Codility only) and milestones due by it.
- **Catch up**: up to three missed stops with inline checks.
- Laptop shortcuts: keys 1 to 4 switch sections (hint shown on sidebar hover).

### Motion rules
- Intros (train arrival, ring sweep, number roll-up) play once per visit, keyed in `motion.ts`; coming back to a tab shows the finished state, and only real changes animate after that.
- Only transform and opacity animate. The train and its halo are an HTML layer above the static SVG line, so moving and pulsing them never repaints the line.
- Tab changes are a 0.32s, 6px fade-settle, not a staggered fly-in.
- Durations come from `DUR` (0.18 / 0.32 / 0.6 / 1.2s) with expo-out, power3 in-out for travel, and back-out springs for checks.

## Do's and Don'ts

### Do:
- **Do** take every saturated color from the phase of the thing shown, and derive softer variants as `color-mix` tints at 14-16%, 18%, 24% or 30%.
- **Do** use ink-filled 14px-radius buttons for the one primary action in a sheet and well-filled ones for the alternative.
- **Do** put content on 22px panel sheets with the sheet shadow, 20px padding and 36px between sections.
- **Do** set headlines and figures in Overpass 800 with negative tracking and tabular numerals, and roll counts up rather than snapping them.
- **Do** animate progress with expo-out (`cubic-bezier(0.16, 1, 0.3, 1)`) and springs on checks, and land every animation on its final state under reduced motion.
- **Do** keep the metro line full width at the top of the Today view, with the train halo in signal yellow as the only pulsing element.

### Don't:
- **Don't** introduce a second typeface, a non-phase accent color for decoration, or a hard-coded hex in a component; add a token instead.
- **Don't** use signal yellow for anything but "now" (the train, today's marker, selection, confetti).
- **Don't** fire more than one confetti burst per completion, or burst on anything that is not a completion.
- **Don't** put blur or the lift shadow on resting sheets; they belong to floating chrome.
- **Don't** fill a day sheet with equal-weight dashboard cards; one sheet per job, with the metro line above them.
