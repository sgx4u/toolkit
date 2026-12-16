/**
 * Checks how the verify command reads its arguments and writes its report,
 * without starting pnpm.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { formatPackageReport, readSizeEntries } from "./verify-package.mjs";
import {
    listWorkspacePackages,
    selectPackages,
} from "./workspace-packages.mjs";

const scriptPath = fileURLToPath(
    new URL("./verify-package.mjs", import.meta.url),
);

const packages = ["array", "boolean", "date-time"].map((name) => ({
    name: `@sgx4u/${name}`,
    directory: `/repository/packages/${name}`,
    scripts: ["lint", "test"],
    devDependencies: ["fast-check"],
}));

const passingReport = {
    name: "@sgx4u/array",
    results: [
        { task: "lint", items: ["V-9"], passed: true },
        { task: "test", items: ["V-7", "V-10"], passed: true },
        { task: "build", items: ["V-9"], passed: true },
    ],
    thresholds: { lines: 100, branches: 90 },
    sizes: [
        { name: "chunk", headroomPercent: 34.3 },
        { name: "core", headroomPercent: 1.96 },
        { name: "root", headroomPercent: 1.24 },
    ],
};

test("a package is named with or without its scope", () => {
    for (const name of ["array", "@sgx4u/array"]) {
        assert.deepEqual(selectPackages([name], packages), [packages[0]]);
    }
});

test("no name selects every package", () => {
    assert.deepEqual(selectPackages([], packages), packages);
    assert.deepEqual(selectPackages(["--"], packages), packages);
});

test("a package named twice is checked once", () => {
    assert.deepEqual(
        selectPackages(["array", "@sgx4u/array", "boolean"], packages),
        [packages[0], packages[1]],
    );
});

test("an unknown name and an unknown option are errors", () => {
    assert.throws(() => selectPackages(["arrays"], packages), {
        message:
            "No package is named arrays. The packages are: array, boolean, date-time.",
    });
    assert.throws(() => selectPackages(["--fast"], packages), {
        message: "Unknown option --fast.",
    });
});

test("the command exits non-zero for an unknown name", () => {
    const result = spawnSync(
        process.execPath,
        [scriptPath, "no-such-package"],
        {
            encoding: "utf8",
        },
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^No package is named no-such-package\./);
});

test("the workspace packages come from packages/, not config/", () => {
    const root = mkdtempSync(path.join(tmpdir(), "workspace-packages-"));
    try {
        for (const [folder, name] of [
            ["packages/beta", "@sgx4u/beta"],
            ["packages/alpha", "@sgx4u/alpha"],
            ["config/vitest-config", "@sgx4u/vitest-config"],
        ]) {
            mkdirSync(path.join(root, folder), { recursive: true });
            writeFileSync(
                path.join(root, folder, "package.json"),
                JSON.stringify({ name }),
            );
        }
        assert.deepEqual(
            listWorkspacePackages(root).map(({ name }) => name),
            ["@sgx4u/alpha", "@sgx4u/beta"],
        );
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("a repository without packages/ has no workspace packages", () => {
    const root = mkdtempSync(path.join(tmpdir(), "workspace-packages-"));
    try {
        assert.deepEqual(listWorkspacePackages(root), []);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("the report has one line per checklist item", () => {
    assert.equal(
        formatPackageReport(passingReport, "v26.0.0"),
        [
            "@sgx4u/array",
            "  V-7  pass  test",
            "  V-9  pass  lint, build",
            "  V-10 pass  test (Node v26.0.0 here, 22.12.0 in CI)",
            "  coverage threshold: lines 100, branches 90, functions -, statements -",
            "  size headroom:",
            "    chunk   34.3%",
            "    core     2.0%",
            "    root     1.2%  below 2%",
        ].join("\n"),
    );
});

test("a failed item names only the checks that failed", () => {
    const report = formatPackageReport(
        {
            ...passingReport,
            results: passingReport.results.map((result) => ({
                ...result,
                passed: result.task !== "build",
            })),
        },
        "v26.0.0",
    );
    assert.match(report, /^ {2}V-7 {2}pass {2}test$/m);
    assert.match(report, /^ {2}V-9 {2}FAIL {2}build$/m);
});

test("the written rules show how many findings the baseline allows", () => {
    const report = formatPackageReport(
        {
            ...passingReport,
            results: [
                {
                    task: "layout",
                    items: ["V-1"],
                    passed: true,
                    knownCount: 0,
                },
                {
                    task: "names and types",
                    items: ["V-5"],
                    passed: true,
                    knownCount: 3,
                },
                ...passingReport.results,
            ],
        },
        "v26.0.0",
    );
    assert.match(report, /^ {2}V-1 {2}pass {2}layout$/m);
    assert.match(
        report,
        /^ {2}V-5 {2}pass {2}names and types \(3 known in the baseline\)$/m,
    );
});

test("a package without a budget or a threshold says so", () => {
    const report = formatPackageReport(
        { ...passingReport, thresholds: undefined, sizes: [] },
        "v26.0.0",
    );
    assert.match(report, /coverage threshold: none/);
    assert.match(report, /size headroom: no size budget was read/);
});

test("headroom is the share of the limit that is left", () => {
    assert.deepEqual(
        readSizeEntries(
            JSON.stringify([
                { name: "root", size: 900, sizeLimit: 1000 },
                { name: "over", size: 1100, sizeLimit: 1000 },
                { name: "no limit", size: 900 },
            ]),
        ),
        [
            { name: "root", headroomPercent: 10 },
            { name: "over", headroomPercent: -10 },
        ],
    );
});

test("size output that is not a list of entries gives no headroom", () => {
    for (const output of ["", "not json", '{ "error": "missing file" }']) {
        assert.deepEqual(readSizeEntries(output), []);
    }
});
