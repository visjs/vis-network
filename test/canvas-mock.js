/**
 * Set up mock 2D context, for usage in unit tests.
 *
 * Adapted from: https://github.com/Cristy94/canvas-mock
 *
 * Runs against the ambient `window`/`document` provided by the vitest
 * `happy-dom` environment.
 */

/**
 * Replace element's getContext method with a do nothing mock.
 * @param {HTMLElement} el - The element whose getContext will be mocked.
 */
function replaceCanvasContext(el) {
  el.getContext = function () {
    return {
      fillRect: function () {},
      clearRect: function () {},
      getImageData: function (x, y, w, h) {
        return {
          data: Array.from({ length: w * h * 4 }),
        };
      },
      putImageData: function () {},
      createImageData: function () {
        return [];
      },
      setTransform: function () {},
      drawImage: function () {},
      save: function () {},
      text: function () {},
      fillText: function () {},
      restore: function () {},
      beginPath: function () {},
      moveTo: function () {},
      lineTo: function () {},
      closePath: function () {},
      stroke: function () {},
      translate: function () {},
      scale: function () {},
      rotate: function () {},
      circle: function () {},
      arc: function () {},
      fill: function () {},

      //
      // Following added for vis.js unit tests
      //

      measureText: function (text) {
        return {
          width: 12 * text.length,
          height: 14,
        };
      },
    };
  };
}

/**
 * Override document.createElement() to supply a mock 2D context for each canvas.
 * Other elements are returned unchanged.
 *
 * @param {object} window - current global window object.
 * @private
 */
function overrideCreateElement(window) {
  const doc = window.document;
  const originalCreateElement = doc.createElement;

  doc.createElement = function (param, ...args) {
    const element = originalCreateElement.call(doc, param, ...args);
    if (param === "canvas") {
      replaceCanvasContext(element);
    }
    return element;
  };
}

/**
 * Initialize the canvas mock for unit test usage against the happy-dom window.
 *
 * @param {string} [html]  html definitions which should be added to the document body
 * @returns {Function}  function to call in afterEach/afterAll, to clean up the DOM
 *                      and restore the overridden methods
 */
export function canvasMockify(html = "") {
  const doc = window.document;
  const originalCreateElement = doc.createElement;

  doc.body.innerHTML = html;

  overrideCreateElement(window);

  return function cleanupCanvasMock() {
    doc.body.innerHTML = "";
    doc.createElement = originalCreateElement;
  };
}
