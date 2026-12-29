import { readdir, rmdir, unlink } from "node:fs/promises";
import path from "node:path";
import { isFactsFile } from "../list-facts-files/list-facts-files.js";

/**
 * Removes every facts file under the facts folder that is not in `keep`, then
 * every folder left empty, and returns how many files it removed.
 */
export async function removeStaleFacts(options: {
    factsDirectory: string;
    keep: ReadonlySet<string>;
}): Promise<number> {
    const { factsDirectory, keep } = options;
    const keptPaths = new Set(
        [...keep].map((filePath) => path.resolve(filePath)),
    );

    return removeInDirectory(path.resolve(factsDirectory), keptPaths);
}

/** Cleans one folder and those inside it, and counts the files removed. */
async function removeInDirectory(
    directory: string,
    keep: ReadonlySet<string>,
): Promise<number> {
    let entries;
    try {
        entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            return 0;
        }

        throw error;
    }

    let removed = 0;
    for (const entry of entries) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            removed += await removeInDirectory(entryPath, keep);
            if ((await readdir(entryPath)).length === 0) {
                await rmdir(entryPath);
            }
        } else if (
            entry.isFile() &&
            entry.name.endsWith(".json") &&
            !keep.has(entryPath) &&
            (await isFactsFile(entryPath))
        ) {
            await unlink(entryPath);
            removed += 1;
        }
    }

    return removed;
}
