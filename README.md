# Training Line

A small tracker for my 13-week BED Java + FED React training. The whole program is drawn as a metro line: each phase is a colored segment, each day is a stop, and each assessment is a station.

- **Today:** where you are on the line, today's course, stretch goal and practice, with a notes field
- **Line:** every stop from Dec 17 to Mar 22; tap one to check it off or catch up
- **Milestones:** 13 goals with due dates; tap the status to move it along
- **Problems:** log Codility, LeetCode and CodingBat problems, track the 40-by-Jan-15 target, and see what to retry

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
