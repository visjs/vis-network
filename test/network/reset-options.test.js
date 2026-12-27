import { DataSet } from "vis-data/esnext";
import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Resetting an option of one node or edge to null", function () {
  let cleanupCanvasMock;
  let data;
  let network;

  const createNetwork = function (options) {
    data = {
      nodes: new DataSet([{ id: 1 }, { id: 2 }]),
      edges: new DataSet([
        { id: 1, from: 1, to: 2 },
        { id: 2, from: 1, to: 2 },
      ]),
    };
    network = new Network(document.getElementById("mynetwork"), data, {
      physics: false,
      ...options,
    });
  };

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    network.destroy();
    cleanupCanvasMock();
  });

  // The options of an item inherit from the options for all items.
  const getOptions = function (type, id, option) {
    const copy = (object) => {
      const result = {};
      // oxlint-disable-next-line eslint/guard-for-in -- inherited ones are needed
      for (const key in object) {
        const value = object[key];
        result[key] = typeof value === "object" ? copy(value) : value;
      }
      return result;
    };
    return copy(network.body[type][id].options[option]);
  };

  const cases = [
    ["edges", "arrows", { to: { scaleFactor: 3 } }, { from: true }],
    ["edges", "endPointOffset", { from: 9 }, { from: 2, to: 2 }],
    ["edges", "selfReference", { size: 50 }, { size: 5, angle: 0 }],
    ["nodes", "icon", { size: 80 }, { size: 5, color: "red" }],
    ["nodes", "imagePadding", { top: 9 }, { top: 2, left: 2 }],
    ["nodes", "margin", { top: 9 }, { top: 2, left: 2 }],
    ["nodes", "shapeProperties", { borderRadius: 0 }, { borderRadius: 9 }],
  ];

  it.for(cases)(
    "goes back to the options for all %s: %s",
    function ([type, option, globalValue, value], { expect }) {
      createNetwork({ [type]: { [option]: globalValue } });
      const initial = getOptions(type, 1, option);
      data[type].update({ id: 1, [option]: value });
      expect(getOptions(type, 1, option)).not.toStrictEqual(initial);

      data[type].update({ id: 1, [option]: null });

      expect(getOptions(type, 1, option)).toStrictEqual(initial);
    },
  );

  it.for(cases)(
    "doesn't change the other %s afterwards: %s",
    function ([type, option, value], { expect }) {
      createNetwork();
      const initial = getOptions(type, 2, option);

      data[type].update({ id: 1, [option]: null });
      data[type].update({ id: 1, [option]: value });

      expect(getOptions(type, 1, option)).toMatchObject(value);
      expect(getOptions(type, 2, option)).toStrictEqual(initial);
    },
  );

  it("inherits a margin that is a number", function ({ expect }) {
    createNetwork({ nodes: { margin: 20 } });

    data.nodes.update({ id: 1, margin: 7 });
    data.nodes.update({ id: 1, margin: null });

    expect(network.body.nodes[1].options.margin).toBe(20);
  });
});
