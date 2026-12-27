import { expect } from "chai";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Zooming during a drag", function () {
  beforeEach(function () {
    this.clearJSDOM = canvasMockify("<div id='mynetwork'></div>");
    this.network = new Network(
      document.getElementById("mynetwork"),
      { nodes: [{ id: 1, x: 0, y: 0, shape: "dot" }], edges: [] },
      { physics: false },
    );
    this.network.moveTo({ position: { x: 0, y: 0 }, scale: 1 });

    const { interactionHandler } = this.network;
    const createEvent = (center) => ({ center, srcEvent: {} });
    this.startDrag = (center) => {
      interactionHandler.onTouch(createEvent(center));
      interactionHandler.onDragStart(createEvent(center));
    };
    this.drag = (center) => interactionHandler.onDrag(createEvent(center));
    this.scroll = ({ x, y }, deltaY) =>
      interactionHandler.onMouseWheel({
        clientX: x,
        clientY: y,
        deltaY,
        preventDefault: () => {},
      });

    this.expectUnderPointer = (pointer, { x, y }) => {
      const position = this.network.DOMtoCanvas(pointer);
      expect(position.x).to.be.closeTo(x, 1e-9);
      expect(position.y).to.be.closeTo(y, 1e-9);
    };
  });

  afterEach(function () {
    this.network.destroy();
    this.clearJSDOM();
  });

  for (const [name, deltaY] of [
    ["in", -1],
    ["out", 1],
  ]) {
    it(`keeps the dragged point of the view under the pointer when zooming ${name}`, function () {
      this.startDrag({ x: 200, y: 100 });
      this.drag({ x: 250, y: 120 });
      this.expectUnderPointer({ x: 250, y: 120 }, { x: 200, y: 100 });

      this.scroll({ x: 250, y: 120 }, deltaY);
      this.scroll({ x: 250, y: 120 }, deltaY);
      this.expectUnderPointer({ x: 250, y: 120 }, { x: 200, y: 100 });

      this.drag({ x: 251, y: 120 });
      this.expectUnderPointer({ x: 251, y: 120 }, { x: 200, y: 100 });

      this.scroll({ x: 251, y: 120 }, deltaY);
      this.drag({ x: 300, y: 50 });
      this.expectUnderPointer({ x: 300, y: 50 }, { x: 200, y: 100 });
    });
  }

  it("keeps a dragged node under the pointer", function () {
    const { body, canvas } = this.network;
    // Draw the node once for hit testing on the mock canvas.
    body.nodes[1].draw(canvas.getContext());
    this.startDrag({ x: 0, y: 0 });
    expect(this.network.getSelectedNodes()).to.deep.equal([1]);

    this.drag({ x: 50, y: 20 });
    this.scroll({ x: 50, y: 20 }, -1);
    this.drag({ x: 80, y: 10 });

    this.expectUnderPointer({ x: 80, y: 10 }, body.nodes[1]);
  });
});
