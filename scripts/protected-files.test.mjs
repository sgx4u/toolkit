import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import {
    evaluatePullRequest,
    formatSummary,
    matchingPattern,
    parseFilesJson,
    parseRules,
} from "./protected-files.mjs";

const repositoryRoot = path.resolve(import.meta.dirname, "..");
const rules = parseRules(
    readFileSync(
        path.join(repositoryRoot, ".github", "protected-files.txt"),
        "utf8",
    ),
);

const protectedPaths = [
    "turbo.json",
    "tsconfig.json",
    "pnpm-workspace.yaml",
    "package.json",
    "eslint.config.js",
    "turbo/generators/config.ts",
    "turbo/generators/templates/package/package.json.hbs",
    ".vscode/settings.json",
    ".github/workflows/protected-files.yml",
    ".github/protected-files.txt",
    ".github/CODEOWNERS",
    "pnpm-lock.yaml",
    ".npmrc",
    ".nvmrc",
    ".changeset/config.json",
    "lefthook.yml",
    "commitlint.config.js",
    ".editorconfig",
    ".prettierignore",
    ".gitattributes",
    "scripts/protected-files.mjs",
    "AGENTS.md",
    "CLAUDE.md",
    "GEMINI.md",
    "docs/brain/product.md",
    "LICENSE",
    "SECURITY.md",
    "config/eslint-config/index.js",
    "config/tsconfig/base.json",
    "packages/example/package.json",
    "packages/example/tsconfig.json",
    "packages/example/tsdown.config.ts",
    "packages/example/turbo.json",
    "packages/example/eslint.config.js",
    "packages/example/vitest.config.ts",
    "packages/example/size-limit.config.js",
];

const openPaths = [
    "packages/example/src/index.ts",
    "packages/example/src/split/split.ts",
    "packages/example/src/split/split.test.ts",
    "packages/example/README.md",
    "packages/example/FUNCTIONS.md",
    "packages/example/CHANGELOG.md",
    "README.md",
    "CONTRIBUTING.md",
    "CHANGELOG.md",
    ".changeset/brave-lions-dance.md",
    ".changeset/README.md",
    "LICENSE.bak",
    "docs/brain/product.md.bak",
    "docs/brain/README.md",
    "turbo.json.md",
    "packages/example/nested/package.json",
    "packages/example/src/package.json",
];

test("every listed protected path matches a pattern", () => {
    for (const filePath of protectedPaths) {
        assert.notEqual(
            matchingPattern(filePath, rules.protectedPatterns),
            undefined,
            `${filePath} should be protected`,
        );
    }
});

test("package source, READMEs, and other open paths match nothing", () => {
    for (const filePath of openPaths) {
        assert.equal(
            matchingPattern(filePath, rules.protectedPatterns),
            undefined,
            `${filePath} should be open`,
        );
    }
});

test("a folder pattern does not match a sibling with the same prefix", () => {
    assert.equal(
        matchingPattern("turbo-extra/file.ts", ["turbo/**"]),
        undefined,
    );
    assert.equal(
        matchingPattern("scripts-old/a.mjs", ["scripts/**"]),
        undefined,
    );
});

test("the owner, Dependabot and the release app are exempt authors", () => {
    assert.deepEqual(
        rules.exemptAuthors.map((author) => author.toLowerCase()),
        ["sgx4u", "dependabot[bot]", "sgx4u-release-bot[bot]"],
    );

    for (const author of [
        "sgx4u",
        "SGX4U",
        "dependabot[bot]",
        "sgx4u-release-bot[bot]",
    ]) {
        const result = evaluatePullRequest({
            author,
            files: [{ filename: "turbo.json" }],
            rules,
        });

        assert.equal(result.status, "exempt", `${author} should be exempt`);
    }
});

test("an outside pull request that changes a protected file fails", () => {
    const result = evaluatePullRequest({
        author: "outside-contributor",
        files: [
            { filename: "packages/example/src/split/split.ts" },
            { filename: ".github/workflows/release.yml" },
            { filename: "packages/other/package.json" },
        ],
        rules,
    });

    assert.equal(result.status, "failed");
    assert.deepEqual(
        result.touched.map((entry) => entry.path),
        [".github/workflows/release.yml", "packages/other/package.json"],
    );
});

test("an outside pull request that changes only package source passes", () => {
    const result = evaluatePullRequest({
        author: "outside-contributor",
        files: [
            { filename: "packages/example/src/split/split.ts" },
            { filename: "packages/example/README.md" },
            { filename: "packages/example/FUNCTIONS.md" },
        ],
        rules,
    });

    assert.equal(result.status, "passed");
});

test("a rename away from a protected path still fails", () => {
    const result = evaluatePullRequest({
        author: "outside-contributor",
        files: [
            {
                filename: "old-security.md",
                previous_filename: "SECURITY.md",
                status: "renamed",
            },
        ],
        rules,
    });

    assert.equal(result.status, "failed");
    assert.deepEqual(result.touched, [
        {
            path: "SECURITY.md",
            pattern: "SECURITY.md",
            renamedTo: "old-security.md",
        },
    ]);
});

test("a rename into a protected path fails", () => {
    const result = evaluatePullRequest({
        author: "outside-contributor",
        files: [
            {
                filename: "scripts/new-release.mjs",
                previous_filename: "tools/new-release.mjs",
                status: "renamed",
            },
        ],
        rules,
    });

    assert.equal(result.status, "failed");
    assert.equal(result.touched[0]?.path, "scripts/new-release.mjs");
});

test("the files JSON may be flat or split into pages", () => {
    const flat = [{ filename: "a.ts" }, { filename: "b.ts" }];
    const paged = [[{ filename: "a.ts" }], [{ filename: "b.ts" }]];

    assert.deepEqual(parseFilesJson(JSON.stringify(flat)), flat);
    assert.deepEqual(parseFilesJson(JSON.stringify(paged)), flat);
});

test("a rules file with an unknown section or no patterns is rejected", () => {
    assert.throws(
        () => parseRules("[protectd]\nturbo.json\n"),
        /Unknown section/,
    );
    assert.throws(() => parseRules("turbo.json\n"), /outside a section/);
    assert.throws(
        () => parseRules("[exempt-authors]\nsgx4u\n"),
        /no protected/,
    );
});

test("the failure summary lists each protected file", () => {
    const result = evaluatePullRequest({
        author: "outside-contributor",
        files: [{ filename: "pnpm-lock.yaml" }],
        rules,
    });
    const summary = formatSummary(result, "outside-contributor");

    assert.match(summary, /owner must review these core changes/);
    assert.match(summary, /\| `pnpm-lock\.yaml` \| `pnpm-lock\.yaml` \|/);
});
