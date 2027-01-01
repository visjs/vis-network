import { afterEach, beforeEach, describe, it, vi } from "vitest";

import { Images } from "../lib/network/Images.js";
import { canvasMockify } from "./canvas-mock.js";

describe("Images", function () {
  let cleanupCanvasMock;
  let consoleError;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify();
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(function () {
    cleanupCanvasMock();
  });

  // Loads an image and returns all the urls that are requested for it.
  const load = function (url, brokenUrl) {
    const { image } = new Images().load(url, brokenUrl);
    const requested = [];
    Object.defineProperty(image, "src", {
      get: () => requested.at(-1),
      set: (value) => {
        requested.push(value);
      },
    });
    return { image, requested };
  };

  it("requests the broken image if the image fails to load", function ({
    expect,
  }) {
    const { image, requested } = load("image.png", "broken.png");

    image.dispatchEvent(new Event("error"));

    expect(requested).toStrictEqual(["broken.png"]);
    expect(consoleError.mock.calls).toStrictEqual([
      ["Could not load image:", "image.png"],
    ]);
  });

  it("gives up if the broken image fails to load too", function ({ expect }) {
    const { image, requested } = load("image.png", "broken.png");

    image.dispatchEvent(new Event("error"));
    image.dispatchEvent(new Event("error"));

    expect(requested).toStrictEqual(["broken.png"]);
    expect(consoleError.mock.calls).toStrictEqual([
      ["Could not load image:", "image.png"],
      ["Could not load brokenImage:", "broken.png"],
    ]);
  });
});
