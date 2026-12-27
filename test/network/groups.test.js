import { expect } from "chai";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Network groups", function () {
  beforeEach(function () {
    this.jsdom_global = canvasMockify("<div id='mynetwork'></div>");
    this.network = undefined;

    /**
     * Create a network with one node per group name.
     * @param {object} groups - The groups option.
     * @param {Array<number|string>} names - The group of each node.
     */
    this.createNetwork = (groups, names) => {
      this.network = new Network(
        document.getElementById("mynetwork"),
        { nodes: names.map((group, id) => ({ id, group })), edges: [] },
        { physics: false, groups },
      );
    };
    this.getStyles = () =>
      Object.values(this.network.body.nodes).map(
        ({ options: { shape, color } }) => `${shape} ${color.background}`,
      );
  });

  afterEach(function () {
    this.network.destroy();
    this.jsdom_global();
  });

  describe("numeric names", function () {
    it("apply the style of the group to nodes that use a number", function () {
      this.createNetwork(
        { 0: { shape: "box", color: "red" }, 1: { shape: "star" } },
        [0, "0", 1],
      );

      expect(this.getStyles()).to.deep.equal([
        "box red",
        "box red",
        "star #97C2FC",
      ]);
    });

    it("update the nodes when the group changes", function () {
      this.createNetwork({ 1: { shape: "box", color: "red" } }, [1]);
      this.network.setOptions({
        groups: { 1: { shape: "dot", color: "lime" } },
      });

      expect(this.getStyles()).to.deep.equal(["dot lime"]);
    });

    it("share a default group with the same name as a string", function () {
      this.createNetwork({}, [1, "1", 2]);

      const [one, oneAsString, two] = this.getStyles();
      expect(oneAsString).to.equal(one);
      expect(two).to.not.equal(one);
    });
  });

  describe("useDefaultGroups", function () {
    const groups = {
      a: { shape: "box", color: "red" },
      b: { shape: "star", color: { background: "lime" } },
    };
    const names = ["x", "a", "y", "z", "x"];
    const custom = ["box red", "box red", "star lime", "box red", "box red"];
    const defaults = [
      "ellipse #97C2FC",
      "box red",
      "ellipse #FFFF00",
      "ellipse #FB7E81",
      "ellipse #97C2FC",
    ];

    it("false cycles unknown groups through the custom groups", function () {
      this.createNetwork({ useDefaultGroups: false, ...groups }, names);

      expect(this.getStyles()).to.deep.equal(custom);
    });

    it("false works after the custom groups too", function () {
      this.createNetwork({ ...groups, useDefaultGroups: false }, names);

      expect(this.getStyles()).to.deep.equal(custom);
    });

    it("false falls back to the default groups without custom groups", function () {
      this.createNetwork({ useDefaultGroups: false }, ["x", "y"]);

      expect(this.getStyles()).to.deep.equal([
        "ellipse #97C2FC",
        "ellipse #FFFF00",
      ]);
    });

    for (const value of [undefined, true]) {
      it(`${value} uses the default groups`, function () {
        this.createNetwork(
          value === undefined ? groups : { useDefaultGroups: value, ...groups },
          names,
        );

        expect(this.getStyles()).to.deep.equal(defaults);
      });
    }
  });
});
