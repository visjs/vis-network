import Emitter from "component-emitter";
import { describe, it } from "vitest";

import View from "../lib/network/modules/View.js";

/**
 * Create a View with a minimal body and identity canvas.
 * @returns The view and its emitter.
 */
function createView(): { view: any; emitter: any } {
  const emitter = new Emitter();
  const body = {
    emitter,
    view: { scale: 1, translation: { x: 0, y: 0 } },
    nodes: {},
  };
  const canvas = {
    frame: { canvas: { clientWidth: 0, clientHeight: 0 } },
    DOMtoCanvas: (pos: { x: number; y: number }) => ({
      x: (pos.x - body.view.translation.x) / body.view.scale,
      y: (pos.y - body.view.translation.y) / body.view.scale,
    }),
  };

  return { view: new View(body, canvas), emitter };
}

/**
 * @param scale - Target scale.
 * @returns Animated moveTo options.
 */
function animatedMove(scale: number): object {
  return {
    position: { x: 0, y: 0 },
    scale,
    offset: { x: 0, y: 0 },
    animation: { duration: 100, easingFunction: "linear" },
  };
}

describe("View animation", function (): void {
  it.for([
    { animation: false, label: "false" },
    { animation: { duration: 100, easingFunction: "linear" }, label: "true" },
  ])(
    "releases a removed focus target with animation $label",
    function ({ animation }, { expect }): void {
      const { view, emitter } = createView();
      view.body.nodes[0] = { x: 15, y: 25 };
      view.focus(0, { locked: true, animation });

      for (let i = 0; i < 20; i++) {
        emitter.emit("initRedraw");
      }

      expect(view.getViewPosition()).toStrictEqual({ x: 15, y: 25 });
      delete view.body.nodes[0];
      emitter.emit("initRedraw");

      expect(view.getViewPosition()).toStrictEqual({ x: 15, y: 25 });
      expect(emitter.listeners("initRedraw")).toHaveLength(0);

      // A new node with the same id should not inherit the previous lock.
      view.body.nodes[0] = { x: 60, y: 80 };
      emitter.emit("initRedraw");
      expect(view.getViewPosition()).toStrictEqual({ x: 15, y: 25 });
      view.focus(0, { locked: true, animation: false });
      emitter.emit("initRedraw");
      expect(view.getViewPosition()).toStrictEqual({ x: 60, y: 80 });
    },
  );

  it("does not leak a pending animation when a new one starts before the first frame", function ({
    expect,
  }): void {
    const { view, emitter } = createView();

    view.animateView(animatedMove(2));
    view.animateView(animatedMove(3));

    expect(emitter.listeners("initRedraw")).toHaveLength(1);

    for (let i = 0; i < 20; i++) {
      emitter.emit("initRedraw");
    }

    expect(emitter.listeners("initRedraw")).toHaveLength(0);
    expect(view.body.view.scale).toBeCloseTo(3, 0);
  });
});
