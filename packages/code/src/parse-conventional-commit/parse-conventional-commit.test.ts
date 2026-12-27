import { describe, expect, it } from "vitest";
import { parseConventionalCommit } from "./parse-conventional-commit.js";

describe("parseConventionalCommit", () => {
    it("reads a footer with a long run of blank lines in linear time", () => {
        const started = performance.now();
        const parsed = parseConventionalCommit(
            `feat: a\n\nFixes: x${"\n".repeat(100_000)}y\n\n\n`,
        );
        expect(performance.now() - started).toBeLessThan(2000);
        expect(parsed?.footers).toEqual([
            { token: "Fixes", value: `x${"\n".repeat(100_000)}y` },
        ]);
    });

    it("keeps a footer line with no blank line before it in the body", () => {
        expect(
            parseConventionalCommit("feat: a\n\nbody\nBREAKING CHANGE: x"),
        ).toMatchObject({
            breaking: false,
            body: "body\nBREAKING CHANGE: x",
            footers: [],
        });
    });

    it.each([
        ["BREAKING CHANGE:\n- removed x", "BREAKING CHANGE", "- removed x"],
        ["BREAKING-CHANGE:\nremoved x", "BREAKING-CHANGE", "removed x"],
        ["BREAKING CHANGE: \nremoved x", "BREAKING CHANGE", "removed x"],
        ["BREAKING CHANGE:\t\n\nremoved x", "BREAKING CHANGE", "removed x"],
        ["BREAKING CHANGE:", "BREAKING CHANGE", ""],
        ["BREAKING CHANGE:\t", "BREAKING CHANGE", ""],
        ["BREAKING CHANGE:  ", "BREAKING CHANGE", ""],
    ])("reads %j as a breaking footer", (footer, token, value) => {
        for (const start of ["", "\nbody\n"]) {
            expect(
                parseConventionalCommit(`feat: a\n${start}\n${footer}`),
            ).toMatchObject({
                breaking: true,
                footers: [{ token, value }],
            });
        }
    });

    it("needs capitals in a breaking footer", () => {
        expect(
            parseConventionalCommit("feat: a\n\nBreaking change: x"),
        ).toMatchObject({ breaking: false, footers: [] });
    });

    it("keeps a later paragraph in the last footer's value", () => {
        expect(
            parseConventionalCommit(
                "feat: add\n\nBREAKING CHANGE: api\n\nmore detail",
            ),
        ).toEqual({
            type: "feat",
            scope: undefined,
            breaking: true,
            description: "add",
            body: undefined,
            footers: [
                { token: "BREAKING CHANGE", value: "api\n\nmore detail" },
            ],
        });
    });

    it("reads lines after a footer as its value, as the specification says", () => {
        expect(
            parseConventionalCommit(
                "feat: add\n\nFixes: #12\nThis also updates the docs.",
            ),
        ).toEqual({
            type: "feat",
            scope: undefined,
            breaking: false,
            description: "add",
            body: undefined,
            footers: [
                { token: "Fixes", value: "#12\nThis also updates the docs." },
            ],
        });
    });

    it("reads the header, scope and breaking mark", () => {
        expect(parseConventionalCommit("feat: add parser")).toEqual({
            type: "feat",
            scope: undefined,
            breaking: false,
            description: "add parser",
            body: undefined,
            footers: [],
        });
        expect(parseConventionalCommit("feat(parser): add parser")?.scope).toBe(
            "parser",
        );
        expect(parseConventionalCommit("feat!: break")?.breaking).toBe(true);
        expect(parseConventionalCommit("feat(api)!: break")?.breaking).toBe(
            true,
        );
        expect(parseConventionalCommit("not a commit")).toBeUndefined();
        expect(parseConventionalCommit("feat:no space")).toBeUndefined();
        expect(parseConventionalCommit("")).toBeUndefined();
    });

    it("reads the body and footers, including breaking footers", () => {
        expect(parseConventionalCommit("fix: bug\n\nbody text")).toMatchObject({
            body: "body text",
            footers: [],
        });
        expect(
            parseConventionalCommit(
                "fix: bug\n\nbody\n\nReviewed-by: Ada\nBREAKING CHANGE: api",
            ),
        ).toEqual({
            type: "fix",
            scope: undefined,
            breaking: true,
            description: "bug",
            body: "body",
            footers: [
                { token: "Reviewed-by", value: "Ada" },
                { token: "BREAKING CHANGE", value: "api" },
            ],
        });
        expect(
            parseConventionalCommit("fix: bug\n\nCloses #1")?.footers,
        ).toEqual([{ token: "Closes", value: "#1" }]);
        expect(
            parseConventionalCommit(
                "feat: x\n\nbody line\ncontinues\n\nToken: value\nmore of value",
            )?.footers,
        ).toEqual([{ token: "Token", value: "value\nmore of value" }]);
        expect(
            parseConventionalCommit("fix: bug\n\nBREAKING-CHANGE: gone")
                ?.breaking,
        ).toBe(true);
        expect(
            parseConventionalCommit("feat: add\nbody without blank"),
        ).toEqual({
            type: "feat",
            scope: undefined,
            breaking: false,
            description: "add",
            body: undefined,
            footers: [],
        });
        expect(
            parseConventionalCommit("feat: add\nReviewed-by: Ada")?.footers,
        ).toEqual([{ token: "Reviewed-by", value: "Ada" }]);
    });

    it.each([
        ["feat: a\nloose\n\nbody\n", "body", []],
        ["feat: a\nloose\nFixes: x", undefined, [["Fixes", "x"]]],
        ["feat: a\nloose", undefined, []],
        [
            "feat: a\r\n\r\n\r\nbody\r\n\r\nFixes: x\r\n",
            "body",
            [["Fixes", "x"]],
        ],
        ["feat: a\n\n  body\n  \n\n", "  body", []],
        [
            "feat: a\n\nBREAKING-CHANGES: x",
            undefined,
            [["BREAKING-CHANGES", "x"]],
        ],
    ])("finds the body and the footers of %j", (message, body, footers) => {
        expect(parseConventionalCommit(message)).toEqual({
            type: "feat",
            scope: undefined,
            breaking: false,
            description: "a",
            body,
            footers: footers.map(([token, value]) => ({ token, value })),
        });
    });

    it("finishes 100,000-character messages in linear time", () => {
        const inputs = [
            "feat: x\n" + "\n".repeat(99_992),
            "feat: x\n" + "a: b\n\n".repeat(16_000),
            "feat: x\n\n" + "BREAKING CHANGE: ".repeat(6_000),
            "a".repeat(100_000),
            `feat: x\n\n${"a".repeat(100_000)}`,
            `feat: x\n\nBREAKING CHANGE:${" ".repeat(100_000)}x`,
        ];
        for (const text of inputs) {
            const started = performance.now();
            parseConventionalCommit(text);
            expect(performance.now() - started).toBeLessThan(2000);
        }
    });
});
