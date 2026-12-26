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

      it("uses the global options for the rest of the local edge options", function () {
        const global = { scaling: { label: { enabled: true, min: 10 } } };
        createNetwork({ edges: global }, { scaling: { label } });
        expect(getFontSizes(network.body.edges)).to.deep.equal(sizesFrom10);
      });
    });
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
