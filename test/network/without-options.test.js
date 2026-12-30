import { afterEach, beforeEach, describe, it, vi } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Network without options", function () {
  let cleanupCanvasMock;
  let network;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    vi.useFakeTimers();
  });

  afterEach(function () {
    network.destroy();
    vi.useRealTimers();
    cleanupCanvasMock();
  });

  it.for([{ options: undefined }, { options: null }, { options: {} }])(
    "stabilizes with $options as options",
    function ({ options }, { expect }) {
      network = new Network(
        document.getElementById("mynetwork"),
        { nodes: [{ id: 1 }, { id: 2 }], edges: [{ from: 1, to: 2 }] },
        options,
      );
      const stabilized = vi.fn();
      network.on("stabilizationIterationsDone", stabilized);

      vi.advanceTimersByTime(1_000);

      expect(stabilized).toHaveBeenCalledOnce();
    },
  );
});
