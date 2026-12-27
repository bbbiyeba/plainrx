import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Story } from "@/components/story/Story";
import { DURATION } from "@/components/story/timeline";

it("runs 30 seconds or less", () => expect(DURATION).toBeLessThanOrEqual(30));

it("draws every moment without broken numbers", () => {
  for (let time = 0; time <= DURATION; time += 0.1) {
    expect(renderToStaticMarkup(<Story time={time} />), `at ${time.toFixed(1)}s`).not.toMatch(/NaN|undefined|Infinity/);
  }
});
