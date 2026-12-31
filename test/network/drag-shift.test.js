import { expect } from "chai";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Changing the shift key during a drag", function () {
  beforeEach(function () {
    this.clearJSDOM = canvasMockify("<div id='mynetwork'></div>");
    this.network = new Network(
      document.getElementById("mynetwork"),
      {
        nodes: [
          { id: 1, x: -100, y: 0 },
          { id: 2, x: 100, y: 0 },
        ],
        edges: [],
      },
      { physics: false },
    );
    this.network.moveTo({ position: { x: 0, y: 0 }, scale: 1 });

    // Drags from (-200, -50) through (-150, 0) to (0, 50), only the box ending
    // at the last point contains a node. The shift key changes before the last
    // move.
    this.drag = (shiftAtStart, shiftAtEnd) => {
      const [start, middle, end] = [
        { x: -200, y: -50, shiftKey: shiftAtStart },
        { x: -150, y: 0, shiftKey: shiftAtStart },
        { x: 0, y: 50, shiftKey: shiftAtEnd },
      ].map(({ x, y, shiftKey }) => ({
        center: this.network.canvasToDOM({ x, y }),
        changedPointers: [{ ctrlKey: false, metaKey: false }],
        srcEvent: { shiftKey },
      }));

      const { interactionHandler } = this.network;
      interactionHandler.onTouch(start);
      interactionHandler.onDragStart(start);
      interactionHandler.onDrag(middle);
      interactionHandler.onDrag(end);
      interactionHandler.onDragEnd(end);
    };
  });

  afterEach(function () {
    this.network.destroy();
    this.clearJSDOM();
  });

  for (const dragView of [true, false]) {
    it(`releasing it keeps drawing the selection box (dragView: ${dragView})`, function () {
      this.network.setOptions({ interaction: { dragView } });

      this.drag(true, false);

      expect(this.network.getViewPosition()).to.deep.equal({ x: 0, y: 0 });
      expect(this.network.getSelectedNodes()).to.deep.equal([1]);
    });
  }

  it("pressing it keeps moving the view", function () {
    this.drag(false, true);

    expect(this.network.getViewPosition()).to.deep.equal({ x: -200, y: -100 });
    expect(this.network.getSelectedNodes()).to.deep.equal([]);
  });
});
