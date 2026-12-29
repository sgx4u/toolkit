import { stat } from "node:fs/promises";
import path from "node:path";
import { hasCode } from "../utils/error.util.js";
import { toAbsolutePath } from "../utils/follow-links.util.js";
import { isSameOrBelow } from "../utils/path.util.js";
import type { FindUpArgumentsType, FindUpEntryType } from "./find-up.type.js";

/**
 * Finds the nearest file or folder with a name, in a folder or above it.
 *
 * The search looks in `directory`, then in each folder above, and the nearest
 * folder wins. The default `type` is `"any"` because `.git` is a folder in most
 * repositories and a file in a worktree. A path that is not there, or a
 * symbolic link that leads nowhere or in a circle, counts as absent. So
 * `directory` need not exist: the search then finds what is in the folders
 * above it.
 *
 * @returns The absolute path, or `undefined` when nothing is found.
 * @throws As a rejection, a `RangeError` for an empty name or a `stopDirectory` that is not `directory` or above it, or Node's own error with its `code`, such as `EACCES`, or `ENOENT` for an empty `directory` or `stopDirectory`.
 * @example
 * await findUp({ name: "package.json", directory: "/app/src/ui" }) // "/app/package.json"
 * await findUp({ name: "x.json", directory: "/app/src", stopDirectory: "/app" }) // undefined
 * await findUp({ name: ".git", type: "directory" })
 * @see {@link findFiles} Searches downwards.
 */
export async function findUp({
    name,
    directory = process.cwd(),
    stopDirectory,
    type = "any",
}: FindUpArgumentsType): Promise<string | undefined> {
    const names = typeof name === "string" ? [name] : name;
    if (names.includes("")) {
        throw new RangeError(
            'findUp: name must be a name that is not empty, received ""',
        );
    }

    // An empty text is refused, else it would stand for the current folder.
    const start = path.resolve(toAbsolutePath(directory));
    const stop =
        stopDirectory === undefined
            ? path.parse(start).root
            : path.resolve(toAbsolutePath(stopDirectory));
    // Without this check the search would run up to the root without a word.
    if (!isSameOrBelow(stop, start)) {
        throw new RangeError(
            `findUp: stopDirectory must be directory or a folder above it, received ${stopDirectory}`,
        );
    }

    // With the path of a file for both, its folder is the last one.
    const last = (await isEntry(stop, "file")) ? path.dirname(stop) : stop;

    for (let folder = start; ; folder = path.dirname(folder)) {
        for (const entry of names) {
            const candidate = path.join(folder, entry);
            if (await isEntry(candidate, type)) return candidate;
        }

        const isLast =
            path.relative(last, folder) === "" ||
            path.dirname(folder) === folder;
        if (isLast) return undefined;
    }
}

/** Whether an entry of the wanted type is at `file`. */
async function isEntry(file: string, type: FindUpEntryType): Promise<boolean> {
    try {
        const stats = await stat(file);
        if (type === "file") return stats.isFile();

        return type === "any" || stats.isDirectory();
    } catch (error) {
        if (hasCode(error, "ENOENT", "ENOTDIR", "ELOOP")) return false;
        throw error;
    }
}
