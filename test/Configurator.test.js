import { Configurator } from "vis-util/esnext";
import { afterEach, beforeEach, describe, it } from "vitest";

import { Network } from "../lib/network/Network.js";
import { configureOptions } from "../lib/network/options.ts";
import { canvasMockify } from "./canvas-mock.js";

describe("Configurator", function () {
  let cleanupCanvasMock;
  let container;

  beforeEach(function () {
    cleanupCanvasMock = canvasMockify(
      "<div id='mynetwork'></div><div id='other'></div>",
    );
    container = document.getElementById("mynetwork");
  });

  afterEach(function () {
    cleanupCanvasMock();
    container.remove();
    container = undefined;
  });

  describe("constructor", function () {
    it("sets extends options with default options", function ({ expect }) {
      const config = new Configurator();
      expect(config.options).toStrictEqual(config.defaultOptions);
    });
  });

  describe("setOptions", function () {
    it("with undefined will not modify defaults", function ({ expect }) {
      const config = new Configurator(Network, container);
      config.setOptions();
      expect(config.options).toStrictEqual(config.defaultOptions);
    });

    it("with undefined will set enabled to false", function ({ expect }) {
      const config = new Configurator(Network, container);
      config.options.enabled = false;
      config.setOptions();
      expect(config.options.enabled).toBe(false);
    });

    it("with string sets filter and set enabled to true", function ({
      expect,
    }) {
      const config = new Configurator(Network, container);
      config.setOptions("stringFilter!");
      expect(config.options.filter).toBe("stringFilter!");
      expect(config.options.enabled).toBe(true);
    });

    it("with array sets filter and set enabled to true", function ({ expect }) {
      const config = new Configurator(Network, container);
      config.setOptions(["array", "Filter", "!"]);
      expect(config.options.filter).toBe("array,Filter,!");
      expect(config.options.enabled).toBe(true);
    });

    it("with object sets filter", function ({ expect }) {
      const config = new Configurator(Network, container);
      config.setOptions({
        container: "newContainer",
        filter: "newFilter",
        showButton: "newShowButton",
        enabled: false,
      });
      expect(config.options.container).toBe("newContainer");
      expect(config.options.filter).toBe("newFilter");
      expect(config.options.showButton).toBe("newShowButton");
      expect(config.options.enabled).toBe(false);
    });

    it("with object and filter is false enabled will be false", function ({
      expect,
    }) {
      const config = new Configurator(Network, container);
      config.setOptions({ filter: false });
      expect(config.options.enabled).toBe(false);
    });

    it("with boolean true sets filter", function ({ expect }) {
      const config = new Configurator(Network, container);
      config.setOptions(true);
      expect(config.options.enabled).toBe(true);
    });

    it("with boolean false sets filter", function ({ expect }) {
      const config = new Configurator(Network, container);
      config.setOptions(false);
      expect(config.options.enabled).toBe(false);
    });

    it("with function sets filter", function ({ expect }) {
      const config = new Configurator(Network, container);
      config.setOptions(function () {});
      expect(config.options.enabled).toBe(true);
    });

    it("with null raises exception", function ({ expect }) {
      const config = new Configurator(Network, container);
      expect(function () {
        config.setOptions(null);
      }).toThrow(TypeError);
    });
  });

  describe("setModuleOptions", function () {
    it("creates no new dom elements if enabled is false", function ({
      expect,
    }) {
      const config = new Configurator(Network, container);
      config.setModuleOptions();
      expect(container.children.length).toBe(0);
    });

    it("adds div with vis-configuration-wrapper class when enabled", function ({
      expect,
    }) {
      const config = new Configurator(Network, container);
      config.options.enabled = true;
      config.setModuleOptions();
      expect(container.children.length).toBe(1);
      expect(container.children[0].className).toBe("vis-configuration-wrapper");
    });

    it("overwrites config.container with config.options.container", function ({
      expect,
    }) {
      const config = new Configurator(Network, container);
      config.options.enabled = true;
      config.options.container = document.getElementById("other");
      config.setModuleOptions();
      expect(config.container).toBe(config.options.container);
      expect(config.container.children[0].className).toBe(
        "vis-configuration-wrapper",
      );
    });
  });

  // TODO: This test needs work
  describe("getOptions", function () {
    it("creates no new dom elements if enabled is false", function ({
      expect,
    }) {
      const config = new Configurator(Network, container, configureOptions);
      config.getOptions();
      expect(container.children.length).toBe(0);
    });
  });
});
