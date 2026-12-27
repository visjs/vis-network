import { expect } from "chai";
import { DataSet, DataView } from "vis-data/esnext";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Network storePositions", function () {
  beforeEach(function () {
    this.jsdom_global = canvasMockify("<div id='mynetwork'></div>");
    this.container = document.getElementById("mynetwork");
  });

  afterEach(function () {
    this.network.destroy();
    this.jsdom_global();
  });

  it("stores the positions of all nodes of a DataSet", function () {
    const nodes = new DataSet([
      { id: 1, x: 0, y: 0 },
      { id: 2, x: 100, y: 0 },
    ]);
    this.network = new Network(
      this.container,
      { nodes, edges: [] },
      { physics: false },
    );

    this.network.moveNode(1, 10, 20);
    this.network.moveNode(2, 30, 40);
    this.network.storePositions();

    expect(nodes.get()).to.deep.equal([
      { id: 1, x: 10, y: 20 },
      { id: 2, x: 30, y: 40 },
    ]);
  });

  it("leaves nodes filtered out by a DataView untouched", function () {
    const nodes = new DataSet([
      { id: 1, x: 0, y: 0, shown: true },
      { id: 2, x: 100, y: 0, shown: false },
      { id: 3, shown: false },
      { id: 4, x: 200, y: 0, shown: true },
    ]);
    const view = new DataView(nodes, { filter: (node) => node.shown });
    this.network = new Network(
      this.container,
      { nodes: view, edges: [] },
      { physics: false },
    );

    this.network.moveNode(1, 10, 20);
    this.network.moveNode(4, 30, 40);
    this.network.storePositions();

    expect(nodes.get()).to.deep.equal([
      { id: 1, x: 10, y: 20, shown: true },
      { id: 2, x: 100, y: 0, shown: false },
      { id: 3, shown: false },
      { id: 4, x: 30, y: 40, shown: true },
    ]);
  });
});
