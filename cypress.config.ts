import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { defineConfig } from "cypress";
import { configureVisualRegression } from "cypress-visual-regression";

const visNetworkTag = process.env.VIS_NETWORK_TAG ?? null;

function readInstalledVersion(tag: null | string): null | string {
  if (tag == null) {
    return null;
  }

  const packageJSONPath = resolve(
    process.cwd(),
    "cypress/latest-packages/node_modules/vis-network/package.json",
  );

  let packageJSON: unknown;
  try {
    packageJSON = JSON.parse(readFileSync(packageJSONPath, "utf8"));
  } catch (error) {
    throw new Error(
      `Could not read the installed vis-network@${tag} release from ${packageJSONPath}. Run Cypress through its npm scripts so the release is installed first.`,
      { cause: error },
    );
  }

  if (
    packageJSON == null ||
    typeof packageJSON !== "object" ||
    !("version" in packageJSON) ||
    typeof packageJSON.version !== "string"
  ) {
    throw new Error(
      `The installed vis-network package at ${packageJSONPath} does not contain a valid version.`,
    );
  }

  return packageJSON.version;
}

export default defineConfig({
  expose: {
    visNetworkTag,
    visNetworkVersion: readInstalledVersion(visNetworkTag),

    visualRegressionBaseDirectory: "./cypress/snapshots/base",
    visualRegressionDiffDirectory: "./cypress/snapshots/diff",
    visualRegressionGenerateDiff: "always",
    visualRegressionType:
      process.env.E2E_VISUAL_REGRESSION_TYPE ?? "regression",
  },
  allowCypressEnv: false,
  screenshotsFolder: "./cypress/snapshots/actual",
  trashAssetsBeforeRuns: true,
  viewportHeight: 1600,
  viewportWidth: 1200,
  e2e: {
    setupNodeEvents(on, config) {
      config.specPattern = [];

      const all = !process.env.E2E_VISUAL && !process.env.E2E_FUNCTIONAL;

      // Visual regression screenshot tests.
      if (all || process.env.E2E_VISUAL) {
        config.specPattern.push("cypress/e2e/visual/**/*.spec.ts");
        config.trashAssetsBeforeRuns = true;

        configureVisualRegression(on);
      }

      // Functional tests.
      if (all || process.env.E2E_FUNCTIONAL) {
        config.specPattern.push("cypress/e2e/functional/**/*.spec.ts");
      }

      return config;
    },
    specPattern: [
      "cypress/e2e/visual/**/*.spec.ts",
      "cypress/e2e/functional/**/*.spec.ts",
    ],
    supportFile: "cypress/support/e2e.ts",
  },
});
