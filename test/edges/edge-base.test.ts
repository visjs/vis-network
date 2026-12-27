import { expect } from "chai";

import {
  BezierEdgeDynamic,
  BezierEdgeStatic,
  CubicBezierEdge,
  EdgeBase,
} from "../../lib/network/modules/components/edges/index.ts";
import { deepFreeze } from "../helpers/index.ts";
import { body, mockedBody } from "./helpers.ts";

describe("EdgeBase", function (): void {
  it("constructor", function (): void {
    const options = deepFreeze({
      id: "E",
      from: 1,
      to: 3,
    });

    // @ts-expect-error TODO: EdgeBase is abstract; drop when this legacy test is modernized
    const edge = new EdgeBase(options, body as any, {} as any);

    expect(edge).to.have.ownProperty("options").that.equals(options);
    expect(edge).to.have.ownProperty("from").that.equals(body.nodes[1]);
    expect(edge).to.have.ownProperty("to").that.equals(body.nodes[3]);
    expect(edge).to.have.ownProperty("id").that.equals("E");
  });

  for (const [Edge, type] of [
    [BezierEdgeStatic, "curvedCW"],
    [BezierEdgeDynamic, "dynamic"],
    [CubicBezierEdge, "cubicBezier"],
  ] as const) {
    it(`detects the last segment of a ${type} edge`, function (): void {
      const edge = new Edge(
        { id: "E", from: 1, to: 3, smooth: { type, roundness: 0.5 } },
        mockedBody(),
        {},
      );
      const { from, to } = edge;
      const distance = (x: number, y: number) =>
        edge.getDistanceToEdge(from.x, from.y, to.x, to.y, x, y);

      const point = edge.getPoint(0.95);
      expect(distance(point.x, point.y)).to.be.lessThan(10);
      expect(distance(to.x, to.y)).to.equal(0);
      expect(distance(to.x + 20, to.y)).to.be.greaterThan(10);
    });
  }

  describe("shadow", function (): void {
    it("enable", function (): void {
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

      expect(ctx).to.deep.equal({
        shadowColor: "#00FFFF",
        shadowBlur: 123,
        shadowOffsetX: 456,
        shadowOffsetY: 789,
      });
    });

    it("disable", function (): void {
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

      expect(ctx).to.deep.equal({
        shadowColor: "rgba(0,0,0,0)",
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      });
    });
  });
});
