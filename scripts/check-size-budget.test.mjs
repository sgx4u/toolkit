/**
 * Checks how the size budget check fits, reads, describes and rewrites
 * limits, without starting pnpm.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
    describeBudgetProblems,
    fitLimit,
    formatLimit,
    readSizeBudgets,
    rewriteLimits,
} from "./check-size-budget.mjs";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));

test("the fitted limit is the smallest 10-byte step with 2% headroom", () => {
    for (const size of [1, 98, 521, 1347, 2018, 12593, 24715, 31257]) {
        const limit = fitLimit(size);
        assert.equal(limit % 10, 0);
        assert.ok(98 * limit >= 100 * size, `${size} under ${limit}`);
        assert.ok(
            98 * (limit - 10) < 100 * size,
            `${size} under ${limit - 10}`,
        );
    }
    assert.equal(fitLimit(1347), 1380);
    assert.equal(fitLimit(980), 1000);
    assert.equal(fitLimit(981), 1010);
});

test("limits are written in kB of 1,000 bytes without trailing zeros", () => {
    assert.equal(formatLimit(1380), "1.38 kB");
    assert.equal(formatLimit(1400), "1.4 kB");
    assert.equal(formatLimit(25000), "25 kB");
    assert.equal(formatLimit(540), "0.54 kB");
});

test("only entries with a size and a limit are read", () => {
    assert.deepEqual(
        readSizeBudgets(
            JSON.stringify([
                { name: "root", size: 980, sizeLimit: 1000 },
                { name: "no limit", size: 900 },
                { name: "float", size: 1347, sizeLimit: 1380.0000001 },
                { name: "floored", size: 1967, sizeLimit: 2009 },
            ]),
        ),
        [
            { name: "root", size: 980, limit: 1000, fittedLimit: 1000 },
            { name: "float", size: 1347, limit: 1380, fittedLimit: 1380 },
            { name: "floored", size: 1967, limit: 2010, fittedLimit: 2010 },
        ],
    );
    assert.deepEqual(readSizeBudgets("not json"), []);
    assert.deepEqual(readSizeBudgets('{ "name": "root" }'), []);
});

test("a limit that is too tight or too loose is a problem", () => {
    const problems = describeBudgetProblems([
        { name: "fits", size: 980, limit: 1000, fittedLimit: 1000 },
        { name: "tight", size: 1347, limit: 1350, fittedLimit: 1380 },
        { name: "loose", size: 521, limit: 600, fittedLimit: 540 },
    ]);
    assert.equal(problems.length, 2);
    assert.match(problems[0], /^tight: .*less than 2%.*should be 1\.38 kB/);
    assert.match(problems[1], /^loose: .*more than 2%.*should be 0\.54 kB/);
});

test("rewriting sets only the named entries' limits", () => {
    const config = [
        "const sizeLimitConfig = [",
        "    {",
        '        name: "first",',
        '        path: "dist/index.js",',
        '        import: "{ first }",',
        '        limit: "1 kB",',
        "    },",
        "    {",
        '        name: "second",',
        '        import: "{ second }",',
        '        limit: "2 kB",',
        "    },",
        "];",
    ].join("\n");
    const rewritten = rewriteLimits(config, [
        { name: "second", size: 1347, limit: 2000, fittedLimit: 1380 },
    ]);
    assert.match(rewritten, /name: "first",[^]*limit: "1 kB"/);
    assert.match(rewritten, /name: "second",[^]*limit: "1.38 kB"/);
    assert.throws(
        () =>
            rewriteLimits(config, [
                { name: "missing", size: 1, limit: 10, fittedLimit: 10 },
            ]),
        /exactly once/,
    );
});

test("every package budget names each entry once, so it can be rewritten", () => {
    const packagesDirectory = path.join(repositoryRoot, "packages");
    const names = existsSync(packagesDirectory)
        ? readdirSync(packagesDirectory)
        : [];
    for (const name of names) {
        let text;
        try {
            text = readFileSync(
                path.join(packagesDirectory, name, "size-limit.config.js"),
                "utf8",
            );
        } catch {
            continue;
        }
        const names = [...text.matchAll(/name: ("[^"]*"),/g)].map(
            (match) => match[1],
        );
        assert.equal(new Set(names).size, names.length, name);
    }
});
