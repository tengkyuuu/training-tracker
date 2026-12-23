/**
 * The CodingBat Java assignment: which problems were set, and how far along you are.
 * Progress comes from the problem log, so each solve also counts toward the 40.
 */
import { daysBetween } from "./dates";
import type { Problem, State } from "./store";

export const ASSIGNMENT = { goal: "g14", from: "2026-12-23", by: "2027-01-06" };

type Raw = { name: string; need: number | "all"; list: string };

/** name:id pairs, in CodingBat's own order. The id is the problem's page, codingbat.com/prob/<id>. */
const RAW: Raw[] = [
  { name: "Logic-2", need: "all", list: "makeBricks:p183562 loneSum:p148972 luckySum:p130788 noTeenSum:p182879 roundSum:p186753 closeFar:p138990 blackjack:p117019 evenlySpaced:p198700 makeChocolate:p191363" },
  { name: "String-2", need: 5, list: "doubleChar:p165312 countHi:p147448 catDog:p111624 countCode:p123614 endOther:p126880 xyzThere:p136594 bobThere:p175762 xyBalance:p134250 mixString:p125185 repeatEnd:p152339 repeatFront:p128796 repeatSeparator:p109637 prefixAgain:p136417 xyzMiddle:p159772 getSandwich:p129952 sameStarChar:p194491 oneTwo:p122943 zipZap:p180759 starOut:p139564 plusOut:p170829 wordEnds:p147538" },
  { name: "Array-2", need: 5, list: "countEvens:p162010 bigDiff:p196640 centeredAverage:p136585 sum13:p127384 sum67:p111327 has22:p121853 lucky13:p194525 sum28:p199612 more14:p104627 fizzArray:p180920 only14:p186672 fizzArray2:p178353 no14:p136648 isEverywhere:p110222 either24:p191878 matchUp:p136254 has77:p168357 has12:p169260 modThree:p159979 haveThree:p109783 twoTwo:p102145 sameEnds:p134300 tripleUp:p137874 fizzArray3:p142539 shiftLeft:p105031 tenRun:p199484 pre4:p100246 post4:p164144 notAlone:p169506 zeroFront:p193753 withoutTen:p196976 zeroMax:p187050 evenOdd:p105771 fizzBuzz:p153059" },
  { name: "String-3", need: "all", list: "countYZ:p199171 withoutString:p192570 equalIsNot:p141736 gHappy:p198664 countTriple:p195714 sumDigits:p197890 sameEnds:p131516 mirrorEnds:p139411 maxBlock:p179479 sumNumbers:p121193 notReplace:p154137" },
  { name: "Array-3", need: "all", list: "maxSpan:p189576 fix34:p159339 fix45:p125819 canBalance:p158767 linearIn:p134022 squareUp:p155405 seriesUp:p104090 maxMirror:p196409 countClumps:p193817" },
];

export type Task = { name: string; url: string };
export type ProblemSet = { name: string; need: number; pick: boolean; tasks: Task[] };

export const SETS: ProblemSet[] = RAW.map(({ name, need, list }) => {
  const tasks = list.split(" ").map((x) => {
    const [n, id] = x.split(":");
    return { name: n, url: `https://codingbat.com/prob/${id}` };
  });
  return { name, need: need === "all" ? tasks.length : need, pick: need !== "all", tasks };
});

export const ASSIGNMENT_TOTAL = SETS.reduce((a, s) => a + s.need, 0);

const norm = (s: string) => s.trim().toLowerCase();
/** Names used in more than one set (sameEnds) only count when the topic says which set. */
const shared = new Set(
  SETS.flatMap((s) => s.tasks.map((t) => norm(t.name))).filter((n, i, all) => all.indexOf(n) !== i),
);

/** Does this log entry belong to that problem? Problems logged by hand count too. */
export function isEntryFor(p: Problem, set: string, task: string) {
  if (p.platform !== "CodingBat" || norm(p.name) !== norm(task)) return false;
  return !shared.has(norm(task)) || norm(p.topic).replace(/\s+/g, "-") === norm(set);
}

export type AssignmentProgress = {
  sets: (ProblemSet & { solved: Set<string>; done: number })[];
  done: number;
  total: number;
  left: number;
  /** days to the deadline; negative once it has passed */
  daysLeft: number;
  /** how many a day finishes it on time, counting today */
  perDay: number;
  next: { set: string; task: Task } | null;
};

export function assignmentProgress(s: State, today: string): AssignmentProgress {
  const log = s.problems.filter((p) => p.platform === "CodingBat" && p.result === "Solved");
  const sets = SETS.map((set) => {
    const solved = new Set(set.tasks.filter((t) => log.some((p) => isEntryFor(p, set.name, t.name))).map((t) => t.name));
    return { ...set, solved, done: Math.min(solved.size, set.need) };
  });
  const done = sets.reduce((a, x) => a + x.done, 0);
  const left = ASSIGNMENT_TOTAL - done;
  const daysLeft = daysBetween(today, ASSIGNMENT.by);
  const open = sets.find((x) => x.done < x.need);
  const task = open?.tasks.find((t) => !open.solved.has(t.name));
  return {
    sets,
    done,
    total: ASSIGNMENT_TOTAL,
    left,
    daysLeft,
    perDay: Math.ceil(left / Math.max(1, daysLeft + 1)),
    next: open && task ? { set: open.name, task } : null,
  };
}

/** Tick or untick a problem. Unticking keeps an entry that has your notes or time on it. */
export function toggleTask(problems: Problem[], set: string, task: string, today: string, id: string): Problem[] {
  const mine = problems.filter((p) => isEntryFor(p, set, task));
  if (mine.some((p) => p.result === "Solved")) {
    return problems.flatMap((p) => {
      if (!mine.includes(p) || p.result !== "Solved") return [p];
      return p.learned || p.minutes ? [{ ...p, result: "Not yet" as const }] : [];
    });
  }
  if (mine.length) {
    const last = mine[mine.length - 1];
    return problems.map((p) => (p === last ? { ...p, result: "Solved" as const } : p));
  }
  return [...problems, { id, date: today, name: task, platform: "CodingBat", topic: set, minutes: null, result: "Solved", learned: "" }];
}
