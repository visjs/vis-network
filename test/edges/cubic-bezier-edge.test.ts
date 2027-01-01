import { describe, it, vi } from "vitest";

import { CubicBezierEdge } from "../../lib/network/modules/components/edges/index.ts";
import { deepFreeze } from "../helpers/index.ts";
import { body, mockedBody } from "./helpers.ts";

describe("CubicBezierEdge", function (): void {
  it("constructor", function ({ expect }): void {
    const options = deepFreeze({
      id: "E",
      from: 1,
      to: 3,
      smooth: {
        roundness: 2,
      },
    });

    const edge = new CubicBezierEdge(options, body as any, {} as any);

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
        lineTo: vi.fn<CanvasRenderingContext2D["lineTo"]>(),
        moveTo: vi.fn<CanvasRenderingContext2D["moveTo"]>(),
        stroke: vi.fn<CanvasRenderingContext2D["stroke"]>(),
      };

      const edge = new CubicBezierEdge(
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

      expect(ctx.beginPath).toHaveBeenCalledOnce();
      expect(
        ctx.beginPath.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.beginPath.mock.calls).toEqual([[]]);

      expect(ctx.lineTo).toHaveBeenCalledOnce();
      expect(ctx.lineTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.lineTo.mock.calls).toEqual([[300, -300]]);

      expect(ctx.moveTo).toHaveBeenCalledOnce();
      expect(ctx.moveTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.moveTo.mock.calls).toEqual([[100, -100]]);

      expect(ctx.stroke).toHaveBeenCalledTimes(2);
      expect(ctx.stroke.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.stroke.mock.calls).toEqual([[], []]);
    });

    it("dashed", function ({ expect }): void {
      const ctx = {
        beginPath: vi.fn<CanvasRenderingContext2D["beginPath"]>(),
        lineTo: vi.fn<CanvasRenderingContext2D["lineTo"]>(),
        moveTo: vi.fn<CanvasRenderingContext2D["moveTo"]>(),
        restore: vi.fn<CanvasRenderingContext2D["restore"]>(),
        save: vi.fn<CanvasRenderingContext2D["save"]>(),
        setLineDash: vi.fn<CanvasRenderingContext2D["setLineDash"]>(),
        stroke: vi.fn<CanvasRenderingContext2D["stroke"]>(),
      };

      const edge = new CubicBezierEdge(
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
      edge.drawLine(ctx, { dashes: [1, 2, 3] }, false, false, body.nodes[2]);

      expect(ctx.beginPath).toHaveBeenCalledOnce();
      expect(
        ctx.beginPath.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.beginPath.mock.calls).toEqual([[]]);

      expect(ctx.lineTo).toHaveBeenCalledOnce();
      expect(ctx.lineTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.lineTo.mock.calls).toEqual([[300, -300]]);

      expect(ctx.moveTo).toHaveBeenCalledOnce();
      expect(ctx.moveTo.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.moveTo.mock.calls).toEqual([[100, -100]]);

      expect(ctx.restore).toHaveBeenCalledOnce();
      expect(
        ctx.restore.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.restore.mock.calls).toEqual([[]]);

      expect(ctx.save).toHaveBeenCalledOnce();
      expect(ctx.save.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.save.mock.calls).toEqual([[]]);

      expect(ctx.setLineDash).toHaveBeenCalledTimes(4);
      expect(
        ctx.setLineDash.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.setLineDash).toHaveBeenNthCalledWith(1, [1, 2, 3]);
      expect(ctx.setLineDash).toHaveBeenNthCalledWith(2, [5, 5]);
      expect(ctx.setLineDash).toHaveBeenNthCalledWith(3, [1, 2, 3]);
      expect(ctx.setLineDash).toHaveBeenNthCalledWith(4, [0]);

      expect(ctx.stroke).toHaveBeenCalledTimes(2);
      expect(ctx.stroke.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.stroke.mock.calls).toEqual([[], []]);
    });

    it("same node", function ({ expect }): void {
      const ctx = {
        arc: vi.fn<CanvasRenderingContext2D["arc"]>(),
        beginPath: vi.fn<CanvasRenderingContext2D["beginPath"]>(),
        stroke: vi.fn<CanvasRenderingContext2D["stroke"]>(),
      };

      const edge = new CubicBezierEdge(
        {
          id: "E",
          from: 4,
          to: 4,
          smooth: {
            roundness: 2,
          },
          selfReference: {
            size: 42,
            angle: Math.PI / 2,
            renderBehindTheNode: true,
          },
        },
        body as any,
        {} as any,
      );

      // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      edge.drawLine(ctx, { dashes: false }, false, false, body.nodes[2]);

      expect(ctx.arc).toHaveBeenCalledOnce();
      expect(ctx.arc.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.arc.mock.calls).toEqual([
        [421, -442, 42, 0, 6.283185307179586, false],
      ]);

      expect(ctx.beginPath).toHaveBeenCalledOnce();
      expect(
        ctx.beginPath.mock.contexts.every((context) => context === ctx),
      ).toBe(true);
      expect(ctx.beginPath.mock.calls).toEqual([[]]);

      expect(ctx.stroke).toHaveBeenCalledOnce();
      expect(ctx.stroke.mock.contexts.every((context) => context === ctx)).toBe(
        true,
      );
      expect(ctx.stroke.mock.calls).toEqual([[]]);
    });
  });

  describe("getViaNode", function (): void {
    it("no forced direction", function ({ expect }): void {
      const edge = new CubicBezierEdge(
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

      const viaNode = edge.getViaNode();

      expect(Array.isArray(viaNode)).toBe(true);
      expect(viaNode).toStrictEqual([
        {
          x: 100,
          y: -500,
        },
        {
          x: 300,
          y: 100,
        },
      ]);
    });

    it("horizontal forced direction", function ({ expect }): void {
      const edge = new CubicBezierEdge(
        {
          id: "E",
          from: 1,
          to: 3,
          smooth: {
            forceDirection: "horizontal",
            roundness: 2,
          },
        },
        body as any,
        {} as any,
      );

      const viaNode = edge.getViaNode();

      expect(Array.isArray(viaNode)).toBe(true);
      expect(viaNode).toStrictEqual([
        {
          x: 500,
          y: -100,
        },
        {
          x: -100,
          y: -300,
        },
      ]);
    });
  });

  it("getPoint", function ({ expect }): void {
    const edge = new CubicBezierEdge(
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
      x: 200,
      y: -200,
    });
  });

  describe("findBorderPosition", function (): void {
    it("2 nodes", function ({ expect }): void {
      const body = mockedBody();

      const edge = new CubicBezierEdge(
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

      const edge = new CubicBezierEdge(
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

      expect(x, "x").toBeCloseTo(109.5, 0);
      expect(y, "y").toBeCloseTo(-210.5, 0);
    });

    it("to node", function ({ expect }): void {
      const body = mockedBody();

      const edge = new CubicBezierEdge(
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
    const edge = new CubicBezierEdge(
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

  describe("getColor", function (): void {
    it("default", function ({ expect }): void {
      const body = mockedBody();
      const ctx = {};
      const values = { opacity: 0.5 };

      const edge = new CubicBezierEdge(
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

      // @ts-expect-error TODO: stale extra arguments (getColor signature changed); drop when this legacy test is modernized
      expect(edge.getColor(ctx, values, false, false)).toBe("rgba(0,0,17,0.5)");
    });

    it("inherits from", function ({ expect }): void {
      const body = mockedBody();
      const ctx = {};
      const values = { opacity: 0.5, inheritsColor: "from" };

      const edge = new CubicBezierEdge(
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

      // @ts-expect-error TODO: stale extra arguments (getColor signature changed); drop when this legacy test is modernized
      expect(edge.getColor(ctx, values, false, false)).toBe("rgba(0,0,17,0.5)");
    });

    it("inherits to", function ({ expect }): void {
      const body = mockedBody();
      const ctx = {};
      const values = { opacity: 0.5, inheritsColor: "to" };

      const edge = new CubicBezierEdge(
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

      // @ts-expect-error TODO: stale extra arguments (getColor signature changed); drop when this legacy test is modernized
      expect(edge.getColor(ctx, values, false, false)).toBe("rgba(0,0,49,0.5)");
    });

    it("inherits both", function ({ expect }): void {
      const body = mockedBody();
      const adsklgh = {
        addColorStop: vi.fn<CanvasGradient["addColorStop"]>(),
      };
      const ctx = {
        createLinearGradient:
          vi.fn<
            (x0: number, y0: number, x1: number, y1: number) => typeof adsklgh
          >(),
      };
      ctx.createLinearGradient.mockReturnValue(adsklgh);
      const values = { opacity: 0.5, inheritsColor: "both" };

      const edge = new CubicBezierEdge(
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

      // @ts-expect-error TODO: stale extra arguments (getColor signature changed); drop when this legacy test is modernized
      expect(edge.getColor(ctx, values, false, false)).toBe(adsklgh);
      expect(adsklgh.addColorStop).toHaveBeenCalledTimes(2);
      expect(adsklgh.addColorStop).toHaveBeenNthCalledWith(1, 0, "#000013");
      expect(adsklgh.addColorStop).toHaveBeenNthCalledWith(2, 1, "#000033");
    });
  });

  describe("getLineWidth", function (): void {
    it.for([
      { selected: false, hover: false, expected: 3 },
      { selected: true, hover: false, expected: 2 },
      { selected: false, hover: true, expected: 1.5 },
      { selected: true, hover: true, expected: 2 },
    ])(
      '{"selected":$selected,"hover":$hover}',
      function ({ selected, hover, expected }, { expect }): void {
        const body = mockedBody();

        const edge = new CubicBezierEdge(
          {
            id: "E",
            from: 1,
            to: 3,
            smooth: {
              roundness: 2,
            },
            width: 3,
          },
          body,
          {} as any,
        );

        expect(edge.getLineWidth(selected, hover)).toBe(expected);
      },
    );
  });

  describe("findBorderPositions", function (): void {
    it.for([
      {
        from: 1,
        to: 3,
        expected: {
          from: {
            t: 0.1318359375,
            x: 109.51186753809452,
            y: -210.6437873095274,
          },
          to: {
            t: 0.0009765625,
            x: 100.00057183206081,
            y: -101.16901583969593,
          },
        },
      },
      {
        from: 3,
        to: 1,
        expected: {
          from: {
            t: 0.9990234375,
            x: 100.00057183206081,
            y: -101.16901583969593,
          },
          to: {
            t: 0.8681640625,
            x: 109.51186753809452,
            y: -210.6437873095274,
          },
        },
      },
      {
        from: 4,
        to: 4,
        expected: {
          from: {
            t: 0.5077148437499999,
            x: 358.049334219333,
            y: -841.9648978996685,
          },
          to: {
            t: 0.7998046875,
            x: 412.92968488174444,
            y: -804.0397291193017,
          },
        },
      },
    ])("$from → $to", function ({ from, to, expected }, { expect }): void {
      const body = mockedBody();
      const ctx = {};

      const edge = new CubicBezierEdge(
        {
          id: "E",
          from,
          to,
          smooth: {
            roundness: 2,
          },
          selfReference: {
            size: 42,
            angle: Math.PI / 2,
            renderBehindTheNode: true,
          },
        },
        body,
        {} as any,
      );

      // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
      expect(edge.findBorderPositions(ctx)).toStrictEqual(expected);
    });
  });

  describe("getArrowData", function (): void {
    it.for([
      {
        from: 4,
        to: 4,
        smooth: true,
        values: {
          width: 0.5,
          fromArrowScale: 2,
          fromArrowType: "arrow",
        },
        position: "from",
        expected: {
          angle: -16.968019374652727,
          core: {
            x: 395.6684709042148,
            y: -870.9478000797577,
          },
          length: 31.5,
          point: {
            t: 3.5005441579550327,
            x: 387.0000759840845,
            y: -843.9555524981157,
          },
          type: "arrow",
        },
      },
      {
        from: 4,
        to: 4,
        smooth: false,
        values: {
          width: 1,
          middleArrowScale: 2,
          middleArrowType: "bar",
        },
        position: "middle",
        expected: {
          angle: 3.4557519189487724,
          core: {
            x: 428.24637853396604,
            y: -847.8221952670641,
          },
          length: 33,
          point: {
            x: 400,
            y: -857,
          },
          type: "bar",
        },
      },
      {
        from: 4,
        to: 4,
        smooth: false,
        values: {
          width: 2,
          toArrowScale: 2,
          toArrowType: "circle",
        },
        position: "to",
        expected: {
          angle: -11.292410721980435,
          core: {
            x: 403.521164116054,
            y: -874.757852447893,
          },
          length: 36,
          point: {
            t: 1.997242985827105,
            x: 412.9980495257085,
            y: -843.7748144604348,
          },
          type: "circle",
        },
      },
      {
        from: 3,
        to: 1,
        smooth: true,
        values: {
          width: 3,
          fromArrowScale: 2,
          fromArrowType: "bar",
        },
        position: "from",
        expected: {
          angle: -1.6364976403834781,
          core: {
            x: 102.30502917621531,
            y: -66.14474602076933,
          },
          length: 39,
          point: {
            t: 0.9990234375,
            x: 100.00057183206081,
            y: -101.16901583969593,
          },
          type: "bar",
        },
      },
      {
        from: 1,
        to: 3,
        smooth: false,
        values: {
          width: 3,
          fromArrowScale: 2,
          fromArrowType: "circle",
        },
        position: "from",
        expected: {
          angle: 2.356194490192345,
          core: {
            x: 134.33131555774233,
            y: -235.46323532917523,
          },
          length: 39,
          point: {
            t: 0.1318359375,
            x: 109.51186753809452,
            y: -210.6437873095274,
          },
          type: "circle",
        },
      },
      {
        from: 1,
        to: 3,
        smooth: false,
        values: {
          width: 4,
          middleArrowScale: 2,
          middleArrowType: "arrow",
        },
        position: "middle",
        expected: {
          angle: -1.5641601175223843,
          core: {
            x: 199.74915313069414,
            y: -49.70083233921467,
          },
          length: 42,
          point: {
            x: 200,
            y: -87.5,
          },
          type: "arrow",
        },
      },
      {
        from: 1,
        to: 3,
        smooth: true,
        values: {
          width: 5,
          toArrowScale: 2,
          toArrowType: "bar",
        },
        position: "to",
        expected: {
          angle: 1.139998993005742,
          core: {
            x: 83.08795736471299,
            y: -137.9686554015022,
          },
          length: 45,
          point: {
            t: 0.0009765625,
            x: 100.00057183206081,
            y: -101.16901583969593,
          },
          type: "bar",
        },
      },
    ])(
      "from=$from to=$to smooth=$smooth position=$position values=$values",
      function (
        { from, to, smooth, values, position, expected },
        { expect },
      ): void {
        const body = mockedBody();
        const ctx = {};

        const viaNode = [body.nodes.O, body.nodes.T];
        const selected = true;
        const hover = true;

        const edge = new CubicBezierEdge(
          {
            id: "E",
            from,
            to,
            smooth: {
              enabled: smooth,
              roundness: 2,
            },
            selfReference: {
              size: 13,
              angle: Math.PI / 2,
              renderBehindTheNode: true,
            },
          },
          body,
          {} as any,
        );

        expect(
          // @ts-expect-error TODO: mock canvas context matches no arrow overload; drop when this legacy test is modernized
          edge.getArrowData(ctx, position, viaNode, selected, hover, values),
        ).toStrictEqual(expected);
      },
    );
  });
});
