import { describe, it } from "vitest";

import { inspectNpmPack } from "vis-dev-utils";

describe("Package", function (): void {
  it(
    "Exported files",
    function ({ expect }): void {
      expect(inspectNpmPack()).toMatchSnapshot();
    },
    5 * 60 * 1000,
  );
});
