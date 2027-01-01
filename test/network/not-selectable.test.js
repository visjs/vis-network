import { expect } from "chai";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Interaction with selectable: false", function () {
  beforeEach(function () {
    this.cleanup = canvasMockify("<div id='mynetwork'></div>");

    const network = new Network(
      document.getElementById("mynetwork"),
      {
        nodes: [
          { id: 1, x: -200, y: 0 },
          { id: 2, x: 0, y: 0 },
          { id: 3, x: 200, y: 0 },
        ],
        edges: [{ id: "1-2", from: 1, to: 2 }],
      },
      {
        edges: { smooth: false },
        interaction: { selectable: false },
        nodes: { shape: "dot" },
        physics: false,
      },
    );
    this.network = network;
    // Nodes can't be found by their position until they're drawn.
    const ctx = document.createElement("canvas").getContext("2d");
    for (const node of Object.values(network.body.nodes)) {
      node.draw(ctx);
    }

    const { interactionHandler } = network;
    const createEvent = (position, shiftKey) => ({
      center: network.canvasToDOM(position),
      changedPointers: [{ ctrlKey: false, metaKey: false }],
      srcEvent: { shiftKey },
    });

    this.click = (position) => {
      interactionHandler.onTap(createEvent(position, false));
    };
    this.drag = (from, to, { shiftKey = false } = {}) => {
      // Compute both now as the view may move during the drag.
      const start = createEvent(from, shiftKey);
      const end = createEvent(to, shiftKey);

      interactionHandler.drag.pointer = start.center;
      interactionHandler.onDragStart(start);
      interactionHandler.onDrag(end);
      interactionHandler.onDragEnd(end);
    };
  });

  afterEach(function () {
    this.network.destroy();
    this.cleanup();
  });

  const nothing = { nodes: [], edges: [] };

  it("moves the dragged node without selecting it", function () {
    this.drag({ x: 0, y: 0 }, { x: 0, y: 100 });

    expect(this.network.getPosition(2)).to.deep.equal({ x: 0, y: 100 });
    expect(this.network.getSelection()).to.deep.equal(nothing);

    this.click({ x: 0, y: -100 });
    expect(this.network.getSelection()).to.deep.equal(nothing);
    expect(this.network.body.nodes[2].isSelected()).to.be.false;
  });

  it("reports the dragged node in the drag events", function () {
    const events = [];
    for (const name of ["dragStart", "dragging", "dragEnd"]) {
      this.network.on(name, ({ nodes, edges }) => {
        events.push([name, nodes, edges]);
      });
    }

    this.drag({ x: 0, y: 0 }, { x: 0, y: 100 });

    expect(events).to.deep.equal([
      ["dragStart", [2], ["1-2"]],
      ["dragging", [2], ["1-2"]],
      ["dragEnd", [2], ["1-2"]],
    ]);
  });

  it("keeps what was selected through the API", function () {
    this.network.setSelection({ nodes: [3], edges: ["1-2"] });
    this.drag({ x: 0, y: 0 }, { x: 0, y: 100 });

    expect(this.network.getPosition(3)).to.deep.equal({ x: 200, y: 0 });
    expect(this.network.getSelection()).to.deep.equal({
      nodes: [3],
      edges: ["1-2"],
    });
  });

  it("moves all selected nodes together", function () {
    this.network.setSelection({ nodes: [2, 3] });
    this.drag({ x: 0, y: 0 }, { x: 0, y: 100 });

    expect(this.network.getPosition(2)).to.deep.equal({ x: 0, y: 100 });
    expect(this.network.getPosition(3)).to.deep.equal({ x: 200, y: 100 });
    expect(this.network.getSelectedNodes()).to.deep.equal([2, 3]);
  });

  it("keeps what was selected through the API during the drag", function () {
    this.network.once("dragStart", () => {
      this.network.selectNodes([3]);
    });
    this.drag({ x: 0, y: 0 }, { x: 0, y: 100 });

    expect(this.network.getPosition(2)).to.deep.equal({ x: 0, y: 100 });
    expect(this.network.getPosition(3)).to.deep.equal({ x: 200, y: 0 });
    expect(this.network.getSelectedNodes()).to.deep.equal([3]);
  });

  it("doesn't select nodes with a selection box", function () {
    this.drag({ x: -300, y: -100 }, { x: 300, y: 100 }, { shiftKey: true });

    expect(this.network.getSelection()).to.deep.equal(nothing);
  });

  it("selects nodes with a selection box if they're selectable", function () {
    this.network.setOptions({ interaction: { selectable: true } });
    this.drag({ x: -100, y: -100 }, { x: 300, y: 100 }, { shiftKey: true });

    expect(this.network.getSelectedNodes()).to.deep.equal([2, 3]);
  });
});
