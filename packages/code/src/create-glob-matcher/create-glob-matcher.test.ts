import { describe, expect, it } from "vitest";
import { matchesGlob } from "../matches-glob/matches-glob.js";
import { compileGlobs } from "../utils/glob-automaton.util.js";
import { createGlobMatcher } from "./create-glob-matcher.js";

const patterns: (string | readonly string[])[] = [
    "",
    "*",
    "**",
    "**/*",
    "a/**",
    "**/a",
    "a/**/b",
    "*.ts",
    "**/*.{ts,tsx}",
    "{,a}",
    ".*",
    "**/.env*",
    "a/../b",
    "{.,..}/a",
    "?",
    "??",
    "[.]env",
    "[!a]*",
    "page-{01..12}.md",
    "*.@(ts|tsx)",
    "+(a|b).md",
    "*(a)b",
    "?(x)y",
    "!(*.test).ts",
    "{!(a),*.md}",
    "src/!(node_modules)/**/*.ts",
    "!*.ts",
    "!!*.ts",
    "\\!a",
    "README.md",
    "+(a|!(b))",
    "!+(a|!(b))",
    [],
    ["!**/*.ts"],
    ["!a", "!b"],
    ["src/**", "!**/*.test.ts"],
    ["src/**", "!**/*.test.ts", "src/keep.test.ts"],
    ["**", "!+(a|!(b))"],
    ["+(a|!(b))", "*.md"],
];

const paths = [
    "",
    ".",
    "..",
    "./",
    "./a",
    "././a.ts",
    "a",
    "A",
    "b",
    "!a",
    "a/",
    "a/b",
    "a/x/y/b",
    "a/../b",
    "a/./b",
    "../a",
    ".env",
    "a/.env",
    ".git/config",
    "readme.md",
    "README.md",
    "index.ts",
    "INDEX.TS",
    "a.tsx",
    "a.test.ts",
    "src/a.ts",
    "src/a.test.ts",
    "src/keep.test.ts",
    "src/x/y.ts",
    "src/node_modules/y.ts",
    "page-07.md",
    "aaab",
    "xy",
    "σ/ς.ts",
    "😀.md",
];

const allOptions = [
    {},
    { dot: true },
    { ignoreCase: true },
    { dot: true, ignoreCase: true },
];

describe("createGlobMatcher", () => {
    it.each(allOptions)("answers as matchesGlob does with %j", (options) => {
        for (const pattern of patterns) {
            const matches = createGlobMatcher({ pattern, ...options });
            // The second round reads kept states.
            for (const path of [...paths, ...[...paths].reverse()]) {
                expect([pattern, path, matches(path)]).toEqual([
                    pattern,
                    path,
                    matchesGlob({ path, pattern, ...options }),
                ]);
            }
        }
    });

    it.each([1, 2, 5, 20, 100])(
        "answers the same when it can keep only %j",
        (room) => {
            for (const pattern of patterns) {
                const options = { dot: false, ignoreCase: false };
                const matches = compileGlobs(pattern, options, room);
                for (const path of [...paths, ...paths]) {
                    expect([pattern, path, matches(path)]).toEqual([
                        pattern,
                        path,
                        matchesGlob({ path, pattern }),
                    ]);
                }
            }
        },
    );

    it("takes a bare pattern, a list or one object", () => {
        expect(createGlobMatcher("*.ts")("a.ts")).toBe(true);
        expect(createGlobMatcher(["*.ts", "*.md"])("a.md")).toBe(true);
        expect(createGlobMatcher({ pattern: "*", dot: true })(".env")).toBe(
            true,
        );
        expect(createGlobMatcher("*")(".env")).toBe(false);
    });

    it("can be given to filter", () => {
        const matches = createGlobMatcher(["src/**", "!**/*.test.ts"]);

        expect(
            ["src/a.ts", "src/a.test.ts", "b.ts", "src/c.ts"].filter(matches),
        ).toEqual(["src/a.ts", "src/c.ts"]);
    });

    it("reads the list and the options once", () => {
        const pattern = ["*.ts"];
        const argument = { pattern, dot: false };
        const matches = createGlobMatcher(argument);
        pattern.push("*.md");
        argument.dot = true;

        expect(matches("a.md")).toBe(false);
        expect(matches(".a.ts")).toBe(false);
    });

    it("matches nothing for a pattern or exclusion past a limit", () => {
        const tooMany = "{1..300}";

        expect(createGlobMatcher(tooMany)("1")).toBe(false);
        expect(createGlobMatcher(["**", `!${tooMany}`])("a")).toBe(false);
        expect(createGlobMatcher([tooMany, "a"])("a")).toBe(true);
    });

    it("keeps answering past its cap on kept states", () => {
        const matches = createGlobMatcher("**/*a??????????????????");
        for (let number = 0; number < 4000; number += 1) {
            const name = number
                .toString(2)
                .replaceAll("1", "a")
                .padStart(30, "b");
            expect(matches(name)).toBe(name.at(-19) === "a");
        }
    });
});
