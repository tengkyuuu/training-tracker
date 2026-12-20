/**
 * Timed mock tests: a rehearsal of the Codility assessment.
 * Unseen Codility lesson tasks, a clock that can't be paused, then an honest review.
 * Pure functions; the screens live in components/Mock.tsx.
 */
import { DAYS } from "./plan";
import type { Mock, MockTask, State } from "./store";
import { problemStats } from "./insights";

/** Codility's free lessons, in order. Slugs build the task links. */
export const LESSONS: Record<number, { topic: string; slug: string }> = {
  1: { topic: "Iterations", slug: "1-iterations" },
  2: { topic: "Arrays", slug: "2-arrays" },
  3: { topic: "Time Complexity", slug: "3-time_complexity" },
  4: { topic: "Counting Elements", slug: "4-counting_elements" },
  5: { topic: "Prefix Sums", slug: "5-prefix_sums" },
  6: { topic: "Sorting", slug: "6-sorting" },
  7: { topic: "Stacks and Queues", slug: "7-stacks_and_queues" },
  8: { topic: "Leader", slug: "8-leader" },
  9: { topic: "Maximum Slice", slug: "9-maximum_slice_problem" },
  10: { topic: "Prime and Composite Numbers", slug: "10-prime_and_composite_numbers" },
  11: { topic: "Sieve of Eratosthenes", slug: "11-sieve_of_eratosthenes" },
  12: { topic: "Euclidean Algorithm", slug: "12-euclidean_algorithm" },
  13: { topic: "Fibonacci Numbers", slug: "13-fibonacci_numbers" },
  14: { topic: "Binary Search", slug: "14-binary_search_algorithm" },
  15: { topic: "Caterpillar Method", slug: "15-caterpillar_method" },
  16: { topic: "Greedy Algorithms", slug: "16-greedy_algorithms" },
};

/** [name, lesson, harder]. "harder" marks the tasks Codility rates above its easiest tier. */
const TASKS: [string, number, boolean][] = [
  ["BinaryGap", 1, false],
  ["CyclicRotation", 2, false],
  ["OddOccurrencesInArray", 2, false],
  ["FrogJmp", 3, false],
  ["PermMissingElem", 3, false],
  ["TapeEquilibrium", 3, false],
  ["FrogRiverOne", 4, false],
  ["PermCheck", 4, false],
  ["MaxCounters", 4, true],
  ["MissingInteger", 4, true],
  ["PassingCars", 5, false],
  ["CountDiv", 5, true],
  ["GenomicRangeQuery", 5, true],
  ["MinAvgTwoSlice", 5, true],
  ["Distinct", 6, false],
  ["MaxProductOfThree", 6, false],
  ["Triangle", 6, false],
  ["NumberOfDiscIntersections", 6, true],
  ["Brackets", 7, false],
  ["Fish", 7, false],
  ["Nesting", 7, false],
  ["StoneWall", 7, false],
  ["Dominator", 8, false],
  ["EquiLeader", 8, false],
  ["MaxProfit", 9, false],
  ["MaxSliceSum", 9, false],
  ["MaxDoubleSliceSum", 9, true],
  ["CountFactors", 10, false],
  ["MinPerimeterRectangle", 10, false],
  ["Peaks", 10, true],
  ["Flags", 10, true],
  ["CountSemiprimes", 11, true],
  ["CountNonDivisible", 11, true],
  ["ChocolatesByNumbers", 12, false],
  ["CommonPrimeDivisors", 12, true],
  ["Ladder", 13, true],
  ["FibFrog", 13, true],
  ["MinMaxDivision", 14, true],
  ["NailingPlanks", 14, true],
  ["AbsDistinct", 15, false],
  ["CountDistinctSlices", 15, false],
  ["CountTriangles", 15, false],
  ["MinAbsSumOfTwo", 15, true],
  ["MaxNonoverlappingSegments", 16, false],
  ["TieRopes", 16, false],
];

export type CatalogTask = { name: string; lesson: number; harder: boolean };
export const CATALOG: CatalogTask[] = TASKS.map(([name, lesson, harder]) => ({ name, lesson, harder }));

const snake = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
export const taskUrl = (t: { name: string; lesson: number }) =>
  `https://app.codility.com/programmers/lessons/${LESSONS[t.lesson].slug}/${snake(t.name)}/`;
export const topicOf = (lesson: number) => LESSONS[lesson]?.topic ?? "Codility";

export const FORMATS = [
  { label: "2 tasks, 60 min", tasks: 2, minutes: 60 },
  { label: "3 tasks, 90 min", tasks: 3, minutes: 90 },
] as const;

/** The plan's mock days (practice or stretch text mentions a timed mock). */
export const MOCK_DAYS = DAYS.filter((d) => /timed mock/i.test(`${d.stretch ?? ""} ${d.practice ?? ""}`)).map((d) => d.date);
export const isMockText = (s?: string) => !!s && /timed mock/i.test(s);

/** The furthest lesson the plan has reached by today, or that you've already logged a task from. */
export function reachedLesson(s: State, today: string) {
  let n = 3;
  for (const d of DAYS) {
    if (d.date > today) break;
    const m = /Lesson (\d+)/.exec(d.practice ?? "");
    if (m) n = Math.max(n, Number(m[1]));
  }
  const logged = new Set(s.problems.map((p) => p.name.trim().toLowerCase()));
  for (const t of CATALOG) if (logged.has(t.name.toLowerCase())) n = Math.max(n, t.lesson);
  return n;
}

export type Pick = CatalogTask & { seen: "new" | "retry" | "solved" };

/**
 * Choose tasks the way the real test feels: ones you haven't done, from lessons you've reached,
 * one easier task first and harder ones after. A weak topic gets a slot when there's one to use.
 */
export function pickTasks(s: State, today: string, count: number, avoid: string[] = [], rand = Math.random): Pick[] {
  const reached = reachedLesson(s, today);
  const status = new Map<string, Pick["seen"]>();
  for (const p of s.problems) {
    const k = p.name.trim().toLowerCase();
    if (status.get(k) !== "solved") status.set(k, p.result === "Solved" ? "solved" : "retry");
  }
  const seenOf = (t: CatalogTask): Pick["seen"] => status.get(t.name.toLowerCase()) ?? "new";
  const taken = new Set(avoid.map((a) => a.toLowerCase()));
  const shuffle = <T,>(a: T[]) => a.map((x) => [rand(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

  // best first: new tasks you've reached, new tasks just ahead, then retries, then anything
  const rank = (t: CatalogTask) => {
    const seen = seenOf(t);
    if (seen === "new") return t.lesson <= reached ? 0 : t.lesson <= reached + 2 ? 1 : 3;
    return seen === "retry" ? 2 : 4;
  };
  const pool = shuffle(CATALOG).sort((a, b) => rank(a) - rank(b));

  const weak = problemStats(s, today).weak.map((w) => w.topic.toLowerCase());
  const out: Pick[] = [];
  const take = (t: CatalogTask | undefined) => {
    if (!t) return;
    taken.add(t.name.toLowerCase());
    out.push({ ...t, seen: seenOf(t) });
  };
  const next = (pred: (t: CatalogTask) => boolean) => pool.find((t) => !taken.has(t.name.toLowerCase()) && rank(t) < 4 && pred(t));

  for (let i = 0; i < count; i++) {
    const harder = i > 0;
    const weakFit = i === 1 ? next((t) => weak.includes(topicOf(t.lesson).toLowerCase())) : undefined;
    take(weakFit ?? next((t) => t.harder === harder) ?? next(() => true) ?? pool.find((t) => !taken.has(t.name.toLowerCase())));
  }
  return out;
}

/** A task's score: what Codility reported if you entered it, otherwise from the result. */
export const taskScore = (t: MockTask) =>
  t.score ?? (t.result === "Solved" ? 100 : t.result === "Partial" ? 50 : 0);
export const mockScore = (m: Mock) => (m.tasks.length ? Math.round(m.tasks.reduce((a, t) => a + taskScore(t), 0) / m.tasks.length) : 0);

/** Minutes each task took, from the order you finished them. Unfinished tasks get none. */
export function taskMinutes(m: Mock): (number | null)[] {
  const order = m.tasks
    .map((t, i) => ({ i, at: t.doneAt }))
    .filter((x): x is { i: number; at: number } => x.at !== null)
    .sort((a, b) => a.at - b.at);
  const out: (number | null)[] = m.tasks.map(() => null);
  let prev = 0;
  for (const { i, at } of order) {
    out[i] = Math.max(1, Math.round((at - prev) / 60_000));
    prev = at;
  }
  return out;
}

export const endsAt = (m: Mock) => m.startedAt + m.limit * 60_000;
export const usedMinutes = (m: Mock) => Math.max(1, Math.round(((m.endedAt ?? endsAt(m)) - m.startedAt) / 60_000));

export const savedMocks = (s: State) =>
  Object.values(s.mocks ?? {})
    .filter((m) => m.saved)
    .sort((a, b) => a.startedAt - b.startedAt);
export const activeMock = (s: State) => Object.values(s.mocks ?? {}).find((m) => !m.saved) ?? null;
