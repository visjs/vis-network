import { DataSet } from "vis-data/esnext";
import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Edge dashes", function () {
  let cleanupCanvasMock;
  let edges;
  let network;

  const createNetwork = function (globalOptions, edge) {
    edges = new DataSet([{ id: 1, from: 1, to: 2, ...edge }]);
    network = new Network(
      document.getElementById("mynetwork"),
      {
        nodes: [
          { id: 1, x: 0, y: 0 },
          { id: 2, x: 100, y: 0 },
        ],
        edges,
      },
      { physics: false, edges: { smooth: false, ...globalOptions } },
    );
  };

  // The dash pattern that is set before each stroke, [] for a solid line.
  const getPatterns = function () {
    const ctx = document.createElement("canvas").getContext("2d");
    const patterns = [];
    let pattern = [];
    ctx.setLineDash = (value) => {
      pattern = value;
    };
    ctx.stroke = () => patterns.push(pattern);
    ctx.quadraticCurveTo = () => {};
    network.body.edges[1].draw(ctx);
    return patterns;
  };

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  it("uses the pattern of the options for all edges", function ({ expect }) {
    createNetwork({ dashes: [20, 2] });

    expect(getPatterns()).toStrictEqual([[20, 2]]);
  });

  it("uses the pattern of the background for all edges", function ({ expect }) {
    createNetwork({
      background: { enabled: true, dashes: [20, 2] },
      smooth: { type: "continuous" }, // straight edges have no background
    });

    expect(getPatterns()).toStrictEqual([[20, 2], []]);
  });

  it("applies changes of the pattern to existing edges", function ({ expect }) {
    createNetwork({ dashes: [20, 2] });

    network.setOptions({ edges: { dashes: [1, 3] } });
    expect(getPatterns()).toStrictEqual([[1, 3]]);

    network.setOptions({ edges: { dashes: false } });
    expect(getPatterns()).toStrictEqual([[]]);
  });

  it.for([
    { globalDashes: false, expected: [[]] },
    { globalDashes: true, expected: [[5, 5]] },
    { globalDashes: [20, 2], expected: [[20, 2]] },
  ])(
    "goes back to $globalDashes when dashes is set to null",
    function ({ globalDashes, expected }, { expect }) {
      createNetwork({ dashes: globalDashes }, { dashes: [1, 3] });
      expect(getPatterns()).toStrictEqual([[1, 3]]);

      edges.update({ id: 1, dashes: null });

      expect(getPatterns()).toStrictEqual(expected);
    },
  );
});
