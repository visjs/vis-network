import { expect } from "chai";
import { assert, spy, stub } from "sinon";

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
      adjustSizes: stub(),
      differentState: stub(),
      getTextSize: stub(),
      size: {
        top: -31,
        right: 0,
        bottom: 37,
        left: 12,
        width: 12,
        height: 68,
      },
    };

    labelModule.differentState.returns(true);
    labelModule.getTextSize.returns({
      width: 231,
      height: 33,
      lineCount: 3,
    });

    return labelModule;
  };

  it("uses the box dimensions for every borderRadius", function (): void {
    const x = 20;
    const y = -30;
    for (const borderRadius of [0, 6, 100]) {
      const options = generateOptions();
      options.shapeProperties.borderRadius = borderRadius;
      const box = new Box(options, generateBody(), generateLabelModule());

      box.updateBoundingBox(x, y, {}, false, false);

      expect(box.boundingBox).to.deep.equal({
        left: x - box.width / 2,
        right: x + box.width / 2,
        top: y - box.height / 2,
        bottom: y + box.height / 2,
      });
    }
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
  [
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
      distanceToBorder: 180,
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
  ].forEach(
    ({
      name,
      Clazz,
      args,
      img,
      editOptions,
      distanceToBorder,
      boundingBox,
    }): void => {
      describe(name, function (): void {
        const generateInstance = (overrideArgs?: unknown[]): typeof Clazz =>
          new Clazz(
            editOptions ? editOptions(generateOptions()) : generateOptions(),
            generateBody(),
            generateLabelModule(),
            ...(overrideArgs || args || []),
          );

        it("Distance to Border", function (): void {
          const instance = generateInstance();

          expect(instance.distanceToBorder({}, 0.77)).to.be.approximately(
            distanceToBorder,
            1,
          );
        });

        describe("Shadow", function (): void {
          it("Enable enabled", function (): void {
            const instance = generateInstance();
            const ctx = {};

            instance.enableShadow(ctx, {
              shadow: true,
              shadowColor: "#123456",
              shadowSize: 9,
              shadowX: 77,
              shadowY: 31,
            });

            expect(ctx).to.deep.equal({
              shadowColor: "#123456",
              shadowBlur: 9,
              shadowOffsetX: 77,
              shadowOffsetY: 31,
            });
          });

          it("Enable disabled", function (): void {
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
            ).to.deep.equal({});
          });

          it("Disable enabled", function (): void {
            const instance = generateInstance();
            const ctx = {};

            instance.disableShadow(ctx, {
              shadow: true,
            });

            expect(ctx).to.deep.equal({
              shadowColor: "rgba(0,0,0,0)",
              shadowBlur: 0,
              shadowOffsetX: 0,
              shadowOffsetY: 0,
            });
          });

          it("Disable disabled", function (): void {
            const instance = generateInstance();
            const ctx = {};

            instance.disableShadow(ctx, {
              shadow: false,
            });

            expect(
              ctx,
              "Nothing should be configured if the shadow isn't enabled.",
            ).to.deep.equal({});
          });
        });

        describe("Dashes", function (): void {
          it("Enable default", function (): void {
            const instance = generateInstance();
            const ctx = {
              setLineDash: spy(),
            };

            instance.enableBorderDashes(ctx, {
              borderDashes: true,
            });

            assert.calledOnce(ctx.setLineDash);
            assert.alwaysCalledWithExactly(ctx.setLineDash, [5, 15]);
          });

          it("Enable custom", function (): void {
            const instance = generateInstance();
            const ctx = {
              setLineDash: spy(),
            };

            instance.enableBorderDashes(ctx, {
              borderDashes: [1, 2, 3, 4],
            });

            assert.calledOnce(ctx.setLineDash);
            assert.alwaysCalledWithExactly(ctx.setLineDash, [1, 2, 3, 4]);
          });

          it("Enable disabled", function (): void {
            const instance = generateInstance();
            const ctx = {
              setLineDash: spy(),
            };

            instance.enableBorderDashes(ctx, {
              borderDashes: false,
            });

            assert.notCalled(ctx.setLineDash);
          });

          it("Disable default", function (): void {
            const instance = generateInstance();
            const ctx = {
              setLineDash: spy(),
            };

            instance.disableBorderDashes(ctx, {
              borderDashes: true,
            });

            assert.calledOnce(ctx.setLineDash);
            assert.alwaysCalledWithExactly(ctx.setLineDash, [0]);
          });

          it("Disable custom", function (): void {
            const instance = generateInstance();
            const ctx = {
              setLineDash: spy(),
            };

            instance.disableBorderDashes(ctx, {
              borderDashes: [1, 2, 3, 4],
            });

            assert.calledOnce(ctx.setLineDash);
            assert.alwaysCalledWithExactly(ctx.setLineDash, [0]);
          });

          it("Disable disabled", function (): void {
            const instance = generateInstance();
            const ctx = {
              setLineDash: spy(),
            };

            instance.disableBorderDashes(ctx, {
              borderDashes: false,
            });

            assert.notCalled(ctx.setLineDash);
          });
        });

        describe("Bounding box", function (): void {
          it("Update", function (): void {
            const instance = generateInstance();

            instance.resize({});
            instance.updateBoundingBox(0, -951);

            expect(instance.boundingBox).to.be.an("object");
            expect(instance.boundingBox.top, "top").to.be.approximately(
              boundingBox.top,
              1,
            );
            expect(instance.boundingBox.right, "right").to.be.approximately(
              boundingBox.right,
              1,
            );
            expect(instance.boundingBox.bottom, "bottom").to.be.approximately(
              boundingBox.bottom,
              1,
            );
            expect(instance.boundingBox.left, "left").to.be.approximately(
              boundingBox.left,
              1,
            );
          });
        });

        if (img) {
          describe("Set images", function (): void {
            it("Selected", function (): void {
              const instance = generateInstance();
              instance.selected = true;

              instance.setImages(img3, img4);

              expect(instance.imageObj).to.equal(img4);
              expect(instance.imageObjAlt).to.equal(img3);
            });

            it("Not selected", function (): void {
              const instance = generateInstance();

              instance.setImages(img3, img4);

              expect(instance.imageObj).to.equal(img3);
              expect(instance.imageObjAlt).to.equal(img4);
            });
          });

          describe("Switch images", function (): void {
            it("Selected → not selected", function (): void {
              const instance = generateInstance();
              instance.selected = true;

              expect(instance.imageObj).to.equal(img1);
              expect(instance.imageObjAlt).to.equal(img2);
              instance.switchImages(false);
              expect(instance.imageObj).to.equal(img2);
              expect(instance.imageObjAlt).to.equal(img1);
              expect(instance.selected).to.equal(false);
            });

            it("Not selected → selected", function (): void {
              const instance = generateInstance();
              instance.selected = false;

              expect(instance.imageObj).to.equal(img1);
              expect(instance.imageObjAlt).to.equal(img2);
              instance.switchImages(true);
              expect(instance.imageObj).to.equal(img2);
              expect(instance.imageObjAlt).to.equal(img1);
              expect(instance.selected).to.equal(true);
            });

            it("Without alternative image", function (): void {
              const instance = generateInstance([img1]);
              instance.selected = false;

              expect(instance.imageObj).to.equal(img1);
              expect(instance.imageObjAlt).to.be.undefined;
              instance.switchImages(true);
              expect(instance.imageObj).to.equal(img1);
              expect(instance.imageObjAlt).to.be.undefined;
              expect(instance.selected).to.equal(true);
            });
          });
        }
      });
    },
  );

  describe("Circle.resize must not write into shared options.size", function (): void {
    const labelModuleWithTextSize = (width: number, height: number): any => {
      const labelModule = {
        adjustSizes: stub(),
        differentState: stub(),
        getTextSize: stub(),
        size: {
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          width,
          height,
        },
      };

      labelModule.differentState.returns(true);
      labelModule.getTextSize.returns({
        width,
        height,
        lineCount: 1,
      });

      return labelModule;
    };

    it("keeps configured size after a labeled circle so a later Dot is not label-sized", function (): void {
      const configuredSize = 25;
      const shortOptions = generateOptions();
      const longOptions = generateOptions();
      shortOptions.size = configuredSize;
      longOptions.size = configuredSize;

      // Two labels of different length, as in visjs/vis-network#2516.
      const shortCircle = new Circle(
        shortOptions,
        generateBody(),
        labelModuleWithTextSize(12, 14),
      );
      const longCircle = new Circle(
        longOptions,
        generateBody(),
        labelModuleWithTextSize(288, 14),
      );

      shortCircle.resize({});
      longCircle.resize({});

      // Circle itself still autosizes to the label (that part is intended).
      expect(shortCircle.width).to.equal(30);
      expect(longCircle.width).to.equal(306);
      expect(shortCircle.radius).to.equal(15);
      expect(longCircle.radius).to.equal(153);

      // The leak: Circle.resize used to assign diameter/2 onto the shared
      // options object, so later label-outside shapes (dot/star/square)
      // sized themselves from leftover radii instead of nodes.size.
      expect(shortOptions.size).to.equal(configuredSize);
      expect(longOptions.size).to.equal(configuredSize);

      const shortDot = new Dot(
        shortOptions,
        generateBody(),
        labelModuleWithTextSize(12, 14),
      );
      const longDot = new Dot(
        longOptions,
        generateBody(),
        labelModuleWithTextSize(288, 14),
      );
      const longStar = new Star(
        longOptions,
        generateBody(),
        labelModuleWithTextSize(288, 14),
      );
      const longSquare = new Square(
        longOptions,
        generateBody(),
        labelModuleWithTextSize(288, 14),
      );

      shortDot.resize({});
      longDot.resize({});
      longStar.resize({});
      longSquare.resize({});

      expect(shortDot.width).to.equal(2 * configuredSize);
      expect(shortDot.height).to.equal(2 * configuredSize);
      expect(longDot.width).to.equal(2 * configuredSize);
      expect(longDot.height).to.equal(2 * configuredSize);
      expect(longStar.width).to.equal(2 * configuredSize);
      expect(longSquare.width).to.equal(2 * configuredSize);
      expect(shortDot.width).to.equal(longDot.width);
    });

    it("sizes Circle bounding box from instance radius, not leftover options.size", function (): void {
      const options = generateOptions();
      options.size = 25;
      const circle = new Circle(options, generateBody(), generateLabelModule());

      circle.resize({});
      circle.updateBoundingBox(0, 0);

      expect(circle.radius).to.equal(circle.width / 2);
      expect(circle.boundingBox.left).to.equal(-circle.radius);
      expect(circle.boundingBox.right).to.equal(circle.radius);
      expect(circle.boundingBox.top).to.equal(-circle.radius);
      expect(circle.boundingBox.bottom).to.equal(circle.radius);
      expect(options.size).to.equal(25);
    });

    it("paints labeled Circle from instance radius, not options.size", function (): void {
      const configuredSize = 25;
      const options = generateOptions();
      options.size = configuredSize;
      options.margin = { top: 0, right: 0, bottom: 0, left: 0 };

      const labelModule = labelModuleWithTextSize(200, 20);
      labelModule.draw = stub();

      const circle = new Circle(options, { view: { scale: 1 } }, labelModule);
      const ctx: any = {
        beginPath: spy(),
        arc: spy(),
        closePath: spy(),
        save: spy(),
        restore: spy(),
        fill: spy(),
        stroke: spy(),
        setLineDash: spy(),
      };

      // Node.getFormattingValues().size is options.size. After the leak
      // fix that stays 25, while Circle.resize sets this.radius from the
      // label (200x20 → diameter 200 → radius 100).
      const values = {
        size: options.size,
        borderWidth: 1,
        borderColor: "#2B7CE9",
        color: "#97C2FC",
        shadow: false,
        borderDashes: false,
      };

      circle.draw(ctx, 0, 0, false, false, values);

      expect(circle.radius).to.equal(100);
      expect(options.size).to.equal(configuredSize);
      expect(values.size).to.equal(configuredSize);
      assert.calledOnce(ctx.arc);
      assert.calledWithExactly(
        ctx.arc,
        0,
        0,
        circle.radius,
        0,
        2 * Math.PI,
        false,
      );
    });
  });
});
