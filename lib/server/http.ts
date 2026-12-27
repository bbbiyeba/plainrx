import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { AiError } from "./ai";

const WINDOW_MS = 10 * 60_000;
const MAX_REQUESTS = 30;
const hits = new Map<string, { count: number; reset: number }>();

/** Per-instance limit held in memory. Production also needs a limit at the edge (docs/PRIVACY.md). */
export function allowRequest(key: string, now = Date.now()): boolean {
  if (hits.size > 5_000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.reset <= now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  return ++entry.count <= MAX_REQUESTS;
}

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

const fail = (status: number, error: string) => reply({ error }, status);

async function readLimited(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > maxBytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

const AI_MESSAGES: Record<AiError["code"], string> = {
  refused: "We could not process this text. Please ask your care team to go over your papers with you.",
  too_long: "These papers are too long to do at once. Try one section at a time.",
  bad_output: "Something went wrong while reading your papers. Please try again.",
  demo_only: "This is a demo. It only works with the sample papers, and Spanish is the only other language.",
};

/**
 * Wraps a POST route. Logs never include request or response content: only the
 * route, the kind of error, and the provider's status and request id.
 */
export function post<T extends z.ZodType>(
  route: string,
  schema: T,
  maxBytes: number,
  run: (input: z.infer<T>) => Promise<unknown>,
) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin");
    let sameSite = false;
    try {
      sameSite = origin !== null && new URL(origin).host === request.headers.get("host");
    } catch {
      // Malformed Origin header.
    }
    if (!sameSite) return fail(403, "This request was blocked.");

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!allowRequest(ip)) return fail(429, "Too many tries. Please wait 10 minutes and try again.");

    try {
      const body = await readLimited(request, maxBytes);
      if (body === null) return fail(413, "That is too large. Try a smaller photo or less text.");
      let json: unknown;
      try {
        json = JSON.parse(body);
      } catch {
        return fail(400, "We could not read that request.");
      }
      const input = schema.safeParse(json);
      if (!input.success) return fail(400, "Please check what you entered. It may be too short or too long.");
      return reply(await run(input.data));
    } catch (error) {
      if (error instanceof AiError) {
        console.error(JSON.stringify({ route, error: error.code }));
        return fail(error.code === "bad_output" ? 502 : 422, AI_MESSAGES[error.code]);
      }
      if (error instanceof Anthropic.APIError) {
        console.error(JSON.stringify({ route, error: error.name, status: error.status, requestId: error.requestID }));
        return fail(503, "Our reading service is busy or down. Please try again in a few minutes.");
      }
      console.error(JSON.stringify({ route, error: error instanceof Error ? error.name : "unknown" }));
      return fail(500, "Something went wrong. Please try again.");
    }
  };
}
