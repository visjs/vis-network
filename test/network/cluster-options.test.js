import { expect } from "chai";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Using the same clustering options for several clusters", function () {
  beforeEach(function () {
    this.clearJSDOM = canvasMockify("<div id='mynetwork'></div>");
    this.network = new Network(
      document.getElementById("mynetwork"),
      {
        nodes: [
          { id: "a", x: -500, y: 10, fixed: true },
          { id: "a1", x: -400, y: 40 },
          { id: "a2", x: -300, y: 40 },
          { id: "b", x: 500, y: 90 },
          { id: "b1", x: 400, y: 40 },
          { id: "b2", x: 300, y: 40 },
        ],
        edges: [
          { from: "a", to: "a1" },
          { from: "a", to: "a2" },
          { from: "b", to: "b1" },
          { from: "b", to: "b2" },
        ],
      },
      { physics: false },
    );

    this.getClusters = () =>
      this.network.body.nodeIndices.map((id) => {
        const { x, y, options } = this.network.body.nodes[id];
        return { x, y, fixed: options.fixed.x, label: options.label };
      });
  });

  afterEach(function () {
    this.network.destroy();
    this.clearJSDOM();
  });

  const expected = [
    { x: -500, y: 10, fixed: true, label: "hub" },
    { x: 500, y: 90, fixed: false, label: "hub" },
  ];

  it("clusterByHubsize puts each cluster in the place of its hub", function () {
    this.network.clusterByHubsize(2, {
      clusterNodeProperties: { label: "hub" },
    });

    expect(this.getClusters()).to.deep.equal(expected);
  });

  it("clusterByHubsize does it without a hub size too", function () {
    this.network.clusterByHubsize({ clusterNodeProperties: { label: "hub" } });

    expect(this.getClusters()).to.deep.equal(expected);
  });

  it("clusterByConnection doesn't change the options", function () {
    const options = { clusterNodeProperties: { label: "hub" } };
    this.network.clusterByConnection("a", options);
    this.network.clusterByConnection("b", options);

    expect(this.getClusters()).to.deep.equal(expected);
    expect(options).to.deep.equal({ clusterNodeProperties: { label: "hub" } });
  });

  it("keeps a position given in the options", function () {
    this.network.clusterByHubsize(2, {
      clusterNodeProperties: { label: "hub", x: 0, y: 5 },
    });

    expect(this.getClusters()).to.deep.equal([
      { x: 0, y: 5, fixed: true, label: "hub" },
      { x: 0, y: 5, fixed: false, label: "hub" },
    ]);
  });
});
