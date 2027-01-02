import { execFile } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const tag = process.env.VIS_NETWORK_TAG ?? null;
const npmExecPath = process.env.npm_execpath;
const projectRoot = fileURLToPath(new URL("../../../../", import.meta.url));
const latestPackagesDirectory = join(projectRoot, "cypress", "latest-packages");
const nodeModulesDirectory = join(latestPackagesDirectory, "node_modules");
const installedPackageDirectory = join(nodeModulesDirectory, "vis-network");

/**
 * Install the requested vis-network release into the disposable Cypress project.
 *
 * @returns {Promise<string | null>} version or null for the current head build.
 */
export async function installLatestVisNetwork() {
  if (tag == null) {
    return null;
  }

  if (npmExecPath == null) {
    throw new Error(
      "The vis-network release must be installed through an npm script so that npm_execpath is available.",
    );
  }

  // Always resolve the tag afresh, npm's cache avoids redownloading.
  await rm(nodeModulesDirectory, { force: true, recursive: true });

  await execFileAsync(
    process.execPath,
    [
      npmExecPath,
      "install",
      "--prefix",
      latestPackagesDirectory,
      "--no-save",
      "--package-lock=false",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      `vis-network@${tag}`,
    ],
    { cwd: projectRoot },
  );

  const packageJSON = JSON.parse(
    await readFile(join(installedPackageDirectory, "package.json"), "utf8"),
  );
  if (typeof packageJSON?.version !== "string") {
    throw new Error(
      `The installed vis-network package at ${installedPackageDirectory} does not contain a valid version.`,
    );
  }

  return packageJSON.version;
}
