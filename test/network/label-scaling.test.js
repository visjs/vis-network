import { expect } from "chai";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Label scaling", function () {
  const values = [1, 3, 5];
  let cleanup;
  let network;

  beforeEach(function () {
    cleanup = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    network.destroy();
    cleanup();
  });

  /**
   * Create a network with the values 1, 3 and 5 for the nodes and the edges.
   * @param {object} options - Options for the network.
   * @param {object} itemOptions - Options for each node and edge.
   */
  function createNetwork(options, itemOptions = {}) {
    network = new Network(
      document.getElementById("mynetwork"),
      {
        nodes: values.map((value) => ({
          id: value,
          label: "node",
          value,
          ...structuredClone(itemOptions),
        })),
        edges: values.map((value) => ({
          id: value,
          from: value,
          to: 1,
          label: "edge",
          value,
          ...structuredClone(itemOptions),
        })),
      },
      { physics: false, ...options },
    );
  }

  const getFontSizes = (items) =>
    values.map((id) => items[id].options.font.size);

  [
    { label: true, sizes: [14, 22, 30], sizesFrom10: [10, 20, 30] },
    {
      label: { enabled: true },
      sizes: [14, 22, 30],
      sizesFrom10: [10, 20, 30],
    },
    { label: { max: 60 }, sizes: [14, 37, 60], sizesFrom10: [10, 35, 60] },
  ].forEach(({ label, sizes, sizesFrom10 }) => {
    describe(`with label: ${JSON.stringify(label)}`, function () {
      it("uses the defaults for the rest of the global options", function () {
        createNetwork({
          nodes: { scaling: { label } },
          edges: { scaling: { label } },
        });
        expect(getFontSizes(network.body.nodes)).to.deep.equal(sizes);
        expect(getFontSizes(network.body.edges)).to.deep.equal(sizes);
      });

      it("uses the global options for the rest of the local options", function () {
        const global = { scaling: { label: { enabled: true, min: 10 } } };
        createNetwork({ nodes: global, edges: global }, { scaling: { label } });
        expect(getFontSizes(network.body.nodes)).to.deep.equal(sizesFrom10);
        expect(getFontSizes(network.body.edges)).to.deep.equal(sizesFrom10);
      });

      it("uses the global options for the rest of the group options", function () {
        const global = { scaling: { label: { enabled: true, min: 10 } } };
        const groups = { a: { scaling: { label } } };
        const original = structuredClone(groups);
        createNetwork({ nodes: global, groups }, { group: "a" });
        expect(getFontSizes(network.body.nodes)).to.deep.equal(sizesFrom10);
        network.body.data.nodes.update({ id: 1, value: 5 });
        expect(network.body.nodes[1].options.font.size).to.equal(
          sizesFrom10[2],
        );
        expect(groups).to.deep.equal(original);
      });
    });
  });

  [
    {
      scaling: { customScalingFunction: null, min: null, label: null },
      max: 9,
    },
    { scaling: null, max: 8 },
  ].forEach(({ scaling, max }) => {
    it(`sets a node and an edge back to the global options with ${JSON.stringify(scaling)}`, function () {
      const global = {
        scaling: { min: 2, max: 8, label: { enabled: true, min: 10 } },
      };
      createNetwork({ nodes: global, edges: global });
      const local = {
        customScalingFunction: () => 0,
        min: 4,
        max: 9,
        label: { min: 20 },
      };

      [
        { type: "nodes", size: "size" },
        { type: "edges", size: "width" },
      ].forEach(({ type, size }) => {
        const items = network.body.data[type];
        items.update({ id: 5, scaling: local });
        const { options } = network.body[type][5];
        expect(options[size]).to.equal(4);
        expect(options.font.size).to.equal(20);

        items.update({ id: 5, scaling });
        expect(options.scaling.min).to.equal(2);
        expect(options.scaling.max).to.equal(max);
        expect(options.scaling.label.min).to.equal(10);
        expect(options[size]).to.equal(max);
        expect(options.font.size).to.equal(30);
      });
    });
  });

  it("sets an edge back after the global options were set back", function () {
    createNetwork({});
    network.setOptions({ edges: { scaling: null } });
    network.body.data.edges.update({
      id: 5,
      scaling: { customScalingFunction: null, max: null },
    });
    expect(network.body.edges[5].options.width).to.equal(15);
  });

  it("turns the label scaling of a group off together with the global one", function () {
    createNetwork(
      {
        nodes: { scaling: { label: true } },
        groups: { a: { scaling: { label: { max: 60 } } } },
      },
      { group: "a" },
    );
    expect(getFontSizes(network.body.nodes)).to.deep.equal([14, 37, 60]);
    network.setOptions({ nodes: { scaling: { label: false } } });
    network.body.data.nodes.update({ id: 3, value: 5 });
    expect(getFontSizes(network.body.nodes)).to.deep.equal([14, 37, 60]);
  });

  it("does not lose the global options with null", function () {
    createNetwork({ edges: { scaling: { min: null } } });
    const widths = values.map((id) => network.body.edges[id].options.width);
    expect(widths).to.deep.equal([0, 7.5, 15]);
  });

  it("applies changed global options to the existing nodes and edges", function () {
    createNetwork({});
    const scaling = { label: { drawThreshold: 1 } };
    network.setOptions({ nodes: { scaling }, edges: { scaling } });

    const { nodes, edges } = network.body;
    expect(nodes[1].options.scaling.label.drawThreshold).to.equal(1);
    expect(edges[1].options.scaling.label.drawThreshold).to.equal(1);
    expect(nodes[1].options.scaling.label.maxVisible).to.equal(30);
  });
});
