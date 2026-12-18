import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { findPackProblems, listPublishablePackages } from "./check-pack.mjs";

test("a repository without packages has nothing to pack", () => {
    const root = mkdtempSync(path.join(tmpdir(), "sgx4u-pack-"));
    try {
        assert.deepEqual(listPublishablePackages(root), []);
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("private packages and folders without a manifest are skipped", () => {
    const root = mkdtempSync(path.join(tmpdir(), "sgx4u-pack-"));
    try {
        for (const [name, manifest] of [
            ["array", { name: "array" }],
            ["tooling", { name: "tooling", private: true }],
        ]) {
            mkdirSync(path.join(root, "packages", name), { recursive: true });
            writeFileSync(
                path.join(root, "packages", name, "package.json"),
                JSON.stringify(manifest),
            );
        }
        mkdirSync(path.join(root, "packages", "empty"));
        assert.deepEqual(
            listPublishablePackages(root).map((directory) =>
                path.basename(directory),
            ),
            ["array"],
        );
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
});

test("a pack with tests, guides or source maps is rejected", () => {
    const files = [
        "LICENSE",
        "README.md",
        "dist/index.js",
        "dist/index.js.map",
        "src/a/a.ts",
        "src/a/a.test.ts",
        "src/a/a.md",
    ];
    assert.deepEqual(findPackProblems(files, 10), [
        "includes dist/index.js.map, which is not publishable.",
        "includes src/a/a.test.ts, which is not publishable.",
        "includes src/a/a.md, which is not publishable.",
    ]);
});

test("a pack without LICENSE or over the cap is rejected", () => {
    assert.equal(findPackProblems(["dist/index.js"], 10).length, 1);
    assert.equal(findPackProblems(["LICENSE"], 2_000_000).length, 1);
    assert.deepEqual(findPackProblems(["LICENSE", "dist/index.js"], 10), []);
});
