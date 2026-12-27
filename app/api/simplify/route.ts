import { simplifyRequest } from "@/lib/schema";
import { simplify } from "@/lib/server/ai";
import { post } from "@/lib/server/http";
import { verifyPlan } from "@/lib/verify";

export const maxDuration = 300;

export const POST = post("simplify", simplifyRequest, 200_000, async ({ text }) => {
  const draft = await simplify(text);
  return draft.isDischargePaper ? { plan: verifyPlan(text, draft) } : { notDischarge: true };
});
