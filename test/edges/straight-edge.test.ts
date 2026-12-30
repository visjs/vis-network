import { describe, it, vi } from "vitest";

import { StraightEdge } from "../../lib/network/modules/components/edges/index.ts";
import { deepFreeze } from "../helpers/index.ts";
import { body } from "./helpers.ts";

describe("StraightEdge", function (): void {
  it("constructor", function ({ expect }): void {
    const options = deepFreeze({
      id: "E",
      from: 1,
      to: 3,
    });

    const edge = new StraightEdge(options, body as any, {} as any);

    expect(Object.hasOwn(edge, "options")).toBe(true);
    expect(edge.options).toBe(options);
    expect(Object.hasOwn(edge, "from")).toBe(true);
    expect(edge.from).toBe(body.nodes[1]);
    expect(Object.hasOwn(edge, "to")).toBe(true);
    expect(edge.to).toBe(body.nodes[3]);
    expect(Object.hasOwn(edge, "id")).toBe(true);
    expect(edge.id).toBe("E");
  });

  describe("drawLine", function (): void {
    it("solid", function ({ expect }): void {
      const ctx = {
        beginPath: vi.fn<() => void>(),
        lineTo: vi.fn<(x: number, y: number) => void>(),
        moveTo: vi.fn<(x: number, y: number) => void>(),
        stroke: vi.fn<() => void>(),
      };

      const edge = new StraightEdge(
        {
          id: "E",
          from: 1,
          to: 3,
        },
        body as any,
        {} as any,
      );

      // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      edge.drawLine(ctx, { dashes: false }, false, false, body.nodes[2]);

      expect(ctx.beginPath).toHaveBeenCalledOnce();
      expect(
        ctx.beginPath.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.beginPath).toHaveBeenCalledWith();

      expect(ctx.lineTo).toHaveBeenCalledOnce();
      expect(ctx.lineTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.lineTo).toHaveBeenCalledWith(300, -300);

      expect(ctx.moveTo).toHaveBeenCalledOnce();
      expect(ctx.moveTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.moveTo).toHaveBeenCalledWith(100, -100);

      expect(ctx.stroke).toHaveBeenCalledOnce();
      expect(ctx.stroke.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.stroke).toHaveBeenCalledWith();
    });

    it("dashed", function ({ expect }): void {
      const ctx = {
        beginPath: vi.fn<() => void>(),
        lineTo: vi.fn<(x: number, y: number) => void>(),
        moveTo: vi.fn<(x: number, y: number) => void>(),
        stroke: vi.fn<() => void>(),
      };

      const edge = new StraightEdge(
        {
          id: "E",
          from: 1,
          to: 3,
        },
        body as any,
        {} as any,
      );

      edge.drawLine(ctx as any, { dashes: [1, 2, 3] } as any, false, false);

      expect(ctx.beginPath).toHaveBeenCalledOnce();
      expect(
        ctx.beginPath.mock.contexts.every((context) => context === ctx),
      ).toBe(true);

      expect(ctx.lineTo).toHaveBeenCalledTimes(71);
      expect(ctx.lineTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );

      expect(ctx.moveTo).toHaveBeenCalledTimes(72);
      expect(ctx.moveTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );

      expect(ctx.stroke).toHaveBeenCalledOnce();
      expect(ctx.stroke.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.stroke).toHaveBeenCalledWith();
    });
  });

  it("getViaNode", function ({ expect }): void {
    const edge = new StraightEdge(
      {
        id: "E",
        from: 1,
        to: 3,
      },
      body as any,
      {} as any,
    );

    expect(edge.getViaNode()).toBeUndefined();
  });

  it("getPoint", function ({ expect }): void {
    const edge = new StraightEdge(
      {
        id: "E",
        from: 1,
        to: 3,
      },
      body as any,
      {} as any,
    );

    expect(edge.getPoint(0.5)).toStrictEqual({
      x: 200,
      y: -200,
    });
  });

  describe("findBorderPosition", function (): void {
    it("2 nodes", function ({ expect }): void {
      const ctx = {};

      const node = {
        ...body.nodes[5],
        distanceToBorder:
          vi.fn<(ctx: CanvasRenderingContext2D, angle: number) => number>(),
      };
      node.distanceToBorder.mockReturnValueOnce(Math.PI);
      node.distanceToBorder.mockImplementation(() => {
        throw new Error("Error");
      });

      const edge = new StraightEdge(
        {
          id: "E",
          from: 1,
          to: 3,
        },
        body as any,
        {} as any,
      );

      // @ts-expect-error TODO: accessing a protected member from a test; mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      const { x, y } = edge._findBorderPosition(node, ctx);

      expect(x, "x").toBeCloseTo(297.8, 0);
      expect(y, "y").toBeCloseTo(-297.8, 0);
    });

    it("from node", function ({ expect }): void {
      const ctx = {};

      const node = {
        ...body.nodes[1],
        distanceToBorder:
          vi.fn<(ctx: CanvasRenderingContext2D, angle: number) => number>(),
      };
      node.distanceToBorder.mockReturnValueOnce(Math.PI);
      node.distanceToBorder.mockImplementation(() => {
        throw new Error("Error");
      });

      const edge = new StraightEdge(
        {
          id: "E",
          from: 1,
          to: 3,
        },
        body as any,
        {} as any,
      );

      // @ts-expect-error TODO: accessing a protected member from a test; mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      const { x, y } = edge._findBorderPosition(node, ctx);

      expect(x, "x").toBeCloseTo(102.2, 0);
      expect(y, "y").toBeCloseTo(-102.2, 0);
    });

    it("to node", function ({ expect }): void {
      const ctx = {};

      const node = {
        ...body.nodes[3],
        distanceToBorder:
          vi.fn<(ctx: CanvasRenderingContext2D, angle: number) => number>(),
      };
      node.distanceToBorder.mockReturnValueOnce(Math.PI);
      node.distanceToBorder.mockImplementation(() => {
        throw new Error("Error");
      });

      const edge = new StraightEdge(
        {
          id: "E",
          from: 1,
          to: 3,
        },
        body as any,
        {} as any,
      );

      // @ts-expect-error TODO: accessing a protected member from a test; mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      const { x, y } = edge._findBorderPosition(node, ctx);

      expect(x, "x").toBeCloseTo(297.8, 0);
      expect(y, "y").toBeCloseTo(-297.8, 0);
    });
  });

  it("_getDistanceToEdge", function ({ expect }): void {
    const edge = new StraightEdge(
      {
        id: "E",
        from: 1,
        to: 3,
      },
      body as any,
      {} as any,
    );

    // @ts-expect-error TODO: accessing a protected member from a test; drop when this legacy test is modernized
    expect(edge._getDistanceToEdge(10, -10, 20, -20, 10, 20)).toBe(30);
  });
});
