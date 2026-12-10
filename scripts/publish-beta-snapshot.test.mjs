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
    packagesWithChangedVersions,
    readPackageVersions,
    snapshotPublishCommands,
} from "./publish-beta-snapshot.mjs";

test("snapshot publish only includes packages whose version changed", () => {
    const versionsBefore = new Map([
        ["@sgx4u/date-time", "0.0.0"],
        ["@sgx4u/example", "0.0.0"],
    ]);
    const versionsAfter = new Map([
        ["@sgx4u/date-time", "0.0.0-beta-1732521600000"],
        ["@sgx4u/example", "0.0.0"],
    ]);
    assert.deepEqual(
        packagesWithChangedVersions(versionsBefore, versionsAfter),
        [
            {
                packageName: "@sgx4u/date-time",
                version: "0.0.0-beta-1732521600000",
            },
        ],
    );
});

test("the build runs after the snapshot versions exist, before any publish", () => {
    const commands = snapshotPublishCommands([
        { packageName: "@sgx4u/date-time", version: "0.0.0-beta-1" },
        { packageName: "@sgx4u/codemap", version: "0.0.0-beta-1" },
    ]);

    assert.deepEqual(commands[0], {
        file: "pnpm",
        args: ["exec", "turbo", "run", "build"],
    });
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

test("snapshot versions stay 0.0.0 prereleases and are not committed by Changesets", () => {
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
        assert.equal(version, "0.0.0", packageName);
    }
    assert.equal(versions.has("@sgx4u/eslint-config"), false);
    assert.equal(versions.has("@sgx4u/tsconfig"), false);
});

/**
 * Publishable library names, discovered without `readPackageVersions`.
 *
 * The glob stays one directory deep, so nested presets under
 * `packages/config` are not included, and a direct child named `config` is
 * skipped as well. A manifest that is not a regular file, a package with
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
        if (path.basename(path.dirname(relativeManifestPath)) === "config") {
            continue;
        }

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
