import { mkdir, readdir, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { removeStaleFacts } from "./remove-stale-facts.js";

const FACTS_TEXT =
    '{\n\t"file": "src/a.ts",\n\t"generatedBy": "@sgx4u/codemap",\n\t"schema": 1\n}\n';

async function writeFiles(
    directory: string,
    files: readonly string[],
): Promise<void> {
    for (const file of files) {
        const filePath = path.join(directory, ...file.split("/"));
        await mkdir(path.dirname(filePath), { recursive: true });
        await writeFile(filePath, FACTS_TEXT);
    }
}

async function listFiles(directory: string): Promise<string[]> {
    const entries = await readdir(directory, {
        recursive: true,
        withFileTypes: true,
    });
    return entries
        .map((entry) =>
            path
                .relative(directory, path.join(entry.parentPath, entry.name))
                .split(path.sep)
                .join("/"),
        )
        .sort();
}

describe("removeStaleFacts", () => {
    it("removes facts files not kept, then empty folders, and leaves other files", async () => {
        const factsDirectory = await createTemporaryDirectory();
        await writeFiles(factsDirectory, [
            "src/a.ts.json",
            "src/old/gone.ts.json",
            "src/old/deeper/gone.tsx.json",
            "src/notes.txt",
        ]);
        const removed = await removeStaleFacts({
            factsDirectory,
            keep: new Set([path.join(factsDirectory, "src", "a.ts.json")]),
        });

        expect(removed).toBe(2);
        expect(await listFiles(factsDirectory)).toEqual([
            "src",
            "src/a.ts.json",
            "src/notes.txt",
        ]);
    });

    it("never deletes JSON that codemap did not write, even when out.facts is a busy folder", async () => {
        const directory = await createTemporaryDirectory();
        await writeFiles(directory, ["src/gone.ts.json"]);
        await writeFile(
            path.join(directory, "package.json"),
            '{ "name": "app" }\n',
        );
        await writeFile(path.join(directory, "broken.json"), "{ not json");
        await writeFile(path.join(directory, "list.json"), "[1, 2]\n");
        await writeFile(path.join(directory, "null.json"), "null\n");

        expect(
            await removeStaleFacts({
                factsDirectory: directory,
                keep: new Set(),
            }),
        ).toBe(1);
        expect(await listFiles(directory)).toEqual([
            "broken.json",
            "list.json",
            "null.json",
            "package.json",
        ]);
    });

    it("keeps the facts folder itself when everything in it is removed", async () => {
        const factsDirectory = await createTemporaryDirectory();
        await writeFiles(factsDirectory, ["src/gone.ts.json"]);
        expect(
            await removeStaleFacts({ factsDirectory, keep: new Set() }),
        ).toBe(1);
        expect(await readdir(factsDirectory)).toEqual([]);
    });

    it("removes nothing when the facts folder does not exist", async () => {
        const directory = await createTemporaryDirectory();
        expect(
            await removeStaleFacts({
                factsDirectory: path.join(directory, "missing"),
                keep: new Set(),
            }),
        ).toBe(0);
    });

    it("reports a facts folder that is not a folder", async () => {
        const directory = await createTemporaryDirectory();
        await writeFiles(directory, ["facts"]);
        await expect(
            removeStaleFacts({
                factsDirectory: path.join(directory, "facts"),
                keep: new Set(),
            }),
        ).rejects.toThrow(/ENOTDIR/);
    });

    it("does not follow a symbolic link out of the facts folder", async () => {
        const directory = await createTemporaryDirectory();
        const outside = path.join(directory, "outside");
        const factsDirectory = path.join(directory, "facts");
        await writeFiles(outside, ["precious.json"]);
        await mkdir(factsDirectory);
        try {
            await symlink(
                outside,
                path.join(factsDirectory, "link"),
                "junction",
            );
        } catch {
            return; // The platform does not allow links here; nothing to prove.
        }

        expect(
            await removeStaleFacts({ factsDirectory, keep: new Set() }),
        ).toBe(0);
        expect(await readdir(outside)).toEqual(["precious.json"]);
    });
});
