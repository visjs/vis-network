import { describe, it } from "vitest";

import Edge from "../lib/network/modules/components/Edge.js";

describe("Edge color", function (): void {
  describe("parse options", function (): void {
    it("object", function ({ expect }): void {
      const parentOptions = {
        color: {
          color: "#012345",
          highlight: "#012345",
          hover: "#012345",
          inherit: false,
          opacity: 1,
        },
      };
      const newOptions = {
        color: {
          color: "#543210",
          highlight: "#654321",
          hover: "#765432",
          inherit: false,
          opacity: 1,
        },
      };
      const allowDeletion = false;
      const globalOptions = {};
      const copyFromGlobals = false;

      Edge.parseOptions(
        parentOptions,
        newOptions,
        allowDeletion,
        globalOptions,
        copyFromGlobals,
      );

      expect(Object.hasOwn(parentOptions, "color")).toBe(true);
      expect(parentOptions.color).toStrictEqual({
        color: "#543210",
        highlight: "#654321",
        hover: "#765432",
        inherit: false,
        opacity: 1,
      });
    });

    it("string", function ({ expect }): void {
      const parentOptions = {
        color: {
          color: "#012345",
          highlight: "#123456",
          hover: "#234567",
          inherit: false,
          opacity: 1,
        },
      };
      const newOptions = { color: "#543210" };
      const allowDeletion = false;
      const globalOptions = {};
      const copyFromGlobals = false;

      Edge.parseOptions(
        parentOptions,
        newOptions,
        allowDeletion,
        globalOptions,
        copyFromGlobals,
      );

      expect(Object.hasOwn(parentOptions, "color")).toBe(true);
      expect(parentOptions.color).toStrictEqual({
        color: "#543210",
        highlight: "#543210",
        hover: "#543210",
        inherit: false,
        opacity: 1,
      });
    });
  });
});
