import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_TEXT } from "@/lib/sample";
import type { Plan, Translation } from "@/lib/schema";
import { planItems } from "@/lib/translate";

const load = async (route: "simplify" | "translate") =>
  (route === "simplify" ? await import("@/app/api/simplify/route") : await import("@/app/api/translate/route")).POST;

const request = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api", {
    method: "POST",
    body,
    headers: { origin: "http://localhost", host: "localhost", ...headers },
  });

describe("API routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("PLAINRX_LIVE_AI", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "set-but-unused");
  });

  it("returns a checked plan that must not be cached", async () => {
    const response = await (await load("simplify"))(request(JSON.stringify({ text: SAMPLE_TEXT })));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { plan } = (await response.json()) as { plan: Plan };
    expect(plan.medicines).toHaveLength(5);
  });

  it("blocks other sites and requests with no origin", async () => {
    const POST = await load("simplify");
    const body = JSON.stringify({ text: SAMPLE_TEXT });
    expect((await POST(request(body, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(new Request("http://localhost/api", { method: "POST", body }))).status).toBe(403);
  });

  it.each([
    ["bad JSON", "{", 400],
    ["short text", JSON.stringify({ text: "hi" }), 400],
    ["text over the limit", JSON.stringify({ text: "a".repeat(30_001) }), 400],
    ["a huge body", "a".repeat(200_001), 413],
  ])("rejects %s", async (_name, body, status) => {
    expect((await (await load("simplify"))(request(body))).status).toBe(status);
  });

  it("limits repeated requests", async () => {
    const POST = await load("simplify");
    let last = 0;
    for (let i = 0; i < 31; i++) last = (await POST(request("{"))).status;
    expect(last).toBe(429);
  });

  it("never logs patient text on failure", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await (await load("simplify"))(request(JSON.stringify({ text: "SECRET-WORD ".repeat(5) })));
    expect(response.status).toBe(422);
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain("SECRET-WORD");
  });

  it("rejects unknown languages", async () => {
    const body = JSON.stringify({ language: "xx", items: [] });
    expect((await (await load("translate"))(request(body))).status).toBe(400);
  });

  it("stays in demo mode unless live AI is switched on by name", async () => {
    const { isDemo, showTestBanner } = await import("@/lib/server/mode");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");
    for (const value of ["", "0", "true"]) {
      vi.stubEnv("PLAINRX_LIVE_AI", value);
      expect(isDemo()).toBe(true);
      expect(showTestBanner()).toBe(true);
    }
    vi.stubEnv("PLAINRX_LIVE_AI", "1");
    expect(isDemo()).toBe(false);
  });

  it("never calls the AI service in demo mode, even with a key", async () => {
    const network = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("no network"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { POST: transcribe } = await import("@/app/api/transcribe/route");
    const photo = JSON.stringify({ mediaType: "image/jpeg", data: "A".repeat(200) });
    expect((await transcribe(request(photo))).status).toBe(422);
    expect((await (await load("simplify"))(request(JSON.stringify({ text: "My own real papers go here." })))).status).toBe(422);
    const french = JSON.stringify({ language: "fr", items: [] });
    expect((await (await load("translate"))(request(french))).status).toBe(422);
    expect(network).not.toHaveBeenCalled();
  });

  it("has checked Spanish for the whole sample plan", async () => {
    const { plan } = (await (await (await load("simplify"))(request(JSON.stringify({ text: SAMPLE_TEXT })))).json()) as { plan: Plan };
    const body = JSON.stringify({ language: "es", items: planItems(plan) });
    const result = (await (await (await load("translate"))(request(body))).json()) as Translation;
    expect(result.failed).toEqual([]);
  });
});
