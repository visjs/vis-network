import { describe, it, vi } from "vitest";

import { BezierEdgeStatic } from "../../lib/network/modules/components/edges/index.ts";
import { deepFreeze } from "../helpers/index.ts";
import { body, mockedBody } from "./helpers.ts";

describe("BezierEdgeStatic", function (): void {
  it("constructor", function ({ expect }): void {
    const options = deepFreeze({
      id: "E",
      from: 1,
      to: 3,
      smooth: {
        roundness: 2,
      },
    });

    const edge = new BezierEdgeStatic(options, body as any, {} as any);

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
        beginPath: vi.fn<CanvasRenderingContext2D["beginPath"]>(),
        moveTo: vi.fn<CanvasRenderingContext2D["moveTo"]>(),
        quadraticCurveTo: vi.fn<CanvasRenderingContext2D["quadraticCurveTo"]>(),
        stroke: vi.fn<CanvasRenderingContext2D["stroke"]>(),
      };

      const edge = new BezierEdgeStatic(
        {
          id: "E",
          from: 1,
          to: 3,
          smooth: {
            roundness: 2,
          },
        },
        body as any,
        {} as any,
      );

      // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      edge.drawLine(ctx, { dashes: false }, false, false, body.nodes[2]);

      expect(ctx.beginPath).toHaveBeenCalledExactlyOnceWith();
      // Every call must have ctx as its `this` value.
      expect(ctx.beginPath.mock.contexts.every((c) => c === ctx)).toBe(true);

      expect(ctx.moveTo).toHaveBeenCalledExactlyOnceWith(100, -100);
      expect(ctx.moveTo.mock.contexts.every((c) => c === ctx)).toBe(true);

      expect(ctx.quadraticCurveTo).toHaveBeenCalledExactlyOnceWith(
        200,
        -200,
        300,
        -300,
      );
      expect(ctx.quadraticCurveTo.mock.contexts.every((c) => c === ctx)).toBe(
        true,
      );

      expect(ctx.stroke).toHaveBeenCalledTimes(2);
      expect(ctx.stroke.mock.calls).toEqual([[], []]);
      expect(ctx.stroke.mock.contexts.every((c) => c === ctx)).toBe(true);
    });

    it("dashed", function ({ expect }): void {
      const ctx = {
        beginPath: vi.fn<CanvasRenderingContext2D["beginPath"]>(),
        lineTo: vi.fn<CanvasRenderingContext2D["lineTo"]>(),
        moveTo: vi.fn<CanvasRenderingContext2D["moveTo"]>(),
        stroke: vi.fn<CanvasRenderingContext2D["stroke"]>(),
      };

      const edge = new BezierEdgeStatic(
        {
          id: "E",
          from: 1,
          to: 3,
          smooth: {
            roundness: 2,
          },
        },
        body as any,
        {} as any,
      );

      edge.drawLine(
        ctx as any,
        { dashes: [1, 2, 3] } as any,
        false,
        false,
        body.nodes[2],
      );

      expect(ctx.beginPath).toHaveBeenCalledExactlyOnceWith();
      // Every call must have ctx as its `this` value.
      expect(ctx.beginPath.mock.contexts.every((c) => c === ctx)).toBe(true);

      expect(ctx.lineTo).toHaveBeenCalledTimes(71);
      expect(ctx.lineTo.mock.contexts.every((c) => c === ctx)).toBe(true);

      expect(ctx.moveTo).toHaveBeenCalledTimes(72);
      expect(ctx.moveTo.mock.contexts.every((c) => c === ctx)).toBe(true);

      expect(ctx.stroke).toHaveBeenCalledExactlyOnceWith();
      expect(ctx.stroke.mock.contexts.every((c) => c === ctx)).toBe(true);
    });
  });

  describe("getViaNode", function (): void {
    it.for([
      { type: "continuous", from: 1, to: 3, node: { x: 300, y: -500 } },
      { type: "continuous", from: 3, to: 1, node: { x: 100, y: 100 } },
      { type: "continuous", from: 6, to: "T", node: { x: -400, y: -400 } },
      { type: "curvedCCW", from: 1, to: 3, node: { x: -200, y: 200 } },
      { type: "curvedCW", from: 1, to: 3, node: { x: -200, y: 200 } },
      { type: "diagonalCross", from: 1, to: 3, node: { x: 500, y: -500 } },
      { type: "diagonalCross", from: 3, to: 1, node: { x: -100, y: 100 } },
      { type: "diagonalCross", from: 6, to: "T", node: { x: -400, y: 400 } },
      { type: "discrete", from: 1, to: 3, node: { x: 100, y: -500 } },
      { type: "discrete", from: 6, to: "T", node: { x: -400, y: -600 } },
      { type: "horizontal", from: 1, to: 3, node: { x: 500, y: -100 } },
      { type: "horizontal", from: 3, to: 1, node: { x: -100, y: -300 } },
      { type: "straightCross", from: 1, to: 3, node: { x: 300, y: -500 } },
      { type: "straightCross", from: 3, to: 1, node: { x: 100, y: 100 } },
      { type: "straightCross", from: 6, to: "T", node: { x: -400, y: -400 } },
      { type: "vertical", from: 1, to: 3, node: { x: 100, y: -500 } },
      { type: "vertical", from: 3, to: 1, node: { x: 300, y: 100 } },
    ])(
      "$type ($from → $to)",
      function ({ from, node, to, type }, { expect }): void {
        const edge = new BezierEdgeStatic(
          {
            id: "E",
            from,
            to,
            smooth: {
              roundness: 2,
              type,
            },
          },
          body as any,
          {} as any,
        );

        const viaNode = edge.getViaNode();

        expect(Object.prototype.toString.call(viaNode)).toBe("[object Object]");
        expect(Object.hasOwn(viaNode, "x"), "x").toBe(true);
        expect(viaNode.x, "x").toBeCloseTo(node.x, 0);
        expect(Object.hasOwn(viaNode, "y"), "y").toBe(true);
        expect(viaNode.y, "y").toBeCloseTo(node.y, 0);
      },
    );
  });

  it("getPoint", function ({ expect }): void {
    const edge = new BezierEdgeStatic(
      {
        id: "E",
        from: 1,
        to: 3,
        smooth: {
          roundness: 2,
        },
      },
      body as any,
      {} as any,
    );

    expect(edge.getPoint(0.5)).toStrictEqual({
      x: 250,
      y: -350,
    });
  });

  describe("findBorderPosition", function (): void {
    it("2 nodes", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeStatic(
        {
          id: "E",
          from: 1,
          to: 3,
          smooth: {
            roundness: 2,
          },
        },
        body,
        {} as any,
      );

      // @ts-expect-error TODO: accessing a protected member from a test; mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      const { x, y } = edge._findBorderPosition(body.nodes.O, null);

      expect(x, "x").toBeCloseTo(100, 0);
      expect(y, "y").toBeCloseTo(-101, 0);
    });

    it("from node", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeStatic(
        {
          id: "E",
          from: 1,
          to: 3,
          smooth: {
            roundness: 2,
          },
        },
        body,
        {} as any,
      );

      // @ts-expect-error TODO: accessing a protected member from a test; mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      const { x, y } = edge._findBorderPosition(body.nodes[1], null);

      expect(x, "x").toBeCloseTo(151, 0);
      expect(y, "y").toBeCloseTo(-199, 0);
    });

    it("to node", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeStatic(
        {
          id: "E",
          from: 1,
          to: 3,
          smooth: {
            roundness: 2,
          },
        },
        body,
        {} as any,
      );

      // @ts-expect-error TODO: accessing a protected member from a test; mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      const { x, y } = edge._findBorderPosition(body.nodes[3], null);

      expect(x, "x").toBeCloseTo(100, 0);
      expect(y, "y").toBeCloseTo(-101, 0);
    });
  });

  it("_getDistanceToEdge", function ({ expect }): void {
    const edge = new BezierEdgeStatic(
      {
        id: "E",
        from: 1,
        to: 3,
        smooth: {
          roundness: 2,
        },
      },
      body as any,
      {} as any,
    );

    // @ts-expect-error TODO: accessing a protected member from a test; drop when this legacy test is modernized
    expect(edge._getDistanceToEdge(10, -10, 20, -20, 10, 20)).toBe(30);
  });
});
