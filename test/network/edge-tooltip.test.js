import { expect } from "chai";

import { Network } from "../../lib/network/Network.js";
import { canvasMockify } from "../canvas-mock.js";

describe("Edge tooltips", function () {
  beforeEach(function () {
    this.cleanup = canvasMockify("<div id='mynetwork'></div>");
  });

  afterEach(function () {
    this.network.destroy();
    this.cleanup();
  });

  /**
   * Create two horizontal edges, 8 apart. That is close enough for both of
   * them to be within reach of a pointer that is in between.
   * @param {object} upper - Additional options of the edge at y = 0.
   * @param {object} lower - Additional options of the edge at y = 8.
   * @returns {{at: Function, shown: Array}} Function to get the position on the
   * screen and the ids of the popups shown so far.
   */
  function setup(upper, lower) {
    const network = new Network(
      document.getElementById("mynetwork"),
      {
        nodes: [
          { id: 1, x: -300, y: 0 },
          { id: 2, x: 300, y: 0 },
          { id: 3, x: -300, y: 8 },
          { id: 4, x: 300, y: 8 },
        ],
        edges: [
          { id: "upper", from: 1, to: 2, ...upper },
          { id: "lower", from: 3, to: 4, ...lower },
        ],
      },
      { edges: { smooth: false }, nodes: { shape: "dot" }, physics: false },
    );
    this.network = network;

    const shown = [];
    network.on("showPopup", (id) => shown.push(id));

    return { at: (y) => network.canvasToDOM({ x: 0, y }), shown };
  }

  it("shows the title of the edge closest to the pointer", function () {
    const { at, shown } = setup.call(
      this,
      { title: "Upper" },
      { title: "Lower" },
    );

    this.network.interactionHandler._checkShowPopup(at(1));

    expect(shown).to.deep.equal(["upper"]);
    // The same edge is reported (and highlighted) on hover.
    expect(this.network.getEdgeAt(at(1))).to.equal("upper");
  });

  it("hides the title once another edge is closer", function () {
    const { at, shown } = setup.call(
      this,
      { title: "Upper" },
      { title: "Lower" },
    );
    const { interactionHandler } = this.network;

    interactionHandler._checkShowPopup(at(1));
    interactionHandler._checkHidePopup(at(3));
    expect(interactionHandler.popup.hidden).to.be.false;

    interactionHandler._checkHidePopup(at(7));
    expect(interactionHandler.popup.hidden).to.be.true;

    interactionHandler._checkShowPopup(at(7));
    expect(shown).to.deep.equal(["upper", "lower"]);
  });

  it("ignores edges without a title", function () {
    const { at, shown } = setup.call(this, {}, { title: "Lower" });
    const { interactionHandler } = this.network;

    interactionHandler._checkShowPopup(at(1));
    interactionHandler._checkHidePopup(at(0));

    expect(shown).to.deep.equal(["lower"]);
    expect(interactionHandler.popup.hidden).to.be.false;
  });
});
