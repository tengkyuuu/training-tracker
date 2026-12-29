export type Phase =
  | "Java Core"
  | "Codility"
  | "Spring"
  | "Microservices"
  | "FED Core"
  | "React"
  | "AI + Comms";

/**
 * The plan is Accenture's, not ours: the "Training Calendar" tab of the Batch 6 workbook says which
 * block each weekday belongs to, and the course tabs (Java, Spring, React, AI Foundation, Business
 * Comms) list what each week covers. They give no day-by-day split, so neither does the app: a block
 * has one checklist, done in any order by its last day.
 */
export type Item = { id: string; title: string };
export type Block = {
  id: string;
  phase: Phase;
  /** "Week 2", or the exam's name */
  title: string;
  /** what the calendar calls these days */
  label: string;
  start: string;
  end: string;
  items: Item[];
  assessment: boolean;
  note?: string;
};
export type Day = { date: string; phase: Phase; block: Block; assessment: boolean };

export const PHASES: { name: Phase }[] = [
  { name: "Java Core" },
  { name: "Codility" },
  { name: "Spring" },
  { name: "Microservices" },
  { name: "FED Core" },
  { name: "React" },
  { name: "AI + Comms" },
];

/** Progress is drawn in tones of ink: the main reading, then two quieter ones beside it. */
export const INK = "var(--ink)";
export const MID = "var(--mid)";
export const LIGHT = "var(--light)";

/** "Now", and the guest color in every celebration. */
export const SIGNAL = "var(--signal)";
export const ON_COLOR = "var(--paper)";

/** A quiet wash of a color. The base keeps washes from going muddy on charcoal. */
export const tint = (c: string, pct = 14) => `color-mix(in srgb, ${c} ${pct}%, var(--track-base))`;

/** The unfilled part of a progress bar or ring: tinted on ivory, near neutral on charcoal. */
export const track = (c: string) => `color-mix(in srgb, ${c} var(--track-pct), var(--track-base))`;

const block = (
  id: string,
  phase: Phase,
  title: string,
  label: string,
  start: string,
  end: string,
  items: [string, string][],
  more: { assessment?: boolean; note?: string } = {},
): Block => ({ id, phase, title, label, start, end, items: items.map(([k, t]) => ({ id: `${id}-${k}`, title: t })), assessment: false, ...more });

// item ids are saved with your progress: never rename or reuse one
export const BLOCKS: Block[] = [
  block("w1", "Java Core", "Week 1", "Java Core", "2026-12-17", "2026-12-23", [
    ["git", "Getting Started with Git 2"],
    ["env", "Setting up a Java Development Environment"],
    ["java11", "Getting Started with Programming in Java 11"],
    ["oop", "Fundamentals of Object-Oriented Programming in Java"],
    ["classes", "Working with Classes and Interfaces in Java 11"],
    ["collections", "Java 11 Fundamentals: Collections"],
    ["lists", "Java: Using Lists (Interactive)"],
    ["sets", "Java: Using Sets (Interactive)"],
    ["maps", "Java: Using Maps (Interactive)"],
    ["checkin", "Faculty weekly check-in"],
  ]),
  block("w2", "Java Core", "Week 2", "Java Core", "2027-01-04", "2027-01-08", [
    ["platform", "Java 8 Fundamentals: The Core Platform"],
    ["exceptions", "Handling Exceptions in Java 11"],
    ["generics", "Java 11 Fundamentals: Generics"],
    ["jdbc", "Java Core Libraries: JDBC 4"],
    ["checkin", "Faculty weekly check-in"],
  ]),
  block("w3", "Java Core", "Week 3", "Java Core", "2027-01-11", "2027-01-15", [
    ["dates", "Programming with Dates and Times in Java"],
    ["hibernate", "Java Persistence with Hibernate 5 Fundamentals"],
    ["junit", "TDD with JUnit 5"],
    ["creational", "Design Patterns in Java: Creational"],
    ["behavioral", "Design Patterns in Java: Behavioral"],
    ["structural", "Design Patterns in Java: Structural"],
    ["checkin", "Faculty weekly check-in"],
  ]),
  block("codility", "Codility", "Codility exam", "Codility Exam", "2027-01-18", "2027-01-19", [["exam", "Codility Assessment"]], { assessment: true }),
  block("w4", "Spring", "Week 4", "Spring Learning", "2027-01-20", "2027-01-22", [
    ["sql", "Introduction to SQL"],
    ["bigpicture", "Spring: The Big Picture"],
    ["spring5", "Spring 5 Fundamentals"],
    ["mvc", "Spring MVC 5 Fundamentals"],
    ["checkin", "Faculty weekly check-in"],
  ]),
  block("w5", "Spring", "Week 5", "Spring Learning", "2027-01-25", "2027-01-29", [
    ["jpa", "Spring Data JPA 5 with Hibernate"],
    ["aop", "Aspect Oriented Programming with Spring AOP"],
    ["boot", "Spring Boot Fundamentals"],
    ["firstapp", "Creating Your First Spring Boot Application"],
    ["actuator", "Spring Boot 2 Actuator"],
    ["blog", "Create a Blog REST API with Spring Boot"],
    ["batch", "Getting Started with Spring Batch 4"],
    ["cloud", "Spring Cloud 2024 Fundamentals"],
    ["netflix", "Spring Cloud Netflix Fundamentals"],
    ["checkin", "Faculty weekly check-in"],
  ]),
  block("micro", "Microservices", "Microservices assessment", "Microservices Assessment", "2027-02-01", "2027-02-11", [
    ["product", "Product Information Assessment"],
    ["pricing", "Pricing Information Assessment"],
    ["ledger", "Banking Ledger Assessment"],
    ["debugging", "Debugging Assessment"],
  ], { assessment: true }),
  block("w7", "FED Core", "Week 7", "FED Core (HTML/CSS/JS)", "2027-02-12", "2027-02-12", [
    ["vscode", "Visual Studio Code"],
    ["bigpicture", "HTML, CSS, and JavaScript: The Big Picture"],
  ]),
  block("w8", "FED Core", "Week 8", "FED Core (HTML/CSS/JS)", "2027-02-15", "2027-02-19", [
    ["html", "HTML Fundamentals"],
    ["css", "Introduction to CSS"],
    ["layout", "Modern Web Layout with Flexbox and CSS Grid"],
    ["js", "JavaScript: Getting Started"],
    ["websites", "Building Websites with HTML, CSS, and JavaScript: Getting Started"],
  ]),
  block("fed", "FED Core", "FED Core exam", "FED Core Assessment", "2027-02-22", "2027-02-23", [["exam", "Basic FED Assessment"]], { assessment: true }),
  block("w9", "React", "Week 9", "React Learning", "2027-02-24", "2027-02-26", [
    ["bigpicture", "React: The Big Picture"],
    ["react17", "React 17: Getting Started"],
    ["components", "Designing React 17 Components"],
    ["state", "Managing React State"],
    ["styling", "Styling React Components"],
  ]),
  block("w10", "React", "Week 10", "React Learning", "2027-03-01", "2027-03-05", [
    ["ssr", "Server Rendering React 16 Components"],
    ["testing", "Testing React 16 Components"],
    ["forms", "Implementing Forms in React 17"],
    ["performance", "Optimize Performance for React"],
    ["redux", "Building Applications with React 18 and Redux"],
    ["hooks", "Using React 17 Hooks"],
    ["framework", "Choosing a React Framework"],
    ["apis", "Calling APIs with React 17"],
    ["datasets", "Managing Large Datasets in React 17"],
    ["typescript", "Building React Apps with TypeScript"],
    ["security", "React 17 Security: Best Practices"],
  ]),
  block("react", "React", "React assessment", "React Assessment", "2027-03-08", "2027-03-16", [["exam", "React Assessment"]], { assessment: true, note: "Mar 10 is a holiday." }),
  block("ai", "AI + Comms", "AI Foundations", "AI Foundations", "2027-03-17", "2027-03-18", [
    ["cleaning", "Data Cleaning"],
    ["frames", "Modifying Data Frames"],
    ["viz", "Data Visualization"],
    ["normalization", "Data Normalization"],
    ["checkin", "SME check-in"],
  ]),
  block("comms", "AI + Comms", "Business Communications", "Business Communications", "2027-03-19", "2027-03-22", [["skills", "Communication Skills for Technologists"]]),
];

/** Weekdays the calendar gives you off. */
export const DAYS_OFF: Record<string, "Holiday" | "Vacation"> = {
  "2026-12-24": "Holiday",
  "2026-12-25": "Holiday",
  "2026-12-28": "Vacation",
  "2026-12-29": "Vacation",
  "2026-12-30": "Holiday",
  "2026-12-31": "Holiday",
  "2027-01-01": "Holiday",
  "2027-03-10": "Holiday",
};

/** Every training day on the calendar: the weekdays of each block, minus days off. */
export const DAYS: Day[] = BLOCKS.flatMap((b) => {
  const out: Day[] = [];
  const d = new Date(b.start + "T12:00:00Z");
  for (;;) {
    const date = d.toISOString().slice(0, 10);
    if (date > b.end) return out;
    if (d.getUTCDay() % 6 && !DAYS_OFF[date]) out.push({ date, phase: b.phase, block: b, assessment: b.assessment });
    d.setUTCDate(d.getUTCDate() + 1);
  }
});

export const START = "2026-12-17";
export const END = "2027-03-22";

export const ASSESSMENTS: { name: string; phase: Phase; start: string; end: string }[] = [
  { name: "Codility", phase: "Codility", start: "2027-01-18", end: "2027-01-19" },
  { name: "Microservices", phase: "Microservices", start: "2027-02-01", end: "2027-02-11" },
  { name: "Basic FED", phase: "FED Core", start: "2027-02-22", end: "2027-02-23" },
  { name: "React", phase: "React", start: "2027-03-08", end: "2027-03-16" },
];

export type GoalStatus = "Not started" | "In progress" | "Done";

export const GOALS: { id: string; title: string; by: string; measure?: string }[] = [
  { id: "g14", title: "Finish the CodingBat assignment", by: "2027-01-06", measure: "5 each from String-2 and Array-2, all of String-3, Array-3 and Logic-2" },
  { id: "g4", title: "Pass the Codility assessment", by: "2027-01-19", measure: "After the Java Core courses, weeks 1 to 3" },
  { id: "g7", title: "Pass the Microservices assessment", by: "2027-02-11", measure: "Four parts: Product, Pricing, Banking Ledger and Debugging" },
  { id: "g8", title: "Pass the Basic FED assessment", by: "2027-02-23", measure: "After the HTML, CSS and JavaScript courses" },
  { id: "g11", title: "Pass the React assessment", by: "2027-03-16", measure: "After the React courses, weeks 9 and 10" },
  { id: "g12", title: "Finish AI Foundations and Business Comms", by: "2027-03-22" },
];
