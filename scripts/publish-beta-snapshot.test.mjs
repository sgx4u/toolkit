import assert from "node:assert/strict";
import {
    globSync,
    mkdtempSync,
    mkdirSync,
    readFileSync,
    statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
    assertBetaSnapshotBranch,
    betaSnapshotVersion,
    packagesWithChangedVersions,
    publishBetaSnapshots,
    readPackageVersions,
    snapshotPublishCommands,
} from "./publish-beta-snapshot.mjs";

const snapshotDate = new Date("2026-12-12T00:00:00.000Z");
const snapshotVersion = "1.0.0-beta-1797033600000";

test("snapshot publish only includes packages whose version changed", () => {
    const versionsBefore = new Map([
        ["@sgx4u/date-time", "1.0.0"],
        ["@sgx4u/example", "1.0.0"],
    ]);
    const versionsAfter = new Map([
        ["@sgx4u/date-time", snapshotVersion],
        ["@sgx4u/example", "1.0.0"],
    ]);
    assert.deepEqual(
        packagesWithChangedVersions(versionsBefore, versionsAfter),
        [
            {
                packageName: "@sgx4u/date-time",
                version: snapshotVersion,
            },
        ],
    );
});

test("the build runs after the snapshot versions exist, before any publish", () => {
    const commands = snapshotPublishCommands([
        { packageName: "@sgx4u/date-time", version: snapshotVersion },
        { packageName: "@sgx4u/codemap", version: snapshotVersion },
    ]);

    assert.deepEqual(commands[0], {
        args: ["exec", "turbo", "run", "build"],
    });
    assert.deepEqual(
        commands.slice(1).map(({ publish }) => publish?.packageName),
        ["@sgx4u/date-time", "@sgx4u/codemap"],
    );
    assert.deepEqual(
        commands.slice(1).map(({ args }) => args[1]),
        ["@sgx4u/date-time", "@sgx4u/codemap"],
    );
    assert.ok(commands.slice(1).every(({ args }) => args.includes("publish")));
});

test("an empty version list publishes nothing", () => {
    assert.deepEqual(packagesWithChangedVersions(new Map(), new Map()), []);
});

test("a repository with no package manifests has no versions", () => {
    const rootDirectory = mkdtempSync(path.join(tmpdir(), "sgx4u-snapshot-"));
    mkdirSync(path.join(rootDirectory, "packages", "config"), {
        recursive: true,
    });
    assert.equal(readPackageVersions(rootDirectory).size, 0);
});

test("snapshots run on the beta branch only", () => {
    assert.doesNotThrow(() => assertBetaSnapshotBranch("beta"));
    assert.doesNotThrow(() => assertBetaSnapshotBranch(undefined));
    assert.throws(
        () => assertBetaSnapshotBranch("develop"),
        /Refusing to publish a beta snapshot/,
    );
    assert.throws(
        () => assertBetaSnapshotBranch("production"),
        /Refusing to publish a beta snapshot/,
    );
});

test("beta snapshots keep the package version and get a new timestamp each time", () => {
    assert.equal(betaSnapshotVersion("1.0.0", snapshotDate), snapshotVersion);
    assert.equal(
        betaSnapshotVersion("1.0.0", new Date("2026-12-12T00:00:00.001Z")),
        "1.0.0-beta-1797033600001",
    );
    const config = JSON.parse(
        readFileSync(
            new URL("../.changeset/config.json", import.meta.url),
            "utf8",
        ),
    );
    assert.equal(config.commit, false);
    assert.equal(config.snapshot.useCalculatedVersion, false);
    assert.equal(config.snapshot.prereleaseTemplate, "{tag}-{timestamp}");
});

test("the repository versions can be read without publishing", () => {
    const rootDirectory = fileURLToPath(new URL("..", import.meta.url));
    const versions = readPackageVersions(rootDirectory);
    const expectedPackageNames = libraryNamesFromManifests(rootDirectory);

    assert.deepEqual(
        [...versions.keys()].sort(),
        [...expectedPackageNames].sort(),
    );
    for (const [packageName, version] of versions) {
        assert.equal(version, "1.0.0", packageName);
    }
    assert.equal(versions.has("@sgx4u/eslint-config"), false);
    assert.equal(versions.has("@sgx4u/tsconfig"), false);
});

/**
 * Publishable library names, discovered without `readPackageVersions`.
 *
 * The glob stays one directory deep under `packages/`, so the presets
 * under `config/` are not included. A manifest that is not a regular file, a package with
 * `private: true`, and a manifest whose `name` is not a string are skipped.
 * Those filters match the publish script. The directory walk does not, so
 * this expected set still fails when that reader drifts.
 *
 * @param {string} rootDirectory Repository root.
 * @returns {Set<string>} Package `name` values a snapshot publish would see.
 */
function libraryNamesFromManifests(rootDirectory) {
    /** @type {Set<string>} */
    const packageNames = new Set();

    for (const relativeManifestPath of globSync("packages/*/package.json", {
        cwd: rootDirectory,
    })) {
        const manifestPath = path.join(rootDirectory, relativeManifestPath);
        if (!statSync(manifestPath).isFile()) {
            continue;
        }

        const packageManifest = JSON.parse(readFileSync(manifestPath, "utf8"));
        if (
            packageManifest.private === true ||
            typeof packageManifest.name !== "string"
        ) {
            continue;
        }

        packageNames.add(packageManifest.name);
    }

    return packageNames;
}

/**
 * Drives {@link publishBetaSnapshots} with every side effect recorded in one
 * list, so a test sees the real order of pnpm calls, log lines and the
 * checkout restore. `changeset version` turns every version into a beta.
 *
 * @param {{ failOn?: string }} [options] `failOn` is a pnpm argument that makes that call throw.
 */
function runSnapshotWithFakes(options = {}) {
    /** @type {string[]} */
    const events = [];
    let snapshotWritten = false;
    const committed = new Map([
        ["@sgx4u/date-time", "1.0.0"],
        ["@sgx4u/codemap", "1.0.0"],
    ]);
    const run = () =>
        publishBetaSnapshots({
            branchName: "beta",
            readVersions: () =>
                snapshotWritten
                    ? new Map(
                          [...committed.keys()].map((name) => [
                              name,
                              snapshotVersion,
                          ]),
                      )
                    : new Map(committed),
            runPnpm: (pnpmArguments) => {
                events.push(`pnpm ${pnpmArguments.join(" ")}`);
                if (
                    options.failOn !== undefined &&
                    pnpmArguments.includes(options.failOn)
                ) {
                    throw new Error(`${options.failOn} failed`);
                }
                if (pnpmArguments.includes("changeset")) {
                    snapshotWritten = true;
                }
            },
            restoreCheckout: () => events.push("restore"),
            log: (message) => events.push(`log ${message}`),
            now: () => snapshotDate,
        });
    return { events, run };
}

const publishFlags = "--tag beta --no-git-checks --access public";

test("main runs changeset version, then the build, then each publish with its log line", () => {
    const { events, run } = runSnapshotWithFakes();
    run();

    assert.deepEqual(events, [
        "pnpm exec changeset version --snapshot beta",
        "pnpm exec turbo run build",
        `log Publishing @sgx4u/date-time@${snapshotVersion} with dist-tag beta.`,
        `pnpm --filter @sgx4u/date-time publish ${publishFlags}`,
        `log Publishing @sgx4u/codemap@${snapshotVersion} with dist-tag beta.`,
        `pnpm --filter @sgx4u/codemap publish ${publishFlags}`,
        "restore",
    ]);
});

test("a failed build publishes nothing, logs no publish and still restores the checkout", () => {
    const { events, run } = runSnapshotWithFakes({ failOn: "build" });

    assert.throws(run, /build failed/);
    assert.deepEqual(events, [
        "pnpm exec changeset version --snapshot beta",
        "pnpm exec turbo run build",
        "restore",
    ]);
});

test("a failed publish stops later publishes, and only attempted packages are logged", () => {
    const { events, run } = runSnapshotWithFakes({
        failOn: "@sgx4u/date-time",
    });

    assert.throws(run, /@sgx4u\/date-time failed/);
    assert.ok(!events.some((event) => event.includes("@sgx4u/codemap")));
    assert.equal(events.at(-1), "restore");
});
