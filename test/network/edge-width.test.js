import { DataSet } from "vis-data/esnext";
import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Edges with a width next to edges with a value", function () {
  let cleanupCanvasMock;
  let edges;
  let network;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    edges = new DataSet([
      { id: "width", from: 1, to: 2, width: 7 },
      { id: "value", from: 1, to: 2, value: 5 },
      { id: "both", from: 1, to: 2, width: 7, value: 9 },
      { id: "none", from: 1, to: 2 },
    ]);
    network = new Network(
      document.getElementById("mynetwork"),
      { nodes: [{ id: 1 }, { id: 2 }], edges },
      { physics: false, edges: { width: 3 } },
    );
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  const getWidth = (id) => network.body.edges[id].options.width;

  it("keep their width", function ({ expect }) {
    expect(getWidth("width")).toBe(7);
    expect(getWidth("value")).toBe(1);
    expect(getWidth("both")).toBe(15);
    expect(getWidth("none")).toBe(3);
  });

  it("can change their width", function ({ expect }) {
    edges.update({ id: "width", width: 9 });
    expect(getWidth("width")).toBe(9);

    edges.update({ id: "width", label: "Still 9" });
    expect(getWidth("width")).toBe(9);

    edges.update({ id: "width", width: null });
    expect(getWidth("width")).toBe(3);
  });
});
