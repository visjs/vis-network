import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Network moveTo", function () {
  let cleanupCanvasMock;
  let network;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    network = new Network(
      document.getElementById("mynetwork"),
      { nodes: [{ id: 1, x: 10, y: 20 }], edges: [] },
      { physics: false },
    );
    network.moveTo({ position: { x: 5, y: 7 }, scale: 1 });
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  // Moving the view by an offset moves its center in the opposite direction.
  it.for([
    { options: { position: { x: 30, y: 40 } }, expected: { x: 30, y: 40 } },
    { options: { position: { x: 30 } }, expected: { x: 30, y: 0 } },
    { options: { position: { y: 40 } }, expected: { x: 0, y: 40 } },
    { options: { offset: { x: 30, y: 40 } }, expected: { x: -25, y: -33 } },
    { options: { offset: { x: 30 } }, expected: { x: -25, y: 7 } },
    { options: { offset: { y: 40 } }, expected: { x: 5, y: -33 } },
  ])(
    "uses 0 for missing coordinates: $options",
    function ({ options, expected }, { expect }) {
      network.moveTo(options);

      expect(network.getViewPosition()).toStrictEqual(expected);
    },
  );

  it("focuses a node with only one offset coordinate", function ({ expect }) {
    network.focus(1, { offset: { x: 30 } });

    expect(network.getViewPosition()).toStrictEqual({ x: -20, y: 20 });
  });
});
