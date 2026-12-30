import { describe, it, vi } from "vitest";

import NodesHandler from "../lib/network/modules/NodesHandler.js";
import { deepFreeze } from "./helpers/index.ts";

type Id = number | string;

describe("NodesHandler", function (): void {
  const createNode = (
    id: number,
    edges: { id: Id; fromId: Id; toId: Id }[] = [],
  ): any => ({
    id,
    shape: {
      boundingBox: { top: id, right: id + 1, bottom: id + 2, left: id + 3 },
    },
    updateShape: vi.fn<() => void>(),
    updateLabelModule: vi.fn<() => void>(),
    needsRefresh: vi.fn<() => void>(),
    edges,
  });

  const createThis = (): any => {
    const inheritedStub = vi.fn<() => never>((): never => {
      throw new Error("Methods of inherited objects shoudn’t be called.");
    });

    const nodes = Object.create({
      inherited: {
        updateShape: inheritedStub,
        updateLabelModule: inheritedStub,
        needsRefresh: inheritedStub,
      },
    });
    nodes[0] = createNode(0, []);
    nodes[1] = createNode(1, [{ id: "e1-X", fromId: 1, toId: "X" }]);
    nodes[2] = createNode(2, [{ id: "e2-3", fromId: 2, toId: 3 }]);
    nodes[3] = createNode(3, [
      { id: "e2-3", fromId: 2, toId: 3 },
      { id: "e3-3", fromId: 3, toId: 3 },
    ]);

    return {
      body: {
        nodes,
        emitter: {
          emit: vi.fn<(name: string, ...args: unknown[]) => void>(),
        },
      },
      options: {},
    };
  };

  describe(".getPosition", function (): void {
    const mockThis = deepFreeze({
      body: {
        nodes: {
          0: { x: 2400, y: 2500 },
          1: { x: 2401, y: 2501 },
          2: { x: 2402, y: 2502 },
          3: { x: 2403, y: 2503 },
        },
      },
    });

    it("should be able to locate a position for a node that exists", function ({
      expect,
    }): void {
      expect(
        NodesHandler.prototype.getPosition.call(mockThis, 3),
      ).toStrictEqual(mockThis.body.nodes[3]);
    });

    it("should throw an error if no id is given", function ({ expect }): void {
      try {
        NodesHandler.prototype.getPosition.call(mockThis);
      } catch (e) {
        // @ts-expect-error TODO: catch variable is 'unknown' under strict; drop when this legacy test is modernized
        expect(e.message).toBe("No id was specified for getPosition method.");
      }
    });

    it("should throw an error if a non-existent id is given", function ({
      expect,
    }): void {
      try {
        NodesHandler.prototype.getPosition.call(mockThis, "not here");
      } catch (e) {
        // @ts-expect-error TODO: catch variable is 'unknown' under strict; drop when this legacy test is modernized
        expect(e.message).toBe(
          "NodeId provided for getPosition does not exist. Provided: not here",
        );
      }
    });
  });

  describe(".getPositions", function (): void {
    const mockThis = deepFreeze({
      body: {
        nodeIndices: [0, 1, 2, 3],
        nodes: {
          0: { x: 2400, y: 2500 },
          1: { x: 2401, y: 2501 },
          2: { x: 2402, y: 2502 },
          3: { x: 2403, y: 2503 },
        },
      },
    });

    it("An Id → Point dictionary with all items should be returned if no ids were specified", function ({
      expect,
    }): void {
      expect(NodesHandler.prototype.getPositions.call(mockThis)).toStrictEqual({
        0: { x: 2400, y: 2500 },
        1: { x: 2401, y: 2501 },
        2: { x: 2402, y: 2502 },
        3: { x: 2403, y: 2503 },
      });
    });

    it("An Id → Point dictionary with requested item but nothing more should be returned", function ({
      expect,
    }): void {
      expect(
        NodesHandler.prototype.getPositions.call(mockThis, 1),
      ).toStrictEqual({
        1: { x: 2401, y: 2501 },
      });
    });

    it("An empty Id → Point dictionary should be returned if the item wasn’t found", function ({
      expect,
    }): void {
      expect(
        NodesHandler.prototype.getPositions.call(mockThis, "missing"),
      ).toStrictEqual({});
    });

    it("An empty Id → Point dictionary should be returned for empty array", function ({
      expect,
    }): void {
      expect(
        NodesHandler.prototype.getPositions.call(mockThis, []),
      ).toStrictEqual({});
    });

    it("An Id → Point dictionary with all requested items but nothing more should be returned", function ({
      expect,
    }): void {
      expect(
        NodesHandler.prototype.getPositions.call(mockThis, [0, 2, 3]),
      ).toStrictEqual({
        0: { x: 2400, y: 2500 },
        2: { x: 2402, y: 2502 },
        3: { x: 2403, y: 2503 },
      });
    });

    it("Missing items should be silently ignored and found should be returned", function ({
      expect,
    }): void {
      expect(
        NodesHandler.prototype.getPositions.call(mockThis, [
          1,
          "missing",
          0,
          -77,
        ]),
      ).toStrictEqual({
        0: { x: 2400, y: 2500 },
        1: { x: 2401, y: 2501 },
      });
    });
  });

  describe(".setOptions", function (): void {
    it("Change chape", function ({ expect }): void {
      const mockThis = createThis();
      NodesHandler.prototype.setOptions.call(mockThis, { shape: "test-shape" });

      expect(
        Object.hasOwn(mockThis.options, "shape"),
        "The supplied shape should be saved into the options.",
      ).toBe(true);
      expect(
        mockThis.options.shape,
        "The supplied shape should be saved into the options.",
      ).toBe("test-shape");
      [
        mockThis.body.nodes[0],
        mockThis.body.nodes[1],
        mockThis.body.nodes[2],
        mockThis.body.nodes[3],
      ].forEach((node): void => {
        expect(
          node.updateShape,
          "The shape of all nodes should be updated.",
        ).toHaveBeenCalledTimes(1);
      });
    });

    it("Change font", function ({ expect }): void {
      const mockThis = createThis();
      NodesHandler.prototype.setOptions.call(mockThis, {
        font: "13px fira code cyan",
      });

      expect(
        Object.hasOwn(mockThis.options, "font"),
        "The supplied font should be saved into the options.",
      ).toBe(true);
      expect(
        mockThis.options.font,
        "The supplied font should be saved into the options.",
      ).toBe("13px fira code cyan");
      [
        mockThis.body.nodes[0],
        mockThis.body.nodes[1],
        mockThis.body.nodes[2],
        mockThis.body.nodes[3],
      ].forEach((node): void => {
        expect(
          node.updateLabelModule,
          "The label module of all nodes should be updated.",
        ).toHaveBeenCalledTimes(1);
        expect(
          node.needsRefresh,
          "All nodes should be marked for refresh.",
        ).toHaveBeenCalledTimes(1);
      });
    });

    it("Change size", function ({ expect }): void {
      const mockThis = createThis();
      NodesHandler.prototype.setOptions.call(mockThis, {
        size: 13,
      });

      expect(
        Object.hasOwn(mockThis.options, "size"),
        "The supplied size should be saved into the options.",
      ).toBe(true);
      expect(
        mockThis.options.size,
        "The supplied size should be saved into the options.",
      ).toBe(13);
      [
        mockThis.body.nodes[0],
        mockThis.body.nodes[1],
        mockThis.body.nodes[2],
        mockThis.body.nodes[3],
      ].forEach((node): void => {
        expect(
          node.needsRefresh,
          "All nodes should be marked for refresh.",
        ).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe(".getBoundingBox", function (): void {
    it("Existing nodes", function ({ expect }): void {
      const mockThis = createThis();

      for (let id = 0; id < 4; ++id) {
        expect(
          NodesHandler.prototype.getBoundingBox.call(mockThis, id),
        ).toStrictEqual({
          top: id,
          right: id + 1,
          bottom: id + 2,
          left: id + 3,
        });
      }
    });

    it("Missing node", function ({ expect }): void {
      const mockThis = createThis();
      let ret: any;

      expect((): void => {
        ret = NodesHandler.prototype.getBoundingBox.call(mockThis, -1);
      }, "Missing nodes should be silently ignored (maybe with console message).").not.toThrow();

      expect(ret, "Missing nodes should return undefined.").toBeUndefined();
    });
  });

  describe(".getConnectedNodes", function (): void {
    it("Nodes with edges", function ({ expect }): void {
      const mockThis = createThis();

      expect(
        NodesHandler.prototype.getConnectedNodes.call(mockThis, 1),
      ).toStrictEqual(["X"]);

      expect(
        NodesHandler.prototype.getConnectedNodes.call(mockThis, 2),
      ).toStrictEqual([3]);

      expect(
        NodesHandler.prototype.getConnectedNodes.call(mockThis, 3).toSorted(),
      ).toStrictEqual([2, 3].toSorted());
    });

    it("Node with no edges", function ({ expect }): void {
      const mockThis = createThis();
      const connectedNodes: any = NodesHandler.prototype.getConnectedNodes.call(
        mockThis,
        0,
      );

      expect(
        connectedNodes,
        "Empty array should be returned if there are no connected nodes.",
      ).toBeInstanceOf(Array);
      expect(
        connectedNodes,
        "Empty array should be returned if there are no connected nodes.",
      ).toHaveLength(0);
    });

    it("Missing node", function ({ expect }): void {
      const mockThis = createThis();
      let edges: undefined | never[] = undefined;

      expect((): void => {
        edges = NodesHandler.prototype.getConnectedNodes.call(mockThis, -1);
      }, "Missing nodes should be silently ignored (maybe with console message).").not.toThrow();

      expect(edges).toBeInstanceOf(Array);
      expect(edges).toHaveLength(0);
    });
  });

  describe(".getConnectedEdges", function (): void {
    it("Nodes with edges", function ({ expect }): void {
      const mockThis = createThis();

      expect(
        NodesHandler.prototype.getConnectedEdges.call(mockThis, 1),
      ).toStrictEqual(["e1-X"]);

      expect(
        NodesHandler.prototype.getConnectedEdges.call(mockThis, 2),
      ).toStrictEqual(["e2-3"]);

      expect(
        NodesHandler.prototype.getConnectedEdges.call(mockThis, 3).toSorted(),
      ).toStrictEqual(["e2-3", "e3-3"].toSorted());
    });

    it("Node with no edges", function ({ expect }): void {
      const mockThis = createThis();
      const connectedEdges: any = NodesHandler.prototype.getConnectedEdges.call(
        mockThis,
        0,
      );

      expect(
        connectedEdges,
        "Empty array should be returned if there are no connected edges.",
      ).toBeInstanceOf(Array);
      expect(
        connectedEdges,
        "Empty array should be returned if there are no connected edges.",
      ).toHaveLength(0);
    });

    it("Missing node", function ({ expect }): void {
      const mockThis = createThis();
      let edges: undefined | never[] = undefined;

      expect((): void => {
        edges = NodesHandler.prototype.getConnectedEdges.call(mockThis, -1);
      }, "Missing nodes should be silently ignored (maybe with console message).").not.toThrow();

      expect(edges).toBeInstanceOf(Array);
      expect(edges).toHaveLength(0);
    });
  });

  describe(".moveNode", function (): void {
    it("Existing node", function ({ expect }): void {
      const mockThis = createThis();
      NodesHandler.prototype.moveNode.call(mockThis, 0, 13, 11);
      NodesHandler.prototype.moveNode.call(mockThis, 2, -5, -7);

      expect(Object.hasOwn(mockThis.body.nodes[0], "x")).toBe(true);
      expect(mockThis.body.nodes[0].x).toBe(13);
      expect(Object.hasOwn(mockThis.body.nodes[0], "y")).toBe(true);
      expect(mockThis.body.nodes[0].y).toBe(11);

      expect(Object.hasOwn(mockThis.body.nodes[2], "x")).toBe(true);
      expect(mockThis.body.nodes[2].x).toBe(-5);
      expect(Object.hasOwn(mockThis.body.nodes[2], "y")).toBe(true);
      expect(mockThis.body.nodes[2].y).toBe(-7);
    });

    it("Missing node", function ({ expect }): void {
      const mockThis = createThis();
      expect((): void => {
        NodesHandler.prototype.moveNode.call(mockThis, -1, 13, 11);
      }, "Missing nodes should be silently ignored (maybe with console message).").not.toThrow();
    });
  });
});
