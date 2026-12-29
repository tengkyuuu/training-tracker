# Training Line

**Live:** https://training-tracker-teng.vercel.app

A small tracker for my 13-week BED Java + FED React training. The whole program is drawn as a transit map: each day is a stop, each assessment is a station, and you can move along the line to see any day.

- **Today:** where you are on the line, plus what to do about it: anything to catch up, one "Up next" action, this week's course list, and readiness for the next assessment
- **Line:** Accenture's calendar, week by week from Dec 17 to Mar 22; tap a week for its course list
- **Milestones:** the assessments and the CodingBat assignment, with due dates. Each shows the progress the tracker can see on the line, flags anything overdue or at risk, and suggests when to mark it in progress or reached
- **Problems:** log Codility, LeetCode and CodingBat problems. Shows the pace you need for 40 by Jan 15 and when you will get there at your current rate, a 14-day chart, solve rate, weakest topics, and problems due for a retry
- **CodingBat assignment:** 39 problems due Jan 6 (5 each from String-2 and Array-2, all of String-3, Array-3 and Logic-2). Tick them on Problems, with links to each one; every tick is logged and counts toward the 40
- **Timed mocks:** rehearse the Codility assessment. The app picks unseen Codility lesson tasks (one easier, then harder ones, favoring your weakest topic), runs a clock you can't pause, then logs each task with its score. Misses come back as retries, and mocks count toward Codility readiness
- **Sync:** turns itself on with your first checkmark, and saves every change. To add a device, scan the QR code under Sync & backup. No account: a private code links your devices, and changes merge per checkmark, so edits on two devices never overwrite each other
- **Reminders:** with sync on, turn them on under Sync & backup. A morning note with today's plan (or catch-up, or "timed mock today"), an evening nudge only if today still has open tasks, and a Sunday summary of your week. On iPhone, install the app first
- **Week review:** tap **Review** next to This week on Today. Courses, problems and mocks for the week, what went well, what slipped, and the focus for next week, plus an optional AI coach note
- **Profile:** tap the avatar to add your photo, name, role, team, location and a short note. It syncs with your progress when sync is on; photos are cropped and shrunk on your device first
- **Light and dark:** the sun/moon button switches themes on this device; the profile sheet also has System
- **Phone app:** choose **Get the phone app** on a laptop and scan the QR code, or tap **Install** on your phone. It opens full screen, works offline and is already linked to your progress
- **Shortcuts:** on a laptop, keys 1 to 4 switch sections and [ folds the sidebar

Built with Next.js 16, React 19, TypeScript and Tailwind CSS 4. Progress is saved in the browser's localStorage. Use **Sync & backup** to link devices, or to download and restore a backup file.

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

The plan is Accenture's Batch 6 workbook: the Training Calendar tab for the dates and the course tabs for each week's list. It lives in `src/lib/plan.ts`; when the calendar changes, edit `BLOCKS` or `DAYS_OFF`, push, and the app updates. Keep the course ids as they are, because saved ticks use them.

## Sync storage

Sync uses Upstash Redis through Vercel (Storage → Upstash for Redis, connected to the project). The route reads `KV_REST_API_URL` / `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`). In development it falls back to an in-memory store. Each sync code is one Redis hash, kept for 400 days after the last change.

## Reminders

Reminders are Web Push notifications, worked out on the server from the synced progress (`src/lib/remind.ts`). The VAPID keys are derived from the storage token, so there's nothing to configure; set `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` to use your own.

Vercel Cron (`vercel.json`) calls `/api/push/tick` about twice an hour. Free Vercel plans only allow daily jobs, each run at some point within its hour, so there are 48 of them: two for every hour of the day (UTC). A GitHub Action (`.github/workflows/reminders.yml`) is the backup; GitHub often delays scheduled runs by hours. The endpoint is idempotent: each reminder goes out once, and a late run still sends within two hours of the chosen time. To lock it down, set the same random `CRON_SECRET` in Vercel (environment variables) and in GitHub (repository secrets). GitHub pauses scheduled workflows after 60 days without a commit; re-enable it from the Actions tab if that happens.

## AI coach note

The week review works without AI. For the optional coach note, add a `GROQ_API_KEY` (free at console.groq.com) to the Vercel project's environment variables and redeploy. The server writes the note from the synced progress only, caches it until the numbers change, and allows 8 notes a day per sync code and 90 in total. `GROQ_MODEL` overrides the default model, `openai/gpt-oss-120b`.
