import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fileSystemPackage from "./node.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. A call may only return or resolve, or
 * fail with a `RangeError`, a `FileLockError` or an error of the file system
 * that has a `code`. Every argument is frozen so a mutation fails too.
 *
 * The folder a call starts in gets each awkward text too.
 *
 * Every path stays in the folder the sweep makes: no awkward text holds `..`,
 * and a written name starts with `x`, so it never names the folder itself.
 *
 * A new export needs one entry in `calls`; the first test fails until it has
 * one.
 */

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
    "a b",
    "[",
    "!",
    "CON",
    "./",
];

let folder = "";

beforeAll(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "input sweep "));
    await writeFile(path.join(folder, "a"), "a");
});

afterAll(async () => {
    await rm(folder, { recursive: true, force: true });
});

/** A path in the folder of the sweep that ends in `text`. */
function inside(text: string): string {
    return `${folder}/x${text}`;
}

const awkwardNumbers = [
    Number.NaN,
    Number.NEGATIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    -1,
    0,
    1.5,
    Number.MAX_SAFE_INTEGER,
];

const calls: Record<string, (text: string) => unknown> = {
    FileLockError: (message) =>
        new fileSystemPackage.FileLockError(
            Object.freeze({ reason: "lost", message }),
        ),
    findFiles: (text) =>
        Promise.all(
            [folder, inside(text)].map((directory) =>
                fileSystemPackage.findFiles(
                    Object.freeze({
                        directory,
                        pattern: Object.freeze([text, `!${text}`]),
                        usesGitIgnore: true,
                    }),
                ),
            ),
        ),
    findUp: (text) =>
        Promise.all(
            [folder, inside(text)].map((directory) =>
                fileSystemPackage.findUp(
                    Object.freeze({
                        name: Object.freeze([text]),
                        directory,
                        stopDirectory: folder,
                    }),
                ),
            ),
        ),
    resolveInside: (text) =>
        Promise.all(
            [folder, inside(text)].map((directory) =>
                fileSystemPackage.resolveInside(
                    Object.freeze({ directory, path: text }),
                ),
            ),
        ),
    withFileLock: (text) =>
        fileSystemPackage.withFileLock(
            Object.freeze({
                path: inside(text),
                run: async () => 1,
                timeout: 0,
            }),
        ),
    writeFileAtomic: (text) =>
        fileSystemPackage.writeFileAtomic(
            Object.freeze({ path: inside(text), data: text }),
        ),
};

/** Whether an error is one the package or Node's file system documents. */
function isExpected(error: unknown): boolean {
    return (
        error instanceof RangeError ||
        error instanceof fileSystemPackage.FileLockError ||
        typeof (error as NodeJS.ErrnoException).code === "string" ||
        // A target that is a device or a pipe.
        /is not a file$/u.test((error as Error).message)
    );
}

describe("input sweep", () => {
    it("has one call for every export", () => {
        expect(Object.keys(calls).sort()).toEqual(
            Object.keys(fileSystemPackage).sort(),
        );
    });

    it("takes awkward numbers as documented", async () => {
        const path = inside("numbers");
        const run = async () => 1;
        for (const number of awkwardNumbers) {
            for (const call of [
                () =>
                    fileSystemPackage.withFileLock({
                        path,
                        run,
                        timeout: number,
                    }),
                () =>
                    fileSystemPackage.withFileLock({
                        path,
                        run,
                        staleAfter: number,
                    }),
                () =>
                    fileSystemPackage.writeFileAtomic({
                        path,
                        data: "",
                        mode: number,
                    }),
            ]) {
                try {
                    await call();
                } catch (error) {
                    expect(isExpected(error), String(error)).toBe(true);
                }
            }
        }
    }, 60_000);

    it.each(Object.keys(calls))(
        "%s returns or fails as documented",
        async (name) => {
            for (const text of awkwardTexts) {
                try {
                    await calls[name]!(text);
                } catch (error) {
                    expect(isExpected(error), String(error)).toBe(true);
                }
            }
        },
        60_000,
    );
});
