import { connection } from "next/server";
import { dana, products } from "@/data/company";
import { recommend } from "@/lib/engine";
import { checkWording } from "@/lib/factcheck";
import type { NotNowReason, ProductId } from "@/lib/types";

const productIds = new Set<string>(products.map((p) => p.id));
const reasonIds = new Set<string>(["wrongTime", "needApproval", "cantAuditYet", "alreadyCovered"]);

// A crude per-instance guard so a public demo cannot run up a bill. Not a real rate limiter.
const WINDOW_MS = 60 * 60 * 1000;
const CAP = 200;
let windowStart = Date.now();
let used = 0;

function underCap(): boolean {
  const now = Date.now();
  if (now - windowStart > WINDOW_MS) {
    windowStart = now;
    used = 0;
  }
  used += 1;
  return used <= CAP;
}

export async function GET() {
  await connection();
  return Response.json({ available: Boolean(process.env.OPENAI_API_KEY) });
}

type Body = { adopted?: unknown; dismissed?: unknown };

function parse(body: Body): { adopted: ProductId[]; dismissed: { product: ProductId; reason: NotNowReason }[] } | null {
  if (!Array.isArray(body.adopted) || !Array.isArray(body.dismissed)) return null;
  if (body.adopted.length > 6 || body.dismissed.length > 12) return null;
  if (!body.adopted.every((a) => typeof a === "string" && productIds.has(a))) return null;
  const dismissed = [];
  for (const d of body.dismissed) {
    if (!d || typeof d !== "object") return null;
    const { product, reason } = d as { product?: unknown; reason?: unknown };
    if (typeof product !== "string" || !productIds.has(product)) return null;
    if (typeof reason !== "string" || !reasonIds.has(reason)) return null;
    dismissed.push({ product: product as ProductId, reason: reason as NotNowReason });
  }
  return { adopted: body.adopted as ProductId[], dismissed };
}

export async function POST(request: Request) {
  await connection();
  const key = process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ mode: "off" });

  let input: ReturnType<typeof parse>;
  try {
    input = parse((await request.json()) as Body);
  } catch {
    input = null;
  }
  if (!input) return Response.json({ error: "bad request" }, { status: 400 });
  if (!underCap()) return Response.json({ mode: "plain", note: "busy" });

  // The facts come from the server's own data and engine, never from the browser.
  const rec = recommend({ signals: dana, adopted: input.adopted, dismissed: input.dismissed });
  if (rec.product === "none") return Response.json({ mode: "plain", text: rec.reason });

  const product = products.find((p) => p.id === rec.product)!;
  const cited = dana.filter((s) => rec.citedSignals.includes(s.id));
  const facts = { product: rec.product, allowedNumbers: cited.map((s) => s.value) };

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        temperature: 0.3,
        max_tokens: 90,
        messages: [
          {
            role: "system",
            content:
              "Rewrite the given reason in one friendly sentence of at most 30 words. Use only the facts provided. Keep every number exactly. Do not add numbers, benefits, savings or claims. Name only the product given.",
          },
          { role: "user", content: JSON.stringify({ product: product.name, reason: rec.reason }) },
        ],
      }),
    });
    if (!res.ok) return Response.json({ mode: "plain", text: rec.reason, note: "model unavailable" });
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = (data.choices?.[0]?.message?.content ?? "").trim();
    const check = checkWording(text, facts);
    if (!check.ok) {
      return Response.json({ mode: "plain", text: rec.reason, rejected: check.problems });
    }
    return Response.json({ mode: "ai", text });
  } catch {
    return Response.json({ mode: "plain", text: rec.reason, note: "model unavailable" });
  }
}
