import { expect } from "chai";

import BarnesHutSolver from "../../lib/network/modules/components/physics/BarnesHutSolver.js";
import ForceAtlas2BasedRepulsionSolver from "../../lib/network/modules/components/physics/FA2BasedRepulsionSolver.js";

for (const [Solver, exponent] of [
  [BarnesHutSolver, 2],
  [ForceAtlas2BasedRepulsionSolver, 1],
]) {
  describe(Solver.name, function () {
    function solve(positions) {
      const nodes = positions.map((x, id) => ({
        id: id,
        x: x,
        y: 0,
        options: { mass: 1 },
        edges: [],
        width: 1,
        height: 1,
        radius: 1,
      }));
      const forces = nodes.map(() => ({ x: 0, y: 0 }));
      const solver = new Solver(
        { nodes: nodes },
        { physicsNodeIndices: nodes.map((node) => node.id), forces: forces },
        { theta: 0.5, gravitationalConstant: -1, avoidOverlap: 0 },
      );

      solver.solve();
      return {
        nodes: nodes,
        forces: forces,
        mass: solver.barnesHutTree.root.mass,
      };
    }

    it("keeps distinct nodes when subdivision cannot separate them", function () {
      // The distant node makes the left edge of the root round up past
      // three adjacent floating-point positions.
      const step = Number.EPSILON / 4;
      const positions = [-0.3 + step, -0.3, -0.1 - 0.2, 3];
      const { nodes, forces, mass } = solve(positions);

      expect(nodes.map((node) => node.x)).to.deep.equal(positions);
      expect(mass).to.equal(nodes.length);
      // The distant node contributes less than one ULP to either outer force.
      const force = 1 / step ** exponent + 1 / (2 * step) ** exponent;
      expect(forces[0].x).to.equal(force);
      expect(forces[2].x).to.equal(-force);
      expect(forces[3].x).to.be.closeTo(3 / 3.3 ** exponent, 1e-14);
    });

    it("still moves an exact duplicate of a nearby node", function () {
      for (const pair of [
        [0, 1e-18],
        [1e-18, 0],
      ]) {
        const { nodes } = solve([...pair, 1e-18, 1]);
        expect(nodes.slice(0, 2).map((node) => node.x)).to.deep.equal(pair);
        expect(nodes[2].x).not.to.equal(1e-18);
      }
    });
  });
}
