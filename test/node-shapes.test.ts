import { describe, it, vi } from "vitest";

import Box from "../lib/network/modules/components/nodes/shapes/Box.js";
import Circle from "../lib/network/modules/components/nodes/shapes/Circle.js";
import CircularImage from "../lib/network/modules/components/nodes/shapes/CircularImage.js";
import Database from "../lib/network/modules/components/nodes/shapes/Database.js";
import Diamond from "../lib/network/modules/components/nodes/shapes/Diamond.js";
import Dot from "../lib/network/modules/components/nodes/shapes/Dot.js";
import Ellipse from "../lib/network/modules/components/nodes/shapes/Ellipse.js";
import Hexagon from "../lib/network/modules/components/nodes/shapes/Hexagon.js";
import Icon from "../lib/network/modules/components/nodes/shapes/Icon.js";
import Image from "../lib/network/modules/components/nodes/shapes/Image.js";
import Square from "../lib/network/modules/components/nodes/shapes/Square.js";
import Star from "../lib/network/modules/components/nodes/shapes/Star.js";
import Text from "../lib/network/modules/components/nodes/shapes/Text.js";
import Triangle from "../lib/network/modules/components/nodes/shapes/Triangle.js";
import TriangleDown from "../lib/network/modules/components/nodes/shapes/TriangleDown.js";
import { drawDatabase } from "../lib/network/shapes.ts";
import { deepFreeze } from "./helpers/index.ts";

describe("Node Shapes", function (): void {
  const generateOptions = (): any => ({
    borderWidth: 7,
    size: 31,
    icon: {
      size: 29,
    },
    margin: {
      top: 7,
      right: 8,
      bottom: 9,
      left: 10,
    },
    shapeProperties: {
      borderRadius: 3,
    },
  });

  const generateBody = (): any => ({});

  const generateLabelModule = (): any => {
    const labelModule = {
      adjustSizes: vi.fn<(margins: unknown) => void>(),
      differentState: vi.fn<(selected: boolean, hover: boolean) => boolean>(),
      getTextSize:
        vi.fn<
          (
            ctx: CanvasRenderingContext2D,
            selected: boolean,
            hover: boolean,
          ) => { width: number; height: number; lineCount: number }
        >(),
      size: {
        top: -31,
        right: 0,
        bottom: 37,
        left: 12,
        width: 12,
        height: 68,
      },
    };

    labelModule.differentState.mockReturnValue(true);
    labelModule.getTextSize.mockReturnValue({
      width: 231,
      height: 33,
      lineCount: 3,
    });

    return labelModule;
  };

  it("uses the box dimensions for every borderRadius", function ({
    expect,
  }): void {
    const x = 20;
    const y = -30;
    for (const borderRadius of [0, 6, 100]) {
      const options = generateOptions();
      options.shapeProperties.borderRadius = borderRadius;
      const box = new Box(options, generateBody(), generateLabelModule());

      box.updateBoundingBox(x, y, {}, false, false);

      expect(box.boundingBox).toStrictEqual({
        left: x - box.width / 2,
        right: x + box.width / 2,
        top: y - box.height / 2,
        bottom: y + box.height / 2,
      });
    }
  });

  describe("Database border", function (): void {
    type Point = [number, number];

    const outlineOfDatabase = (width: number, height: number): Point[] => {
      const points: Point[] = [];
      const ctx: any = {
        beginPath(): void {},
        moveTo(x: number, y: number): void {
          points.push([x, y]);
        },
        lineTo(x: number, y: number): void {
          points.push([x, y]);
        },
        bezierCurveTo(
          x1: number,
          y1: number,
          x2: number,
          y2: number,
          x: number,
          y: number,
        ): void {
          const [x0, y0] = points[points.length - 1];
          for (let i = 1; i <= 100; ++i) {
            const t = i / 100;
            const u = 1 - t;
            const [a, b, c, d] = [
              u * u * u,
              3 * u * u * t,
              3 * u * t * t,
              t ** 3,
            ];
            points.push([
              a * x0 + b * x1 + c * x2 + d * x,
              a * y0 + b * y1 + c * y2 + d * y,
            ]);
          }
        },
      };
      drawDatabase(ctx, -width / 2, -height / 2, width, height);
      return points;
    };

    // The farthest crossing of a ray from the center with the drawn path.
    const distanceToOutline = (points: Point[], angle: number): number => {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let distance = 0;
      for (let i = 1; i < points.length; ++i) {
        const [x1, y1] = points[i - 1];
        const [x2, y2] = points[i];
        const side1 = dx * y1 - dy * x1;
        const side2 = dx * y2 - dy * x2;
        if (side1 !== side2 && side1 * side2 <= 0) {
          const s = side1 / (side1 - side2);
          const x = x1 + s * (x2 - x1);
          const y = y1 + s * (y2 - y1);
          distance = Math.max(distance, x * dx + y * dy);
        }
      }
      return distance;
    };

    const generateDatabase = (): any =>
      new Database(generateOptions(), generateBody(), generateLabelModule());

    it.for([
      { width: 250, height: 250 },
      { width: 300, height: 90 },
      { width: 60, height: 240 },
    ])(
      "follows the drawn outline ($width x $height)",
      function ({ width, height }, { expect }): void {
        const instance = generateDatabase();
        instance.width = width;
        instance.height = height;
        const outline = outlineOfDatabase(width, height);

        // Where the straight side meets the curve.
        const corner = Math.atan2(height / 3, width / 2);
        const angles = [corner, -corner, Math.PI - corner, corner - Math.PI];
        for (let degrees = -360; degrees <= 360; degrees += 5) {
          angles.push((degrees * Math.PI) / 180);
        }

        for (const angle of angles) {
          expect(
            instance.distanceToBorder(undefined, angle),
            `angle ${angle}`,
          ).toBeCloseTo(distanceToOutline(outline, angle) + 7, 0);
        }
      },
    );

    it("is the border width for a node of zero size", function ({
      expect,
    }): void {
      const instance = generateDatabase();
      instance.width = 0;
      instance.height = 0;

      for (const angle of [0, 0.77, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        expect(instance.distanceToBorder(undefined, angle)).toBe(7);
      }
    });
  });

  const img0 = deepFreeze({});
  const img1 = deepFreeze({
    src: "img1.svg",
    width: 192,
    height: 111,
  });
  const img2 = deepFreeze({
    src: "img2.png",
    width: 207,
    height: 293,
  });
  const img3 = deepFreeze({
    src: "img3.svg",
    width: 393,
    height: 312,
  });
  const img4 = deepFreeze({
    src: "img4.png",
    width: 408,
    height: 494,
  });
  describe.for([
    {
      name: "Box",
      Clazz: Box,
      distanceToBorder: 42,
      boundingBox: {
        bottom: -926.5,
        left: -124.5,
        right: 124.5,
        top: -975.5,
      },
    },
    {
      name: "Circle",
      Clazz: Circle,
      distanceToBorder: 125,
      boundingBox: {
        bottom: -827,
        left: -125,
        right: 125,
        top: -1076,
      },
    },
    {
      name: "CircularImage (not loaded)",
      Clazz: CircularImage,
      args: [img0],
      distanceToBorder: 31,
      boundingBox: {
        bottom: -920,
        left: -31,
        right: 31,
        top: -982,
      },
    },
    {
      name: "CircularImage (don't use image size)",
      Clazz: CircularImage,
      args: [img1, img2],
      img: true,
      editOptions(options: any) {
        options.shapeProperties.useImageSize = false;
        return options;
      },
      distanceToBorder: 54,
      boundingBox: {
        bottom: -920,
        left: -31,
        right: 31,
        top: -982,
      },
    },
    {
      name: "CircularImage (use image size)",
      Clazz: CircularImage,
      args: [img1, img2],
      img: true,
      editOptions(options: any) {
        options.shapeProperties.useImageSize = true;
        return options;
      },
      distanceToBorder: 96,
      boundingBox: {
        bottom: -920,
        left: -31,
        right: 31,
        top: -982,
      },
    },
    {
      name: "Database",
      Clazz: Database,
      distanceToBorder: 156,
      boundingBox: {
        bottom: -827,
        left: -125,
        right: 125,
        top: -1076,
      },
    },
    {
      name: "Diamond",
      Clazz: Diamond,
      distanceToBorder: 50,
      boundingBox: {
        bottom: -920,
        left: -31,
        right: 31,
        top: -982,
      },
    },
    {
      name: "Dot",
      Clazz: Dot,
      distanceToBorder: 31,
      boundingBox: {
        bottom: -920,
        left: -31,
        right: 31,
        top: -982,
      },
    },
    {
      name: "Ellipse",
      Clazz: Ellipse,
      distanceToBorder: 46,
      boundingBox: {
        bottom: -918,
        left: -132,
        right: 132,
        top: -984,
      },
    },
    {
      name: "Hexagon",
      Clazz: Hexagon,
      distanceToBorder: 50,
      boundingBox: {
        bottom: -920,
        left: -31,
        right: 31,
        top: -982,
      },
    },
    {
      name: "Icon",
      Clazz: Icon,
      distanceToBorder: 39,
      boundingBox: {
        bottom: -937,
        left: -15,
        right: 15,
        top: -966,
      },
    },
    {
      name: "Image (not loaded)",
      Clazz: Image,
      args: [img0],
      distanceToBorder: 50,
      boundingBox: {
        bottom: -920,
        left: -31,
        right: 31,
        top: -982,
      },
    },
    {
      name: "Image (don't use image size)",
      Clazz: Image,
      args: [img1, img2],
      img: true,
      editOptions(options: any) {
        options.shapeProperties.useImageSize = false;
        return options;
      },
      distanceToBorder: 52,
      boundingBox: {
        bottom: -920,
        left: -54,
        right: 54,
        top: -982,
      },
    },
    {
      name: "Image (use image size)",
      Clazz: Image,
      args: [img1, img2],
      img: true,
      editOptions(options: any) {
        options.shapeProperties.useImageSize = true;
        return options;
      },
      distanceToBorder: 87,
      boundingBox: {
        top: -1007,
        right: 96,
        bottom: -895,
        left: -96,
      },
    },
    {
      name: "Square",
      Clazz: Square,
      distanceToBorder: 50,
      boundingBox: {
        top: -982,
        right: 31,
        bottom: -920,
        left: -31,
      },
    },
    {
      name: "Star",
      Clazz: Star,
      distanceToBorder: 50,
      boundingBox: {
        top: -982,
        right: 31,
        bottom: -920,
        left: -31,
      },
    },
    {
      name: "Text",
      Clazz: Text,
      distanceToBorder: 42,
      boundingBox: {
        top: -976,
        left: -125,
        right: 125,
        bottom: -927,
      },
    },
    {
      name: "Triangle",
      Clazz: Triangle,
      distanceToBorder: 50,
      boundingBox: {
        top: -982,
        right: 31,
        bottom: -920,
        left: -31,
      },
    },
    {
      name: "TriangleDown",
      Clazz: TriangleDown,
      distanceToBorder: 50,
      boundingBox: {
        top: -982,
        right: 31,
        bottom: -920,
        left: -31,
      },
    },
  ])(
    "$name",
    function ({
      Clazz,
      args,
      img,
      editOptions,
      distanceToBorder,
      boundingBox,
    }): void {
      const generateInstance = (overrideArgs?: unknown[]): typeof Clazz =>
        new Clazz(
          editOptions ? editOptions(generateOptions()) : generateOptions(),
          generateBody(),
          generateLabelModule(),
          ...(overrideArgs || args || []),
        );

      it("Distance to Border", function ({ expect }): void {
        const instance = generateInstance();

        const actualDistance = instance.distanceToBorder({}, 0.77);

        expect(actualDistance).toBeGreaterThanOrEqual(distanceToBorder - 1);
        expect(actualDistance).toBeLessThanOrEqual(distanceToBorder + 1);
      });

      describe("Shadow", function (): void {
        it("Enable enabled", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {};

          instance.enableShadow(ctx, {
            shadow: true,
            shadowColor: "#123456",
            shadowSize: 9,
            shadowX: 77,
            shadowY: 31,
          });

          expect(ctx).toStrictEqual({
            shadowColor: "#123456",
            shadowBlur: 9,
            shadowOffsetX: 77,
            shadowOffsetY: 31,
          });
        });

        it("Enable disabled", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {};

          instance.enableShadow(ctx, {
            shadow: false,
            shadowColor: "#123456",
            shadowSize: 9,
            shadowX: 77,
            shadowY: 31,
          });

          expect(
            ctx,
            "Nothing should be configured if the shadow isn't enabled.",
          ).toStrictEqual({});
        });

        it("Disable enabled", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {};

          instance.disableShadow(ctx, {
            shadow: true,
          });

          expect(ctx).toStrictEqual({
            shadowColor: "rgba(0,0,0,0)",
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
          });
        });

        it("Disable disabled", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {};

          instance.disableShadow(ctx, {
            shadow: false,
          });

          expect(
            ctx,
            "Nothing should be configured if the shadow isn't enabled.",
          ).toStrictEqual({});
        });
      });

      describe("Dashes", function (): void {
        it("Enable default", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {
            setLineDash: vi.fn<CanvasRenderingContext2D["setLineDash"]>(),
          };

          instance.enableBorderDashes(ctx, {
            borderDashes: true,
          });

          expect(ctx.setLineDash).toHaveBeenCalledOnce();
          expect(ctx.setLineDash).toHaveBeenCalledWith([5, 15]);
        });

        it("Enable custom", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {
            setLineDash: vi.fn<CanvasRenderingContext2D["setLineDash"]>(),
          };

          instance.enableBorderDashes(ctx, {
            borderDashes: [1, 2, 3, 4],
          });

          expect(ctx.setLineDash).toHaveBeenCalledOnce();
          expect(ctx.setLineDash).toHaveBeenCalledWith([1, 2, 3, 4]);
        });

        it("Enable disabled", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {
            setLineDash: vi.fn<CanvasRenderingContext2D["setLineDash"]>(),
          };

          instance.enableBorderDashes(ctx, {
            borderDashes: false,
          });

          expect(ctx.setLineDash).not.toHaveBeenCalled();
        });

        it("Disable default", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {
            setLineDash: vi.fn<CanvasRenderingContext2D["setLineDash"]>(),
          };

          instance.disableBorderDashes(ctx, {
            borderDashes: true,
          });

          expect(ctx.setLineDash).toHaveBeenCalledOnce();
          expect(ctx.setLineDash).toHaveBeenCalledWith([0]);
        });

        it("Disable custom", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {
            setLineDash: vi.fn<CanvasRenderingContext2D["setLineDash"]>(),
          };

          instance.disableBorderDashes(ctx, {
            borderDashes: [1, 2, 3, 4],
          });

          expect(ctx.setLineDash).toHaveBeenCalledOnce();
          expect(ctx.setLineDash).toHaveBeenCalledWith([0]);
        });

        it("Disable disabled", function ({ expect }): void {
          const instance = generateInstance();
          const ctx = {
            setLineDash: vi.fn<CanvasRenderingContext2D["setLineDash"]>(),
          };

          instance.disableBorderDashes(ctx, {
            borderDashes: false,
          });

          expect(ctx.setLineDash).not.toHaveBeenCalled();
        });
      });

      describe("Bounding box", function (): void {
        it("Update", function ({ expect }): void {
          const instance = generateInstance();

          instance.resize({});
          instance.updateBoundingBox(0, -951);

          expect(Object.prototype.toString.call(instance.boundingBox)).toBe(
            "[object Object]",
          );
          expect(instance.boundingBox.top, "top").toBeGreaterThanOrEqual(
            boundingBox.top - 1,
          );
          expect(instance.boundingBox.top, "top").toBeLessThanOrEqual(
            boundingBox.top + 1,
          );
          expect(instance.boundingBox.right, "right").toBeGreaterThanOrEqual(
            boundingBox.right - 1,
          );
          expect(instance.boundingBox.right, "right").toBeLessThanOrEqual(
            boundingBox.right + 1,
          );
          expect(instance.boundingBox.bottom, "bottom").toBeGreaterThanOrEqual(
            boundingBox.bottom - 1,
          );
          expect(instance.boundingBox.bottom, "bottom").toBeLessThanOrEqual(
            boundingBox.bottom + 1,
          );
          expect(instance.boundingBox.left, "left").toBeGreaterThanOrEqual(
            boundingBox.left - 1,
          );
          expect(instance.boundingBox.left, "left").toBeLessThanOrEqual(
            boundingBox.left + 1,
          );
        });
      });

      const imageSuiteCases = [img].filter(Boolean);

      describe.for(imageSuiteCases)("Set images", function (): void {
        it("Selected", function ({ expect }): void {
          const instance = generateInstance();
          instance.selected = true;

          instance.setImages(img3, img4);

          expect(instance.imageObj).toBe(img4);
          expect(instance.imageObjAlt).toBe(img3);
        });

        it("Not selected", function ({ expect }): void {
          const instance = generateInstance();

          instance.setImages(img3, img4);

          expect(instance.imageObj).toBe(img3);
          expect(instance.imageObjAlt).toBe(img4);
        });
      });

      describe.for(imageSuiteCases)("Switch images", function (): void {
        it("Selected → not selected", function ({ expect }): void {
          const instance = generateInstance();
          instance.selected = true;

          expect(instance.imageObj).toBe(img1);
          expect(instance.imageObjAlt).toBe(img2);
          instance.switchImages(false);
          expect(instance.imageObj).toBe(img2);
          expect(instance.imageObjAlt).toBe(img1);
          expect(instance.selected).toBe(false);
        });

        it("Not selected → selected", function ({ expect }): void {
          const instance = generateInstance();
          instance.selected = false;

          expect(instance.imageObj).toBe(img1);
          expect(instance.imageObjAlt).toBe(img2);
          instance.switchImages(true);
          expect(instance.imageObj).toBe(img2);
          expect(instance.imageObjAlt).toBe(img1);
          expect(instance.selected).toBe(true);
        });

        it("Without alternative image", function ({ expect }): void {
          const instance = generateInstance([img1]);
          instance.selected = false;

          expect(instance.imageObj).toBe(img1);
          expect(instance.imageObjAlt).toBeUndefined();
          instance.switchImages(true);
          expect(instance.imageObj).toBe(img1);
          expect(instance.imageObjAlt).toBeUndefined();
          expect(instance.selected).toBe(true);
        });
      });
    },
  );
});
