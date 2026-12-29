import { afterAll, beforeAll, describe, it } from "vitest";

import { DOTToGraph } from "../../lib/network/dotparser.js";
import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";
import { sortArrays } from "../helpers/index.ts";

describe("Network Selection", function () {
  let cleanupCanvasMock;
  let container;

  beforeAll(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    container = document.getElementById("mynetwork");
  });

  afterAll(function () {
    cleanupCanvasMock();
  });

  it("adds hover and selection widths to a quoted DOT penwidth", function ({
    expect,
  }) {
    const network = new Network(
      container,
      DOTToGraph('digraph { a -> b [penwidth="7"] }'),
      { physics: false, edges: { hoverWidth: 0.5, selectionWidth: 1.5 } },
    );

    try {
      const [edge] = Object.values(network.body.edges);
      edge.hover = true;
      expect(edge.getFormattingValues().width).toBe(7.5);
      expect(edge.edgeType.getLineWidth(false, true)).toBe(7.5);

      edge.hover = false;
      network.selectEdges([edge.id]);
      expect(edge.getFormattingValues().width).toBe(8.5);
      expect(edge.edgeType.getLineWidth(true, false)).toBe(8.5);
    } finally {
      network.destroy();
    }
  });

  it("programatic selection", function ({ expect }) {
    const network = new Network(
      container,
      {
        nodes: [
          { id: "N_1" },
          { id: "N_2" },
          { id: "N_3" },
          { id: "N_4" },
          { id: "N_5" },
        ],
        edges: [
          { id: "E_1-2", from: "N_1", to: "N_2" },
          { id: "E_1-3", from: "N_1", to: "N_3" },
          { id: "E_1-4", from: "N_1", to: "N_4" },
          { id: "E_1-5", from: "N_1", to: "N_5" },

          { id: "E_2-3", from: "N_2", to: "N_3" },
          { id: "E_3-4", from: "N_3", to: "N_4" },
          { id: "E_4-5", from: "N_4", to: "N_5" },
          { id: "E_5-2", from: "N_5", to: "N_2" },
        ],
      },
      { physics: false },
    );

    const events = {
      deselectEdge: [],
      deselectNode: [],
      select: [],
      selectEdge: [],
      selectNode: [],
    };
    function resetEvents() {
      Object.values(events).forEach((array) => array.splice(0));
    }

    network.on("deselectEdge", (...rest) => events["deselectEdge"].push(rest));
    network.on("deselectNode", (...rest) => events["deselectNode"].push(rest));
    network.on("select", (...rest) => events["select"].push(rest));
    network.on("selectEdge", (...rest) => events["selectEdge"].push(rest));
    network.on("selectNode", (...rest) => events["selectNode"].push(rest));

    expect(events["deselectEdge"]).toHaveLength(0);
    expect(events["deselectNode"]).toHaveLength(0);
    expect(events["select"]).toHaveLength(0);
    expect(events["selectEdge"]).toHaveLength(0);
    expect(events["selectNode"]).toHaveLength(0);
    resetEvents();

    // Select a node with it's edges.
    network.setSelection({ nodes: ["N_5"] }, { unselectAll: false });
    expect(sortArrays(network.getSelection())).toStrictEqual(
      sortArrays({
        nodes: ["N_5"],
        edges: ["E_1-5", "E_4-5", "E_5-2"],
      }),
    );

    expect(events["deselectEdge"]).toHaveLength(0);
    expect(events["deselectNode"]).toHaveLength(0);
    expect(events["select"]).toHaveLength(0);
    expect(events["selectEdge"]).toHaveLength(0);
    expect(events["selectNode"]).toHaveLength(0);
    resetEvents();

    // Select a node without it's edges.
    network.setSelection(
      { nodes: ["N_1"] },
      { highlightEdges: false, unselectAll: false },
    );
    expect(sortArrays(network.getSelection())).toStrictEqual(
      sortArrays({
        nodes: ["N_1", "N_5"],
        edges: ["E_1-5", "E_4-5", "E_5-2"],
      }),
    );

    expect(events["deselectEdge"]).toHaveLength(0);
    expect(events["deselectNode"]).toHaveLength(0);
    expect(events["select"]).toHaveLength(0);
    expect(events["selectEdge"]).toHaveLength(0);
    expect(events["selectNode"]).toHaveLength(0);
    resetEvents();

    // Select some edges.
    network.setSelection({ edges: ["E_2-3", "E_3-4"] }, { unselectAll: false });
    expect(sortArrays(network.getSelection())).toStrictEqual(
      sortArrays({
        nodes: ["N_1", "N_5"],
        edges: ["E_1-5", "E_4-5", "E_5-2", "E_2-3", "E_3-4"],
      }),
    );

    expect(events["deselectEdge"]).toHaveLength(0);
    expect(events["deselectNode"]).toHaveLength(0);
    expect(events["select"]).toHaveLength(0);
    expect(events["selectEdge"]).toHaveLength(0);
    expect(events["selectNode"]).toHaveLength(0);
    resetEvents();

    // Unselect all.
    network.unselectAll();
    expect(sortArrays(network.getSelection())).toStrictEqual(
      sortArrays({
        nodes: [],
        edges: [],
      }),
    );

    expect(events["deselectEdge"]).toHaveLength(0);
    expect(events["deselectNode"]).toHaveLength(0);
    expect(events["select"]).toHaveLength(0);
    expect(events["selectEdge"]).toHaveLength(0);
    expect(events["selectNode"]).toHaveLength(0);
    resetEvents();
  });
});
