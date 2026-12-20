# Training Line

**Live:** https://training-tracker-rho-weld.vercel.app

A small tracker for my 13-week BED Java + FED React training. The whole program is drawn as a metro line: each phase is a colored segment, each day is a stop, and each assessment is a station.

- **Today:** where you are on the line, plus what to do about it: pace (ahead or behind), streak, one "Up next" action, this week at a glance, readiness for the next assessment, and a catch-up list for missed days
- **Line:** every stop from Dec 17 to Mar 22; tap one to check it off or catch up
- **Milestones:** 13 goals with due dates. Each shows the progress the tracker can see on the line, flags anything overdue or at risk, and suggests when to mark it in progress or reached
- **Problems:** log Codility, LeetCode and CodingBat problems. Shows the pace you need for 40 by Jan 15 and when you will get there at your current rate, a 14-day chart, solve rate, weakest topics, and problems due for a retry
- **Shortcuts:** on a laptop, keys 1 to 4 switch sections

Built with Next.js 16, React 19, TypeScript and Tailwind CSS 4. No backend: progress is saved in the browser's localStorage. Use **Backup** in the top right to download or restore your data when switching devices.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Add `?date=2027-01-18` to the URL to preview any day.

## Deploy to Vercel

1. Push this folder to a new GitHub repo.
2. On vercel.com, choose **Add New → Project**, import the repo, keep the defaults and deploy.

Every push to `main` redeploys automatically.

## Change the plan

All days, goals and assessments live in `src/lib/plan.ts`. Edit a row, push, and the app updates.
