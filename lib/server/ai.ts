import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { DEMO_SPANISH } from "@/lib/demo-es";
import { DEMO_LANGUAGE, findLanguage } from "@/lib/languages";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import { draftPlan, transcription, translatedItems, type DraftPlan, type TranslateItem } from "@/lib/schema";
import { isDemo } from "./mode";
import { SIMPLIFY_PROMPT, TRANSCRIBE_PROMPT, translatePrompt } from "./prompts";

export class AiError extends Error {
  constructor(readonly code: "refused" | "too_long" | "bad_output" | "demo_only") {
    super(code);
  }
}

// This model does not require 30-day retention. See docs/PRIVACY.md before changing it.
const MODEL = process.env.PLAINRX_MODEL || "claude-opus-5-5";

let client: Anthropic | undefined;

async function ask<T extends z.ZodType>(
  schema: T,
  system: string,
  content: Anthropic.ContentBlockParam[],
  effort: "medium" | "high",
): Promise<z.infer<T>> {
  client ??= new Anthropic({ timeout: 130_000, maxRetries: 1 });
  if (isDemo()) throw new AiError("demo_only"); // Last line of defense: no demo path may reach the service.
  let message;
  let stopReason: string | null = null;
  try {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 32_000,
      system,
      messages: [{ role: "user", content }],
      output_config: { effort, format: zodOutputFormat(schema) },
    });
    // Cut-off JSON makes finalMessage() throw, so note why the model stopped as it streams.
    stream.on("streamEvent", (event) => {
      if (event.type === "message_delta") stopReason = event.delta.stop_reason;
    });
    message = await stream.finalMessage();
  } catch (error) {
    // API errors carry a status. Anything else here is unusable output, such as cut-off JSON.
    if (error instanceof Anthropic.APIError) throw error;
    throw new AiError(stopReason === "max_tokens" ? "too_long" : stopReason === "refusal" ? "refused" : "bad_output");
  }
  if (message.stop_reason === "refusal") throw new AiError("refused");
  if (message.stop_reason !== "end_turn" || !message.parsed_output) throw new AiError("bad_output");
  return message.parsed_output as z.infer<T>;
}

export function transcribe(mediaType: "image/jpeg" | "image/png" | "image/webp", data: string) {
  return ask(
    transcription,
    TRANSCRIBE_PROMPT,
    [
      { type: "image", source: { type: "base64", media_type: mediaType, data } },
      { type: "text", text: "Copy the text from this page." },
    ],
    "medium",
  );
}

export async function simplify(text: string): Promise<DraftPlan> {
  if (isDemo()) {
    if (text.trim() !== SAMPLE_TEXT) throw new AiError("demo_only");
    return SAMPLE_DRAFT;
  }
  // The papers cannot close the tag early and pose as instructions.
  const papers = text.replace(/<\/?papers>/gi, "");
  return ask(draftPlan, SIMPLIFY_PROMPT, [{ type: "text", text: `<papers>\n${papers}\n</papers>` }], "high");
}

export async function translate(code: string, items: TranslateItem[]) {
  if (isDemo()) {
    if (code !== DEMO_LANGUAGE) throw new AiError("demo_only");
    return items.flatMap(({ id }) => (DEMO_SPANISH[id] ? [{ id, text: DEMO_SPANISH[id] }] : []));
  }
  const result = await ask(
    translatedItems,
    translatePrompt(findLanguage(code)!.english),
    [{ type: "text", text: JSON.stringify(items) }],
    "medium",
  );
  return result.items;
}
