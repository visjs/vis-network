// @vitest-environment node

import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  execFile: vi.fn(),
  readFile: vi.fn(),
  rm: vi.fn(),
}));

vi.mock("node:child_process", () => ({ execFile: mocks.execFile }));
vi.mock("node:fs/promises", () => ({
  readFile: mocks.readFile,
  rm: mocks.rm,
}));

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const latestPackagesDirectory = join(projectRoot, "cypress", "latest-packages");
const nodeModulesDirectory = join(latestPackagesDirectory, "node_modules");
const npmExecPath = join(projectRoot, "npm", "npm-cli.js");

async function loadInstaller(tag) {
  vi.stubEnv("VIS_NETWORK_TAG", tag ?? undefined);
  vi.stubEnv("npm_execpath", npmExecPath);

  const { installLatestVisNetwork } =
    await import("../cypress/support/plugins/install-latest-vis-network/index.mjs");
  return installLatestVisNetwork;
}

beforeEach(() => {
  vi.resetModules();
  mocks.execFile.mockReset();
  mocks.readFile.mockReset();
  mocks.rm.mockReset();

  mocks.execFile.mockImplementation((...args) => {
    const callback = args[args.length - 1];
    callback(null, "", "");
  });
  mocks.rm.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Cypress latest vis-network installation", () => {
  it("does nothing when the head build is requested", async ({ expect }) => {
    const installLatestVisNetwork = await loadInstaller(null);

    await expect(installLatestVisNetwork()).resolves.toBeNull();
    expect(mocks.execFile).not.toHaveBeenCalled();
    expect(mocks.rm).not.toHaveBeenCalled();
  });

  it("installs the requested tag and returns the exact installed version", async ({
    expect,
  }) => {
    mocks.readFile.mockResolvedValue(JSON.stringify({ version: "9.8.7" }));
    const installLatestVisNetwork = await loadInstaller("latest");

    await expect(installLatestVisNetwork()).resolves.toBe("9.8.7");

    expect(mocks.rm).toHaveBeenCalledExactlyOnceWith(nodeModulesDirectory, {
      force: true,
      recursive: true,
    });
    expect(mocks.execFile).toHaveBeenCalledExactlyOnceWith(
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
        "vis-network@latest",
      ],
      { cwd: projectRoot },
      expect.any(Function),
    );
  });

  it("rejects when the installed package has no valid version", async ({
    expect,
  }) => {
    mocks.readFile.mockResolvedValue(JSON.stringify({ name: "vis-network" }));
    const installLatestVisNetwork = await loadInstaller("latest");

    await expect(installLatestVisNetwork()).rejects.toThrow(
      "does not contain a valid version",
    );
  });
});
