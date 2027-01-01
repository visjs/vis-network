import { compare } from "compare-versions";

import { UniversalConfig, UniversalNetworkConfig } from "./types";

declare global {
  namespace Cypress {
    interface Chainable<Subject> {
      /**
       * Open the universal page.
       * @param config - Network nodes, edges, options…
       * @param options - Version constrains.
       */
      visVisitUniversal(
        config?: UniversalNetworkConfig,
        options?: VisVisitPageOptions,
      ): Chainable<Subject>;
    }
  }
}

export interface VisVisitPageOptions extends UniversalNetworkConfig {
  requireNewerVersionThan?: null | string;
}

/**
 * Load universal page with given version of Vis Network.
 * @param config - Network nodes, edges, options…
 */
function visitPage(config: UniversalConfig): void {
  expect(
    config.version,
    "The version has to be a valid break.add.fix version or null (current code).",
  ).to.satisfy((version: unknown): boolean => {
    return (
      version === null ||
      (typeof version === "string" && /^\d+\.\d+\.\d+$/.test(version))
    );
  });

  cy.visit(
    "http://localhost:58253/cypress/pages/universal.html#" +
      encodeURIComponent(JSON.stringify(config)),
  );
  cy.get("#status", {
    timeout: Cypress.config("pageLoadTimeout"),
  })
    .should(($status): void => {
      expect($status.text()).to.match(/^(?:Ready|Error:)/);
    })
    .then(($status): void => {
      const status = $status.text();
      if (status.startsWith("Error:")) {
        throw new Error(status);
      }
      expect(status).to.equal("Ready");
    });
}

export function visVisitUniversal(
  config: UniversalNetworkConfig = {},
  { requireNewerVersionThan }: VisVisitPageOptions = {},
): void {
  const tag = Cypress.expose("visNetworkTag") ?? null;

  if (tag == null) {
    // Current code can always be used.
    visitPage({ ...config, version: null });
    return;
  }

  const version: unknown = Cypress.expose("visNetworkVersion");
  if (typeof version !== "string") {
    throw new Error(
      "The installed vis-network version is unavailable. Run Cypress through its npm scripts so the release is installed first.",
    );
  }

  visitPage({
    ...config,
    version:
      typeof requireNewerVersionThan !== "string" ||
      compare(requireNewerVersionThan, version, "<")
        ? version
        : null,
  });
}
Cypress.Commands.add("visVisitUniversal", visVisitUniversal);
