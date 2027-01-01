import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Zooming during a drag", function () {
  let cleanupCanvasMock;
  let network;
  let startDrag;
  let drag;
  let scroll;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    network = new Network(
      document.getElementById("mynetwork"),
      { nodes: [{ id: 1, x: 0, y: 0, shape: "dot" }], edges: [] },
      { physics: false },
    );
    network.moveTo({ position: { x: 0, y: 0 }, scale: 1 });

    const { interactionHandler } = network;
    const createEvent = (center) => ({ center, srcEvent: {} });
    startDrag = (center) => {
      interactionHandler.onTouch(createEvent(center));
      interactionHandler.onDragStart(createEvent(center));
    };
    drag = (center) => interactionHandler.onDrag(createEvent(center));
    scroll = ({ x, y }, deltaY) =>
      interactionHandler.onMouseWheel({
        clientX: x,
        clientY: y,
        deltaY,
        preventDefault: () => {},
      });
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  function expectUnderPointer(expect, pointer, { x, y }) {
    const position = network.DOMtoCanvas(pointer);
    expect(position.x).toBeCloseTo(x, 9);
    expect(position.y).toBeCloseTo(y, 9);
  }

  it.for([
    ["in", -1],
    ["out", 1],
  ])(
    "keeps the dragged point of the view under the pointer when zooming %s",
    function ([, deltaY], { expect }) {
      expect.hasAssertions();

      startDrag({ x: 200, y: 100 });
      drag({ x: 250, y: 120 });
      expectUnderPointer(expect, { x: 250, y: 120 }, { x: 200, y: 100 });

      scroll({ x: 250, y: 120 }, deltaY);
      scroll({ x: 250, y: 120 }, deltaY);
      expectUnderPointer(expect, { x: 250, y: 120 }, { x: 200, y: 100 });

      drag({ x: 251, y: 120 });
      expectUnderPointer(expect, { x: 251, y: 120 }, { x: 200, y: 100 });

      scroll({ x: 251, y: 120 }, deltaY);
      drag({ x: 300, y: 50 });
      expectUnderPointer(expect, { x: 300, y: 50 }, { x: 200, y: 100 });
    },
  );

  it("keeps a dragged node under the pointer", function ({ expect }) {
    const { body, canvas } = network;
    // Draw the node once for hit testing on the mock canvas.
    body.nodes[1].draw(canvas.getContext());
    startDrag({ x: 0, y: 0 });
    expect(network.getSelectedNodes()).toStrictEqual([1]);

    drag({ x: 50, y: 20 });
    scroll({ x: 50, y: 20 }, -1);
    drag({ x: 80, y: 10 });

    expectUnderPointer(expect, { x: 80, y: 10 }, body.nodes[1]);
  });
});
