import { DataSet, DataView } from "vis-data/esnext";
import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Network storePositions", function () {
  let cleanupCanvasMock;
  let container;
  let network;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    container = document.getElementById("mynetwork");
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  it("stores the positions of all nodes of a DataSet", function ({ expect }) {
    const nodes = new DataSet([
      { id: 1, x: 0, y: 0 },
      { id: 2, x: 100, y: 0 },
    ]);
    network = new Network(container, { nodes, edges: [] }, { physics: false });

    network.moveNode(1, 10, 20);
    network.moveNode(2, 30, 40);
    network.storePositions();

    expect(nodes.get()).toStrictEqual([
      { id: 1, x: 10, y: 20 },
      { id: 2, x: 30, y: 40 },
    ]);
  });

  it("leaves nodes filtered out by a DataView untouched", function ({
    expect,
  }) {
    const nodes = new DataSet([
      { id: 1, x: 0, y: 0, shown: true },
      { id: 2, x: 100, y: 0, shown: false },
      { id: 3, shown: false },
      { id: 4, x: 200, y: 0, shown: true },
    ]);
    const view = new DataView(nodes, { filter: (node) => node.shown });
    network = new Network(
      container,
      { nodes: view, edges: [] },
      {
        physics: false,
      },
    );

    network.moveNode(1, 10, 20);
    network.moveNode(4, 30, 40);
    network.storePositions();

    expect(nodes.get()).toStrictEqual([
      { id: 1, x: 10, y: 20, shown: true },
      { id: 2, x: 100, y: 0, shown: false },
      { id: 3, shown: false },
      { id: 4, x: 30, y: 40, shown: true },
    ]);
  });
});
