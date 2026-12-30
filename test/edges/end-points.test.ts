import { beforeEach, describe, it, vi } from "vitest";

import { EndPoints } from "../../lib/network/modules/components/edges/index.ts";
import type { ArrowData } from "../../lib/network/modules/components/edges/index.ts";

describe("EndPoints", function (): void {
  describe("image placement", function (): void {
    function draw(options: Partial<ArrowData>) {
      const ctx = {
        save: spy(),
        translate: spy(),
        rotate: spy(),
        restore: spy(),
      };
      const drawImageAtPosition = spy();
      const arrow: ArrowData = {
        type: "image",
        point: { x: 12, y: -7 },
        angle: Math.PI / 4,
        length: 20,
        image: { width: 18, height: 10, drawImageAtPosition },
        ...options,
      };

      expect(
        EndPoints.draw(ctx as unknown as CanvasRenderingContext2D, arrow),
      ).to.equal(false);
      expect(ctx.save.calledOnce).to.equal(true);
      expect(ctx.translate.firstCall.args).to.deep.equal([12, -7]);
      expect(ctx.restore.calledOnce).to.equal(true);
      expect(drawImageAtPosition.calledOnce).to.equal(true);
      return {
        rotation: ctx.rotate.firstCall.args[0],
        bounds: drawImageAtPosition.firstCall.args.slice(2),
      };
    }

    it("keeps the top center on the point and follows the edge by default", function () {
      expect(draw({})).to.deep.equal({
        rotation: (3 * Math.PI) / 4,
        bounds: [-9, 0, 18, 10],
      });
    });

    it("centers an upright image using its intrinsic dimensions", function () {
      expect(draw({ imageAnchorY: 0.5, imageRotation: 0 })).to.deep.equal({
        rotation: 0,
        bounds: [-9, -5, 18, 10],
      });
    });

    it("applies a fractional anchor to the rendered height before rotation", function () {
      expect(
        draw({
          imageWidth: 24,
          imageHeight: 40,
          imageAnchorY: 0.25,
          imageRotation: -Math.PI / 2,
        }),
      ).to.deep.equal({
        rotation: -Math.PI / 2,
        bounds: [-12, -10, 24, 40],
      });
    });

    it("allows anchoring at the bottom while following the edge", function () {
      expect(draw({ imageAnchorY: 1 })).to.deep.equal({
        rotation: (3 * Math.PI) / 4,
        bounds: [-9, -10, 18, 10],
      });
    });
  });

  describe("methods called", function (): void {
    describe.for([
      {
        type: "circle",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          arc: [
            [
              35.60100282465478,
              -37.113292320674645,
              6.4,
              0,
              6.283185307179586,
              false,
            ],
          ],
        },
      },
      {
        type: "box",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[42.084969240505984, -41.79924788150892]],
          moveTo: [[41.915030759494016, -32.20075211849108]],
        },
      },
      {
        type: "crow",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[41.915030759494016, -32.20075211849108]],
          moveTo: [[26.00250706163694, -37.28323080168662]],
        },
      },
      {
        type: "curve",
        methods: {
          arc: [
            [
              35.60100282465478,
              -37.113292320674645,
              6.4,
              42.4292036732051,
              45.5707963267949,
              false,
            ],
          ],
          beginPath: [[]],
          stroke: [[]],
        },
      },
      {
        type: "inv_curve",
        methods: {
          arc: [
            [
              37.20075211849108,
              -37.084969240505984,
              6.4,
              45.5707963267949,
              48.71238898038469,
              false,
            ],
          ],
          beginPath: [[]],
          stroke: [[]],
        },
      },
      {
        type: "diamond",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[34.08622277132446, -41.940863282352225]],
          moveTo: [[42, -37]],
        },
      },
      {
        type: "triangle",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[25.917537821130956, -32.4839829201777]],
          moveTo: [[42.31994985876726, -36.994335383966266]],
        },
      },
      {
        type: "inv_triangle",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[42.084969240505984, -41.79924788150892]],
          moveTo: [[41.915030759494016, -32.20075211849108]],
        },
      },
      {
        type: "bar",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[42.14161540084331, -44.998746469181526]],
          moveTo: [[41.85838459915669, -29.00125353081847]],
        },
      },
      {
        type: "vee",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[34.001253530818474, -37.14161540084331]],
          moveTo: [[25.917537821130956, -32.4839829201777]],
        },
      },
      {
        type: "arrow",
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[25.917537821130956, -32.4839829201777]],
          moveTo: [[42, -37]],
        },
      },
      {
        type: undefined,
        methods: {
          beginPath: [[]],
          closePath: [[]],
          lineTo: [[25.917537821130956, -32.4839829201777]],
          moveTo: [[42, -37]],
        },
      },
    ])("$type", ({ methods, type }): void => {
      let ctx: any;

      const arrowData = {
        type,
        point: { x: 42, y: -37 },
        angle: 44,
        length: 16,
      };

      beforeEach(function (): void {
        ctx = Object.keys(methods).reduce((acc, method): any => {
          acc[method] = vi.fn<(...args: unknown[]) => void>();
          return acc;
        }, {} as any);
      });

      it("draw", function ({ expect }): void {
        expect(() => {
          // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
          EndPoints.draw(ctx, arrowData);
        }).not.toThrow();
      });

      it.for(Object.entries(methods))(
        "%s",
        function ([method, expected], { expect }): void {
          // @ts-expect-error TODO: mock canvas context is not a full CanvasRenderingContext2D; drop when this legacy test is modernized
          EndPoints.draw(ctx, arrowData);
          expect(
            ctx[method].mock.calls.length,
            "call count",
          ).toBeGreaterThanOrEqual(1);
          // @ts-expect-error TODO: implicit any parameter; drop when this legacy test is modernized
          expected.forEach((args, i): void => {
            expect(ctx[method].mock.calls[i]).toStrictEqual(args);
          });
        },
      );
    });
  });
});
