import { describe, it, vi } from "vitest";

import { BezierEdgeDynamic } from "../../lib/network/modules/components/edges/index.ts";
import { deepFreeze } from "../helpers/index.ts";
import { mockedBody } from "./helpers.ts";

describe("BezierEdgeDynamic", function (): void {
  describe("constructor", function (): void {
    it("existing nodes", function ({ expect }): void {
      const body = mockedBody();

      const options = deepFreeze({
        id: "E",
        from: 1,
        to: 3,
        smooth: {
          roundness: 2,
        },
      });

      const edge = new BezierEdgeDynamic(options, body, {} as any);

      expect(Object.hasOwn(edge, "options")).toBe(true);
      expect(edge.options).toBe(options);
      expect(Object.hasOwn(edge, "from")).toBe(true);
      expect(edge.from).toBe(body.nodes[1]);
      expect(Object.hasOwn(edge, "to")).toBe(true);
      expect(edge.to).toBe(body.nodes[3]);
      expect(Object.hasOwn(edge, "id")).toBe(true);
      expect(edge.id).toBe("E");
    });

    it("invalid node", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeDynamic(
        {
          id: "E",
          from: 1,
          to: null,
          smooth: {
            roundness: 2,
          },
        },
        body,
        {} as any,
      );

      expect(edge.via).toMatchObject({
        x: 0,
        y: 0,
      });
    });
  });

  it("cleanup", function ({ expect }): void {
    const body = mockedBody();

    const options = deepFreeze({
      id: "E",
      from: 1,
      to: 3,
      smooth: {
        roundness: 2,
      },
    });

    const edge = new BezierEdgeDynamic(options, body, {} as any);
    const cleanupRet = edge.cleanup();

    expect(cleanupRet).toBe(true);

    expect(body.emitter.on).toHaveBeenCalledOnce();
    // The alwaysCalledWith matcher matches a prefix of the actual arguments
    // (the emitter is called with ("_repositionBezierNodes", boundFunction)),
    // while vitest's toHaveBeenCalledWith requires the exact arity, so the
    // first argument of the single call is compared directly.
    expect(body.emitter.on.mock.calls[0][0]).toBe("_repositionBezierNodes");

    expect(body.emitter.off).toHaveBeenCalledOnce();
    expect(body.emitter.off.mock.calls[0][0]).toBe("_repositionBezierNodes");
  });

  describe("drawLine", function (): void {
    it("solid", function ({ expect }): void {
      const body = mockedBody();

      const ctx = {
        beginPath: vi.fn<() => void>(),
        moveTo: vi.fn<(x: number, y: number) => void>(),
        quadraticCurveTo:
          vi.fn<(cpx: number, cpy: number, x: number, y: number) => void>(),
        setLineDash: vi.fn<(segments: number[]) => void>(),
        stroke: vi.fn<() => void>(),
      };

      const edge = new BezierEdgeDynamic(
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

      edge.drawLine(
        // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
        ctx,
        { dashes: false, backgroundDashes: false },
        false,
        false,
        body.nodes[2],
      );

      // The alwaysCalledOn(spy, obj) matcher asserts that the `this` value of
      // every call is === obj; vitest has no equivalent matcher, so
      // mock.contexts is inspected directly.
      expect(ctx.beginPath).toHaveBeenCalledOnce();
      expect(
        ctx.beginPath.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.beginPath).toHaveBeenCalledWith();

      expect(ctx.moveTo).toHaveBeenCalledOnce();
      expect(ctx.moveTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.moveTo).toHaveBeenCalledWith(100, -100);

      expect(ctx.quadraticCurveTo).toHaveBeenCalledOnce();
      expect(
        ctx.quadraticCurveTo.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.quadraticCurveTo).toHaveBeenCalledWith(200, -200, 300, -300);

      expect(ctx.setLineDash).toHaveBeenCalledTimes(2);
      expect(
        ctx.setLineDash.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.setLineDash.mock.calls).toEqual([[[]], [[]]]);

      expect(ctx.stroke).toHaveBeenCalledTimes(2);
      expect(ctx.stroke.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.stroke.mock.calls).toEqual([[], []]);
    });

    it("dashed", function ({ expect }): void {
      const body = mockedBody();

      const ctx = {
        beginPath: vi.fn<() => void>(),
        lineTo: vi.fn<(x: number, y: number) => void>(),
        moveTo: vi.fn<(x: number, y: number) => void>(),
        stroke: vi.fn<() => void>(),
      };

      const edge = new BezierEdgeDynamic(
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

      edge.drawLine(
        ctx as any,
        { dashes: [1, 2, 3] } as any,
        false,
        false,
        body.nodes[2],
      );

      expect(ctx.beginPath).toHaveBeenCalledOnce();
      expect(
        ctx.beginPath.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.beginPath).toHaveBeenCalledWith();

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
    const body = mockedBody();

    const edge = new BezierEdgeDynamic(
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

    const { x, y } = edge.getViaNode();

    expect(x, "x").toBeCloseTo(200, 0);
    expect(y, "y").toBeCloseTo(-200, 0);
  });

  describe("getPoint", function (): void {
    it("two points", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeDynamic(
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

      expect(edge.getPoint(0.5)).toStrictEqual({
        x: 200,
        y: -200,
      });
    });

    it("single point", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeDynamic(
        {
          id: "E",
          from: 4,
          to: 4,
          smooth: {
            roundness: 2,
          },
          selfReference: {
            size: 2,
            angle: Math.PI / 2,
            renderBehindTheNode: true,
          },
        },
        body,
        {} as any,
      );

      expect(edge.getPoint(0.5)).toStrictEqual({
        x: 400,
        y: -846,
      });
    });
  });

  describe("findBorderPosition", function (): void {
    it("2 nodes", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeDynamic(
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
      expect(y, "y").toBeCloseTo(-100, 0);
    });

    it("from node", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeDynamic(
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

      expect(x, "x").toBeCloseTo(178.5, 0);
      expect(y, "y").toBeCloseTo(-178.5, 0);
    });

    it("to node", function ({ expect }): void {
      const body = mockedBody();

      const edge = new BezierEdgeDynamic(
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
      expect(y, "y").toBeCloseTo(-100, 0);
    });
  });

  it("_getDistanceToEdge", function ({ expect }): void {
    const body = mockedBody();

    const edge = new BezierEdgeDynamic(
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

    // @ts-expect-error TODO: accessing a protected member from a test; drop when this legacy test is modernized
    expect(edge._getDistanceToEdge(10, -10, 20, -20, 10, 20)).toBe(30);
  });
});
