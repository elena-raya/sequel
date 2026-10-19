// Every line of the Ramp "Product Manager | Growth" posting, mapped to where this app answers it.
// Source: the live posting, opened 2026-10-17. A row says plainly when the app does not show something.

export type Status = "shown" | "partly" | "resume";
export type Group = "do" | "need";

export type Row = {
  group: Group;
  line: string; // the posting line, shortened
  status: Status;
  tab?: "workspace" | "scorecard" | "experiment" | "sql" | "growth" | "built" | "memo";
  where: string; // one short phrase on where, or why not
};

export const statusLabel: Record<Status, string> = {
  shown: "Shown",
  partly: "Partly",
  resume: "On my resume",
};

export const rows: Row[] = [
  { group: "do", line: "Growth strategy across acquisition, activation, retention, monetization", status: "shown", tab: "growth", where: "Growth map, five stages" },
  { group: "do", line: "Own the roadmap and priorities for a growth surface", status: "shown", tab: "memo", where: "Memo, scored experiments" },
  { group: "do", line: "AI for onboarding, discovery, recommendations, cross-sell", status: "shown", tab: "workspace", where: "Workspace, next-step recommender" },
  { group: "do", line: "Partner with engineering, design, marketing, data science", status: "partly", tab: "memo", where: "Memo names the teams. Real teamwork is on my resume" },
  { group: "do", line: "Core product experiences and partner-led channels", status: "shown", tab: "growth", where: "Growth map, partner-led view" },
  { group: "do", line: "Customer research, and where finance teams hit friction", status: "partly", tab: "growth", where: "Friction chart on invented data. Real conversations are ahead" },
  { group: "do", line: "Growth KPIs, controlled experiments, impact versus trend", status: "shown", tab: "experiment", where: "Prove it, with KPIs on the Growth map" },
  { group: "do", line: "Evaluate AI for quality and impact, with safeguards", status: "shown", tab: "scorecard", where: "Scorecard, controls tiles, off-limits data" },
  { group: "do", line: "Turn experiments into durable improvements, scale the practice", status: "shown", tab: "memo", where: "Memo, the first 90 days" },
  { group: "need", line: "BA/BS in a technical or analytical field", status: "resume", where: "On my resume" },
  { group: "need", line: "4+ years of product management, ideation to launch", status: "resume", where: "On my resume" },
  { group: "need", line: "Writes SQL to answer their own questions", status: "shown", tab: "sql", where: "Ask the data, six editable queries" },
  { group: "need", line: "Data-driven narratives that shape strategy", status: "shown", tab: "memo", where: "Memo and Scorecard" },
  { group: "need", line: "Slope: grows fast and learns quickly", status: "shown", tab: "built", where: "Plan to a live site in days" },
  { group: "need", line: "Leadership and alignment across teams", status: "resume", where: "Proof is on my resume" },
  { group: "need", line: "Passion for AI, shown by hands-on building", status: "shown", tab: "built", where: "This app, built with AI" },
  { group: "need", line: "Prototyping tools such as Claude Code", status: "shown", tab: "built", where: "Built with Claude Code" },
  { group: "need", line: "Comfort with Figma and Git", status: "partly", tab: "built", where: "Git history yes. Figma is not in this build" },
];

export const groupLabel: Record<Group, string> = {
  do: "What you will do",
  need: "What you need",
};
