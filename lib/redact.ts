const REMOVED = "[removed]";
const NEXT_LABEL = String.raw`(?=\s{2,}|\t|\||\s+(?:DOB|D\.O\.B|Date of Birth|MRN|Medical Record|Age|Sex|Gender|SSN|Acc(?:oun)?t)\b|$)`;

const PATTERNS: RegExp[] = [
  /(\b(?:DOB|D\.O\.B\.?|date of birth|birth ?date)\s*[:#-]?\s*)(\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}|[A-Za-z]{3,9}\.? \d{1,2},? \d{4})/gi,
  /(\b(?:MRN|medical record (?:number|no\.?|#)|account (?:number|no\.?|#)|acct\.? ?(?:number|no\.?|#)?|member id|policy (?:number|no\.?|#))\s*[:#]\s*)([A-Z0-9-]{4,})/gi,
  /()\b(\d{3}-\d{2}-\d{4})\b/g,
  new RegExp(String.raw`(\b(?:patient name|name of patient)[ \t]*:[ \t]*)(\S.*?)${NEXT_LABEL}`, "gim"),
];

/**
 * Best-effort removal of labelled identifiers, run in the browser before anything
 * is sent. It misses names in running text, so the patient also reviews the result.
 */
export function redact(text: string): { text: string; removed: number } {
  let removed = 0;
  let out = text;
  for (const pattern of PATTERNS) {
    out = out.replace(pattern, (_match, label: string) => {
      removed++;
      return `${label}${REMOVED}`;
    });
  }
  return { text: out, removed };
}
