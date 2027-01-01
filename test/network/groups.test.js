import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Network groups with numeric names", function () {
  let cleanupCanvasMock;
  let network;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  /**
   * Create a network with one node per group name.
   * @param {object} groups - The groups option.
   * @param {Array<number|string>} names - The group of each node.
   */
  function createNetwork(groups, names) {
    network = new Network(
      document.getElementById("mynetwork"),
      { nodes: names.map((group, id) => ({ id, group })), edges: [] },
      { physics: false, groups },
    );
  }

  const getStyles = () =>
    Object.values(network.body.nodes).map(
      ({ options: { shape, color } }) => `${shape} ${color.background}`,
    );

  it("apply their style to nodes that use a number", function ({ expect }) {
    createNetwork({ 0: { shape: "box", color: "red" }, 1: { shape: "star" } }, [
      0,
      "0",
      1,
    ]);

    expect(getStyles()).toStrictEqual(["box red", "box red", "star #97C2FC"]);
  });

  it("update the nodes when they change", function ({ expect }) {
    createNetwork({ 1: { shape: "box", color: "red" } }, [1]);
    network.setOptions({ groups: { 1: { shape: "dot", color: "lime" } } });

    expect(getStyles()).toStrictEqual(["dot lime"]);
  });

  it("share a default group with the same name as a string", function ({
    expect,
  }) {
    createNetwork({}, [1, "1", 2]);

    const [one, oneAsString, two] = getStyles();
    expect(oneAsString).toBe(one);
    expect(two).not.toBe(one);
  });
});
