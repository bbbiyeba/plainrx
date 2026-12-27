import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { SAMPLE_DRAFT, SAMPLE_TEXT } from "@/lib/sample";
import { draftPlan, transcription, translatedItems, type DraftPlan, type TranslateItem } from "@/lib/schema";
import { SIMPLIFY_PROMPT, TRANSCRIBE_PROMPT, translatePrompt } from "./prompts";

export class AiError extends Error {
  constructor(readonly code: "refused" | "too_long" | "bad_output" | "not_set_up") {
    super(code);
  }
}

// This model does not require 30-day retention. See docs/PRIVACY.md before changing it.
const MODEL = process.env.PLAINRX_MODEL || "claude-opus-5-5";

export const isFake = () => process.env.PLAINRX_FAKE_AI === "1" && process.env.NODE_ENV !== "production";

let client: Anthropic | undefined;

async function ask<T extends z.ZodType>(
  schema: T,
  system: string,
  content: Anthropic.ContentBlockParam[],
  effort: "medium" | "high",
): Promise<z.infer<T>> {
  client ??= new Anthropic({ timeout: 130_000, maxRetries: 1 });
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
  if (isFake()) return Promise.resolve({ text: SAMPLE_TEXT, readable: true });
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
  if (isFake()) {
    if (text.trim() !== SAMPLE_TEXT) throw new AiError("not_set_up");
    return SAMPLE_DRAFT;
  }
  // The papers cannot close the tag early and pose as instructions.
  const papers = text.replace(/<\/?papers>/gi, "");
  return ask(draftPlan, SIMPLIFY_PROMPT, [{ type: "text", text: `<papers>\n${papers}\n</papers>` }], "high");
}

export async function translate(language: string, items: TranslateItem[]) {
  if (isFake()) return items.map(({ id, text }) => ({ id, text: `[${language}] ${text}` }));
  const result = await ask(
    translatedItems,
    translatePrompt(language),
    [{ type: "text", text: JSON.stringify(items) }],
    "medium",
  );
  return result.items;
}
