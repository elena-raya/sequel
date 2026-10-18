import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));

import { GET, POST } from "./route";

function req(body: unknown) {
  return new Request("http://localhost/api/reword", { method: "POST", body: JSON.stringify(body) });
}

function stubModel(content: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 })),
  );
}

const valid = { adopted: ["cards"], dismissed: [] };

describe("reword route", () => {
  beforeEach(() => {
    process.env.OPENAI_API_KEY = "test-key-not-real";
  });
  afterEach(() => {
    delete process.env.OPENAI_API_KEY;
    vi.unstubAllGlobals();
  });

  it("reports unavailable and stays off with no key", async () => {
    delete process.env.OPENAI_API_KEY;
    expect(await (await GET()).json()).toEqual({ available: false });
    expect(await (await POST(req(valid))).json()).toEqual({ mode: "off" });
  });

  it("accepts model wording that keeps the facts", async () => {
    stubModel("Dana, 41 vendor bills were paid by hand last month, so Bill pay could lift that load.");
    const body = await (await POST(req(valid))).json();
    expect(body.mode).toBe("ai");
  });

  it("rejects model wording that invents a claim and keeps the plain reason", async () => {
    stubModel("41 bills were paid by hand. Teams like yours save 30% with Bill pay.");
    const body = await (await POST(req(valid))).json();
    expect(body.mode).toBe("plain");
    expect(body.text).toContain("41 vendor bills");
    expect(body.rejected.length).toBeGreaterThan(0);
  });

  it("falls back to plain when the model call fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    const body = await (await POST(req(valid))).json();
    expect(body.mode).toBe("plain");
  });

  it("rejects malformed input without calling the model", async () => {
    const spy = vi.fn();
    vi.stubGlobal("fetch", spy);
    const res = await POST(req({ adopted: ["not-a-product"], dismissed: [] }));
    expect(res.status).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });
});
