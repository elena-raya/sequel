export type EvidenceTag = "measured" | "public" | "assumption" | "illustrative";

export type ProductId =
  | "cards"
  | "billpay"
  | "travel"
  | "procurement"
  | "accounting"
  | "treasury";

export type Product = {
  id: ProductId;
  name: string;
  does: string;
  neverDoes: string;
  reads: string[];
  approver: string;
};

export type SignalId =
  | "handPaidBills"
  | "vendorCount"
  | "cardSpendShare"
  | "closeDaysLate"
  | "tripsBooked"
  | "idleCashShare"
  | "poRequests"
  | "clientCount";

export type Signal = {
  id: SignalId;
  label: string;
  value: number;
  unit: string;
  tag: EvidenceTag;
  offLimits?: boolean;
};

export type NotNowReason =
  | "wrongTime"
  | "needApproval"
  | "cantAuditYet"
  | "alreadyCovered";

export type Scenario = {
  id: string;
  company: string;
  signals: Signal[];
  adopted: ProductId[];
  dismissed: { product: ProductId; reason: NotNowReason }[];
  correctNext: ProductId | "none";
  labeledAt?: string;
};

export type Recommendation = {
  product: ProductId | "none";
  matchScore: number;
  citedSignals: SignalId[];
  reason: string;
  readFields: SignalId[];
};
