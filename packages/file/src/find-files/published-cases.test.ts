import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { findFiles } from "./find-files.js";

/**
 * The examples of the pattern format in git's `gitignore` documentation,
 * https://git-scm.com/docs/gitignore, written here as trees of our own. Each
 * runs with the rules at the top and again in a folder below it, where they
 * must mean the same.
 */
const cases: [string, string, string[], string[]][] = [
    [
        "a name matches at every depth",
        "hello.*",
        ["hello.txt", "a/hello.java", "a/hello.d/x", "say"],
        ["say"],
    ],
    [
        "a leading slash keeps to the folder of the rules",
        "/hello.*",
        ["hello.txt", "a/hello.java"],
        ["a/hello.java"],
    ],
    [
        "a slash inside keeps to the folder of the rules",
        "doc/frotz/",
        ["doc/frotz/x", "a/doc/frotz/y"],
        ["a/doc/frotz/y"],
    ],
    [
        "a trailing slash matches folders at every depth",
        "frotz/",
        ["frotz/x", "a/frotz/y", "b/frotz"],
        ["b/frotz"],
    ],
    [
        "a star does not cross a folder",
        "foo/*",
        ["foo/test.json", "foo/bar/hello.c", "a/foo/z"],
        ["a/foo/z"],
    ],
    [
        "everything but one folder",
        "/*\n!/foo\n/foo/*\n!/foo/bar",
        ["a", "foo/b", "foo/bar/c", "d/foo/bar/e"],
        ["foo/bar/c"],
    ],
    [
        "a negation brings one file back",
        "*.html\n!foo.html",
        ["a.html", "foo.html", "x/b.html", "x/foo.html"],
        ["foo.html", "x/foo.html"],
    ],
    ["leading stars", "**/foo/bar", ["foo/bar", "a/foo/bar", "bar"], ["bar"]],
    ["trailing stars", "abc/**", ["abc/x/y", "abc/z", "d"], ["d"]],
    [
        "stars between slashes",
        "a/**/b",
        ["a/b", "a/x/b", "a/x/y/b", "c/a/b"],
        ["c/a/b"],
    ],
    ["an escaped mark", "\\#a\n\\!b", ["#a", "!b", "c"], ["c"]],
];

let folder = "";

beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "published cases "));
});

afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
});

describe("findFiles with the examples of gitignore", () => {
    it.each(cases)("%s", async (_name, rules, files, kept) => {
        for (const below of ["", "sub dir/"]) {
            for (const file of files) {
                const target = path.join(folder, `${below}${file}`);
                await mkdir(path.dirname(target), { recursive: true });
                await writeFile(target, "");
            }
            await writeFile(path.join(folder, `${below}.gitignore`), rules);

            await expect(
                findFiles({ directory: folder, usesGitIgnore: true }),
            ).resolves.toEqual(kept.map((file) => `${below}${file}`).sort());

            await rm(folder, { recursive: true, force: true });
            await mkdir(folder);
        }
    });
});
