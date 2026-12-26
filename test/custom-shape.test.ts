import { expect } from "chai";

import { Network } from "../lib/network/Network.js";
import { canvasMockify } from "./canvas-mock.js";

describe("Custom shape", function (): void {
  let cleanup: () => void;
  let network: any;
  let node: any;

  beforeEach(function (): void {
    cleanup = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function (): void {
    network.destroy();
    cleanup();
  });

  /**
   * Draw the node.
   */
  function draw(): void {
    node.draw(document.createElement("canvas").getContext("2d"));
  }

  /**
   * Create a network with a single custom node and draw the node once.
   * @param ctxRenderer - The renderer of the node.
   */
  function drawFirst(ctxRenderer: () => object): void {
    const nodes: any[] = [
      {
        id: 1,
        label: "label",
        shape: "custom",
        size: 10,
        x: -300,
        y: -200,
        ctxRenderer,
      },
    ];
    network = new Network(
      document.getElementById("mynetwork")!,
      { nodes, edges: [] },
      { physics: false },
    );
    node = network.body.nodes[1];
    draw();
  }

  /**
   * @returns The size of the node.
   */
  function getSize(): object {
    return { width: node.shape.width, height: node.shape.height };
  }

  it("uses the dimensions from the first draw", function (): void {
    drawFirst(() => ({ nodeDimensions: { width: 200, height: 60 } }));

    expect(getSize()).to.deep.equal({ width: 200, height: 60 });
    expect(network.getBoundingBox(1)).to.deep.equal({
      left: -400,
      right: -200,
      top: -230,
      bottom: -170,
    });
    expect(
      node.isOverlappingWith({
        left: -390,
        right: -390,
        top: -220,
        bottom: -220,
      }),
      "corner of the node",
    ).to.be.true;
  });

  it("moves the bounding box with the node", function (): void {
    drawFirst(() => ({ nodeDimensions: { width: 200, height: 60 } }));

    network.moveNode(1, 100, 50);
    draw();

    expect(network.getBoundingBox(1)).to.deep.equal({
      left: 0,
      right: 200,
      top: 20,
      bottom: 80,
    });
  });

  it("follows the dimensions when they change", function (): void {
    let nodeDimensions: object | undefined = { width: 200, height: 60 };
    drawFirst(() => ({ nodeDimensions }));

    nodeDimensions = { width: 80, height: 40 };
    draw();
    expect(getSize()).to.deep.equal({ width: 80, height: 40 });

    nodeDimensions = undefined;
    draw();
    expect(getSize()).to.deep.equal({ width: 20, height: 20 });
  });

  it("falls back to the size option without dimensions", function (): void {
    drawFirst(() => ({}));

    expect(getSize()).to.deep.equal({ width: 20, height: 20 });
    expect(network.getBoundingBox(1)).to.deep.equal({
      left: -310,
      right: -290,
      top: -210,
      bottom: -190,
    });
  });
});
