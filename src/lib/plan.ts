export type Phase =
  | "Java Core"
  | "Codility"
  | "Spring"
  | "Microservices"
  | "FED Core"
  | "React"
  | "AI + Comms";

export type Day = {
  date: string; // YYYY-MM-DD
  phase: Phase;
  course: string;
  stretch?: string;
  practice?: string;
  assessment?: boolean;
};

export const PHASES: { name: Phase; color: string }[] = [
  { name: "Java Core", color: "var(--line-java)" },
  { name: "Codility", color: "var(--line-codility)" },
  { name: "Spring", color: "var(--line-spring)" },
  { name: "Microservices", color: "var(--line-micro)" },
  { name: "FED Core", color: "var(--line-fed)" },
  { name: "React", color: "var(--line-react)" },
  { name: "AI + Comms", color: "var(--line-ai)" },
];

/** Practice problems are Codility prep, so they wear the Codility phase color. */
export const PROBLEMS_COLOR = PHASES.find((p) => p.name === "Codility")!.color;

/** Celebration colors pulled from the system: the moment's own hue plus signal yellow. */
export const SIGNAL = "var(--signal)";
export const ON_COLOR = "var(--on-phase)";

/** A quiet wash of a color. The base keeps washes from going muddy on charcoal. */
export const tint = (c: string, pct = 14) => `color-mix(in srgb, ${c} ${pct}%, var(--track-base))`;

/** The unfilled part of a progress bar or ring: tinted on ivory, near neutral on charcoal. */
export const track = (c: string) => `color-mix(in srgb, ${c} var(--track-pct), var(--track-base))`;

export const phaseStyle = (p: Phase) => PHASES.find((x) => x.name === p)!;

type Row = [string, Phase, string, string?, string?, boolean?];

const rows: Row[] = [
  ["2026-12-19", "Java Core", "Catch up: Git 2, Setting up a Java Dev Environment, Programming in Java 11", "Check Corretto 21 (java --version) and IntelliJ. Push the training repo to GitHub. Register on Codility.", "CodingBat Warmup-1: 3 problems"],
  ["2026-12-20", "Java Core", "Optional, 1 hr: finish Programming in Java 11", "Rest the rest of the day", "CodingBat Warmup-1: 2 problems"],
  ["2026-12-21", "Java Core", "Fundamentals of OOP in Java; Working with Classes and Interfaces", "Map Java to what you know: TS vs Java interfaces, access modifiers, static, abstract classes", "Codility Lesson 1: BinaryGap"],
  ["2026-12-22", "Java Core", "Java 11 Collections; Lists, Sets, Maps (interactive)", "Know when to pick ArrayList vs LinkedList, HashSet vs TreeSet, HashMap, and their Big-O", "LeetCode: Two Sum, Contains Duplicate"],
  ["2026-12-23", "Java Core", "Faculty weekly check-in", "Get ahead: start Java 8 Fundamentals: The Core Platform (streams, lambdas)", "Codility Lesson 2: CyclicRotation, OddOccurrencesInArray"],
  ["2026-12-26", "Java Core", "Holiday break (optional, 1 hr)", "Get ahead: Handling Exceptions in Java 11", "1 CodingBat problem"],
  ["2026-12-28", "Java Core", "Vacation (light, 2 hrs)", "Get ahead: Java 11 Fundamentals: Generics", "Codility Lesson 3: FrogJmp, PermMissingElem, TapeEquilibrium"],
  ["2026-12-29", "Java Core", "Vacation (light, 2 hrs)", "Get ahead: Java Core Libraries: JDBC 4", "Codility Lesson 4: FrogRiverOne, MissingInteger"],
  ["2027-01-02", "Java Core", "Holiday break (2 hrs)", "Get ahead: Dates and Times. Start side project 'Ledger CLI': Account and Transaction classes, collections, custom exceptions", "2 LeetCode easy (Arrays)"],
  ["2027-01-04", "Java Core", "Week 2: Core Platform; Handling Exceptions", "Already covered: quick review, then start Hibernate 5 Fundamentals", "Codility Lesson 5: PassingCars, CountDiv"],
  ["2027-01-05", "Java Core", "Week 2: Generics", "Hibernate cont. Ledger: save transactions to a DB with JDBC", "Codility Lesson 6: Distinct, MaxProductOfThree"],
  ["2027-01-06", "Java Core", "Week 2: JDBC 4", "TDD with JUnit 5: write tests for Ledger", "Codility Lesson 6: Triangle"],
  ["2027-01-07", "Java Core", "Week 2 review", "Design Patterns: Creational (Singleton, Factory, Builder)", "Codility Lesson 7: Brackets, Fish"],
  ["2027-01-08", "Java Core", "Faculty weekly check-in", "Design Patterns: Behavioral (Strategy, Observer, Template Method)", "Codility Lesson 7: Nesting, StoneWall"],
  ["2027-01-09", "Java Core", "Optional, 2 hrs", "Timed mock #1: 2 Codility problems in 60 min, no AI", "Log results, redo what failed"],
  ["2027-01-11", "Java Core", "Week 3: Dates and Times; Hibernate 5", "Design Patterns: Structural (Adapter, Decorator, Facade). Apply 2 patterns in Ledger", "Codility Lesson 8: Dominator, EquiLeader"],
  ["2027-01-12", "Java Core", "Week 3: TDD with JUnit 5", "Ledger: get tests green, write a README, push", "Codility Lesson 9: MaxProfit, MaxSliceSum"],
  ["2027-01-13", "Java Core", "Week 3: Design Patterns (Creational, Behavioral)", "Get ahead: Introduction to SQL", "Timed mock #2"],
  ["2027-01-14", "Java Core", "Week 3: Design Patterns (Structural)", "Get ahead: Spring: The Big Picture. Note how Nest.js maps to Spring (modules, providers, decorators vs annotations)", "Redo 3 failed problems from your log"],
  ["2027-01-15", "Java Core", "Faculty weekly check-in", "Codility prep: edge cases (empty input, one item, negatives, int overflow: use long), aim for O(n)", "Timed mock #3"],
  ["2027-01-16", "Java Core", "Light day", "Stay warm, don't cram", "2 easy problems"],
  ["2027-01-17", "Java Core", "Rest", "Check laptop, IDE, internet and exam schedule. Sleep early"],
  ["2027-01-18", "Codility", "Codility Assessment", "Read every task first. Get a correct brute force, then optimize. Test edge cases before submitting", undefined, true],
  ["2027-01-19", "Codility", "Codility Assessment", "After: install MySQL + Workbench and Bruno (Spring Downloads tab in the training file)", undefined, true],
  ["2027-01-20", "Spring", "Introduction to SQL; Spring: The Big Picture", "Already previewed: write 10 queries in MySQL (JOIN, GROUP BY, subquery), then start Spring 5 Fundamentals", "1 problem"],
  ["2027-01-21", "Spring", "Spring 5 Fundamentals", "Get ahead: Spring MVC 5 Fundamentals", "1 problem"],
  ["2027-01-22", "Spring", "Spring MVC 5; faculty check-in", "Get ahead: Spring Boot Fundamentals", "1 problem"],
  ["2027-01-23", "Spring", "Optional, 2 hrs", "First Spring Boot app from start.spring.io: GET /accounts returning JSON"],
  ["2027-01-25", "Spring", "Spring Data JPA 5 with Hibernate", "Port Ledger to Spring Boot + JPA + MySQL", "1 problem"],
  ["2027-01-26", "Spring", "Spring AOP; Spring Boot Fundamentals; First Spring Boot App", "Add @Valid validation, @ControllerAdvice error handling, correct status codes. Test in Bruno", "1 problem"],
  ["2027-01-27", "Spring", "Spring Boot Actuator; Create a Blog REST API", "Build the Blog API, then add DTOs and pagination"],
  ["2027-01-28", "Spring", "Spring Batch 4; Spring Cloud 2024", "Microservices practice: Product service + Pricing service"],
  ["2027-01-29", "Spring", "Spring Cloud Netflix; faculty check-in", "Add Eureka + Gateway, call Pricing from Product (OpenFeign or WebClient). MockMvc test on one controller"],
  ["2027-01-30", "Spring", "Optional, 3 hrs", "Finish microservices practice. Debug drill: break things on purpose and read the stack traces"],
  ["2027-02-01", "Microservices", "Assessment: Product Information", "Read the full spec first. Sketch entities and endpoints before coding. Commit often", "Suggested pace: Product", true],
  ["2027-02-02", "Microservices", "Assessment: Product Information", undefined, "Suggested pace: Product", true],
  ["2027-02-03", "Microservices", "Assessment: Pricing Information", undefined, "Suggested pace: Pricing", true],
  ["2027-02-04", "Microservices", "Assessment: Pricing Information", undefined, "Suggested pace: Pricing", true],
  ["2027-02-05", "Microservices", "Assessment: Banking Ledger", "Your Ledger side project pays off here", "Suggested pace: Ledger", true],
  ["2027-02-08", "Microservices", "Assessment: Banking Ledger", undefined, "Suggested pace: Ledger", true],
  ["2027-02-09", "Microservices", "Assessment: Debugging", "Reproduce first, read the 'Caused by' line, fix one thing at a time", "Suggested pace: Debugging", true],
  ["2027-02-10", "Microservices", "Assessment: Debugging", undefined, "Suggested pace: Debugging", true],
  ["2027-02-11", "Microservices", "Assessment: buffer day", "Re-check every submission against its spec", undefined, true],
  ["2027-02-12", "FED Core", "Visual Studio Code; HTML, CSS, and JavaScript: The Big Picture", "Your home turf. Speed-run at 1.5x and recover from the microservices push"],
  ["2027-02-15", "FED Core", "HTML Fundamentals", "Semantic HTML, forms, accessibility (labels, alt text, ARIA basics)"],
  ["2027-02-16", "FED Core", "Introduction to CSS", "Specificity, box model, units. No Tailwind this week"],
  ["2027-02-17", "FED Core", "Modern Web Layout with Flexbox and CSS Grid", "Build 3 layouts from scratch: navbar, card grid, dashboard"],
  ["2027-02-18", "FED Core", "JavaScript: Getting Started", "Vanilla gaps: closures, this, event loop, promises/async, DOM APIs"],
  ["2027-02-19", "FED Core", "Building Websites with HTML, CSS, and JS; faculty check-in", "Rehearsal: build a small vanilla site in 2 hrs, timed"],
  ["2027-02-22", "FED Core", "Basic FED Assessment", "Requirements first, then structure, then styling", undefined, true],
  ["2027-02-23", "FED Core", "Basic FED Assessment", undefined, undefined, true],
  ["2027-02-24", "React", "React: The Big Picture; React 17: Getting Started", "Skim fast. Start capstone: React + TS frontend for your Spring Boot API"],
  ["2027-02-25", "React", "Designing React 17 Components; Managing React State", "Capstone: routing, layout, fetch from your API"],
  ["2027-02-26", "React", "Styling React Components", "Capstone: list, detail and create screens"],
  ["2027-03-01", "React", "Server Rendering React Components; Testing React Components", "Gap area: React Testing Library tests for 3 components"],
  ["2027-03-02", "React", "Implementing Forms in React 17; Optimize Performance", "Use the Profiler; add memo/useMemo/useCallback only where it measurably helps"],
  ["2027-03-03", "React", "Building Applications with React 18 and Redux", "Redux Toolkit (+ RTK Query) in the capstone"],
  ["2027-03-04", "React", "Using React 17 Hooks; Choosing a Framework; Calling APIs", "Write 2 custom hooks; loading and error states everywhere"],
  ["2027-03-05", "React", "Large Datasets; React with TypeScript; Security; faculty check-in", "Virtualized list, XSS and token storage review. Deploy the capstone"],
  ["2027-03-08", "React", "React Assessment", "Read the spec first, build core features before polish", undefined, true],
  ["2027-03-09", "React", "React Assessment", undefined, undefined, true],
  ["2027-03-11", "React", "React Assessment", undefined, undefined, true],
  ["2027-03-12", "React", "React Assessment", undefined, undefined, true],
  ["2027-03-15", "React", "React Assessment", undefined, undefined, true],
  ["2027-03-16", "React", "React Assessment", "Final check: tests pass, no console errors, README", undefined, true],
  ["2027-03-17", "AI + Comms", "AI Foundations: Data Cleaning; Modifying DataFrames", "You know Python: do it in a notebook and push it"],
  ["2027-03-18", "AI + Comms", "AI Foundations: Data Visualization; Normalization; SME check-in"],
  ["2027-03-19", "AI + Comms", "Communication Skills for Technologists", "Practice explaining your capstone in 2 minutes"],
  ["2027-03-22", "AI + Comms", "Communication Skills for Technologists", "Update resume, LinkedIn and portfolio with Java, Spring and the capstone"],
];

export const DAYS: Day[] = rows.map(([date, phase, course, stretch, practice, assessment]) => ({
  date,
  phase,
  course,
  stretch,
  practice,
  assessment: !!assessment,
}));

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
  { id: "g1", title: "Finish all Java Core courses a week early", by: "2027-01-08", measure: "Every Week 1 to 3 course checked off" },
  { id: "g2", title: "Solve 40+ practice problems", by: "2027-01-15", measure: "40 solved in the problem log and 3 timed mocks done" },
  { id: "g3", title: "Ship the Ledger Java project", by: "2027-01-15", measure: "OOP, collections, JDBC, JUnit 5 and 2 design patterns, with passing tests" },
  { id: "g4", title: "Pass the Codility assessment", by: "2027-01-19" },
  { id: "g5", title: "Spring Boot REST API with JPA, validation and tests", by: "2027-01-27", measure: "Works in Bruno, MockMvc tests pass" },
  { id: "g6", title: "Microservices dry run: 2 services + Eureka + Gateway", by: "2027-01-30", measure: "Product calls Pricing through the gateway" },
  { id: "g7", title: "Pass the Microservices assessment", by: "2027-02-11", measure: "All 4 parts submitted and passed" },
  { id: "g8", title: "Pass the Basic FED assessment", by: "2027-02-23" },
  { id: "g9", title: "Close React gaps: testing, Redux Toolkit, performance, security", by: "2027-03-05", measure: "RTL tests + RTK in the capstone" },
  { id: "g10", title: "Full-stack capstone deployed", by: "2027-03-05", measure: "React + TS on your Spring Boot API, live on your portfolio" },
  { id: "g11", title: "Pass the React assessment", by: "2027-03-16" },
  { id: "g12", title: "Finish AI Foundations and Business Comms", by: "2027-03-22" },
  { id: "g13", title: "Update resume, LinkedIn and portfolio", by: "2027-03-22", measure: "Java, Spring and the capstone listed" },
];

export const HABITS = [
  "1 to 2 coding problems a day, timed",
  "Code along, never just watch. Push to GitHub daily",
  "Try 20 minutes before asking AI, then ask why",
  "After each course: 3 bullet notes + a 5-question AI quiz",
  "Redo failed problems 3 days later",
];
