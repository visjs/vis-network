import { expect } from "chai";
import { DataSet } from "vis-data/esnext";

import { Network } from "../lib/network/Network.js";
import { canvasMockify } from "./canvas-mock.js";

describe("Node options and group options", function () {
  const groupOptions = {
    borderWidth: 5,
    color: "red",
    fixed: { x: true, y: true },
    physics: false,
    shape: "box",
  };
  const localOptions = {
    borderWidth: 1,
    color: "blue",
    fixed: false,
    physics: true,
    shape: "dot",
  };

  let cleanup: () => void;
  let network: any;
  let nodes: DataSet<any>;

  beforeEach(function () {
    cleanup = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    network.destroy();
    cleanup();
  });

  function createNetwork(node: object): void {
    nodes = new DataSet<any>([{ id: 1, group: "g", ...node }, { id: 2 }]);
    network = new Network(
      document.getElementById("mynetwork")!,
      { nodes, edges: [] },
      { groups: { g: groupOptions } },
    );
  }

  /**
   * Checks the options that are currently used to draw node 1.
   * @param expected - The expected options.
   */
  function expectOptions(expected: typeof localOptions): void {
    const { options, shape } = network.body.nodes[1];
    expect({
      borderWidth: options.borderWidth,
      color: options.color.background,
      fixed: options.fixed.x,
      physics: options.physics,
      shape: options.shape,
    }).to.deep.equal(expected);
    expect(shape.constructor.name.toLowerCase()).to.equal(expected.shape);
  }

  const changes: [string, () => void][] = [
    ["another option is updated", () => nodes.update({ id: 1, label: "A" })],
    ["the positions are stored", () => network.storePositions()],
    ["any node has a value", () => nodes.update({ id: 2, value: 1 })],
    [
      "the default font is changed",
      () => network.setOptions({ nodes: { font: { size: 20 } } }),
    ],
    ["the group is changed", () => nodes.update({ id: 1, group: "other" })],
    [
      "the groups are changed",
      () => network.setOptions({ groups: { g: { ...groupOptions, size: 9 } } }),
    ],
  ];

  for (const [name, change] of changes) {
    it(`keeps the options of the node when ${name}`, function () {
      createNetwork(localOptions);
      expectOptions(localOptions);
      change();
      expectOptions(localOptions);
    });
  }

  it("uses the options of the group for the rest", function () {
    createNetwork({ borderWidth: 1 });
    nodes.update({ id: 1, label: "A" });
    expectOptions({ ...groupOptions, fixed: true, borderWidth: 1 });
  });

  it("goes back to the options of the group when they are set to null", function () {
    createNetwork(localOptions);
    nodes.update({
      id: 1,
      borderWidth: null,
      color: null,
      physics: null,
      shape: null,
    });
    expectOptions({ ...groupOptions, fixed: false });
  });

  it("uses new options of the group", function () {
    createNetwork({});
    network.setOptions({ groups: { g: { ...groupOptions, borderWidth: 7 } } });
    expectOptions({ ...groupOptions, fixed: true, borderWidth: 7 });
  });
});
