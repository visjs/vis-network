import { describe, it } from "vitest";

import { pointInRect } from "../lib/network/modules/components/shared/ComponentUtil.js";

describe("pointInRect", function () {
  it("accepts node bounding boxes without dimensions", function ({ expect }) {
    const rect = { left: 10, top: 20, right: 110, bottom: 40 };
    expect(pointInRect(rect, { x: 60, y: 30 })).toBe(true);
    expect(pointInRect(rect, { x: 60, y: 50 })).toBe(false);
  });
  it("accepts label rectangles without x and y", function ({ expect }) {
    const rect = { left: 10, top: 20, width: 100, height: 20 };
    expect(pointInRect(rect, { x: 60, y: 30 })).toBe(true);
    expect(pointInRect(rect, { x: 60, y: 50 })).toBe(false);
  });
  it("uses height for tall labels", function ({ expect }) {
    const rect = { left: 10, top: 20, width: 20, height: 100 };
    expect(pointInRect(rect, { x: 20, y: 90 })).toBe(true);
    expect(pointInRect(rect, { x: 50, y: 90 })).toBe(false);
  });
  it("preserves strict rectangle boundaries", function ({ expect }) {
    const rect = { left: 10, top: 20, right: 110, bottom: 40 };
    for (const point of [
      { x: 10, y: 30 },
      { x: 110, y: 30 },
      { x: 60, y: 20 },
      { x: 60, y: 40 },
    ]) {
      expect(pointInRect(rect, point)).toBe(false);
    }
  });
  it("rejects empty and inverted bounds", function ({ expect }) {
    for (const rect of [
      { left: 0, top: 0, width: 0, height: 20 },
      { left: 0, top: 0, width: 20, height: 0 },
      { left: 0, top: 0, width: -1, height: 20 },
      { left: 0, top: 0, width: 20, height: -1 },
      { left: 0, top: 0, right: 0, bottom: 20 },
      { left: 0, top: 0, right: 20, bottom: 0 },
      { left: 0, top: 0, right: -1, bottom: 20 },
      { left: 0, top: 0, right: 20, bottom: -1 },
    ]) {
      expect(pointInRect(rect, { x: 5, y: 5 })).toBe(false);
    }
  });
  it("translates an unrotated edge label", function ({ expect }) {
    const rect = { left: -50, top: -20, width: 100, height: 20 };
    expect(
      pointInRect(rect, { x: 200, y: 290 }, { x: 200, y: 300, angle: 0 }),
    ).toBe(true);
    expect(
      pointInRect(rect, { x: 200, y: 310 }, { x: 200, y: 300, angle: 0 }),
    ).toBe(false);
  });
  it("rotates an edge label around its anchor", function ({ expect }) {
    const rect = { left: -50, top: -20, width: 100, height: 20 };
    for (const angle of [Math.PI / 2, -Math.PI / 2, Math.PI / 4]) {
      const anchor = { x: 200, y: 300, angle };
      const point = {
        x: 200 + 10 * Math.sin(angle),
        y: 300 - 10 * Math.cos(angle),
      };
      expect(pointInRect(rect, point, anchor)).toBe(true);
    }
  });
  it("does not mutate the rectangle or point", function ({ expect }) {
    const rect = Object.freeze({ left: -50, top: -20, width: 100, height: 20 });
    const point = Object.freeze({ x: 210, y: 300 });
    const anchor = Object.freeze({ x: 200, y: 300, angle: Math.PI / 2 });
    expect(pointInRect(rect, point, anchor)).toBe(true);
  });
});
