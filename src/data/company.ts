import type { Product, Signal } from "@/lib/types";

export const company = {
  name: "Harbor and Pine Supply",
  blurb: "Harbor and Pine Supply, a wholesaler of garden and marine hardware.",
  admin: "Dana",
  adminRole: "Finance admin",
  employees: 85,
  note: "Invented. Not a real company.",
};

export const products: Product[] = [
  {
    id: "cards",
    name: "Cards",
    does: "Issues spend cards with limits per team.",
    neverDoes: "Raise a limit without an approver.",
    reads: ["Card transactions", "Team list"],
    approver: "Finance admin",
  },
  {
    id: "billpay",
    name: "Bill pay",
    does: "Collects vendor bills and schedules payments for review.",
    neverDoes: "Send a payment without approval.",
    reads: ["Vendor bills", "Payment dates"],
    approver: "Finance admin",
  },
  {
    id: "travel",
    name: "Travel",
    does: "Books trips inside policy and records the spend.",
    neverDoes: "Book outside the travel policy.",
    reads: ["Trip requests", "Policy"],
    approver: "Department lead",
  },
  {
    id: "procurement",
    name: "Procurement",
    does: "Routes purchase requests to the right approver.",
    neverDoes: "Order from a vendor that is not approved.",
    reads: ["Purchase requests", "Vendor list"],
    approver: "Department lead",
  },
  {
    id: "accounting",
    name: "Accounting",
    does: "Matches spend to ledger entries for the month end close.",
    neverDoes: "Post an entry without a human check.",
    reads: ["Ledger entries", "Receipts"],
    approver: "Controller",
  },
  {
    id: "treasury",
    name: "Treasury",
    does: "Shows idle cash and options for review.",
    neverDoes: "Move money on its own.",
    reads: ["Balances"],
    approver: "Controller",
  },
];

export const dana: Signal[] = [
  { id: "handPaidBills", label: "Vendor bills paid by hand last month", value: 41, unit: "bills", tag: "illustrative" },
  { id: "vendorCount", label: "Active vendors", value: 63, unit: "vendors", tag: "illustrative" },
  { id: "cardSpendShare", label: "Spend already on cards", value: 58, unit: "%", tag: "illustrative" },
  { id: "closeDaysLate", label: "Days past target to close the books", value: 4, unit: "days", tag: "illustrative" },
  { id: "tripsBooked", label: "Trips booked last month", value: 3, unit: "trips", tag: "illustrative" },
  { id: "idleCashShare", label: "Cash sitting idle", value: 12, unit: "%", tag: "illustrative" },
  { id: "poRequests", label: "Purchase requests by email", value: 9, unit: "requests", tag: "illustrative" },
  { id: "clientCount", label: "Clients managed", value: 0, unit: "clients", tag: "illustrative", offLimits: true },
];
