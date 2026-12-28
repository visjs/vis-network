import { describe, it, vi } from "vitest";

import { Network } from "../lib/network/Network.js";
import { canvasMockify } from "./canvas-mock.js";

describe("Edge label alignment", function () {
  it("draws aligned labels at the midpoints of both opposite curves", function ({
    expect,
  }) {
    const cleanup = canvasMockify("<div id='mynetwork'></div>");
    const container = document.getElementById("mynetwork");
    const network = new Network(
      container,
      {
        nodes: [
          { id: 1, x: 200, y: 200 },
          { id: 2, x: 600, y: 200 },
        ],
        edges: [
          { id: "forward", from: 1, to: 2, label: "+" },
          { id: "reverse", from: 2, to: 1, label: "+" },
        ],
      },
      {
        layout: { improvedLayout: false },
        physics: false,
        edges: {
          font: { align: "middle", strokeWidth: 0 },
          smooth: { type: "curvedCW", roundness: 0.3 },
        },
      },
    );
    const ctx = document.createElement("canvas").getContext("2d");
    const translate = vi.spyOn(ctx, "translate");
    const fillText = vi.spyOn(ctx, "fillText");

    try {
      for (const id of ["forward", "reverse"]) {
        const edge = network.body.edges[id];
        const via = edge.edgeType.getViaNode();
        const midpoint = edge.edgeType.getPoint(0.5, via);

        translate.mockClear();
        fillText.mockClear();
        edge.drawLabel(ctx, via);

        expect(translate, id).toHaveBeenCalledExactlyOnceWith(
          midpoint.x,
          midpoint.y,
        );
        expect(fillText, id).toHaveBeenCalledOnce();
        expect(fillText.mock.calls[0][2], id).toBe(0);
      }
    } finally {
      translate.mockRestore();
      fillText.mockRestore();
      network.destroy();
      cleanup();
    }
  });
});
