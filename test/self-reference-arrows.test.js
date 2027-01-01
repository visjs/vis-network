import { describe, it } from "vitest";

import { StraightEdge } from "../lib/network/modules/components/edges/straight-edge.ts";

describe("self-reference arrows", () => {
  const node = {
    x: 15,
    y: 30,
    shape: { width: 100 },
    distanceToBorder: () => 50,
  };
  const angle = Math.PI / 4;
  const cx = node.x + 50 * Math.cos(angle);
  const cy = node.y - 50 * Math.sin(angle);

  function getArrow(position, size, scale = 1, width = 1) {
    const edge = new StraightEdge(
      { from: 1, to: 1, selfReference: { angle, size } },
      { nodes: { 1: node } },
    );
    return edge.getArrowData({}, position, undefined, false, false, {
      width,
      [`${position}ArrowType`]: "arrow",
      [`${position}ArrowScale`]: scale,
    });
  }

  for (const position of ["from", "middle", "to"]) {
    it(`aligns the ${position} arrow with the loop`, ({ expect }) => {
      for (const [size, scale] of [
        [70, 1],
        [20, 0.5],
      ]) {
        const { point, core } = getArrow(position, size, scale);
        expect(Math.hypot(point.x - cx, point.y - cy)).toBeCloseTo(size, 8);
        expect(Math.hypot(core.x - cx, core.y - cy)).toBeCloseTo(size, 8);

        // The other chord through the tip would reverse the arrow.
        const cross =
          (point.x - cx) * (core.y - cy) - (point.y - cy) * (core.x - cx);
        expect(Math.sign(cross)).toBe(position === "to" ? -1 : 1);
      }
    });
  }

  it("keeps the angle continuous as a loop becomes too small", ({ expect }) => {
    // At width 5/3 the tip-to-core distance equals this loop's diameter.
    const before = getArrow("middle", 9, 1, 5 / 3 - 0.001);
    const after = getArrow("middle", 9, 1, 5 / 3 + 0.001);
    expect(Math.abs(before.angle - after.angle)).toBeLessThan(0.01);
  });

  it("keeps oversized arrows finite", ({ expect }) => {
    const arrow = getArrow("middle", 5);
    expect(Number.isFinite(arrow.angle)).toBe(true);
  });
});
