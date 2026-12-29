import { isSafeRelativePath } from "@sgx4u/validate/path";
import { lstat, realpath, stat } from "node:fs/promises";
import nodePath from "node:path";
import { createSystemError, hasCode } from "../utils/error.util.js";
import { isSameOrBelow } from "../utils/path.util.js";
import type {
    ResolveInsideArgumentsType,
    ResolveInsideResultType,
} from "./resolve-inside.type.js";

/**
 * Turns an untrusted relative path into a path that cannot leave its folder,
 * symbolic links included.
 *
 * The text must pass `isSafeRelativePath` of `@sgx4u/validate` and
 * name something other than the folder itself. Then every symbolic link on the
 * way is followed, and the real path must be below the real folder. The path
 * need not exist, so it also works for a file about to be uploaded: the result
 * is the real path of the part that exists, then the rest. A `\` separates
 * names on Windows and is a plain character elsewhere.
 *
 * The answer is about the file system during the call. A link made after it is
 * not seen, so do not use it where others can change the folder while you work.
 * Hard links are not detected. Names that Windows refuses, such as `CON` or
 * `a:b`, are refused on every system.
 *
 * @returns `success` with the absolute `path`, or `reason`: `"unsafePath"` for text that is refused, `"outsideDirectory"` when links lead out or back to the folder itself, and `"brokenLink"` for a link that leads nowhere or in a circle.
 * @throws As a rejection, Node's own error with its `code`, such as `ENOENT` when `directory` is missing or `ENOTDIR` when it is a file.
 * @example
 * await resolveInside({ directory: "/srv/files", path: "a/new.txt" }) // { success: true, path: "/srv/files/a/new.txt" }
 * await resolveInside({ directory: "/srv/files", path: "../etc/passwd" }) // { success: false, reason: "unsafePath" }
 * @see {@link writeFileAtomic} Writes the resolved file.
 */
export async function resolveInside({
    directory,
    path,
}: ResolveInsideArgumentsType): Promise<ResolveInsideResultType> {
    const folder = await realpath(directory);
    if (!(await stat(folder)).isDirectory()) {
        throw createSystemError("ENOTDIR", `not a directory, ${directory}`);
    }

    const target = nodePath.resolve(folder, path);
    if (!isSafeRelativePath(path) || target === folder) {
        return { success: false, reason: "unsafePath" };
    }

    const real = await resolveReal(folder, target);
    if (real === undefined) return { success: false, reason: "brokenLink" };
    if (real === folder || !isSameOrBelow(folder, real)) {
        return { success: false, reason: "outsideDirectory" };
    }

    return { success: true, path: real };
}

/**
 * The real path of the part of `target` that exists, followed by the rest, or
 * `undefined` when a link on the way leads nowhere or in a circle. `folder` is
 * a real path above `target`.
 *
 * It goes down one name at a time and stops at the first that is missing, so a
 * very long path that does not exist costs no more than a short one.
 */
async function resolveReal(
    folder: string,
    target: string,
): Promise<string | undefined> {
    const names = nodePath.relative(folder, target).split(nodePath.sep);
    let current = folder;
    let index = 0;
    for (; index < names.length; index += 1) {
        const next = nodePath.join(current, names[index] as string);
        try {
            current = await realpath(next);
        } catch (error) {
            if (hasCode(error, "ELOOP")) return undefined;
            if (!hasCode(error, "ENOENT", "ENOTDIR")) throw error;
            // An entry that is there but has no real path is a dangling link.
            if (await isLink(next)) return undefined;
            break;
        }
    }

    return nodePath.join(current, names.slice(index).join(nodePath.sep));
}

/** Whether a symbolic link is at `file`. */
async function isLink(file: string): Promise<boolean> {
    try {
        return (await lstat(file)).isSymbolicLink();
    } catch (error) {
        if (hasCode(error, "ENOENT", "ENOTDIR")) return false;
        throw error;
    }
}
