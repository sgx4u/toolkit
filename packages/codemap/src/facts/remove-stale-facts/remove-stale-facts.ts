import { readdir, readFile, rmdir, unlink } from "node:fs/promises";
import path from "node:path";
import { FACTS_GENERATED_BY } from "../../constants/facts.constants.js";

/**
 * Removes every facts file under the facts folder that is not in `keep`,
 * then every folder left empty, and returns how many files it removed.
 *
 * Facts are generated, so a facts file whose source file is gone is safe
 * to delete. Only a `.json` file whose `generatedBy` is `@sgx4u/codemap`
 * counts as a facts file, so a misconfigured `out.facts` (such as `.` or
 * the repository root) can never delete the config, `package.json` or any
 * other JSON. Other files and symbolic links are left alone, links are not
 * followed, and the facts folder itself is kept. A missing facts folder
 * removes nothing.
 *
 * @param options - The absolute facts folder and the absolute facts file paths to keep.
 * @returns The number of facts files removed.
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

async function isFactsFile(filePath: string): Promise<boolean> {
    try {
        const content: unknown = JSON.parse(await readFile(filePath, "utf8"));
        return (
            typeof content === "object" &&
            content !== null &&
            (content as { generatedBy?: unknown }).generatedBy ===
                FACTS_GENERATED_BY
        );
    } catch {
        return false;
    }
}
