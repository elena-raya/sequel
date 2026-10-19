// The one-page decision memo, the next two experiments and the 30, 60 and 90 day plan.
// Every number that can be computed is computed in the component, not written here.

export const memo = {
  title: "What a finance team should see next",
  recommendation: "Show one next step, with its reason and its controls. Test it against a holdout first.",
  why: [
    { icon: "shield", text: "Finance leaders name trust and audit trails as barriers. Public surveys, some vendor-run." },
    { icon: "bulb", text: "A reason the customer can check should beat a generic prompt." },
    { icon: "clock", text: "A reasoned not now should teach more than a closed pop-up." },
  ],
  alternatives: [
    { name: "Same prompt for everyone", rejected: "No reason to trust it." },
    { name: "Sales outreach only", rejected: "Does not scale and hides the why." },
    { name: "AI with no rules underneath", rejected: "Hard to audit." },
  ],
  risks: [
    { risk: "A confident wrong reason", answer: "Numbers come from the data and wording is fact-checked." },
    { risk: "A launch bump that looks like a win", answer: "Holdout and a weekly check." },
    { risk: "Noisy dismissal reasons", answer: "H3 has its own stop rule." },
  ],
  stop: [
    "Any read of an off-limits field",
    "Interval tops out below half the lift",
    "Dismissals or support contacts pass agreed limits",
    "Controls preview changes nothing, so H1 is wrong",
  ],
  ask: "Two weeks, one data scientist, one engineer and one designer. Marketing joins for partner channels. Guardrails agreed first.",
  questions: [
    "What do you measure first for a new customer?",
    "How do you judge an AI recommendation today?",
    "Which product should customers find first?",
  ],
} as const;

export type Experiment = {
  id: "e1" | "e2";
  name: string;
  hypothesis: string;
  metric: string;
  baselinePct: number;
  liftPp: number;
  guardrails: string[];
  rule: string;
  impact: number;
  confidence: number;
  ease: number;
};

export const experiments: Experiment[] = [
  {
    id: "e1",
    name: "A reason versus a generic prompt",
    hypothesis: "H2",
    metric: "Second product within 28 days",
    baselinePct: 10,
    liftPp: 3,
    guardrails: ["Dismissal rate", "Support contacts", "Time to first value"],
    rule: "Ship if above zero and no guardrail worsens. Stop if the top end is below half the lift.",
    impact: 4,
    confidence: 3,
    ease: 4,
  },
  {
    id: "e2",
    name: "A reasoned not now versus a closed pop-up",
    hypothesis: "H3",
    metric: "Next suggestion accepted within 28 days",
    baselinePct: 8,
    liftPp: 4,
    guardrails: ["Later dismissal rate", "Completion of the reason step"],
    rule: "Keep the reason step only if acceptance rises and later dismissals fall.",
    impact: 3,
    confidence: 3,
    ease: 5,
  },
];

export type PlanItem = { text: string; posting: string };

export const plan: { days: 30 | 60 | 90; theme: string; items: PlanItem[] }[] = [
  {
    days: 30,
    theme: "Learn",
    items: [
      { text: "Talk to finance admins", posting: "Customer research" },
      { text: "Read the funnel in SQL", posting: "Product metrics" },
      { text: "Agree KPIs and guardrails", posting: "Growth KPIs" },
    ],
  },
  {
    days: 60,
    theme: "Test",
    items: [
      { text: "Launch the first experiment", posting: "Controlled experiments" },
      { text: "Write the decision rule first", posting: "Incremental impact versus trend" },
      { text: "Review the AI every week", posting: "Evaluate AI quality" },
    ],
  },
  {
    days: 90,
    theme: "Scale",
    items: [
      { text: "Roll out or retire it, start the next", posting: "Durable product improvements" },
      { text: "Write up the practice", posting: "PM function scales" },
      { text: "Bring a partner-led brief", posting: "Partner-led channels" },
    ],
  },
];
