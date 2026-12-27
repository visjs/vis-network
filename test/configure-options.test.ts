import { describe, it } from "vitest";

import { configureOptions } from "../lib/network/options.ts";

/**
 * A leaf of the configure options tree: the dot-separated path of the option
 * and its value.
 */
type ConfigureOptionLeaf = [name: string, value: unknown];

/**
 * Traverse the root and collect all the nested options.
 * @param root - An object containing potentially nested configure options.
 * @param rootPath - The path that was used to get to the root. Can be omitted
 * if the root is the top level object.
 */
function collectConfigureOptionLeaves(
  root: any,
  rootPath: string[] = [],
): ConfigureOptionLeaf[] {
  const leaves: ConfigureOptionLeaf[] = [];
  Object.entries(root).forEach(([key, value]): void => {
    const path = [...rootPath, key];

    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      leaves.push(...collectConfigureOptionLeaves(value, path));
    } else {
      leaves.push([path.join("."), value]);
    }
  });
  return leaves;
}

describe("Configure Options", function (): void {
  const impreciseNumberPS =
    " (There's some wiggle room due to the fact that floating point numbers are not absolutely precise hence the unreadable test.)";

  // The "%s" title prints the option path (the first tuple element) verbatim.
  it.for(collectConfigureOptionLeaves(configureOptions))(
    "%s",
    function ([, value], { expect }): void {
      if (Array.isArray(value) && typeof value[0] === "number") {
        expect(
          value,
          "Range has to have the format [initial, min, max, step].",
        ).toHaveLength(4);
        expect(
          typeof value[0] === "number" &&
            typeof value[1] === "number" &&
            typeof value[2] === "number" &&
            typeof value[3] === "number",
          "All the values in range have to be numbers.",
        ).toBe(true);

        const [initial, min, max, step] = value;
        expect(
          min,
          "The minimum has to be less than the maximum.",
        ).toBeLessThan(max);
        expect(step, "The step can't exceed the range.").toBeLessThan(
          max - min,
        );
        expect(
          initial,
          "The initial value has to be within the range.",
        ).toBeLessThanOrEqual(max);
        expect(
          initial,
          "The initial value has to be within the range.",
        ).toBeGreaterThanOrEqual(min);
        const initialStepCount = (initial - min) / step;
        const rangeStepCount = (max - min) / step;
        expect(
          Math.abs(initialStepCount - Math.round(initialStepCount)),
          "The initial value has to be at one of the steps." +
            impreciseNumberPS,
        ).toBeCloseTo(0, 9);
        expect(
          Math.abs(rangeStepCount - Math.round(rangeStepCount)),
          "Both the min and max have to be reachable by the step." +
            impreciseNumberPS,
        ).toBeCloseTo(0, 9);
      } else if (Array.isArray(value) && value[0] === "color") {
        expect(
          value,
          "There has to be an initial color after the color keyword.",
        ).toHaveLength(2);

        expect(
          value.every((v: unknown): boolean => typeof v === "string"),
          "All values have to be color strings.",
        ).toBe(true);
      } else if (Array.isArray(value) && typeof value[0] === "string") {
        expect(
          value.every(
            (v: unknown): boolean =>
              typeof v === "string" ||
              typeof v === "number" ||
              typeof v === "boolean",
          ),
          "Only strings, numbers and booleans are allowed in dropdown menus.",
        ).toBe(true);
      } else if (typeof value === "boolean" || typeof value === "string") {
        // No problems here.
      } else {
        expect.fail(`Unrecognized format: ${JSON.stringify(value)}`);
      }
    },
  );
});
