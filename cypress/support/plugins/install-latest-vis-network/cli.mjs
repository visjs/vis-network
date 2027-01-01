import { installLatestVisNetwork } from "./index.mjs";

const version = await installLatestVisNetwork();
if (version != null) {
  console.info(`Installed vis-network@${version} in cypress/latest-packages.`);
}
