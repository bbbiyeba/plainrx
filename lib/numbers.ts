const WORDS: Record<string, number> = {
  one: 1, once: 1, two: 2, twice: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, half: 0.5,
};

/** Numeric values in a text. ".5" is 0.5 and "1,000" is 1000. Number words count too. */
export function numbersIn(text: string): Set<number> {
  const found = new Set<number>();
  const cleaned = text.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/½/g, " 0.5 ");
  for (const match of cleaned.matchAll(/\d*\.\d+|\d+/g)) found.add(Number(match[0]));
  for (const match of cleaned.matchAll(/[a-z]+/g)) {
    const value = WORDS[match[0]];
    if (value !== undefined) found.add(value);
  }
  return found;
}

/** Digit runs only, so "0.5" and "0,5" match. Handles digits of other scripts. */
export function digitRuns(text: string): string[] {
  const ascii = text.replace(/\p{Nd}/gu, (d) => {
    if (d <= "9") return d;
    // Unicode decimal digits sit in contiguous runs of ten, so count back to the zero.
    let value = 0;
    const code = d.codePointAt(0)!;
    while (value < 9 && /\p{Nd}/u.test(String.fromCodePoint(code - value - 1))) value++;
    return String(value);
  });
  return ascii.match(/\d+/g) ?? [];
}

/**
 * How many times a day the printed directions say, worked out without the model.
 * Returns null when the wording is not one we recognise, or gives more than one answer.
 */
export function timesPerDay(directions: string): number | null {
  const t = directions.toLowerCase().replace(/\b([bqt])\.\s?i\.\s?d\b\.?/g, "$1id").replace(/\s+/g, " ");
  // Wording that sounds daily but is not, or that could be read two ways.
  if (/\b(every other|except|weekly|a week|per week|alternate|(mon|tues|wednes|thurs|fri|satur|sun)days?)\b/.test(t)) return null;
  if (/\b(tablets?|tabs?|capsules?|caps?|pills?|puffs?|drops?|units?|ml|mg|mcg) (a|per|each|every) day\b/.test(t)) return null;
  const dayParts = new Set(t.match(/\b(morning|breakfast|noon|lunch|afternoon|dinner|supper|evening|night|bedtime)\b/g));
  const found = new Set<number>();
  if (/\bbid\b/.test(t)) found.add(2);
  if (/\btid\b/.test(t)) found.add(3);
  if (/\bqid\b/.test(t)) found.add(4);
  for (const m of t.matchAll(/\b(\d+|once|twice|one|two|three|four|five|six)(?: times?)?(?: a| per| each| every)? ?(?:day|daily)\b/g)) {
    const n = WORDS[m[1]!] ?? Number(m[1]);
    // "for 7 days" is a duration, not a frequency; \b after "day" already excludes the plural.
    found.add(n);
  }
  for (const m of t.matchAll(/\b(?:every |q ?)(\d+|four|six|eight|twelve) ?(?:h|hrs?|hours?)\b/g)) {
    const hours = WORDS[m[1]!] ?? Number(m[1]);
    if (hours > 0 && 24 % hours === 0) found.add(24 / hours);
  }
  if (found.size === 0 && dayParts.size <= 1 && /\b(daily|every day|each day|a day|qd|every (morning|evening|night)|at bedtime|nightly|qhs)\b/.test(t)) {
    found.add(1);
  }
  return found.size === 1 ? [...found][0]! : null;
}
