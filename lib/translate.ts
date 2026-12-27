import { digitRuns } from "./numbers";
import { FLAG_LABELS, LABELS } from "./labels";
import type { Plan, Translation, TranslateItem } from "./schema";

/** Every plan sentence that should be translated. Printed names, doses and quotes stay as they are. */
export function planItems(plan: Plan): TranslateItem[] {
  const reasons = [...plan.steps, ...plan.warningSigns, ...plan.medicines, ...plan.appointments]
    .filter((i) => i.unsureReason)
    .map((i) => ({ id: `${i.id}.why`, text: i.unsureReason! }));
  return [
    ...[...plan.steps, ...plan.warningSigns].map((s) => ({ id: s.id, text: s.text })),
    ...plan.medicines.map((m) => ({ id: m.id, text: m.plain, keep: m.name })),
    ...plan.appointments.map((a) => ({ id: a.id, text: a.plain })),
    ...plan.questions.map((q, i) => ({ id: `q${i + 1}`, text: q })),
    ...reasons,
  ];
}

export const labelItems = (): TranslateItem[] => [
  ...Object.entries(LABELS).map(([k, text]) => ({ id: `label.${k}`, text })),
  ...Object.entries(FLAG_LABELS).map(([k, text]) => ({ id: `flag.${k}`, text })),
];

/** Keeps a translation only if every digit, and any protected name, survived. */
export function checkTranslation(
  language: string,
  sent: TranslateItem[],
  received: { id: string; text: string }[],
): Translation {
  const byId = new Map(received.map((i) => [i.id, i.text]));
  const result: Translation = { language, text: {}, failed: [] };
  for (const item of sent) {
    const text = byId.get(item.id);
    const nameKept =
      !item.keep ||
      !item.text.toLowerCase().includes(item.keep.toLowerCase()) ||
      !!text?.toLowerCase().includes(item.keep.toLowerCase());
    if (text?.trim() && nameKept && digitsKept(item.text, text)) result.text[item.id] = text;
    else result.failed.push(item.id);
  }
  return result;
}

function digitsKept(from: string, to: string): boolean {
  const available = digitRuns(to);
  return digitRuns(from).every((run) => {
    const at = available.indexOf(run);
    if (at === -1) return false;
    available.splice(at, 1);
    return true;
  });
}
