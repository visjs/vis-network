import { expect } from "chai";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Network moveTo", function () {
  beforeEach(function () {
    this.clearJSDOM = canvasMockify("<div id='mynetwork'></div>");
    this.network = new Network(
      document.getElementById("mynetwork"),
      { nodes: [{ id: 1, x: 10, y: 20 }], edges: [] },
      { physics: false },
    );
    this.network.moveTo({ position: { x: 5, y: 7 }, scale: 1 });
  });

  afterEach(function () {
    this.network.destroy();
    this.clearJSDOM();
  });

  // Moving the view by an offset moves its center in the opposite direction.
  for (const { options, expected } of [
    { options: { position: { x: 30, y: 40 } }, expected: { x: 30, y: 40 } },
    { options: { position: { x: 30 } }, expected: { x: 30, y: 0 } },
    { options: { position: { y: 40 } }, expected: { x: 0, y: 40 } },
    { options: { offset: { x: 30, y: 40 } }, expected: { x: -25, y: -33 } },
    { options: { offset: { x: 30 } }, expected: { x: -25, y: 7 } },
    { options: { offset: { y: 40 } }, expected: { x: 5, y: -33 } },
  ]) {
    it(`uses 0 for missing coordinates: ${JSON.stringify(options)}`, function () {
      this.network.moveTo(options);

      expect(this.network.getViewPosition()).to.deep.equal(expected);
    });
  }

  it("focuses a node with only one offset coordinate", function () {
    this.network.focus(1, { offset: { x: 30 } });

    expect(this.network.getViewPosition()).to.deep.equal({ x: -20, y: 20 });
  });
});
