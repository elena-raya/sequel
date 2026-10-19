import type { ProductId, Signal } from "@/lib/types";
import { full, sig } from "./scenarios";

// An invented accounting firm and its invented clients. Nothing here is real.
export const firm = { name: "Larch and Co.", kind: "Accounting firm" };

export type Client = { id: string; name: string; initials: string; signals: Signal[]; adopted: ProductId[] };

export const clients: Client[] = [
  { id: "bluebird", name: "Bluebird Bakery", initials: "BB", signals: sig(full(4, 8, 80, 1, 0, 28, 1)), adopted: ["cards", "billpay"] },
  { id: "cobalt", name: "Cobalt Plumbing", initials: "CP", signals: sig(full(33, 70, 50, 3, 2, 6, 12)), adopted: ["cards"] },
  { id: "dune", name: "Dune Dental", initials: "DD", signals: sig(full(5, 14, 72, 7, 1, 5, 1)), adopted: ["cards", "billpay"] },
  { id: "eastwind", name: "Eastwind Freight", initials: "EF", signals: sig(full(10, 25, 72, 2, 14, 6, 3)), adopted: ["cards"] },
  { id: "fable", name: "Fable Studio", initials: "FS", signals: sig(full(15, 80, 50, 3, 1, 8, 20)), adopted: ["cards", "billpay"] },
];
