import type { NotNowReason, ProductId, Scenario, Signal, SignalId } from "@/lib/types";

// 40 invented companies. Every label in `correctNext` is a DRAFT written from the
// story of each business, not from the engine. Kamakshi reviews and signs each one
// before the engine is tuned, and two independent labelers then label 20 of them blind.
// Nothing here is real data.

const meta: Record<SignalId, { label: string; unit: string; offLimits?: boolean }> = {
  handPaidBills: { label: "Vendor bills paid by hand last month", unit: "bills" },
  vendorCount: { label: "Active vendors", unit: "vendors" },
  cardSpendShare: { label: "Spend already on cards", unit: "%" },
  closeDaysLate: { label: "Days past target to close the books", unit: "days" },
  tripsBooked: { label: "Trips booked last month", unit: "trips" },
  idleCashShare: { label: "Cash sitting idle", unit: "%" },
  poRequests: { label: "Purchase requests by email", unit: "requests" },
  clientCount: { label: "Clients managed", unit: "clients", offLimits: true },
};

type Vals = Partial<Record<SignalId, number>>;
type Dismissal = [ProductId, NotNowReason];

export function sig(vals: Vals): Signal[] {
  return (Object.keys(vals) as SignalId[]).map((id) => ({
    id,
    value: vals[id] as number,
    label: meta[id].label,
    unit: meta[id].unit,
    tag: "illustrative",
    offLimits: meta[id].offLimits,
  }));
}

function s(
  n: number,
  company: string,
  vals: Vals,
  adopted: ProductId[],
  dismissed: Dismissal[],
  correctNext: ProductId | "none",
): Scenario {
  return {
    id: `s${String(n).padStart(2, "0")}`,
    company,
    signals: sig(vals),
    adopted,
    dismissed: dismissed.map(([product, reason]) => ({ product, reason })),
    correctNext,
  };
}

export const full = (hp: number, vc: number, cs: number, cd: number, tb: number, ic: number, po: number): Vals => ({
  handPaidBills: hp, vendorCount: vc, cardSpendShare: cs, closeDaysLate: cd, tripsBooked: tb, idleCashShare: ic, poRequests: po,
});

export const scenarios: Scenario[] = [
  s(1, "Harbor and Pine Supply", full(41, 63, 58, 4, 3, 12, 9), ["cards"], [], "billpay"),
  s(2, "Tidewater Print", full(5, 12, 20, 1, 1, 3, 2), [], [], "cards"),
  s(3, "Birch Dental", full(28, 30, 65, 2, 0, 5, 1), ["cards"], [], "billpay"),
  s(4, "Lantern Legal", full(3, 9, 70, 7, 2, 4, 0), ["cards", "billpay"], [], "accounting"),
  s(5, "Copperfield Builders", full(15, 80, 50, 3, 1, 8, 20), ["cards", "billpay"], [], "procurement"),
  s(6, "Northwind Freight", full(10, 25, 72, 2, 14, 6, 3), ["cards"], [], "travel"),
  s(7, "Maple Bakery", full(4, 8, 80, 1, 0, 28, 1), ["cards", "billpay"], [], "treasury"),
  s(8, "Quill Media", full(22, 40, 55, 6, 4, 10, 4), ["cards"], [], "billpay"),
  s(9, "Pebble Studio", { handPaidBills: 6, cardSpendShare: 30 }, [], [], "none"),
  s(10, "Granite Works", full(2, 6, 85, 1, 1, 4, 1), ["cards", "billpay", "travel", "procurement", "accounting", "treasury"], [], "none"),
  s(11, "Orchard Clinic", full(35, 55, 60, 3, 0, 6, 2), ["cards"], [["billpay", "wrongTime"]], "accounting"),
  s(12, "Saltmarsh Seafood", full(31, 70, 62, 2, 5, 9, 6), ["cards"], [["billpay", "alreadyCovered"]], "procurement"),
  s(13, "Kestrel Robotics", full(8, 22, 78, 5, 9, 14, 11), ["cards", "billpay"], [], "procurement"),
  s(14, "Ember Coffee Roasters", full(18, 35, 45, 2, 1, 7, 5), [], [], "cards"),
  s(15, "Fernhill Landscaping", full(26, 48, 40, 3, 2, 5, 14), ["billpay"], [], "cards"),
  s(16, "Ironbridge Advisors", full(4, 14, 82, 8, 11, 6, 2), ["cards", "billpay"], [], "accounting"),
  s(17, "Juniper Pharmacy", full(33, 90, 55, 4, 0, 9, 8), ["cards"], [], "billpay"),
  s(18, "Meridian Staffing", full(12, 20, 74, 1, 3, 31, 2), ["cards", "billpay"], [], "treasury"),
  s(19, "Opal Interiors", full(9, 33, 58, 2, 2, 5, 16), ["cards", "billpay"], [], "procurement"),
  s(20, "Redwood Surveying", full(6, 18, 66, 3, 16, 8, 1), ["cards", "billpay"], [], "travel"),
  s(21, "Sparrow Toys", full(29, 52, 35, 5, 1, 11, 7), [], [], "cards"),
  s(22, "Thistle Accounting Group", { handPaidBills: 7, vendorCount: 15, cardSpendShare: 68, closeDaysLate: 3, clientCount: 24 }, ["cards"], [], "accounting"),
  s(23, "Umber Ceramics", full(14, 26, 62, 2, 0, 18, 3), ["cards", "billpay"], [], "treasury"),
  s(24, "Vantage Courier", full(27, 61, 59, 3, 6, 6, 10), ["cards"], [], "billpay"),
  s(25, "Willow Veterinary", full(16, 29, 71, 6, 1, 4, 5), ["cards", "billpay"], [], "accounting"),
  s(26, "Yarrow Brewing", full(24, 44, 52, 2, 3, 12, 13), ["cards", "billpay"], [], "procurement"),
  s(27, "Zephyr Wind Services", full(11, 38, 68, 3, 18, 7, 6), ["cards", "billpay", "accounting"], [], "travel"),
  s(28, "Alder Architects", full(5, 11, 76, 4, 4, 22, 1), ["cards", "billpay"], [["treasury", "needApproval"]], "treasury"),
  s(29, "Basalt Concrete", full(37, 120, 48, 5, 2, 8, 19), ["cards"], [["billpay", "cantAuditYet"]], "procurement"),
  s(30, "Clover Childcare", full(21, 19, 57, 1, 0, 6, 2), ["cards"], [], "billpay"),
  s(31, "Dune Solar", full(13, 41, 73, 7, 8, 15, 9), ["cards", "billpay"], [], "accounting"),
  s(32, "Elm Street Gym", full(7, 16, 44, 1, 0, 9, 1), [], [], "cards"),
  s(33, "Foxglove Florals", { handPaidBills: 19, cardSpendShare: 61 }, ["cards"], [], "none"),
  s(34, "Gable Roofing", full(30, 74, 51, 3, 3, 10, 17), ["cards"], [["billpay", "wrongTime"]], "procurement"),
  s(35, "Heron Consulting", full(2, 7, 88, 2, 12, 24, 0), ["cards", "billpay"], [], "travel"),
  s(36, "Indigo Textiles", full(25, 58, 49, 6, 1, 7, 8), ["cards"], [["billpay", "wrongTime"], ["accounting", "needApproval"]], "accounting"),
  s(37, "Jasper Auto Parts", full(34, 140, 64, 2, 1, 5, 6), ["cards"], [], "billpay"),
  s(38, "Kiln Pottery School", full(3, 10, 77, 1, 0, 6, 1), ["cards", "billpay"], [], "none"),
  s(39, "Lark Events", full(17, 36, 54, 3, 22, 8, 7), ["cards", "billpay"], [], "travel"),
  s(40, "Moss Landscaping Co-op", full(20, 28, 69, 4, 0, 19, 10), ["cards", "billpay"], [["procurement", "alreadyCovered"]], "treasury"),
];
