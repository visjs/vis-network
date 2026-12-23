import { expect } from "chai";

import { Network } from "../lib/network/Network.js";
import { canvasMockify } from "./canvas-mock.js";

describe("Shadows of nodes with an image", function () {
  beforeEach(function () {
    this.cleanup = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    this.network.destroy();
    this.cleanup();
  });

  /**
   * Draw a single node and record the shadow blur its parts are drawn with.
   * @param {string} shape - The shape of the node.
   * @returns {{fill: Array, image: Array}} One value per fill and image drawn.
   */
  function drawNode(shape) {
    const network = new Network(
      document.getElementById("mynetwork"),
      {
        nodes: [{ id: 1, x: 0, y: 0, shape, image: "img.png" }],
        edges: [],
      },
      { nodes: { shadow: { enabled: true, size: 9 } }, physics: false },
    );
    this.network = network;

    const shadows = { fill: [], image: [] };
    const ctx = document.createElement("canvas").getContext("2d");
    Object.assign(ctx, {
      shadowBlur: 0,
      clip() {},
      fill() {
        shadows.fill.push(ctx.shadowBlur);
      },
    });

    const node = network.body.nodes[1];
    node.shape.setImages({
      src: "img.png",
      width: 40,
      height: 40,
      drawImageAtPosition() {
        shadows.image.push(ctx.shadowBlur);
      },
    });
    node.draw(ctx);

    return shadows;
  }

  it("circularImage casts a shadow of the circle only", function () {
    expect(drawNode.call(this, "circularImage")).to.deep.equal({
      fill: [9],
      image: [0],
    });
  });

  it("image casts a shadow of the image", function () {
    expect(drawNode.call(this, "image")).to.deep.equal({
      fill: [],
      image: [9],
    });
  });
});
