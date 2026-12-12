import { execFileSync } from "node:child_process";
import {
    existsSync,
    readdirSync,
    readFileSync,
    statSync,
    unlinkSync,
    writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runPnpmSync } from "./pnpm-process.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");

/**
 * Allows a beta snapshot publish only from the beta branch or a local run.
 *
 * The publish-snapshot job calls this with `GITHUB_REF_NAME` before it rewrites
 * versions. `develop` and `production` throw because a committed prerelease
 * on those branches would later ship as `latest`. An empty or missing branch
 * name is a local dry run: GitHub Actions sets `GITHUB_REF_NAME` on every
 * workflow run, so a job on the wrong branch still fails.
 *
 * @param {string | undefined} branchName `GITHUB_REF_NAME`, or unset for a local run.
 * @returns {void}
 * @throws {Error} When `branchName` is set and is not `beta`. The message names the branch.
 * @example
 * assertBetaSnapshotBranch("beta")
 */
export function assertBetaSnapshotBranch(branchName) {
    if (
        branchName === "beta" ||
        branchName === undefined ||
        branchName === ""
    ) {
        return;
    }
    throw new Error(
        `Refusing to publish a beta snapshot from "${branchName}". Snapshots run on the beta branch only, and the prerelease versions are not committed.`,
    );
}

/**
 * @param {string} parentDirectory
 * @param {Map<string, string>} versions
 */
function collectPackageVersions(parentDirectory, versions) {
    if (
        !existsSync(parentDirectory) ||
        !statSync(parentDirectory).isDirectory()
    ) {
        return;
    }

    for (const packageDirectoryName of readdirSync(parentDirectory)) {
        const manifestPath = path.join(
            parentDirectory,
            packageDirectoryName,
            "package.json",
        );
        let manifestText;
        try {
            if (!statSync(manifestPath).isFile()) {
                continue;
            }
            manifestText = readFileSync(manifestPath, "utf8");
        } catch {
            continue;
        }
        const packageManifest = JSON.parse(manifestText);
        if (
            packageManifest.private === true ||
            typeof packageManifest.name !== "string"
        ) {
            continue;
        }
        versions.set(packageManifest.name, String(packageManifest.version));
    }
}

/**
 * Published library names and the versions committed in their manifests.
 *
 * Only direct children of `packages/` are read, so the presets under
 * `config/` are never seen.
 * A private package, or a manifest with no string `name`, is skipped.
 *
 * @param {string} rootDirectory Repository root.
 * @returns {Map<string, string>} Package name to its `version` string. Empty when `packages/` is missing.
 * @example
 * readPackageVersions(repositoryRoot)
 */
export function readPackageVersions(rootDirectory) {
    /** @type {Map<string, string>} */
    const versions = new Map();
    const packagesDirectory = path.join(rootDirectory, "packages");
    collectPackageVersions(packagesDirectory, versions);
    return versions;
}

/**
 * Packages whose version string changed between two {@link readPackageVersions} maps.
 *
 * The publish-snapshot job uses this to decide what to publish. A package that
 * exists only in `versionsBefore` is omitted, because a removed package has
 * nothing to publish. Order follows `versionsAfter`.
 *
 * @param {Map<string, string>} versionsBefore Versions before `changeset version --snapshot`.
 * @param {Map<string, string>} versionsAfter Versions after that command.
 * @returns {{ packageName: string, version: string }[]} The new version for each package that changed.
 * @example
 * packagesWithChangedVersions(versionsBefore, versionsAfter)
 */
export function packagesWithChangedVersions(versionsBefore, versionsAfter) {
    /** @type {{ packageName: string, version: string }[]} */
    const changed = [];
    for (const [packageName, version] of versionsAfter) {
        if (versionsBefore.get(packageName) !== version) {
            changed.push({ packageName, version });
        }
    }
    return changed;
}

/**
 * The beta snapshot version for the package version already committed.
 *
 * The published version is the committed version, `beta`, and the UTC date
 * as `ddmmyy`. A package at `1.0.0` on 12 December 2026 is
 * `1.0.0-beta-121226`. The date is zero-padded and uses UTC so a runner in
 * another time zone publishes the same version.
 *
 * @param {string} packageVersion Committed `version`, such as `1.0.0`.
 * @param {Date} date Moment the snapshot is published.
 * @returns {string} `<version>-beta-<ddmmyy>`.
 * @example
 * betaSnapshotVersion("1.0.0", new Date("2026-12-12T00:00:00.000Z"))
 */
export function betaSnapshotVersion(packageVersion, date) {
    const day = String(date.getUTCDate()).padStart(2, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const year = String(date.getUTCFullYear() % 100).padStart(2, "0");
    return `${packageVersion}-beta-${day}${month}${year}`;
}

/**
 * The commands that follow `changeset version --snapshot beta`, in order.
 *
 * The build comes first and runs after the versions are written. The build
 * inlines a package's `version` (the `codemap` command prints it), so building
 * before the snapshot version exists would publish a package that reports the
 * version it had before the snapshot. Each changed package is then published
 * with the `beta` dist-tag.
 *
 * @param {{ packageName: string, version: string }[]} changed Packages from {@link packagesWithChangedVersions}.
 * @returns {{ args: string[], publish?: { packageName: string, version: string } }[]} The pnpm argument lists to run from the repository root, in order. A publish command also names the package and version it publishes.
 * @example
 * snapshotPublishCommands([{ packageName: "@sgx4u/date-time", version: "1.0.0-beta-121226" }])
 */
export function snapshotPublishCommands(changed) {
    return [
        { args: ["exec", "turbo", "run", "build"] },
        ...changed.map(({ packageName, version }) => ({
            publish: { packageName, version },
            args: [
                "--filter",
                packageName,
                "publish",
                "--tag",
                "beta",
                "--no-git-checks",
                "--access",
                "public",
            ],
        })),
    ];
}

/**
 * @param {string} rootDirectory
 * @param {string} relativePath
 */
function isTracked(rootDirectory, relativePath) {
    try {
        execFileSync(
            "git",
            ["ls-files", "--error-unmatch", "--", relativePath],
            {
                cwd: rootDirectory,
                stdio: "ignore",
            },
        );
        return true;
    } catch {
        return false;
    }
}

/**
 * Deletes untracked `CHANGELOG.md` files Changesets created for the snapshot.
 *
 * Changesets writes that file when a library does not have one yet. The
 * snapshot must not leave it in the worktree. Only direct children of
 * `packages/` are libraries, so the scan stays one level deep. Tracked
 * changelogs are left in place, and every other untracked file is left alone.
 *
 * @param {string} rootDirectory
 */
function removeUntrackedChangelogs(rootDirectory) {
    const packagesDirectory = path.join(rootDirectory, "packages");
    if (
        !existsSync(packagesDirectory) ||
        !statSync(packagesDirectory).isDirectory()
    ) {
        return;
    }

    for (const entryName of readdirSync(packagesDirectory)) {
        const changelogPath = path.join(
            packagesDirectory,
            entryName,
            "CHANGELOG.md",
        );
        if (!existsSync(changelogPath) || !statSync(changelogPath).isFile()) {
            continue;
        }
        const relativePath = path.relative(rootDirectory, changelogPath);
        if (!isTracked(rootDirectory, relativePath)) {
            unlinkSync(changelogPath);
        }
    }
}

/**
 * Snapshot version bumps exist only so npm can publish them.
 * Restoring the checkout means a later step cannot commit them onto beta,
 * where a graduation pull request could carry them into develop.
 *
 * @param {string} rootDirectory
 */
function discardUncommittedSnapshotEdits(rootDirectory) {
    execFileSync(
        "git",
        [
            "restore",
            "--source=HEAD",
            "--worktree",
            "--staged",
            "--",
            "package.json",
            "pnpm-lock.yaml",
            "packages",
            ".changeset",
        ],
        { cwd: rootDirectory, stdio: "inherit" },
    );
    removeUntrackedChangelogs(rootDirectory);
    const status = execFileSync(
        "git",
        [
            "status",
            "--porcelain",
            "--",
            "package.json",
            "pnpm-lock.yaml",
            "packages",
            ".changeset",
        ],
        { cwd: rootDirectory, encoding: "utf8" },
    );
    if (status.trim() !== "") {
        throw new Error(
            `Snapshot version bumps are still present and must not be committed:\n${status}`,
        );
    }
}

/**
 * Runs pnpm in the repository root and throws when it fails, as
 * `execFileSync` did before the Windows-safe helper replaced it.
 *
 * @param {string[]} pnpmArguments
 * @returns {void}
 */
function runPnpmOrThrow(pnpmArguments) {
    const result = runPnpmSync(pnpmArguments, {
        cwd: repositoryRoot,
        stdio: "inherit",
    });
    if (result.error !== undefined) {
        throw result.error;
    }
    if (result.status !== 0) {
        throw new Error(
            `pnpm ${pnpmArguments.join(" ")} exited with ${result.status ?? "no status"}.`,
        );
    }
}

/**
 * Writes the beta snapshot versions, builds, and publishes each changed package.
 *
 * The steps are `changeset version --snapshot beta`, then the build, then
 * one publish per changed package, in that order. The "Publishing" line is
 * logged right before each publish runs, so a failed build logs no publish.
 * The checkout is restored afterwards even when a step fails. Every side
 * effect comes from `dependencies`, so a test can drive the whole sequence.
 *
 * Changesets decides which packages have a pending changeset. Their versions
 * are then replaced with {@link betaSnapshotVersion} before the build, so the
 * published tarball and any inlined version use `<version>-beta-<ddmmyy>`.
 *
 * @param {{
 *     branchName: string | undefined,
 *     readVersions: () => Map<string, string>,
 *     runPnpm: (pnpmArguments: string[]) => void,
 *     restoreCheckout: () => void,
 *     log: (message: string) => void,
 *     now?: () => Date,
 *     applyVersions?: (changed: { packageName: string, version: string }[]) => void,
 * }} dependencies The branch name, how to read versions, run pnpm (throwing on failure), restore the checkout, and log. `now` defaults to the current time. `applyVersions` writes the beta versions into the manifests.
 * @returns {void}
 * @throws {Error} When the branch is not `beta`, or when a pnpm step throws.
 * @example
 * publishBetaSnapshots({ branchName: "beta", readVersions, runPnpm, restoreCheckout, log: console.log })
 */
export function publishBetaSnapshots(dependencies) {
    const {
        branchName,
        readVersions,
        runPnpm,
        restoreCheckout,
        log,
        now = () => new Date(),
        applyVersions,
    } = dependencies;
    assertBetaSnapshotBranch(branchName);
    const versionsBefore = readVersions();
    if (versionsBefore.size === 0) {
        log("No packages to publish. Nothing published to the beta tag.");
        return;
    }

    try {
        runPnpm(["exec", "changeset", "version", "--snapshot", "beta"]);
        const detected = packagesWithChangedVersions(
            versionsBefore,
            readVersions(),
        );
        if (detected.length === 0) {
            log("No pending changesets. Nothing published to the beta tag.");
            return;
        }
        const date = now();
        const changed = detected.map(({ packageName }) => ({
            packageName,
            version: betaSnapshotVersion(versionsBefore.get(packageName), date),
        }));
        applyVersions?.(changed);
        for (const { args, publish } of snapshotPublishCommands(changed)) {
            if (publish !== undefined) {
                log(
                    `Publishing ${publish.packageName}@${publish.version} with dist-tag beta.`,
                );
            }
            runPnpm(args);
        }
    } finally {
        restoreCheckout();
    }
}

/**
 * Writes each beta snapshot version into that library's package.json.
 *
 * Only direct children of `packages/` are libraries. A name that is not in
 * `changed` is left as Changesets wrote it.
 *
 * @param {string} rootDirectory
 * @param {{ packageName: string, version: string }[]} changed
 */
function applyBetaSnapshotVersions(rootDirectory, changed) {
    const versions = new Map(
        changed.map(({ packageName, version }) => [packageName, version]),
    );
    const packagesDirectory = path.join(rootDirectory, "packages");
    if (
        !existsSync(packagesDirectory) ||
        !statSync(packagesDirectory).isDirectory()
    ) {
        return;
    }
    for (const packageDirectoryName of readdirSync(packagesDirectory)) {
        const manifestPath = path.join(
            packagesDirectory,
            packageDirectoryName,
            "package.json",
        );
        if (!existsSync(manifestPath) || !statSync(manifestPath).isFile()) {
            continue;
        }
        const packageManifest = JSON.parse(readFileSync(manifestPath, "utf8"));
        const version = versions.get(packageManifest.name);
        if (version === undefined) {
            continue;
        }
        packageManifest.version = version;
        writeFileSync(
            manifestPath,
            `${JSON.stringify(packageManifest, null, 4)}\n`,
        );
    }
}

function main() {
    publishBetaSnapshots({
        branchName: process.env.GITHUB_REF_NAME,
        readVersions: () => readPackageVersions(repositoryRoot),
        runPnpm: runPnpmOrThrow,
        restoreCheckout: () => discardUncommittedSnapshotEdits(repositoryRoot),
        log: (message) => console.log(message),
        applyVersions: (changed) =>
            applyBetaSnapshotVersions(repositoryRoot, changed),
    });
}

if (
    process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
    main();
}
