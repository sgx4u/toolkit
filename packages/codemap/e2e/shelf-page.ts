import { execFileSync } from "node:child_process";
import { cp, mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

const packageDirectory = path.resolve(import.meta.dirname, "..");

/** The page of the Shelf fixture, on disk. */
export type ShelfPageType = {
    /** The page's address, which starts with `file:`. */
    address: string;

    /** Deletes the folder the page was built in. */
    remove: () => Promise<void>;
};

/**
 * Builds the page of the Shelf fixture with the built `codemap` command, in
 * a temporary copy of the fixture with its notes.
 *
 * @returns The page's address, and how to delete it.
 */
export async function buildShelfPage(): Promise<ShelfPageType> {
    const directory = await realpath(
        await mkdtemp(path.join(tmpdir(), "codemap-e2e-")),
    );

    const fixtures = path.join(packageDirectory, "test/fixtures");
    await cp(path.join(fixtures, "shelf"), directory, { recursive: true });
    await cp(
        path.join(fixtures, "shelf-notes"),
        path.join(directory, "docs/graph/notes"),
        { recursive: true },
    );

    execFileSync(
        process.execPath,
        [path.join(packageDirectory, "dist/cli.js"), "build"],
        { cwd: directory },
    );

    return {
        address: pathToFileURL(
            path.join(directory, "docs/graph/view/index.html"),
        ).href,
        remove: async () => {
            await rm(directory, { recursive: true, force: true });
        },
    };
}
