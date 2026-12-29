# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person: a trainee in a 13-week software engineering program (BED Java + FED React), Dec 17, 2026 to Mar 22, 2027. They already know TypeScript, Nest.js and React, and are learning Java, Spring Boot and microservices. They open the tracker equally on their phone (quick morning plan, evening check-off) and on a laptop in a tab beside IntelliJ and the course player while studying.

## Product Purpose

A personal progress tracker for the training. It shows where the trainee is in the program, what this week's official course list is, which earlier weeks still need catching up, how milestones are moving, and how many practice problems are solved against the 40-by-Jan-15 target. Success: the trainee checks in every day because it is quick and fun, never falls behind unknowingly, and arrives at each assessment prepared.

## Positioning

The whole program is a metro line: each day is a stop, each assessment a station. Progress is literally travelling down the line. This metaphor is the product's identity, not a skin.

## Operating Context

- Daily ritual: see this week's course list, do a course, tick it off in any order, jot a note.
- Problem workflow: solve a Codility/LeetCode/CodingBat problem, log it (platform, result, topic, minutes, what was learned), retry failures 3 days later.
- Weekly faculty check-ins; four assessments (Codility Jan 18–19, Microservices Feb 1–11, Basic FED Feb 22–23, React Mar 8–16).
- Companion repo `swe-training` holds the code; the tracker holds the progress.

## Capabilities and Constraints

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. Client-only; no backend.
- State lives in localStorage (`training-tracker:v1`): per-day checks per part, per-day notes, goal statuses, problem log. Backup download/restore and erase.
- All schedule data (weekly blocks, courses, assessments, days off, milestones) lives in `src/lib/plan.ts` and comes only from Accenture's workbook, with nothing invented (chosen Dec 29, 2026); edits there must keep flowing into the UI.
- `?date=YYYY-MM-DD` previews any day.
- Four sections: Today, Line, Milestones, Problems. All existing features must keep working.
- Deploy target: Vercel.

## Brand Commitments

- Name: "Training Line".
- The metro-line metaphor stays and is the star: a monochrome transit map (chosen Dec 29, 2026), day stops, assessment stations, a "you are here" position.
- Seven phase colors identify the phases (Java Core, Codility, Spring, Microservices, FED Core, React, AI + Comms).
- Playful, not gamified: satisfying check-off motion, the train moving along the line, celebrations on finishing a list, reaching a station, or a milestone. No XP, levels, or badges.
- Visual direction (chosen Dec 20, 2026): the category standard, a clean modern tracker, executed at the craft level of Apple Fitness and Things 3 (activity rings, satisfying check-offs, friendly celebrations). The metro line remains the hero graphic, not decoration.

## Evidence on Hand

Accenture's real schedule and course lists in `src/lib/plan.ts`. No user data beyond what the trainee logs.

## Product Principles

1. Today first: the next action is visible within one glance on any device.
2. Never lose the thread: unfinished weeks and retries surface without nagging.
3. Progress should feel like motion along the line.
4. Fun rewards the work, never replaces it.
5. Fast and private: instant load, everything stays in the browser.

## Accessibility & Inclusion

Respect prefers-reduced-motion for all animation; keyboard operable; color is never the only carrier of phase or status.
