import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";
import { sortArrays } from "../helpers/index.ts";

describe("Deselecting a node by clicking it again", function () {
  let cleanupCanvasMock;
  let network;

  const createNetwork = function (interaction) {
    network = new Network(
      document.getElementById("mynetwork"),
      {
        nodes: [
          { id: 1, x: 0, y: 0 },
          { id: 2, x: 300, y: 0 },
          { id: 3, x: 0, y: 300 },
        ],
        edges: [
          { id: "1-2", from: 1, to: 2 },
          { id: "1-3", from: 1, to: 3 },
          { id: "2-3", from: 2, to: 3 },
          { id: "1-1", from: 1, to: 1 },
        ],
      },
      { physics: false, interaction: { multiselect: true, ...interaction } },
    );

    // Without a visible canvas nothing is drawn and the nodes have no size.
    const ctx = document.createElement("canvas").getContext("2d");
    for (const node of Object.values(network.body.nodes)) {
      node.updateBoundingBox(ctx);
    }
  };

  // The same as a click with the control key on the center of the node.
  const clickNode = function (id) {
    const center = network.canvasToDOM(network.getPosition(id));
    network.interactionHandler.checkSelectionChanges(center, true);
    network.selectionHandler.commitWithoutEmitting();
  };

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  it("deselects all its edges", function ({ expect }) {
    createNetwork();
    network.selectNodes([1]);

    clickNode(1);

    expect(network.getSelection()).toStrictEqual({ nodes: [], edges: [] });
  });

  it("keeps the edges of the other selected nodes", function ({ expect }) {
    createNetwork();
    network.selectNodes([1, 2]);

    clickNode(1);

    expect(sortArrays(network.getSelection())).toStrictEqual(
      sortArrays({ nodes: [2], edges: ["1-2", "2-3"] }),
    );
  });

  it("keeps selected edges without selectConnectedEdges", function ({
    expect,
  }) {
    createNetwork({ selectConnectedEdges: false });
    network.setSelection({ nodes: [1], edges: ["1-2", "1-3"] });

    clickNode(1);

    expect(sortArrays(network.getSelection())).toStrictEqual(
      sortArrays({ nodes: [], edges: ["1-2", "1-3"] }),
    );
  });
});
