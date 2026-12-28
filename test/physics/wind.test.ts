import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("wind", function (): void {
  let cleanupCanvasMock: () => void;
  let container: HTMLElement;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
    container = document.getElementById("mynetwork") as HTMLElement;
  });

  afterEach(function () {
    cleanupCanvasMock();
  });

  it("All nodes are on the correct side of the fixed node", async function ({
    expect,
  }): Promise<void> {
    const network = new Network(
      container,
      {
        nodes: [
          { id: 1, fixed: true, x: 0, y: 0 },
          { id: 2 },
          { id: 3 },
          { id: 4 },
        ],
        edges: [
          { from: 1, to: 2 },
          { from: 2, to: 3 },
          { from: 3, to: 4 },
        ],
      },
      { physics: { wind: { x: 10, y: 0 }, stabilization: { iterations: 10 } } },
    );

    // Wait for the physics to stabilize.
    await new Promise((resolve): void => {
      network.on("stabilized", resolve);
    });

    const positions = network.getPositions();
    expect(positions[2].x).toBeGreaterThan(0);
    expect(positions[3].x).toBeGreaterThan(0);
    expect(positions[4].x).toBeGreaterThan(0);
  });

  it("Per node wind pushes correctly", async function ({
    expect,
  }): Promise<void> {
    // node 2 gets pushed to the right, node 3 gets pushed down
    function wind(nodeId: number): { x: number; y: number } {
      if (nodeId == 2) {
        return { x: 10, y: 0 };
      }
      if (nodeId == 3) {
        return { x: 0, y: 10 };
      }
      return { x: 0, y: 0 };
    }

    const network = new Network(
      container,
      {
        nodes: [{ id: 1, fixed: true, x: 0, y: 0 }, { id: 2 }, { id: 3 }],
        edges: [
          { from: 1, to: 2 },
          { from: 1, to: 3 },
        ],
      },
      { physics: { wind, stabilization: { iterations: 10 } } },
    );

    // Wait for the physics to stabilize.
    await new Promise((resolve): void => {
      network.on("stabilized", resolve);
    });

    const positions = network.getPositions();
    expect(positions[2].x).toBeGreaterThan(0);
    expect(positions[3].y).toBeGreaterThan(0);
  });
});
