function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/, "").match(/[aeiouy]+/g);
  return Math.max(1, groups?.length ?? 1);
}

/** Flesch-Kincaid grade level. An estimate: long medicine names push it up. */
export function gradeLevel(text: string): number {
  const sentences = text.split(/[.!?\n]+/).filter((s) => /[a-z]/i.test(s)).length;
  const words = text.match(/[a-z][a-z'-]*/gi) ?? [];
  if (!sentences || !words.length) return 0;
  const total = words.reduce((n, w) => n + syllables(w), 0);
  const grade = 0.39 * (words.length / sentences) + 11.8 * (total / words.length) - 15.59;
  return Math.max(0, Math.round(grade * 10) / 10);
}
