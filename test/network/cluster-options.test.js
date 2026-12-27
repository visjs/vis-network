import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Using the same clustering options for several clusters", function () {
  let cleanupCanvasMock;
  let network;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    network = new Network(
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
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  const getClusters = () =>
    network.body.nodeIndices.map((id) => {
      const { x, y, options } = network.body.nodes[id];
      return { x, y, fixed: options.fixed.x, label: options.label };
    });

  const expected = [
    { x: -500, y: 10, fixed: true, label: "hub" },
    { x: 500, y: 90, fixed: false, label: "hub" },
  ];

  it("clusterByHubsize puts each cluster in the place of its hub", function ({
    expect,
  }) {
    network.clusterByHubsize(2, { clusterNodeProperties: { label: "hub" } });

    expect(getClusters()).toStrictEqual(expected);
  });

  it("clusterByHubsize does it without a hub size too", function ({ expect }) {
    network.clusterByHubsize({ clusterNodeProperties: { label: "hub" } });

    expect(getClusters()).toStrictEqual(expected);
  });

  it("clusterByConnection doesn't change the options", function ({ expect }) {
    const options = { clusterNodeProperties: { label: "hub" } };
    network.clusterByConnection("a", options);
    network.clusterByConnection("b", options);

    expect(getClusters()).toStrictEqual(expected);
    expect(options).toStrictEqual({ clusterNodeProperties: { label: "hub" } });
  });

  it("keeps a position given in the options", function ({ expect }) {
    network.clusterByHubsize(2, {
      clusterNodeProperties: { label: "hub", x: 0, y: 5 },
    });

    expect(getClusters()).toStrictEqual([
      { x: 0, y: 5, fixed: true, label: "hub" },
      { x: 0, y: 5, fixed: false, label: "hub" },
    ]);
  });
});
