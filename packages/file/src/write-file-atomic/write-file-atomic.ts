import { createKeyedMutex } from "@sgx4u/async";
import { randomBytes } from "node:crypto";
import { constants } from "node:fs";
import type { Stats } from "node:fs";
import { access, open, rename, stat, unlink } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { createSystemError, hasCode } from "../utils/error.util.js";
import { followLinks, toAbsolutePath } from "../utils/follow-links.util.js";
import { retryOnWindows } from "../utils/windows-retry.util.js";
import type { WriteFileAtomicArgumentsType } from "./write-file-atomic.type.js";

/** One queue for each path, so the calls for it run in the order they came. */
const queues = /* @__PURE__ */ createKeyedMutex();

/**
 * Writes a file so that a reader sees the old content or the new, never a part.
 *
 * The data goes to a temporary file, `.<16 hex digits>.tmp`, in the folder of
 * the target, which is then renamed over the target. A failure, also one thrown
 * by `data`, removes the temporary file and leaves the target as it was. Only
 * a failure to flush the folder comes after the new content is in place. A
 * process that is killed can leave the temporary file.
 *
 * Calls in one process that spell a path the same way run in the order they
 * were made; do not write that path again from inside `data`. Two spellings of
 * one file, such as a link and its target, do not wait for each other. Calls
 * of several processes do not either, and the last rename wins: use
 * {@link withFileLock} to read and write a file as one step.
 *
 * A stream of `node:stream` that fails rejects the call, and a call that
 * rejects destroys the stream.
 *
 * The new file replaces the old one, so other hard links keep the old content,
 * and access control lists and extended attributes are not copied. On POSIX
 * the owner and group are kept when the process may set them, and the group
 * alone when only it may be set. With a default mode, an owner that is not kept
 * drops the set-user-ID bit, and a group that is not kept drops the
 * set-group-ID bit and the permissions of the group. A folder that
 * cannot be opened for reading is not flushed. On Windows a rename over a file
 * that is open fails, so it is tried again for about 2 seconds. A file that
 * several readers read without pause may never be free in that time, and the
 * call then rejects with `EPERM` and leaves the old content. On Windows under
 * load, a read at the moment of the rename can also reject with `ENOENT`.
 *
 * @throws As a rejection, Node's own error with its `code`, such as `ENOENT` for a missing folder, `ENAMETOOLONG` for a name that is too long, before `data` is read, `EACCES` or `EPERM` for a file that may not be written, or `ELOOP` after 40 links; `EISDIR` when the target is a folder; an `Error` without a `code` when it is a device or a pipe; a `RangeError` when `path` ends in a separator or `data` is a stream of `node:stream` already read to its end; and whatever `data` throws.
 * @example
 * await writeFileAtomic({ path: "state.json", data: "{}" }) // state.json holds {}
 * await writeFileAtomic({ path: "key.pem", data: "secret", mode: 0o600 })
 * await writeFileAtomic({ path: "missing/a.txt", data: "a" }) // rejects, code "ENOENT"
 * @see {@link withFileLock} Keeps other processes out while you read and write.
 */
export async function writeFileAtomic({
    path: file,
    data,
    mode,
    isFlushed = true,
}: WriteFileAtomicArgumentsType): Promise<void> {
    const stream = data instanceof Readable ? data : undefined;
    // It can fail before it is read, which would else end the process. Reading
    // it gives the same error.
    stream?.on("error", () => undefined);
    try {
        if (file.endsWith("/") || file.endsWith(path.sep)) {
            throw new RangeError(
                `writeFileAtomic: path must be the path of a file, received ${file}`,
            );
        }
        // It would give nothing more, and the file would be left empty.
        if (stream?.readableEnded) {
            throw new RangeError(
                "writeFileAtomic: data must be a stream that was not read to its end, received an ended stream",
            );
        }

        // Read before the wait, in case the current folder changes during it.
        const absolute = toAbsolutePath(file);

        await queues.runExclusive({
            key: path.resolve(file),
            run: () => replaceFile({ path: absolute, data, mode, isFlushed }),
        });
    } catch (error) {
        stream?.destroy();
        throw error;
    }
}

/** What one write needs, with its path already absolute. */
type ReplaceFileArgumentsType = Pick<
    WriteFileAtomicArgumentsType,
    "path" | "data"
> & { mode: number | undefined; isFlushed: boolean };

/** Writes a temporary file and renames it over the target. */
async function replaceFile({
    path: file,
    data,
    mode,
    isFlushed,
}: ReplaceFileArgumentsType): Promise<void> {
    const target = await followLinks(file);
    const existing = await readExisting(target);
    const folder = path.dirname(target);
    const temporary = path.join(
        folder,
        `.${randomBytes(8).toString("hex")}.tmp`,
    );
    // Closed to others until the final mode is set.
    const isPrivate = existing !== undefined || mode !== undefined;
    const handle = await open(temporary, "wx", isPrivate ? 0o600 : 0o666);

    try {
        try {
            await handle.writeFile(data);
            await setPermissions(handle, existing, mode);
            if (isFlushed) await handle.sync();
        } finally {
            await handle.close();
        }

        await retryOnWindows(() => rename(temporary, target));
    } catch (error) {
        // The first error is the one to report.
        await unlink(temporary).catch(() => undefined);
        throw error;
    }

    if (isFlushed) await flushFolder(folder);
}

/** The stats of the file to replace, or `undefined` when there is none. */
async function readExisting(target: string): Promise<Stats | undefined> {
    try {
        const stats = await retryOnWindows(() => stat(target));
        if (stats.isDirectory()) {
            throw createSystemError(
                "EISDIR",
                `writeFileAtomic: ${target} is a folder`,
            );
        }
        // A rename would put a plain file in the place of a device or a pipe.
        if (!stats.isFile()) {
            throw new Error(`writeFileAtomic: ${target} is not a file`);
        }

        // A rename would also replace a file that may not be written.
        await access(target, constants.W_OK);

        return stats;
    } catch (error) {
        if (hasCode(error, "ENOENT")) return undefined;
        throw error;
    }
}

/** Gives the temporary file the owner and the mode the target is to have. */
async function setPermissions(
    handle: FileHandle,
    existing: Stats | undefined,
    mode: number | undefined,
): Promise<void> {
    let kept = existing === undefined ? undefined : existing.mode & 0o7777;
    if (existing !== undefined && process.platform !== "win32") {
        const created = await handle.stat();
        const isOwned =
            (created.uid === existing.uid && created.gid === existing.gid) ||
            (await changeOwner(handle, existing.uid, existing.gid));
        if (!isOwned) {
            // A member of the group may set it, also without the owner.
            const isGroupKept = await changeOwner(
                handle,
                created.uid,
                existing.gid,
            );
            let lost = 0;
            // A set-ID bit would now stand for another user.
            if (created.uid !== existing.uid) lost |= 0o4000;
            // Another group must not get the rights of the old one.
            if (!isGroupKept) lost |= 0o2070;
            kept = existing.mode & 0o7777 & ~lost;
        }
    }

    const wanted = mode ?? kept;
    // After `chown`, which clears the set-ID bits.
    if (wanted !== undefined) await handle.chmod(wanted);
}

/** Sets the owner and group, and reports whether the process may. */
async function changeOwner(
    handle: FileHandle,
    uid: number,
    gid: number,
): Promise<boolean> {
    try {
        await handle.chown(uid, gid);

        return true;
    } catch (error) {
        if (hasCode(error, "EPERM")) return false;
        throw error;
    }
}

/** Flushes the entry of a renamed file. Windows cannot open a folder for it. */
async function flushFolder(folder: string): Promise<void> {
    if (process.platform === "win32") return;
    let handle: FileHandle;
    try {
        handle = await open(folder, "r");
    } catch (error) {
        if (hasCode(error, "EACCES", "EPERM")) return;
        throw error;
    }
    try {
        await handle.sync();
    } catch (error) {
        if (!hasCode(error, "EINVAL", "ENOTSUP")) throw error;
    } finally {
        await handle.close();
    }
}
