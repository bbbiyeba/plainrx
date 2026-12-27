/** Seconds. Change a scene's length here and the rest of the story moves with it. */
const SCENES = [
  { id: "street", length: 5, caption: "Jo has a bad cough and goes to the hospital." },
  { id: "desk", length: 4.5, caption: "Days later, Jo gets papers to take home." },
  { id: "puzzled", length: 5.5, caption: "But the words are hard to follow." },
  { id: "open", length: 2.5, caption: "So Jo opens PlainRx." },
  { id: "steps", length: 3.5, caption: "It turns the papers into plain steps." },
  { id: "unsure", length: 3, caption: "When it isn’t sure, it says so." },
  { id: "happy", length: 2.6, caption: "Now Jo knows what to do, and what to ask." },
  { id: "end", length: 2.4, caption: "It helps you read. It does not replace your care team." },
] as const;

export type SceneId = (typeof SCENES)[number]["id"];

export const DURATION = SCENES.reduce((n, s) => n + s.length, 0);

/** A still that makes sense before anyone presses play. */
export const POSTER = 12.6;

export function sceneAt(time: number): { id: SceneId; caption: string; local: number; length: number; first: boolean } {
  let start = 0;
  for (const [i, scene] of SCENES.entries()) {
    const last = i === SCENES.length - 1;
    if (time < start + scene.length || last) return { ...scene, local: time - start, first: i === 0 };
    start += scene.length;
  }
  throw new Error("unreachable");
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** 0 to 1 between two times, easing in and out. */
export function ease(t: number, from: number, to: number): number {
  const p = clamp((t - from) / (to - from));
  return p * p * (3 - 2 * p);
}

/** 0 to 1 with a small overshoot, for things that pop in. */
export function pop(t: number, from: number, length = 0.4): number {
  const p = clamp((t - from) / length) - 1;
  return p <= -1 ? 0 : 1 + 2.7 * p ** 3 + 1.7 * p ** 2;
}

export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** Two decimals, so the server and the browser draw the same first frame. */
export const r = (n: number) => Math.round(n * 100) / 100;
