import { DataSet } from "vis-data/esnext";
import { describe, it } from "vitest";

import CircularImage from "../lib/network/modules/components/nodes/shapes/CircularImage.js";
import Dot from "../lib/network/modules/components/nodes/shapes/Dot.js";
import Icon from "../lib/network/modules/components/nodes/shapes/Icon.js";
import Image from "../lib/network/modules/components/nodes/shapes/Image.js";
import { Network } from "../lib/network/Network.js";
import { canvasMockify } from "./canvas-mock.js";

describe("Bounding box of nodes with external labels", function (): void {
  for (const Shape of [CircularImage, Dot, Icon, Image]) {
    it(`${Shape.name} follows the node after it moved`, function ({
      expect,
    }): void {
      const options = {
        label: "A long label",
        size: 25,
        icon: { size: 50 },
        shapeProperties: {},
      };
      // The label was last drawn while the node was at x = 0.
      const labelModule = {
        adjustSizes: (): void => {},
        size: { left: -100, width: 200, height: 14 },
      };
      const shape = new Shape(options as any, {} as any, labelModule as any);
      shape.resize = (): void => {};
      shape.width = 50;
      shape.height = 50;

      shape.updateBoundingBox(1000, 0);

      expect(shape.boundingBox.left).to.equal(900);
      expect(shape.boundingBox.right).to.equal(1100);
    });
  }
});

describe("Fit of nodes which were not drawn yet", function (): void {
  it("does not include the origin because of external labels", function ({
    expect,
  }): void {
    const cleanup = canvasMockify("<div id='mynetwork'></div>");
    const nodes = new DataSet([
      { id: 1, label: "node one", x: 3000, y: 0 },
      { id: 2, label: "node two", x: 3100, y: 0 },
    ]);
    const network = new Network(
      document.getElementById("mynetwork")!,
      { nodes },
      { physics: false, nodes: { shape: "dot" } },
    );
    const canvas = (network as any).canvas.frame.canvas;
    Object.defineProperty(canvas, "clientWidth", { value: 800 });
    Object.defineProperty(canvas, "clientHeight", { value: 600 });

    network.fit();

    expect(network.getViewPosition().x).to.equal(3050);

    network.destroy();
    cleanup();
  });
});
