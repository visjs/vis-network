import { describe, it } from "vitest";

import {
  BezierEdgeDynamic,
  BezierEdgeStatic,
  CubicBezierEdge,
  EdgeBase,
} from "../../lib/network/modules/components/edges/index.ts";
import { deepFreeze } from "../helpers/index.ts";
import { body, mockedBody } from "./helpers.ts";

describe("EdgeBase", function (): void {
  it("constructor", function ({ expect }): void {
    const options = deepFreeze({
      id: "E",
      from: 1,
      to: 3,
    });

    // @ts-expect-error TODO: EdgeBase is abstract; drop when this legacy test is modernized
    const edge = new EdgeBase(options, body as any, {} as any);

    expect(Object.hasOwn(edge, "options")).toBe(true);
    expect(edge.options).toBe(options);
    expect(Object.hasOwn(edge, "from")).toBe(true);
    expect(edge.from).toBe(body.nodes[1]);
    expect(Object.hasOwn(edge, "to")).toBe(true);
    expect(edge.to).toBe(body.nodes[3]);
    expect(Object.hasOwn(edge, "id")).toBe(true);
    expect(edge.id).toBe("E");
  });

  it.for([
    { Edge: BezierEdgeStatic, type: "curvedCW" },
    { Edge: BezierEdgeDynamic, type: "dynamic" },
    { Edge: CubicBezierEdge, type: "cubicBezier" },
  ] as const)(
    "detects the last segment of a $type edge",
    function ({ Edge, type }, { expect }): void {
      const edge = new Edge(
        { id: "E", from: 1, to: 3, smooth: { type, roundness: 0.5 } },
        mockedBody(),
        {},
      );
      const { from, to } = edge;
      const distance = (x: number, y: number) =>
        edge.getDistanceToEdge(from.x, from.y, to.x, to.y, x, y);

      const point = edge.getPoint(0.95);
      expect(distance(point.x, point.y)).toBeLessThan(10);
      expect(distance(to.x, to.y)).toBe(0);
      expect(distance(to.x + 20, to.y)).toBeGreaterThan(10);
    },
  );

  describe("shadow", function (): void {
    it("enable", function ({ expect }): void {
      const ctx = {
        shadowColor: null,
        shadowBlur: null,
        shadowOffsetX: null,
        shadowOffsetY: null,
      };

      EdgeBase.prototype.enableShadow(
        // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
        ctx,
        deepFreeze({
          shadow: true,
          shadowColor: "#00FFFF",
          shadowSize: 123,
          shadowX: 456,
          shadowY: 789,
        }),
      );

      expect(ctx).toStrictEqual({
        shadowColor: "#00FFFF",
        shadowBlur: 123,
        shadowOffsetX: 456,
        shadowOffsetY: 789,
      });
    });

    it("disable", function ({ expect }): void {
      const ctx = {
        shadowColor: null,
        shadowBlur: null,
        shadowOffsetX: null,
        shadowOffsetY: null,
      };

      EdgeBase.prototype.disableShadow(
        // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
        ctx,
        deepFreeze({
          shadow: true,
        }),
      );

      expect(ctx).toStrictEqual({
        shadowColor: "rgba(0,0,0,0)",
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      });
    });
  });
});
