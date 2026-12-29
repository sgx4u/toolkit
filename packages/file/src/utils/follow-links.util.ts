import { lstat, readlink, realpath } from "node:fs/promises";
import path from "node:path";
import { createSystemError, hasCode } from "./error.util.js";
import { retryOnWindows } from "./windows-retry.util.js";

/** Most symbolic links followed from one path, as in Linux. */
const maximumLinks = 40;

/** The most UTF-16 units of one name on Windows. */
const maximumNameLength = 255;

/**
 * The absolute path of the file that writing to `file` would write: symbolic
 * links are followed, also to a file that does not exist yet.
 *
 * @throws As a rejection, `ENOENT` when a folder on the way is missing, `ELOOP` after 40 links, and `ENAMETOOLONG` for a name the system cannot hold.
 */
export async function followLinks(file: string): Promise<string> {
    let current = toAbsolutePath(file);
    for (let links = 0; ; links += 1) {
        const name = path.basename(current);
        if (name === "" || name === "." || name === "..") {
            return realpath(current);
        }
        // Windows reports such a name as missing, and fails only at the write.
        if (process.platform === "win32" && name.length > maximumNameLength) {
            throw createSystemError("ENAMETOOLONG", `name too long, ${file}`);
        }

        const target = path.join(await realpath(path.dirname(current)), name);
        const link = await readLink(target);
        if (link === undefined) return target;
        if (links >= maximumLinks) {
            throw createSystemError(
                "ELOOP",
                `too many symbolic links, ${file}`,
            );
        }

        // Not normalised: a `..` after a linked folder is the system's to read.
        current = path.isAbsolute(link)
            ? link
            : `${path.dirname(target)}${path.sep}${link}`;
    }
}

/**
 * `file` from the current folder. The text of a `..` is kept on POSIX, where
 * it means the parent of the folder a link leads to; Windows reads it as text.
 */
export function toAbsolutePath(file: string): string {
    // Else the current folder would stand for no path at all.
    if (file === "") {
        throw createSystemError("ENOENT", "no such file or directory, ''");
    }
    if (process.platform === "win32") return path.resolve(file);

    return path.isAbsolute(file) ? file : `${process.cwd()}/${file}`;
}

/** The text of the link at `file`, or `undefined` when it is not a link. */
async function readLink(file: string): Promise<string | undefined> {
    try {
        const stats = await retryOnWindows(() => lstat(file));

        return stats.isSymbolicLink() ? await readlink(file) : undefined;
    } catch (error) {
        if (hasCode(error, "ENOENT")) return undefined;
        throw error;
    }
}
