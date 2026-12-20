import { createHash } from "node:crypto";
import Groq from "groq-sdk";
import { connection } from "next/server";
import { bump, configured, getStr, readDoc, setStr } from "@/lib/kv";
import { localNow, validTz } from "@/lib/push";
import { mondayOf, weekReview, type Review } from "@/lib/review";
import { CODE_RE, unflatten } from "@/lib/sync";

const noStore = { "cache-control": "no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers: noStore });

const MODEL = process.env.GROQ_MODEL ?? "openai/gpt-oss-120b";
const reasons = /^(openai\/gpt-oss|qwen\/)/.test(MODEL); // reasoning models take reasoning_effort
const PER_CODE_DAY = 8;
const ALL_DAY = 90; // stays under the free tier's daily request cap

const SYSTEM = `You coach a career-switcher through a 14-week software engineering bootcamp (Java, Spring Boot, React, AWS) with graded assessments, including a Codility test.

You get one week of their progress as JSON:
- stops: days on the study plan. A stop is done when all of that day's tasks (course, stretch, practice) are checked. uncheckedTasks lists the plan tasks still not checked on past days.
- problems: coding practice problems they logged (CodingBat, Codility, LeetCode). These are separate from plan tasks. notSolvedYet are ones to retry.
- timedMocks: practice Codility tests. pace and streakDays: progress against the whole plan. nextAssessment: the next graded test, with a readiness score out of 100. wins and slips: facts already worked out.

Write a coaching note of 3 or 4 sentences, under 90 words, in plain text: no markdown, lists, headings, greetings or sign-off. Say one specific thing that went well, the one thing that matters most next and why, and one concrete action they can do in under an hour. Use only the facts given and quote their numbers exactly; don't add up or infer new ones. Write the way a person talks: never use the JSON field names, and skip zeros and empty lists rather than mentioning them. If the week is still in progress, talk about the days left in it. Be direct and warm, without filler.`;

function facts(r: Review, today: string) {
  return {
    today,
    week: `${r.from} to ${r.to}${r.current ? " (in progress)" : ""}`,
    stops: {
      done: r.stops.done,
      planned: r.stops.planned,
      // the tasks still unchecked on past days (other tasks on those days are done)
      uncheckedTasks: r.stops.open.slice(0, 4).map((o) => ({ date: o.date, tasks: o.tasks })),
    },
    tasksChecked: r.tasks,
    problems: {
      logged: r.problems.logged,
      solved: r.problems.solved,
      notSolvedYet: r.problems.unsolved,
      topics: r.problems.topics.slice(0, 8),
    },
    timedMocks: r.mocks,
    milestonesDue: r.milestonesDue,
    pace: r.pace,
    streakDays: r.streak,
    nextAssessment: r.readiness,
    nextWeek: r.nextWeek,
    wins: r.wins,
    slips: r.slips,
  };
}

/** GET /api/review/:code says whether the AI coach is available on this server. */
export async function GET() {
  await connection();
  return Response.json({ ai: Boolean(process.env.GROQ_API_KEY) && configured }, { headers: noStore });
}

/** POST /api/review/:code { tz, monday? } writes a short coach note for that week of your synced progress. */
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!CODE_RE.test(code)) return fail("Unknown sync code", 404);
  if (!configured || !process.env.GROQ_API_KEY) return fail("The AI coach isn't set up on this server", 503);

  let body: { tz?: unknown; monday?: unknown };
  try {
    body = JSON.parse((await request.text()).slice(0, 2048));
  } catch {
    return fail("Body must be JSON", 400);
  }
  if (!validTz(body.tz)) return fail("Unknown time zone", 400);
  const today = localNow(body.tz).date;
  const monday =
    typeof body.monday === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.monday) && body.monday <= today
      ? mondayOf(body.monday)
      : mondayOf(today);

  try {
    const doc = await readDoc(code);
    const input = JSON.stringify(facts(weekReview(unflatten(doc), today, monday), today));

    // same facts, model and prompt: same note, no new request
    const cacheKey = `review:${code}:${createHash("sha256").update(MODEL + SYSTEM + input).digest("base64url").slice(0, 24)}`;
    const cached = await getStr(cacheKey);
    if (cached) return Response.json({ note: cached, cached: true }, { headers: noStore });

    if ((await bump(`review:rl:${code}:${today}`, 60 * 60 * 26)) > PER_CODE_DAY) return fail("That's today's coach notes used up. Try again tomorrow.", 429);
    if ((await bump(`review:all:${today}`, 60 * 60 * 26)) > ALL_DAY) return fail("The coach is resting for today. Try again tomorrow.", 429);

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY, maxRetries: 1, timeout: 25_000 });
    const res = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: input },
      ],
      max_completion_tokens: reasons ? 2500 : 300,
      ...(reasons ? { reasoning_effort: "medium" as const, include_reasoning: false } : {}),
    });

    const note = res.choices[0]?.message?.content?.replace(/\s+/g, " ").trim() ?? "";
    if (!note) return fail("The coach came back empty. Try again.", 502);
    await setStr(cacheKey, note, 60 * 60 * 24 * 8);
    return Response.json({ note, cached: false }, { headers: noStore });
  } catch (e) {
    if (e instanceof Groq.RateLimitError) return fail("The coach is busy. Try again in a minute.", 429);
    if (e instanceof Groq.AuthenticationError || e instanceof Groq.PermissionDeniedError) {
      console.error("groq key rejected", e.status);
      return fail("The AI coach's key was rejected. Check GROQ_API_KEY.", 503);
    }
    if (e instanceof Groq.BadRequestError || e instanceof Groq.NotFoundError) {
      console.error("groq request rejected", e.status, e.message);
      return fail("The AI coach couldn't take that request.", 502);
    }
    if (e instanceof Groq.APIConnectionError) return fail("Couldn't reach the AI coach. Try again.", 502);
    if (e instanceof Groq.APIError) {
      console.error("groq error", e.status, e.message);
      return fail("The AI coach had a problem. Try again later.", 502);
    }
    console.error("review failed", e);
    return fail("Couldn't write a note right now", 502);
  }
}
