import { DataSet } from "vis-data/esnext";
import { afterEach, beforeEach, describe, it, vi } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Scaling nodes and edges by value", function () {
  let cleanupCanvasMock;
  let data;
  let network;

  // Creates a node and an edge for each value.
  const createNetwork = function (values, options) {
    const items = values.map((value, id) => ({ id, value }));
    data = {
      nodes: new DataSet(items.map((item) => ({ ...item, shape: "dot" }))),
      edges: new DataSet(items.map((item) => ({ ...item, from: 0, to: 0 }))),
    };
    network = new Network(document.getElementById("mynetwork"), data, {
      physics: false,
      ...options,
    });
  };

  const getSizes = () =>
    data.nodes.getIds().map((id) => network.body.nodes[id].options.size);
  const getWidths = () =>
    data.edges.getIds().map((id) => network.body.edges[id].options.width);

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  it.for([
    { value: undefined },
    { value: null },
    { value: NaN },
    { value: "" },
    { value: "unknown" },
  ])(
    "ignores a value that is not a number: $value",
    function ({ value }, { expect }) {
      createNetwork([10, value, 20, 30]);

      // The default size of nodes is 25 and the default width of edges is 1.
      expect(getSizes()).toStrictEqual([10, 25, 20, 30]);
      expect(getWidths()).toStrictEqual([1, 1, 8, 15]);
    },
  );

  it("goes back to the default when the value is removed", function ({
    expect,
  }) {
    createNetwork([10, 15, 20, 30]);

    data.nodes.update({ id: 1, value: null });
    data.edges.update({ id: 1, value: null });

    expect(getSizes()).toStrictEqual([10, 25, 20, 30]);
    expect(getWidths()).toStrictEqual([1, 1, 8, 15]);
  });

  it("passes numbers to customScalingFunction", function ({ expect }) {
    const customScalingFunction = vi.fn(() => 0.5);
    const scaling = { customScalingFunction };

    createNetwork(["10", null, "20"], { nodes: { scaling } });
    expect(customScalingFunction.mock.calls).toStrictEqual([
      [10, 20, 30, 10],
      [10, 20, 30, 20],
    ]);
    network.destroy();
    customScalingFunction.mockClear();

    createNetwork(["10", null, "20"], { edges: { scaling } });
    expect(customScalingFunction.mock.calls).toStrictEqual([
      [10, 20, 30, 10],
      [10, 20, 30, 20],
    ]);
  });
});
