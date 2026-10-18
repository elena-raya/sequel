import type { EvidenceTag } from "@/lib/types";

export type Stage = {
  id: "acquisition" | "activation" | "retention" | "monetization" | "partner";
  name: string;
  aiHelps: string;
  metric: string;
  risk: string;
  weekOne: string;
  // A SQL query that already measures this stage, when one exists.
  query?: "q1" | "q2" | "q4" | "q5";
  tag: EvidenceTag;
};

// My own design for the five growth stages in the posting. Nothing here is a Ramp figure.
export const stages: Stage[] = [
  {
    id: "acquisition",
    name: "Acquisition",
    aiHelps: "Match a visitor's business type to the product story that fits.",
    metric: "Visit to signup rate",
    risk: "Targeting on details a visitor never shared.",
    weekOne: "Signup rate by source, and which pages lead to a signup.",
    tag: "illustrative",
  },
  {
    id: "activation",
    name: "Activation",
    aiHelps: "Pick the first setup step with the biggest payoff.",
    metric: "First product adopted within 14 days",
    risk: "A wrong first step wastes a customer's first week.",
    weekOne: "Time to first value, and where setup stalls.",
    query: "q1",
    tag: "illustrative",
  },
  {
    id: "retention",
    name: "Retention",
    aiHelps: "Notice quiet accounts and ask why before they leave.",
    metric: "Active in month two",
    risk: "Nudging people who want to be left alone.",
    weekOne: "Month-two activity for each signup month.",
    query: "q4",
    tag: "illustrative",
  },
  {
    id: "monetization",
    name: "Monetization",
    aiHelps: "Recommend the next product with a reason the customer can check.",
    metric: "Second product adopted within 28 days",
    risk: "A confident reason that turns out to be wrong.",
    weekOne: "Treated customers against the holdout.",
    query: "q5",
    tag: "illustrative",
  },
  {
    id: "partner",
    name: "Partner-led",
    aiHelps: "Show an accounting firm which product each of its clients needs next.",
    metric: "Clients activated per partner",
    risk: "A firm seeing client data it should not.",
    weekOne: "Partners, clients per partner, and who already uses a product.",
    tag: "illustrative",
  },
];
