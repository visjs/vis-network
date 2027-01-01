/*
 *
 * Useful during debugging
 * =======================
 *
 * console.log(JSON.stringify(output, null, 2));
 *
 *   for (let i in network.body.edges) {
 *     let edge = network.body.edges[i];
 *     console.log("" + i + ": from: " + edge.fromId + ", to: " + edge.toId);
 *   }
 */
import { DataSet, DataView } from "vis-data/esnext";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  it,
} from "vitest";

import {
  edges as worldCup2014Edges,
  nodes as worldCup2014Nodes,
} from "../examples/network/datasources/WorldCup2014.js";
import {
  edges as disassemblerExampleEdges,
  nodes as disassemblerExampleNodes,
  options as disassemblerExampleOptions,
} from "../examples/network/exampleApplications/disassemblerExample.js";
import { Network } from "../lib/network/Network.js";
import { allOptions, configureOptions } from "../lib/network/options.ts";
import { canvasMockify } from "./canvas-mock.js";
import {
  edges as basicUsageEdges,
  nodes as basicUsageNodes,
} from "./network/basicUsage.js";

/**
 * Merge all options of object b into object b
 * @param {object} a - The object to be modified and returned.
 * @param {object} b - The source of properties.
 * @returns {object} a
 *
 * Adapted merge() in dotparser.js
 */
function merge(a, b) {
  if (!a) {
    a = {};
  }

  if (b) {
    for (const name in b) {
      if (Object.prototype.hasOwnProperty.call(b, name)) {
        if (typeof b[name] === "object") {
          a[name] = merge(a[name], b[name]);
        } else {
          a[name] = b[name];
        }
      }
    }
  }
  return a;
}

/*
 * Defined network consists of two sub-networks:
 *
 * - 1-2-3-4
 * - 11-12-13-14
 *
 * For reference, this is the sample network of issue #1218
 */
function createSampleNetwork(expect, options) {
  const NumInitialNodes = 8;
  const NumInitialEdges = 6;

  const nodes = new DataSet([
    { id: 1, label: "1" },
    { id: 2, label: "2" },
    { id: 3, label: "3" },
    { id: 4, label: "4" },
    { id: 11, label: "11" },
    { id: 12, label: "12" },
    { id: 13, label: "13" },
    { id: 14, label: "14" },
  ]);
  const edges = new DataSet([
    { from: 1, to: 2, label: "1 to 2" },
    { from: 2, to: 3, label: "2 to 3" },
    { from: 3, to: 4, label: "3 to 4" },
    { from: 11, to: 12, label: "11 to 12" },
    { from: 12, to: 13, label: "12 to 13" },
    { from: 13, to: 14, label: "13 to 14" },
  ]);

  // create a network
  const container = document.getElementById("mynetwork");
  const data = {
    nodes: nodes,
    edges: edges,
  };

  const defaultOptions = {
    layout: {
      randomSeed: 8,
    },
    edges: {
      smooth: {
        type: "continuous", // avoid dynamic here, it adds extra hidden nodes
      },
    },
  };

  options = merge(defaultOptions, options);

  const network = new Network(container, data, options);

  assertNumNodes(expect, network, NumInitialNodes);
  assertNumEdges(expect, network, NumInitialEdges);

  return [network, data, NumInitialNodes, NumInitialEdges];
}

/*
 * Create a cluster for the dynamic data change cases.
 *
 * Works on the network created by createSampleNetwork().
 *
 * This is actually a pathological case; there are two separate sub-networks and
 * a cluster is made of two nodes, each from one of the sub-networks.
 */
function createCluster(network) {
  const clusterOptionsByData = {
    joinCondition: function (node) {
      if (node.id == 1 || node.id == 11) return true;
      return false;
    },
    clusterNodeProperties: { id: "c1", label: "c1" },
  };
  network.cluster(clusterOptionsByData);
}

// /*
//  * Display node/edge state, useful during debugging
//  *
//  * @remarks
//  * Useful for debugging
//  */
// function log(network) {
//   console.debug(Object.keys(network.body.nodes));
//   console.debug(network.body.nodeIndices);
//   console.debug(Object.keys(network.body.edges));
//   console.debug(network.body.edgeIndices);
// }

/*
 * Note that only the node and edges counts are asserted.
 * This might be done more thoroughly by explicitly checking the id's
 */
function assertNumNodes(expect, network, expectedPresent, expectedVisible) {
  if (expectedVisible === undefined) expectedVisible = expectedPresent;

  expect(
    Object.keys(network.body.nodes).length,
    "Total number of nodes does not match",
  ).toBe(expectedPresent);
  expect(
    network.body.nodeIndices.length,
    "Number of visible nodes does not match",
  ).toBe(expectedVisible);
}

/*
 * Comment at assertNumNodes() also applies.
 */
function assertNumEdges(expect, network, expectedPresent, expectedVisible) {
  if (expectedVisible === undefined) expectedVisible = expectedPresent;

  expect(
    Object.keys(network.body.edges).length,
    "Total number of edges does not match",
  ).toBe(expectedPresent);
  expect(
    network.body.edgeIndices.length,
    "Number of visible edges does not match",
  ).toBe(expectedVisible);
}

function assertEdgeLabels(
  expect,
  network,
  originalEdgesDataSet,
  assertMessagePrefix,
) {
  const originalIds = originalEdgesDataSet.getIds();

  for (let index = 0; index < originalIds.length; index++) {
    const id = originalIds[index];
    const expectedOriginalEdge = originalEdgesDataSet.get(id);
    const currentNetworkEdge = network.body.edges[id];

    expect(
      currentNetworkEdge.options.label,
      assertMessagePrefix +
        " - current edge labels do not match the original edge labels",
    ).toBe(expectedOriginalEdge.label);
  }
}

/*
 * Check if the font options haven't changed.
 *
 * This is to guard against future code changes; a lot of the code deals with particular properties of
 * the font options.
 * If any assertion fails here, all code in Network handling fonts should be checked.
 */
function checkFontProperties(expect, fontItem, checkStrict = true) {
  const knownProperties = [
    "color",
    "size",
    "face",
    "background",
    "strokeWidth",
    "strokeColor",
    "align",
    "multi",
    "vadjust",
    "bold",
    "boldital",
    "ital",
    "mono",
  ];

  // All properties in fontItem should be known
  for (const prop in fontItem) {
    if (prop === "__type__") continue; // Skip special field in options definition
    if (!Object.prototype.hasOwnProperty.call(fontItem, prop)) continue;
    expect(knownProperties, "Unknown font option '" + prop + "'").toContain(
      prop,
    );
  }

  if (!checkStrict) return;

  // All known properties should be present
  const keys = Object.keys(fontItem);
  for (const prop of knownProperties) {
    expect(keys, "Missing known font option '" + prop + "'").toContain(prop);
  }
}

describe("Network", function () {
  let cleanupCanvasMock;
  let container;

  beforeAll(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    container = document.getElementById("mynetwork");
  });

  afterAll(function () {
    cleanupCanvasMock();
  });

  /////////////////////////////////////////////////////
  // Local helper methods for Edge and Node testing
  /////////////////////////////////////////////////////

  /*
   * Simplify network creation for local tests
   */
  function createNetwork(expect, options) {
    const [network] = createSampleNetwork(expect, options);

    return network;
  }

  function firstNode(network) {
    for (const id in network.body.nodes) {
      if (Object.prototype.hasOwnProperty.call(network.body.nodes, id)) {
        return network.body.nodes[id];
      }
    }

    return undefined;
  }

  function firstEdge(network) {
    for (const id in network.body.edges) {
      if (Object.prototype.hasOwnProperty.call(network.body.edges, id)) {
        return network.body.edges[id];
      }
    }

    return undefined;
  }

  function checkChooserValues(expect, item, chooser, labelChooser) {
    if (chooser === "function") {
      expect(typeof item.chooser).toBe("function");
    } else {
      expect(item.chooser).toBe(chooser);
    }

    if (labelChooser === "function") {
      expect(typeof item.labelModule.fontOptions.chooser).toBe("function");
    } else {
      expect(item.labelModule.fontOptions.chooser).toBe(labelChooser);
    }
  }

  /////////////////////////////////////////////////////
  // End Local helper methods for Edge and Node testing
  /////////////////////////////////////////////////////

  /*
   * Helper function for clustering
   */
  function clusterTo(network, clusterId, nodeList, allowSingle) {
    const options = {
      joinCondition: function (node) {
        return nodeList.indexOf(node.id) !== -1;
      },
      clusterNodeProperties: {
        id: clusterId,
        label: clusterId,
      },
    };

    if (allowSingle === true) {
      options.clusterNodeProperties.allowSingleNodeCluster = true;
    }

    network.cluster(options);
  }

  /**
   * This is a fix on one issue (#3543), but in fact **all* options for all API calls should
   * remain unchanged.
   * TODO: extend test for all API calls with options, see #3548
   */
  it("does not change the options object passed to fit()", function ({
    expect,
  }) {
    const [network] = createSampleNetwork(expect, {});
    const options = {};
    network.fit(options);

    // options should still be empty
    for (const prop in options) {
      if (Object.prototype.hasOwnProperty.call(options, prop)) {
        expect(
          options,
          "No properties should be present in options, detected property: " +
            prop,
        ).not.toHaveProperty(prop);
      }
    }
  });

  it("ignores box borderRadius in getBoundingBox() and fit()", function ({
    expect,
  }) {
    const nodes = new DataSet([
      { id: 1, x: -300, y: 0 },
      { id: 2, x: 500, y: 100 },
    ]);
    const network = new Network(
      container,
      { nodes, edges: [] },
      { physics: false, nodes: { shape: "box" } },
    );

    const canvas = network.canvas.frame.canvas;
    try {
      // Give the canvas a viewport so fit() computes the zoom.
      Object.defineProperties(canvas, {
        clientWidth: { value: 400, configurable: true },
        clientHeight: { value: 300, configurable: true },
      });

      const fitWithRadius = (borderRadius) => {
        nodes.update({ id: 1, shapeProperties: { borderRadius } });
        network.fit();
        return {
          bounds: { ...network.getBoundingBox(1) },
          scale: network.getScale(),
          position: network.getViewPosition(),
        };
      };

      const square = fitWithRadius(0);
      expect(square.scale).toBeLessThan(1);
      expect(fitWithRadius(100)).toStrictEqual(square);
    } finally {
      delete canvas.clientWidth;
      delete canvas.clientHeight;
      network.destroy();
    }
  });

  it("does not crash when dataChanged is triggered when setting options on first initialization", function ({
    expect,
  }) {
    expect.hasAssertions();

    // The init should succeed without an error thrown.
    let options = {
      nodes: {
        physics: false, // any value here triggered the error
      },
    };
    createSampleNetwork(expect, options);

    // Do the other values as well that can cause this./
    // 'any values' applies here as well, expecting no throw
    options = { edges: { physics: false } };
    createSampleNetwork(expect, options);

    options = { nodes: { hidden: false } };
    createSampleNetwork(expect, options);

    options = { edges: { hidden: false } };
    createSampleNetwork(expect, options);
  });

  it("pans the view in addEdgeMode after dragging a node", function ({
    expect,
  }) {
    const network = new Network(
      container,
      { nodes: [{ id: 1, x: 0, y: 0, shape: "dot" }], edges: [] },
      { physics: false },
    );

    function drag(from, to) {
      const events = network.body.eventListeners;
      events.onTouch({ center: from });
      events.onDragStart({ center: from, srcEvent: {} });
      events.onDrag({ center: to, srcEvent: {} });
      events.onDragEnd({ center: to });
    }

    try {
      network.moveTo({ position: { x: 0, y: 0 }, scale: 1 });
      // Draw the node once for hit testing on the mock canvas.
      network.body.nodes[1].draw(network.canvas.getContext());
      drag({ x: 0, y: 0 }, { x: 20, y: 10 });
      expect(network.getPosition(1)).toStrictEqual({ x: 20, y: 10 });

      network.addEdgeMode();
      drag({ x: 100, y: 100 }, { x: 140, y: 85 });
      expect(network.getPosition(1)).toStrictEqual({ x: 20, y: 10 });
      expect(network.getViewPosition()).toStrictEqual({ x: -40, y: 15 });
    } finally {
      network.destroy();
    }
  });

  it("uses the node and edge fieldId for selection and live updates", function ({
    expect,
  }) {
    const nodes = new DataSet([{ "@id": 0, id: "other" }, { "@id": 2 }], {
      fieldId: "@id",
    });
    const edges = new DataSet([{ key: "a", from: 0, to: 2 }], {
      fieldId: "key",
    });
    const network = new Network(
      container,
      { nodes, edges },
      { physics: false },
    );
    try {
      network.selectNodes([0]);
      expect(network.getSelectedNodes()).toStrictEqual([0]);
      expect(network.getSelectedEdges()).toStrictEqual(["a"]);

      nodes.update({ "@id": 0, id: "changed", label: "zero" });
      edges.update({ key: "a", id: "other", label: "link" });
      expect(network.body.nodes[0].options.label).toBe("zero");
      expect(network.body.edges.a.options.label).toBe("link");
      expect(network.getConnectedEdges(0)).toStrictEqual(["a"]);
      expect(network.getConnectedNodes(2)).toStrictEqual([0]);
      expect(nodes.get(0).id).toBe("changed");
      expect(edges.get("a").id).toBe("other");

      edges.remove("a");
      nodes.add({ "@id": 3 });
      edges.add({ key: "b", from: 2, to: 3 });
      expect(network.getConnectedEdges(2)).toStrictEqual(["b"]);
      expect(nodes.get(3)).not.toHaveProperty("id");
      expect(edges.get("b")).not.toHaveProperty("id");

      // Even when id matches the key, parsing values must not change the source.
      nodes.add({ "@id": 4, id: 4, value: "2" });
      edges.add({ key: "c", id: "c", from: 2, to: 4, value: "3" });
      expect(nodes.get(4).value).toBe("2");
      expect(edges.get("c").value).toBe("3");
    } finally {
      network.destroy();
    }
  });

  it("stores positions by fieldId for nodes in a filtered DataView", function ({
    expect,
  }) {
    const nodes = new DataSet([{ key: "A" }, { key: "B" }], { fieldId: "key" });
    const view = new DataView(nodes, { filter: (node) => node.key === "A" });
    const network = new Network(container, { nodes: view }, { physics: false });
    try {
      network.moveNode("A", 12, 34);
      network.storePositions();
      expect(nodes.get()).toStrictEqual([
        { key: "A", x: 12, y: 34 },
        { key: "B" },
      ]);
    } finally {
      network.destroy();
      view.dispose();
    }
  });

  describe("manipulation with a custom fieldId", function () {
    let nodes, edges, network;

    beforeEach(function () {
      nodes = new DataSet([{ key: 1, id: "node" }, { key: 2 }], {
        fieldId: "key",
      });
      edges = new DataSet([{ link: 3, id: "edge", from: 1, to: 2 }], {
        fieldId: "link",
      });
      network = new Network(container, { nodes, edges }, { physics: false });
      return () => network.destroy();
    });

    function configure(callbacks) {
      network.setOptions({ manipulation: { enabled: false, ...callbacks } });
    }

    it("lets addNode override the generated id", function ({ expect }) {
      configure({ addNode: (node, save) => save({ ...node, key: 0 }) });
      network.addNodeMode();
      network.emit("click", { pointer: { canvas: { x: 0, y: 0 } } });
      expect(nodes.getIds()).toStrictEqual([1, 2, 0]);
    });

    for (const key of ["id", "fieldId"]) {
      it(`edits by ${key} without overwriting unrelated id fields`, function ({
        expect,
      }) {
        function updated(items, id) {
          const item = key === "fieldId" ? items.get(id) : { id };
          return { ...item, label: "updated" };
        }
        configure({
          editNode: ({ id }, save) => save(updated(nodes, id)),
          editEdge: {
            editWithoutDrag: ({ id }, save) => save(updated(edges, id)),
          },
        });
        network.selectNodes([1]);
        network.editNode();
        network.selectEdges([3]);
        network.editEdgeMode();
        expect(nodes.get()).toStrictEqual([
          { key: 1, id: "node", label: "updated" },
          { key: 2 },
        ]);
        expect(edges.get()).toStrictEqual([
          { link: 3, id: "edge", from: 1, to: 2, label: "updated" },
        ]);
      });
    }

    it("edits the selected edge when a view projects out the key", function ({
      expect,
    }) {
      edges.add({ link: "edge", from: 2, to: 1 });
      const view = new DataView(edges, { fields: ["id", "from", "to"] });
      try {
        network.setData({ nodes, edges: view });
        configure({
          editEdge: {
            editWithoutDrag: ({ id }, save) =>
              save({ ...view.get(id), label: "edited" }),
          },
        });
        network.selectEdges([3]);
        network.editEdgeMode();
        expect(edges.get(3).label).toBe("edited");
        expect(edges.get("edge")).toStrictEqual({
          link: "edge",
          from: 2,
          to: 1,
        });
      } finally {
        view.dispose();
      }
    });

    it("retains a string key when rendering parses a numeric value", function ({
      expect,
    }) {
      const data = new DataSet([{ value: "001" }], { fieldId: "value" });
      network.setData({ nodes: data });
      configure({
        editNode: (node, save) => save({ ...node, label: "edited" }),
      });
      network.selectNodes(["001"]);
      network.editNode();
      expect(data.getIds()).toStrictEqual(["001"]);
      expect(data.get("001").label).toBe("edited");
    });

    it("does not replace hidden fields with editor defaults", function ({
      expect,
    }) {
      nodes.update({ key: 1, label: "hidden", x: 23 });
      edges.update({ link: 3, label: "private" });
      const visibleNodes = new DataView(nodes, { fields: ["key"] });
      const visibleEdges = new DataView(edges, {
        fields: ["link", "from", "to"],
      });
      try {
        network.setData({ nodes: visibleNodes, edges: visibleEdges });
        const save = (data, done) => done(data);
        configure({ editNode: save, editEdge: { editWithoutDrag: save } });
        network.selectNodes([1]);
        network.editNode();
        network.selectEdges([3]);
        network.editEdgeMode();
        expect(nodes.get(1)).toMatchObject({ label: "hidden", x: 23 });
        expect(edges.get(3).label).toBe("private");
      } finally {
        visibleNodes.dispose();
        visibleEdges.dispose();
      }
    });

    it("follows the current DataView source and key", function ({ expect }) {
      const view = new DataView(edges);
      const next = new DataSet([{ ref: 0, from: 1, to: 2 }], {
        fieldId: "ref",
      });
      try {
        network.setData({ nodes, edges: view });
        view.setData(next);
        expect(network.getConnectedEdges(1)).toStrictEqual([0]);

        network.selectEdges([0]);
        network.deleteSelected();
        expect(next.length).toBe(0);
        expect(edges.getIds()).toStrictEqual([3]);
      } finally {
        view.dispose();
      }
    });

    it("accepts both ids and objects from delete callbacks", function ({
      expect,
    }) {
      nodes.add({ key: 0 });
      configure({
        deleteNode: ({ nodes, edges }, remove) =>
          remove({
            nodes: [{ id: nodes[0] }, nodes[1]],
            edges: edges.map((id) => ({ id })),
          }),
      });
      network.selectNodes([0, 1]);
      network.deleteSelected();
      expect(nodes.getIds()).toStrictEqual([2]);
      expect(edges.getIds()).toStrictEqual([]);
    });
  });

  it("can deal with null data", function ({ expect }) {
    // While we're at it, try out other silly values as well
    // All the following are wrong, but none should lead to a crash
    const awkwardData = [null, [1, 2, 3], 42, "meow"];

    const container = document.getElementById("mynetwork");

    for (let n = 0; n < awkwardData.length; ++n) {
      const network = new Network(container, awkwardData[n], {}); // Should not throw
      expect(network).toBeInstanceOf(Network);
    }
  });

  describe("selection after data removal", function () {
    it("keeps only surviving nodes and edges in the selection", function ({
      expect,
    }) {
      const [network, { nodes, edges }] = createSampleNetwork(expect, {
        physics: false,
      });
      try {
        const [first, second] = edges.getIds();
        network.setSelection(
          { nodes: [1, 11], edges: [first, second] },
          { highlightEdges: false },
        );
        let deselections = 0;
        network.on("deselectNode", () => deselections++);
        network.on("deselectEdge", () => deselections++);
        edges.remove(first);
        nodes.remove(1);
        expect(network.getSelection()).toStrictEqual({
          nodes: [11],
          edges: [second],
        });
        // The next pointer interaction should not report data removals as user deselections.
        network.selectionHandler.commitAndEmit({ x: 0, y: 0 }, {});
        expect(deselections).toBe(0);
      } finally {
        network.destroy();
      }
    });

    it("keeps the manipulation toolbar usable after deleting the selection", function ({
      expect,
    }) {
      const [network] = createSampleNetwork(expect, {
        physics: false,
        manipulation: true,
      });
      const container = document.getElementById("mynetwork");
      try {
        network.selectNodes([1]);
        network.enableEditMode();
        expect(container.querySelector(".vis-delete")).not.toBeNull();
        network.deleteSelected();
        expect(container.querySelector(".vis-delete")).toBeNull();
        expect(() => network.deleteSelected()).not.toThrow();
        expect(container.querySelector(".vis-add")).not.toBeNull();
      } finally {
        network.destroy();
      }
    });
  });

  describe("switching to the hierarchical layout", function () {
    // Physics would be turned on by the layout if it wasn't disabled here too.
    const hierarchical = (enabled) => ({
      layout: { hierarchical: { enabled } },
      physics: false,
    });

    const createLeveledNetwork = (container, smooth) =>
      new Network(
        container,
        {
          nodes: [
            { id: 1, level: 0 },
            { id: 2, level: 1 },
            { id: 3, level: 1 },
            { id: 4, level: 3 },
          ],
          edges: [
            { id: "1-2", from: 1, to: 2 },
            { id: "1-3", from: 1, to: 3 },
            { id: "3-4", from: 3, to: 4 },
          ].map((edge) => (smooth === undefined ? edge : { ...edge, smooth })),
        },
        { physics: false, layout: { randomSeed: 1 } },
      );

    const expectFreeSupportNodesInTheMiddle = (expect, network) => {
      Object.values(network.body.edges).forEach(({ edgeType, from, to }) => {
        if (edgeType.via !== undefined) {
          expect(edgeType.via.x).toBe((from.x + to.x) / 2);
          expect(edgeType.via.y).toBe((from.y + to.y) / 2);
          expect(edgeType.via.options.fixed).toMatchObject({
            x: false,
            y: false,
          });
        }
      });
    };

    it.for([
      { name: "default edges", smooth: undefined },
      { name: "smooth: true", smooth: true },
      { name: "dynamic edges", smooth: { enabled: true, type: "dynamic" } },
    ])(
      "places nodes with levels the same as with straight edges, $name",
      function ({ smooth }, { expect }) {
        const straight = createLeveledNetwork(container, false);
        const network = createLeveledNetwork(container, smooth);

        try {
          expect(network.body.nodes).toHaveProperty("edgeId:1-2");

          for (let i = 0; i < 2; ++i) {
            straight.setOptions(hierarchical(true));
            network.setOptions(hierarchical(true));

            expect(network.getPositions([1, 2, 3, 4])).toStrictEqual(
              straight.getPositions([1, 2, 3, 4]),
            );
            expectFreeSupportNodesInTheMiddle(expect, network);

            straight.setOptions(hierarchical(false));
            network.setOptions(hierarchical(false));
          }
        } finally {
          straight.destroy();
          network.destroy();
        }
      },
    );

    it("switches and restores dynamic curves for numeric edge IDs", function ({
      expect,
    }) {
      const network = createLeveledNetwork(container, false);

      try {
        network.body.data.edges.add({
          id: 0,
          from: 1,
          to: 4,
          smooth: { enabled: true, type: "dynamic" },
        });

        network.setOptions(hierarchical(true));
        expect(network.body.edges[0].options.smooth.type).toBe("horizontal");

        network.setOptions(hierarchical(false));
        expect(network.body.edges[0].options.smooth.type).toBe("dynamic");
      } finally {
        network.destroy();
      }
    });

    it("places clusters with a level the same as with straight edges", function ({
      expect,
    }) {
      const straight = createLeveledNetwork(container, false);
      const network = createLeveledNetwork(container);

      try {
        const [expected, actual] = [straight, network].map((instance) => {
          instance.cluster({
            joinCondition: ({ id }) => id === 3 || id === 4,
            clusterNodeProperties: { id: "cluster", level: 1 },
          });
          instance.setOptions(hierarchical(true));
          return instance.getPositions([1, 2, "cluster"]);
        });

        expect(actual).toStrictEqual(expected);
        expectFreeSupportNodesInTheMiddle(expect, network);
      } finally {
        straight.destroy();
        network.destroy();
      }
    });

    it("still throws if only some of the nodes have a level", function ({
      expect,
    }) {
      const network = createLeveledNetwork(container);

      try {
        network.body.data.nodes.add({ id: 5 });

        expect(() => network.setOptions(hierarchical(true))).toThrow(
          "levels have to be defined for all nodes",
        );
      } finally {
        network.destroy();
      }
    });
  });

  describe("Node", function () {
    it("has known font options", function ({ expect }) {
      expect.hasAssertions();

      const network = createNetwork(expect, {});
      checkFontProperties(expect, network.nodesHandler.defaultOptions.font);
      checkFontProperties(expect, allOptions.nodes.font);
      checkFontProperties(expect, configureOptions.nodes.font, false);
    });

    /**
     * NOTE: choosify tests of Node and Edge are parallel
     * TODO: consolidate this is necessary
     */
    it("properly handles choosify input", function ({ expect }) {
      expect.hasAssertions();

      // check defaults
      let options = {};
      let network = createNetwork(expect, options);
      checkChooserValues(expect, firstNode(network), true, true);

      // There's no point in checking invalid values here; these are detected by the options parser
      // and subsequently handled as missing input, thus assigned defaults

      // check various combinations of valid input

      options = { nodes: { chosen: false } };
      network = createNetwork(expect, options);
      checkChooserValues(expect, firstNode(network), false, false);

      options = { nodes: { chosen: { node: true, label: false } } };
      network = createNetwork(expect, options);
      checkChooserValues(expect, firstNode(network), true, false);

      options = {
        nodes: {
          chosen: {
            node: true,
            label: function () {},
          },
        },
      };
      network = createNetwork(expect, options);
      checkChooserValues(expect, firstNode(network), true, "function");

      options = {
        nodes: {
          chosen: {
            node: function () {},
            label: false,
          },
        },
      };
      network = createNetwork(expect, options);
      checkChooserValues(expect, firstNode(network), "function", false);
    });
  }); // Node

  describe("Edge", function () {
    it("keeps the default curved add-edge preview when controlEdgeStyle is not set", function ({
      expect,
    }) {
      const network = new Network(
        container,
        { nodes: [{ id: 1, x: 0, y: 0, shape: "dot" }], edges: [] },
        { physics: false, edges: { smooth: false } },
      );
      try {
        network.moveTo({ position: { x: 0, y: 0 }, scale: 1 });
        firstNode(network).draw(network.canvas.getContext());
        network.addEdgeMode();
        network.body.eventListeners.onTouch({ center: { x: 0, y: 0 } });
        network.body.eventListeners.onDrag({ center: { x: 80, y: 20 } });

        expect(firstEdge(network).options.smooth).toMatchObject({
          enabled: true,
          type: "continuous",
          roundness: 0.5,
        });
        expect(firstEdge(network).edgeType.getPoint(0.5)).not.toStrictEqual({
          x: 40,
          y: 10,
        });
      } finally {
        network.destroy();
      }
    });

    it("applies manipulation.controlEdgeStyle to the add-edge preview", function ({
      expect,
    }) {
      const network = new Network(
        container,
        { nodes: [{ id: 1, x: 0, y: 0, shape: "dot" }], edges: [] },
        {
          physics: false,
          manipulation: {
            enabled: false,
            controlEdgeStyle: {
              smooth: false,
              dashes: true,
              color: "#ff0000",
            },
          },
        },
      );
      try {
        network.moveTo({ position: { x: 0, y: 0 }, scale: 1 });
        firstNode(network).draw(network.canvas.getContext());
        network.addEdgeMode();
        network.body.eventListeners.onTouch({ center: { x: 0, y: 0 } });
        network.body.eventListeners.onDrag({ center: { x: 80, y: 20 } });

        const previewEdge = firstEdge(network);
        expect(previewEdge.edgeType.getPoint(0.5)).toStrictEqual({
          x: 40,
          y: 10,
        });
        expect(previewEdge.options.dashes).toBe(true);
        expect(previewEdge.options.color.color).toBe("#ff0000");
        expect(previewEdge.options.physics).toBe(false);
      } finally {
        network.destroy();
      }
    });

    it("cleans up dynamic control edges and their support nodes", function ({
      expect,
    }) {
      const network = new Network(
        container,
        { nodes: [{ id: 1, x: 0, y: 0, shape: "dot" }], edges: [] },
        {
          physics: false,
          manipulation: {
            enabled: false,
            controlEdgeStyle: {
              smooth: {
                enabled: true,
                type: "dynamic",
              },
            },
          },
        },
      );
      try {
        const listenersBefore = network.listeners(
          "_repositionBezierNodes",
        ).length;

        network.moveTo({ position: { x: 0, y: 0 }, scale: 1 });
        firstNode(network).draw(network.canvas.getContext());
        network.addEdgeMode();
        network.body.eventListeners.onTouch({ center: { x: 0, y: 0 } });
        network.body.eventListeners.onDrag({ center: { x: 80, y: 20 } });

        const previewEdge = firstEdge(network);
        const viaNodeId = "edgeId:" + previewEdge.id;
        expect(network.body.nodes[viaNodeId]).not.toBeUndefined();
        expect(network.listeners("_repositionBezierNodes").length).toBe(
          listenersBefore + 1,
        );

        network.disableEditMode();

        expect(network.body.edges[previewEdge.id]).toBeUndefined();
        expect(network.body.nodes[viaNodeId]).toBeUndefined();
        expect(network.listeners("_repositionBezierNodes").length).toBe(
          listenersBefore,
        );
      } finally {
        network.destroy();
      }
    });

    it("has known font options", function ({ expect }) {
      expect.hasAssertions();

      const network = createNetwork(expect, {});
      checkFontProperties(expect, network.edgesHandler.defaultOptions.font);
      checkFontProperties(expect, allOptions.edges.font);
      checkFontProperties(expect, configureOptions.edges.font, false);
    });

    /**
     * NOTE: choosify tests of Node and Edge are parallel
     * TODO: consolidate this is necessary
     */
    it("properly handles choosify input", function ({ expect }) {
      expect.hasAssertions();

      // check defaults
      let options = {};
      let network = createNetwork(expect, options);
      checkChooserValues(expect, firstEdge(network), true, true);

      // There's no point in checking invalid values here; these are detected by the options parser
      // and subsequently handled as missing input, thus assigned defaults

      // check various combinations of valid input

      options = { edges: { chosen: false } };
      network = createNetwork(expect, options);
      checkChooserValues(expect, firstEdge(network), false, false);

      options = { edges: { chosen: { edge: true, label: false } } };
      network = createNetwork(expect, options);
      checkChooserValues(expect, firstEdge(network), true, false);

      options = {
        edges: {
          chosen: {
            edge: true,
            label: function () {},
          },
        },
      };
      network = createNetwork(expect, options);
      checkChooserValues(expect, firstEdge(network), true, "function");

      options = {
        edges: {
          chosen: {
            edge: function () {},
            label: false,
          },
        },
      };
      network = createNetwork(expect, options);
      checkChooserValues(expect, firstEdge(network), "function", false);
    });

    /*
     * Support routine for next unit test
     */
    function createDataforColorChange() {
      const nodes = new DataSet([
        { id: 1, label: "Node 1" }, // group:'Group1'},
        { id: 2, label: "Node 2", group: "Group2" },
        { id: 3, label: "Node 3" },
      ]);

      // create an array with edges
      const edges = new DataSet([
        { id: 1, from: 1, to: 2 },
        { id: 2, from: 1, to: 3, color: { inherit: "to" } },
        { id: 3, from: 3, to: 3, color: { color: "#00FF00" } },
        { id: 4, from: 2, to: 3, color: { inherit: "from" } },
      ]);

      const data = {
        nodes: nodes,
        edges: edges,
      };

      return data;
    }

    /**
     * Unit test for fix of #3350
     *
     * The issue is that changing color options is not registered in the nodes.
     * We test the updates the color options in the general edges options here.
     */
    it("sets inherit color option for edges on call to Network.setOptions()", function ({
      expect,
    }) {
      const container = document.getElementById("mynetwork");
      const data = createDataforColorChange();

      const options = {
        edges: { color: { inherit: "to" } },
      };

      // Test passing options on init.
      let network = new Network(container, data, options);
      let edges = network.body.edges;
      expect(edges[1].options.color.inherit).toBe("to"); // new default
      expect(edges[2].options.color.inherit).toBe("to"); // set in edge
      expect(edges[3].options.color.inherit).toBe(false); // has explicit color
      expect(edges[4].options.color.inherit).toBe("from"); // set in edge

      // Sanity check: colors should still be defaults
      expect(edges[1].options.color.color).toBe(
        network.edgesHandler.options.color.color,
      );

      // Override the color value - inherit returns to default
      network.setOptions({ edges: { color: {} } });
      expect(edges[1].options.color.inherit).toBe("from"); // default
      expect(edges[2].options.color.inherit).toBe("to"); // set in edge
      expect(edges[3].options.color.inherit).toBe(false); // has explicit color
      expect(edges[4].options.color.inherit).toBe("from"); // set in edge

      // Check no options
      network = new Network(container, data, {});
      edges = network.body.edges;
      expect(edges[1].options.color.inherit).toBe("from"); // default
      expect(edges[2].options.color.inherit).toBe("to"); // set in edge
      expect(edges[3].options.color.inherit).toBe(false); // has explicit color
      expect(edges[4].options.color.inherit).toBe("from"); // set in edge

      // Set new value
      network.setOptions(options);
      expect(edges[1].options.color.inherit).toBe("to");
      expect(edges[2].options.color.inherit).toBe("to"); // set in edge
      expect(edges[3].options.color.inherit).toBe(false); // has explicit color
      expect(edges[4].options.color.inherit).toBe("from"); // set in edge

      /*
    // Useful for debugging
    console.log('===================================');
    console.log(edges[1].options.color);
    console.log(edges[1].options.color.__proto__);
    console.log(edges[1].options);
    console.log(edges[1].options.__proto__);
    console.log(edges[1].edgeOptions);
*/
    });

    describe("labelPosition", function () {
      /**
       * Two nodes on a horizontal line and three straight edges between them,
       * one of them running the other way.
       * @returns {object} data for a network
       */
      function createData() {
        return {
          nodes: new DataSet([
            { id: 1, x: 0, y: 0 },
            { id: 2, x: 300, y: 0 },
          ]),
          edges: new DataSet([
            { id: "a", from: 1, to: 2, label: "a" },
            { id: "b", from: 1, to: 2, label: "b", labelPosition: 0.75 },
            { id: "c", from: 2, to: 1, label: "c" },
          ]),
        };
      }
      const options = { physics: false, edges: { smooth: false } };
      const labelX = (edge) =>
        edge._getLabelPoint(edge.edgeType.getViaNode()).x;

      it("defaults to the middle of the edge", function ({ expect }) {
        const network = new Network(
          document.getElementById("mynetwork"),
          createData(),
          options,
        );
        const edges = network.body.edges;
        expect(edges.a.options.labelPosition).toBe(0.5);
        expect(labelX(edges.a)).toBe(150);
      });

      it("is measured from the from end, per edge and globally", function ({
        expect,
      }) {
        const network = new Network(
          document.getElementById("mynetwork"),
          createData(),
          { ...options, edges: { ...options.edges, labelPosition: 0.25 } },
        );
        const edges = network.body.edges;
        expect(labelX(edges.a)).toBe(75); // global
        expect(labelX(edges.b)).toBe(225); // own value wins
        expect(labelX(edges.c)).toBe(225); // 0.25 from its from end, node 2

        network.setOptions({ edges: { labelPosition: 0.1 } });
        expect(labelX(edges.a)).toBe(30);
        expect(labelX(edges.b)).toBe(225);
      });

      it("goes back to the global value when set to null", function ({
        expect,
      }) {
        const data = createData();
        const network = new Network(
          document.getElementById("mynetwork"),
          data,
          {
            ...options,
            edges: { ...options.edges, labelPosition: 0.2 },
          },
        );
        data.edges.update({ id: "b", labelPosition: null });
        expect(labelX(network.body.edges.b)).toBe(60);
      });

      it("is clamped to the edge and ignores invalid values", function ({
        expect,
      }) {
        const data = createData();
        const network = new Network(
          document.getElementById("mynetwork"),
          data,
          options,
        );
        const edges = network.body.edges;
        data.edges.update({ id: "a", labelPosition: 1.5 });
        expect(labelX(edges.a)).toBe(300);
        data.edges.update({ id: "a", labelPosition: -1 });
        expect(labelX(edges.a)).toBe(0);

        const error = console.error;
        const logged = [];
        console.error = (msg) => logged.push(msg);
        try {
          data.edges.update({ id: "b", labelPosition: "start" });
        } finally {
          console.error = error;
        }
        expect(logged).toStrictEqual(["labelPosition is not a valid number"]);
        expect(labelX(edges.b)).toBe(150); // back to the default
      });

      it("moves the label's box and the point hit-testing uses", function ({
        expect,
      }) {
        const network = new Network(
          document.getElementById("mynetwork"),
          createData(),
          { ...options, edges: { ...options.edges, labelPosition: 0.25 } },
        );
        const edge = network.body.edges.a;
        const ctx = network.canvas.getContext();
        edge.labelModule.getTextSize(ctx, false, false);
        edge._getRotation(ctx); // the call drawLabel makes to size the label
        const size = edge.labelModule.getSize();
        expect(size.left + size.width / 2).toBeCloseTo(75, 9);
        // getItemsOnPoint() measures clicks and hovers from this point
        expect(edge._getRotation().x).toBe(75);
      });
    });

    it("sets inherit color option for specific edge", function ({ expect }) {
      const container = document.getElementById("mynetwork");
      const data = createDataforColorChange();

      // Check no options
      const network = new Network(container, data, {});
      const edges = network.body.edges;
      expect(edges[1].options.color.inherit).toBe("from"); // default
      expect(edges[2].options.color.inherit).toBe("to"); // set in edge
      expect(edges[3].options.color.inherit).toBe(false); // has explicit color
      expect(edges[4].options.color.inherit).toBe("from"); // set in edge

      // Set new value
      data.edges.update({ id: 1, color: { inherit: "to" } });
      expect(edges[1].options.color.inherit).toBe("to"); // Only this changed
      expect(edges[2].options.color.inherit).toBe("to");
      expect(edges[3].options.color.inherit).toBe(false); // has explicit color
      expect(edges[4].options.color.inherit).toBe("from");
    });

    /**
     * Perhaps TODO: add unit test for passing string value for color option
     */
    it("sets color value for edges on call to Network.setOptions()", function ({
      expect,
    }) {
      const container = document.getElementById("mynetwork");
      const data = createDataforColorChange();

      const defaultColor = "#848484"; // From defaults
      const color = "#FF0000";

      const options = {
        edges: { color: { color: color } },
      };

      // Test passing options on init.
      let network = new Network(container, data, options);
      let edges = network.body.edges;
      expect(edges[1].options.color.color).toBe(color);
      expect(edges[1].options.color.inherit).toBe(false); // Explicit color, so no inherit
      expect(edges[2].options.color.color).toBe(color);
      expect(edges[2].options.color.inherit).toBe("to"); // Local value overrides! (bug according to docs)
      expect(edges[3].options.color.color).not.toBe(color); // Has own value
      expect(edges[3].options.color.inherit).toBe(false); // Explicit color, so no inherit
      expect(edges[4].options.color.color).toBe(color);

      // Override the color value - all should return to default
      network.setOptions({ edges: { color: {} } });
      expect(edges[1].options.color.color).toBe(defaultColor);
      expect(edges[1].options.color.inherit).toBe("from");
      expect(edges[2].options.color.color).toBe(defaultColor);
      expect(edges[3].options.color.color).not.toBe(color); // Has own value
      expect(edges[4].options.color.color).toBe(defaultColor);

      // Check no options
      network = new Network(container, data, {});
      edges = network.body.edges;
      // At this point, color has not changed yet
      expect(edges[1].options.color.color).toBe(defaultColor);
      expect(edges[1].options.color.highlight).toBe(defaultColor);
      expect(edges[1].options.color.inherit).toBe("from");
      expect(edges[3].options.color.color).not.toBe(color); // Has own value

      // Set new Value
      network.setOptions(options);
      expect(edges[1].options.color.color).toBe(color);
      expect(edges[1].options.color.highlight).toBe(defaultColor); // Should not be changed
      expect(edges[1].options.color.inherit).toBe(false); // Explicit color, so no inherit
      expect(edges[2].options.color.color).toBe(color);
      expect(edges[3].options.color.color).not.toBe(color); // Has own value
      expect(edges[4].options.color.color).toBe(color);
    });

    /**
     * Unit test for fix of #3500
     * Checking to make sure edges that become unconnected due to node removal get reconnected
     */
    it("has reconnected edges (problems since mocha 4)", function ({ expect }) {
      const node1 = { id: 1, label: "test1" };
      const node2 = { id: 2, label: "test2" };
      const nodes = new DataSet([node1, node2]);

      const edge = { id: 1, from: 1, to: 2 };
      const edges = new DataSet([edge]);

      const data = {
        nodes: nodes,
        edges: edges,
      };

      const container = document.getElementById("mynetwork");
      const network = new Network(container, data);

      try {
        //remove node causing edge to become disconnected
        nodes.remove(node2.id);

        let foundEdge = network.body.edges[edge.id];

        expect(foundEdge, "edge is still in state cache").toBeUndefined();

        //add node back reconnecting edge
        nodes.add(node2);

        foundEdge = network.body.edges[edge.id];

        expect(
          foundEdge,
          "edge is missing from state cache",
        ).not.toBeUndefined();
      } finally {
        network.destroy();
      }
    });
  }); // Edge

  describe("Clustering", function () {
    afterEach(async () => {
      await new Promise((resolve) => void setTimeout(resolve, 1_000));
    });

    it("properly handles options allowSingleNodeCluster", function ({
      expect,
    }) {
      const sampleNetwork = createSampleNetwork(expect);
      const [network, data] = sampleNetwork;
      let [, , numNodes, numEdges] = sampleNetwork;
      data.edges.update({ from: 1, to: 11 });
      numEdges += 1;
      assertNumNodes(expect, network, numNodes);
      assertNumEdges(expect, network, numEdges);

      clusterTo(network, "c1", [3, 4]);
      numNodes += 1; // A clustering node is now hiding two nodes
      numEdges += 1; // One clustering edges now hiding two edges
      assertNumNodes(expect, network, numNodes, numNodes - 2);
      assertNumEdges(expect, network, numEdges, numEdges - 2);

      // Cluster of single node should fail, because by default allowSingleNodeCluster == false
      clusterTo(network, "c2", [14]);
      assertNumNodes(expect, network, numNodes, numNodes - 2); // Nothing changed
      assertNumEdges(expect, network, numEdges, numEdges - 2);
      expect(network.body.nodes["c2"]).toBeUndefined(); // Cluster not created

      // Redo with allowSingleNodeCluster == true
      clusterTo(network, "c2", [14], true);
      numNodes += 1;
      numEdges += 1;
      assertNumNodes(expect, network, numNodes, numNodes - 3);
      assertNumEdges(expect, network, numEdges, numEdges - 3);
      expect(network.body.nodes["c2"]).not.toBeUndefined(); // Cluster created

      // allowSingleNodeCluster: true with two nodes
      // removing one clustered node should retain cluster
      clusterTo(network, "c3", [11, 12], true);
      numNodes += 1; // Added cluster
      numEdges += 2;
      assertNumNodes(expect, network, numNodes, 6);
      assertNumEdges(expect, network, numEdges, 5);

      data.nodes.remove(12);
      expect(network.body.nodes["c3"]).not.toBeUndefined(); // Cluster should still be present
      numNodes -= 1; // removed node
      numEdges -= 3; // cluster edge C3-13 should be removed
      assertNumNodes(expect, network, numNodes, 6);
      assertNumEdges(expect, network, numEdges, 4);
    });

    it("removes nested clusters with allowSingleNodeCluster === true", function ({
      expect,
    }) {
      const sampleNetwork = createSampleNetwork(expect);
      const [network, data] = sampleNetwork;
      let [, , numNodes, numEdges] = sampleNetwork;
      // Create a chain of nested clusters, three deep
      clusterTo(network, "c1", [4], true);
      clusterTo(network, "c2", ["c1"], true);
      clusterTo(network, "c3", ["c2"], true);
      numNodes += 3;
      numEdges += 3;
      assertNumNodes(expect, network, numNodes, numNodes - 3);
      assertNumEdges(expect, network, numEdges, numEdges - 3);
      expect(network.body.nodes["c1"]).not.toBeUndefined();
      expect(network.body.nodes["c2"]).not.toBeUndefined();
      expect(network.body.nodes["c3"]).not.toBeUndefined();

      // The whole chain should be removed when the bottom-most node is deleted
      data.nodes.remove(4);
      numNodes -= 4;
      numEdges -= 4;
      assertNumNodes(expect, network, numNodes);
      assertNumEdges(expect, network, numEdges);
      expect(network.body.nodes["c1"]).toBeUndefined();
      expect(network.body.nodes["c2"]).toBeUndefined();
      expect(network.body.nodes["c3"]).toBeUndefined();
    });

    /**
     * Check on fix for #1218
     */
    it("connects a new edge to a clustering node instead of the clustered node", function ({
      expect,
    }) {
      expect.hasAssertions();

      const sampleNetwork = createSampleNetwork(expect);
      const [network, data] = sampleNetwork;
      let [, , numNodes, numEdges] = sampleNetwork;

      createCluster(network);
      numNodes += 1; // A clustering node is now hiding two nodes
      numEdges += 2; // Two clustering edges now hide two edges
      assertNumNodes(expect, network, numNodes, numNodes - 2);
      assertNumEdges(expect, network, numEdges, numEdges - 2);

      //console.log("Creating node 21")
      data.nodes.update([{ id: 21, label: "21" }]);
      numNodes += 1; // New unconnected node added
      assertNumNodes(expect, network, numNodes, numNodes - 2);
      assertNumEdges(expect, network, numEdges, numEdges - 2); // edges unchanged

      //console.log("Creating edge 21 pointing to 1");
      // '1' is part of the cluster so should
      // connect to cluster instead
      data.edges.update([{ from: 21, to: 1 }]);
      numEdges += 2; // A new clustering edge is hiding a new edge
      assertNumNodes(expect, network, numNodes, numNodes - 2); // nodes unchanged
      assertNumEdges(expect, network, numEdges, numEdges - 3);
    });

    /**
     * Check on fix for #1315
     */
    it("can uncluster a clustered node when a node is removed that has an edge to that cluster", function ({
      expect,
    }) {
      expect.hasAssertions();

      // NOTE: this block is same as previous test
      const sampleNetwork = createSampleNetwork(expect);
      const [network, data] = sampleNetwork;
      let [, , numNodes, numEdges] = sampleNetwork;

      createCluster(network);
      numNodes += 1; // A clustering node is now hiding two nodes
      numEdges += 2; // Two clustering edges now hide two edges
      assertNumNodes(expect, network, numNodes, numNodes - 2);
      assertNumEdges(expect, network, numEdges, numEdges - 2);
      // End block same as previous test

      //console.log("removing 12");
      data.nodes.remove(12);

      // NOTE:
      // At this particular point, there are still the two edges for node 12 in the edges DataSet.
      // If you want to do the delete correctly, these should also be deleted explictly from
      // the edges DataSet. In the Network instance, however, this.body.nodes and this.body.edges
      // should be correct, with the edges of 12 all cleared out.

      // 12 was connected to 11, which is clustered
      numNodes -= 1; // 12 removed, one less node
      numEdges -= 3; // clustering edge c1-12 and 2 edges of 12 gone
      assertNumNodes(expect, network, numNodes, numNodes - 2);
      assertNumEdges(expect, network, numEdges, numEdges - 1);

      //console.log("Unclustering c1");
      network.openCluster("c1");
      numNodes -= 1; // cluster node removed, one less node
      numEdges -= 1; // clustering edge gone, regular edge visible
      assertNumNodes(expect, network, numNodes, numNodes); // all are visible again
      assertNumEdges(expect, network, numEdges, numEdges); // all are visible again
    });

    /**
     * Check on fix for #1291
     */
    it("can remove a node inside a cluster and then open that cluster", function ({
      expect,
    }) {
      expect.hasAssertions();

      const sampleNetwork = createSampleNetwork(expect);
      const [network, data] = sampleNetwork;
      let [, , numNodes, numEdges] = sampleNetwork;

      const clusterOptionsByData = {
        joinCondition: function (node) {
          if (node.id == 1 || node.id == 2 || node.id == 3) return true;
          return false;
        },
        clusterNodeProperties: { id: "c1", label: "c1" },
      };

      network.cluster(clusterOptionsByData);
      numNodes += 1; // new cluster node
      numEdges += 1; // 1 cluster edge expected
      assertNumNodes(expect, network, numNodes, numNodes - 3); // 3 clustered nodes
      assertNumEdges(expect, network, numEdges, numEdges - 3); // 3 edges hidden

      //console.log("removing node 2, which is inside the cluster");
      data.nodes.remove(2);
      numNodes -= 1; // clustered node removed
      numEdges -= 2; // edges removed hidden in cluster
      assertNumNodes(expect, network, numNodes, numNodes - 2); // view doesn't change
      assertNumEdges(expect, network, numEdges, numEdges - 1); // view doesn't change

      //console.log("Unclustering c1");
      network.openCluster("c1");
      numNodes -= 1; // cluster node gone
      numEdges -= 1; // cluster edge gone
      assertNumNodes(expect, network, numNodes, numNodes); // all visible
      assertNumEdges(expect, network, numEdges, numEdges); // all visible

      //log(network);
    });

    /*
     * Helper function for setting up a graph for testing clusterByEdgeCount()
     */
    function createOutlierGraph() {
      // create an array with nodes
      const nodes = new DataSet([
        { id: 1, label: "1", group: "Group1" },
        { id: 2, label: "2", group: "Group2" },
        { id: 3, label: "3", group: "Group3" },
        { id: 4, label: "4", group: "Group4" },
        { id: 5, label: "5", group: "Group4" },
      ]);

      // create an array with edges
      const edges = new DataSet([
        { from: 1, to: 3 },
        { from: 1, to: 2 },
        { from: 2, to: 4 },
        { from: 2, to: 5 },
      ]);

      // create a network
      const container = document.getElementById("mynetwork");
      const data = {
        nodes: nodes,
        edges: edges,
      };
      const options = {
        groups: {
          Group1: { level: 1 },
          Group2: { level: 2 },
          Group3: { level: 3 },
          Group4: { level: 4 },
        },
      };

      const network = new Network(container, data, options);

      return network;
    }

    /**
     * Check on fix for #3367
     */
    it("correctly handles edge cases of clusterByEdgeCount()", function ({
      expect,
    }) {
      expect.hasAssertions();

      /*
       * Collect clustered id's
       *
       * All node id's in clustering nodes are collected into an array;
       * The results for all clusters are returned as an array.
       *
       * Ordering of output depends on the order in which they are defined
       * within nodes.clustering; strictly, speaking, the array and its items
       * are collections, so order should not matter.
       */
      const collectClusters = function (network) {
        const clusters = [];
        for (const n in network.body.nodes) {
          if (Object.prototype.hasOwnProperty.call(network.body.nodes, n)) {
            const node = network.body.nodes[n];
            if (node.containedNodes === undefined) continue; // clusters only

            // Collect id's of nodes in the cluster
            const nodes = [];
            for (const m in node.containedNodes) {
              if (
                Object.prototype.hasOwnProperty.call(node.containedNodes, m)
              ) {
                nodes.push(m);
              }
            }
            clusters.push(nodes);
          }
        }

        return clusters;
      };

      /*
       * Compare cluster data
       *
       * params are arrays of arrays of id's, e.g:
       *
       * [[1,3],[2,4]]
       *
       * Item arrays are the id's of nodes in a given cluster
       *
       * This comparison depends on the ordering; better
       * would be to treat the items and values as collections.
       */
      const compareClusterInfo = function (recieved, expected) {
        if (recieved.length !== expected.length) return false;

        for (let n = 0; n < recieved.length; ++n) {
          const itema = recieved[n];
          const itemb = expected[n];
          if (itema.length !== itemb.length) return false;

          for (let m = 0; m < itema.length; ++m) {
            if (itema[m] != itemb[m]) return false; // != because values can be string or number
          }
        }

        return true;
      };

      const assertJoinCondition = function (joinCondition, expected) {
        const network = createOutlierGraph();
        network.clusterOutliers({ joinCondition: joinCondition });
        const recieved = collectClusters(network);
        //console.log(recieved);

        expect(
          compareClusterInfo(recieved, expected),
          "recieved:" +
            JSON.stringify(recieved) +
            "; " +
            "expected: " +
            JSON.stringify(expected),
        ).toBe(true);
      };

      // Should cluster none:
      const joinNone_ = function () {
        return false;
      };

      // Should cluster 4 & 5:
      const joinLevel_ = function (n) {
        return n.level > 3;
      };

      assertJoinCondition(undefined, [
        [1, 3],
        [2, 4, 5],
      ]);
      assertJoinCondition(null, [
        [1, 3],
        [2, 4, 5],
      ]);
      assertJoinCondition(joinNone_, []);
      assertJoinCondition(joinLevel_, [[2, 4, 5]]);
    });

    ///////////////////////////////////////////////////////////////
    // Automatic opening of clusters due to dynamic data change
    ///////////////////////////////////////////////////////////////

    /*
     * Helper function, created nested clusters, three deep
     */
    function createNetwork1(expect) {
      const sampleNetwork = createSampleNetwork(expect);
      const [network, data] = sampleNetwork;
      let [, , numNodes, numEdges] = sampleNetwork;

      clusterTo(network, "c1", [3, 4]);
      numNodes += 1; // new cluster node
      numEdges += 1; // 1 cluster edge expected
      assertNumNodes(expect, network, numNodes, numNodes - 2); // 2 clustered nodes
      assertNumEdges(expect, network, numEdges, numEdges - 2); // 2 edges hidden

      clusterTo(network, "c2", [2, "c1"]);
      numNodes += 1; // new cluster node
      numEdges += 1; // 2 cluster edges expected
      assertNumNodes(expect, network, numNodes, numNodes - 4); // 4 clustered nodes, including c1
      assertNumEdges(expect, network, numEdges, numEdges - 4); // 4 edges hidden, including edge for c1

      clusterTo(network, "c3", [1, "c2"]);
      // Attempt at visualization: parentheses belong to the cluster one level above
      //                   c3
      //             (       -c2    )
      //                 (     -c1 )
      // 14-13-12-11   1  -2 (-3-4)
      numNodes += 1; // new cluster node
      numEdges += 0; // No new cluster edge expected
      assertNumNodes(expect, network, numNodes, numNodes - 6); // 6 clustered nodes, including c1 and c2
      assertNumEdges(expect, network, numEdges, numEdges - 5); // 5 edges hidden, including edges for c1 and c2

      return [network, data, numNodes, numEdges];
    }

    it("opens clusters automatically when nodes deleted", function ({
      expect,
    }) {
      expect.hasAssertions();

      let [network, data, numNodes, numEdges] = createSampleNetwork(expect);

      // Simple case: cluster of two nodes, delete one node
      clusterTo(network, "c1", [3, 4]);
      numNodes += 1; // new cluster node
      numEdges += 1; // 1 cluster edge expected
      assertNumNodes(expect, network, numNodes, numNodes - 2); // 2 clustered nodes
      assertNumEdges(expect, network, numEdges, numEdges - 2); // 2 edges hidden

      data.nodes.remove(4);
      numNodes -= 2; // deleting clustered node also removes cluster node
      numEdges -= 2; // cluster edge should also be removed
      assertNumNodes(expect, network, numNodes, numNodes);
      assertNumEdges(expect, network, numEdges, numEdges);

      // Extended case: nested nodes, three deep
      [network, data, numNodes, numEdges] = createNetwork1(expect);

      data.nodes.remove(4);
      //                   c3
      //             (       -c2 )
      // 14-13-12-11   1  (-2 -3)
      numNodes -= 2; // node removed, c1 also gone
      numEdges -= 2;
      assertNumNodes(expect, network, numNodes, numNodes - 4);
      assertNumEdges(expect, network, numEdges, numEdges - 3);

      data.nodes.remove(1);
      //               c2
      // 14-13-12-11 (2 -3)
      numNodes -= 2; // node removed, c3 also gone
      numEdges -= 2;
      assertNumNodes(expect, network, numNodes, numNodes - 2);
      assertNumEdges(expect, network, numEdges, numEdges - 1);

      data.nodes.remove(2);
      // 14-13-12-11 3
      numNodes -= 2; // node removed, c2 also gone
      numEdges -= 1;
      assertNumNodes(expect, network, numNodes); // All visible again
      assertNumEdges(expect, network, numEdges);

      // Same as previous step, but remove all the given nodes in one go
      // The result should be the same.
      [network, data, numNodes, numEdges] = createNetwork1(expect); // nested nodes, three deep
      data.nodes.remove([1, 2, 4]);
      // 14-13-12-11 3
      assertNumNodes(expect, network, 5);
      assertNumEdges(expect, network, 3);
    });

    ///////////////////////////////////////////////////////////////
    // Opening of clusters at various clustering depths
    ///////////////////////////////////////////////////////////////

    /**
     * Check correct opening of a single cluster.
     * This is the 'simple' case.
     */
    it("properly opens 1-level clusters", function ({ expect }) {
      expect.hasAssertions();

      let [network, data, numNodes, numEdges] = createSampleNetwork(expect);

      assertEdgeLabels(expect, network, data.edges, "New sample network");
      // Pedantic: make a cluster of everything
      clusterTo(network, "c1", [1, 2, 3, 4, 11, 12, 13, 14]);
      // c1(14-13-12-11 1-2-3-4)
      numNodes += 1;
      assertNumNodes(expect, network, numNodes, 1); // Just the clustering node visible
      assertNumEdges(expect, network, numEdges, 0); // No extra edges!

      network.clustering.openCluster("c1", {});
      numNodes -= 1;
      assertNumNodes(expect, network, numNodes, numNodes); // Expecting same as original
      assertNumEdges(expect, network, numEdges, numEdges);
      assertEdgeLabels(
        expect,
        network,
        data.edges,
        "c1(14-13-12-11 1-2-3-4) cluster opened",
      );

      // One external connection
      [network, data, numNodes, numEdges] = createSampleNetwork(expect);
      // 14-13-12-11 1-2-3-4
      clusterTo(network, "c1", [3, 4]);
      network.clustering.openCluster("c1", {});
      assertNumNodes(expect, network, numNodes, numNodes); // Expecting same as original
      assertNumEdges(expect, network, numEdges, numEdges);

      // Two external connections
      clusterTo(network, "c1", [2, 3]);
      network.clustering.openCluster("c1", {});
      assertNumNodes(expect, network, numNodes, numNodes); // Expecting same as original
      assertNumEdges(expect, network, numEdges, numEdges);
      assertEdgeLabels(expect, network, data.edges, "c1(3-4) cluster opened");

      // One external connection to cluster
      clusterTo(network, "c1", [1, 2]);
      clusterTo(network, "c2", [3, 4]);
      // 14-13-12-11 c1(1-2-)-c2(-3-4)
      network.clustering.openCluster("c1", {});
      // 14-13-12-11 1-2-c2(-3-4)
      numNodes += 1;
      numEdges += 1;
      assertNumNodes(expect, network, numNodes, numNodes - 2);
      assertNumEdges(expect, network, numEdges, numEdges - 2);

      // two external connections to clusters
      [network, data, numNodes, numEdges] = createSampleNetwork(expect);
      data.edges.update({
        from: 1,
        to: 11,
        label: "1 to 11",
      });
      numEdges += 1;
      assertNumNodes(expect, network, numNodes, numNodes);
      assertNumEdges(expect, network, numEdges, numEdges);
      assertEdgeLabels(
        expect,
        network,
        data.edges,
        "c1(1-2) c2(3-4) c1 cluster opened",
      );

      clusterTo(network, "c1", [1, 2]);
      // 14-13-12-11-c1(-1-2-)-3-4
      numNodes += 1;
      numEdges += 2;
      clusterTo(network, "c2", [3, 4]);
      // 14-13-12-11-c1(-1-2-)-c2(-3-4)
      // NOTE: clustering edges are hidden by clustering here!
      numNodes += 1;
      numEdges += 1;
      clusterTo(network, "c3", [11, 12]);
      // 14-13-c3(-12-11-)-c1(-1-2-)-c2(-3-4)
      numNodes += 1;
      numEdges += 2;
      assertNumNodes(expect, network, numNodes, numNodes - 6);
      assertNumEdges(expect, network, numEdges, numEdges - 8); // 6 regular edges hidden; also 2 clustering!!!!!

      network.clustering.openCluster("c1", {});
      numNodes -= 1;
      numEdges -= 2;
      // 14-13-c3(-12-11-)-1-2-c2(-3-4)
      assertNumNodes(expect, network, numNodes, numNodes - 4);
      assertNumEdges(expect, network, numEdges, numEdges - 5);
      assertEdgeLabels(
        expect,
        network,
        data.edges,
        "14-13-c3(-12-11-)-1-2-c2(-3-4) c1 cluster opened",
      );
    });

    /**
     * Check correct opening of nested clusters.
     * The test uses clustering three levels deep and opens the middle one.
     */
    it("properly opens clustered clusters", function ({ expect }) {
      expect.hasAssertions();

      let [network, data, numNodes, numEdges] = createSampleNetwork(expect);
      assertEdgeLabels(expect, network, data.edges, "New sample network");

      data.edges.update({ from: 1, to: 11, label: "1 to 11" });
      numEdges += 1;
      clusterTo(network, "c1", [3, 4]);
      clusterTo(network, "c2", [2, "c1"]);
      clusterTo(network, "c3", [1, "c2"]);
      // Attempt at visualization: parentheses belong to the cluster one level above
      //                  -c3
      //             (       -c2    )
      //                 (     -c1 )
      // 14-13-12-11  -1  -2 (-3-4)
      numNodes += 3;
      numEdges += 3;
      //console.log("numNodes: " + numNodes + "; numEdges: " + numEdges);
      assertNumNodes(expect, network, numNodes, numNodes - 6);
      assertNumEdges(expect, network, numEdges, numEdges - 6);

      // Open the middle cluster
      network.clustering.openCluster("c2", {});
      //                  -c3
      //             (         -c1 )
      // 14-13-12-11  -1  -2 (-3-4)
      numNodes -= 1;
      numEdges -= 1;
      assertNumNodes(expect, network, numNodes, numNodes - 5);
      assertNumEdges(expect, network, numEdges, numEdges - 5);
      assertEdgeLabels(
        expect,
        network,
        data.edges,
        "c2 clustered cluster opened",
      );

      //
      // Same, with one external connection to cluster
      //
      [network, data, numNodes, numEdges] = createSampleNetwork(expect);
      data.edges.update({ from: 1, to: 11, label: "1 to 11" });
      data.edges.update({ from: 2, to: 12, label: "2 to 12" });
      numEdges += 2;
      // 14-13-12-11-1-2-3-4
      //        |------|
      assertNumNodes(expect, network, numNodes);
      assertNumEdges(expect, network, numEdges);

      clusterTo(network, "c0", [11, 12]);
      clusterTo(network, "c1", [3, 4]);
      clusterTo(network, "c2", [2, "c1"]);
      clusterTo(network, "c3", [1, "c2"]);
      //                 +----------------+
      //                 |     c3         |
      //                 |   +----------+ |
      //                 |   |   c2     | |
      //       +-------+ |   |   +----+ | |
      //       |   c0  | |   |   | c1 | | |
      // 14-13-|-12-11-|-|-1-|-2-|-3-4| | |
      //       |  |    | |   | | +----+ | |
      //       +-------+ |   | |        | |
      //          |      |   +----------+ |
      //          |      |     |          |
      //          |      +----------------+
      //          |------------|
      //              (I)
      numNodes += 4;
      numEdges = 15;
      assertNumNodes(expect, network, numNodes, 4);
      assertNumEdges(expect, network, numEdges, 3); // (I) link 2-12 is combined into cluster edge for 11-1

      // Open the middle cluster
      network.clustering.openCluster("c2", {});
      //                 +--------------+
      //                 |    c3        |
      //                 |              |
      //       +-------+ |      +----+  |
      //       |   c0  | |      | c1 |  |
      // 14-13-|-12-11-|-|-1--2-|-3-4|  |
      //       |  |    | |    | +----+  |
      //       +-------+ |    |         |
      //          |      |    |         |
      //          |      +--------------+
      //          |-----------|
      //              (I)
      numNodes -= 1;
      numEdges -= 2;
      assertNumNodes(expect, network, numNodes, 4); // visibility doesn't change, cluster opened within cluster
      assertNumEdges(expect, network, numEdges, 3); // (I)
      assertEdgeLabels(
        expect,
        network,
        data.edges,
        "One external connection c2 middle clustered cluster opened",
      );

      // Open the top cluster
      network.clustering.openCluster("c3", {});
      //
      //       +-------+     +----+
      //       |   c0  |     | c1 |
      // 14-13-|-12-11-|-1-2-|-3-4|
      //       |  |    |   | +----+
      //       +-------+   |
      //          |        |
      //          |--------|
      //              (II)
      numNodes -= 1;
      numEdges = 12;
      assertNumNodes(expect, network, numNodes, 6); // visibility doesn't change, cluster opened within cluster
      assertNumEdges(expect, network, numEdges, 6); // (II) link 2-12 visible again
      assertEdgeLabels(
        expect,
        network,
        data.edges,
        "One external connection c3 top clustered cluster opened",
      );
    });
  }); // Clustering

  describe("on node.js", function () {
    it("should be running", function ({ expect }) {
      expect(container, "Container div not found").not.toBeNull(); // Container div not found

      // The following should now just plain succeed
      const [network] = createSampleNetwork(expect);

      expect(Object.keys(network.body.nodes)).toHaveLength(8);
      expect(Object.keys(network.body.edges)).toHaveLength(6);
    });

    describe("runs example", function () {
      function loadExample(
        nodes,
        edges,
        options,
        { disablePhysics = false } = {},
      ) {
        const container = document.getElementById("mynetwork");

        // create a network
        const data = {
          nodes: new DataSet(nodes),
          edges: new DataSet(edges),
        };

        if (disablePhysics) {
          // Avoid excessive processor time due to load.
          // We're just interested that the load itself is good
          options.physics = false;
        }

        return new Network(container, data, options);
      }

      it("basicUsage", function ({ expect }) {
        const network = loadExample(basicUsageNodes, basicUsageEdges, {});
        //console.log(Object.keys(network.body.edges));

        // Count in following also contains the helper nodes for dynamic edges
        expect(Object.keys(network.body.nodes)).toHaveLength(10);
        expect(Object.keys(network.body.edges)).toHaveLength(5);
      });

      it("WorlCup2014", function ({ expect }) {
        // This is a huge example (which is why it's tested here!), so it takes a long time to load.

        const network = loadExample(
          worldCup2014Nodes,
          worldCup2014Edges,
          {},
          { disablePhysics: true },
        );

        // Count in following also contains the helper nodes for dynamic edges
        expect(Object.keys(network.body.nodes)).toHaveLength(9964);
        expect(Object.keys(network.body.edges)).toHaveLength(9228);
      }, 15000);

      // This actually failed to load, added for this reason
      it("disassemblerExample", function ({ expect }) {
        const network = loadExample(
          disassemblerExampleNodes,
          disassemblerExampleEdges,
          disassemblerExampleOptions,
        );
        // console.log(Object.keys(network.body.nodes));
        // console.log(Object.keys(network.body.edges));

        // Count in following also contains the helper nodes for dynamic edges
        expect(Object.keys(network.body.nodes)).toHaveLength(9);
        expect(Object.keys(network.body.edges)).toHaveLength(14 - 3); // NB 3 edges in data not displayed
      });
    }); // runs example
  }); // on node.js
}); // Network
