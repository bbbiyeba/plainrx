import { findLanguage } from "@/lib/languages";
import { translateRequest } from "@/lib/schema";
import { translate } from "@/lib/server/ai";
import { post } from "@/lib/server/http";
import { checkTranslation, labelItems } from "@/lib/translate";

export const maxDuration = 300;

const request = translateRequest.refine((r) => findLanguage(r.language) !== undefined, "Unknown language");

export const POST = post("translate", request, 400_000, async ({ language, items }) => {
  const all = [...items, ...labelItems()];
  return checkTranslation(language, all, await translate(findLanguage(language)!.english, all));
});
