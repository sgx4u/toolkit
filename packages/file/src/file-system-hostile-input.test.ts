import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findFiles, resolveInside } from "./node.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 3000;
const hostileLength = 100_000;

let folder = "";

beforeAll(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "hostile input "));
    await mkdir(path.join(folder, "sub"));
    await writeFile(path.join(folder, "sub/a"), "");
});

afterAll(async () => {
    await rm(folder, { recursive: true, force: true });
});

/** Settles the call, and fails when it took too long. */
async function timed(run: () => Promise<unknown>): Promise<void> {
    const started = performance.now();
    await run().catch(() => undefined);
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
}

/** `piece` repeated up to the hostile length. */
function long(piece: string): string {
    return piece.repeat(Math.ceil(hostileLength / piece.length));
}

describe("hostile input", () => {
    it.each(["a/", "a\\", "./", "%2", "%25", ".", " "])(
        "resolveInside settles a long path of %j in time",
        async (piece) => {
            await timed(() =>
                resolveInside({ directory: folder, path: long(piece) }),
            );
            await timed(() =>
                resolveInside({
                    directory: folder,
                    path: `sub/${long(piece)}x`,
                }),
            );
        },
        20_000,
    );

    it.each(["*", "{", "{a,", "[", "!(", "./", "a/", "!"])(
        "findFiles settles a long glob of %j in time",
        async (piece) => {
            await timed(() =>
                findFiles({ directory: folder, pattern: long(piece) }),
            );
        },
        20_000,
    );

    it.each([" ", "\\", "[", "*", "a/", "\r", "!"])(
        "findFiles reads a long nested rule of %j in time",
        async (piece) => {
            await writeFile(
                path.join(folder, "sub/.gitignore"),
                `${long(piece)}x`,
            );

            await timed(() =>
                findFiles({ directory: folder, usesGitIgnore: true }),
            );
        },
        20_000,
    );
});
