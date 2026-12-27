import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_TEXT } from "@/lib/sample";
import type { Plan } from "@/lib/schema";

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
    vi.stubEnv("PLAINRX_FAKE_AI", "1");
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

  it("does not use canned results in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { isFake } = await import("@/lib/server/ai");
    expect(isFake()).toBe(false);
  });
});
