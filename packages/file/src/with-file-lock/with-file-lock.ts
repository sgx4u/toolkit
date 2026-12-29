import { sleep } from "@sgx4u/async";
import { randomUUID } from "node:crypto";
import { open, readFile, stat, unlink, utimes } from "node:fs/promises";
import path from "node:path";
import { FileLockError } from "../file-lock-error/file-lock-error.js";
import { hasCode } from "../utils/error.util.js";
import { followLinks } from "../utils/follow-links.util.js";
import { retryOnWindows } from "../utils/windows-retry.util.js";
import type { WithFileLockArgumentsType } from "./with-file-lock.type.js";

const maximumDelay = 2_147_483_647;
const minimumStaleAfter = 2000;
/** About how long a waiting call sleeps between two tries. */
const waitStep = 100;
/** How long a release waits for a takeover of its own lock to finish. */
const releaseWait = 2000;
/** A token as `randomUUID` writes it. */
const tokenPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

/**
 * Runs work while holding a lock on a file, which one holder has at a time,
 * also across processes.
 *
 * The lock is a file beside the target, `<path>.lock`, that holds a random
 * token. It is made before `run` and removed after it, whether `run` resolves
 * or rejects. While `run` works, the time of the lock file is renewed four
 * times in every `staleAfter`. A lock not renewed for `staleAfter`, such as
 * one of a process that was killed, is taken over by the next caller.
 *
 * The lock is lost when its file is removed or holds another token, also
 * because its folder was removed or renamed, when it can no longer be read, or
 * when it could not be renewed for `staleAfter`. The signal of `run` aborts
 * when the renewal sees this, and when `run` settles the call rejects with a
 * {@link FileLockError}, unless `run` itself rejected. A lock that is still
 * held but cannot be removed, as in a folder that became read-only, is left in
 * place, and the call settles as `run` did.
 *
 * The lock is advisory: it stops only code that takes it. It is not fair, so
 * the longest waiting caller need not be next, and it is not re-entrant, so a
 * nested call for the same file times out. Synchronous work or computer sleep
 * longer than `staleAfter` can lose it. On a shared drive, `staleAfter` must
 * be longer than the clock difference between the computers. A stale `.lock`
 * file is taken over when it holds a token, or is empty or holds only NUL in
 * the place of one, as after a power loss. One that holds anything else is
 * never removed, and then, or when a stale lock cannot be removed, the call
 * times out. A process killed while it removes a lock can leave a small hidden
 * file named `.<token>.claim` beside it. A file name that the system finds too
 * long with `.lock` added rejects before `run`.
 *
 * @returns A promise of what `run` resolves to.
 * @throws As a rejection, the error of `run`, the reason of `signal`, a {@link FileLockError}, a `RangeError` when `timeout` or `staleAfter` is out of range, or Node's own error with its `code`, such as `ENOENT` for a missing folder.
 * @example
 * await withFileLock({ path: "db.json", run: async () => 5 }) // 5
 * await withFileLock({
 *     path: "counter.txt",
 *     run: async () => {
 *         const count = Number(await readFile("counter.txt", "utf8"));
 *         await writeFileAtomic({ path: "counter.txt", data: `${count + 1}` });
 *     },
 * })
 * @see {@link writeFileAtomic} Writes the file so that readers without the lock see it whole.
 * @see {@link FileLockError} The error for a lock not had or lost.
 */
export async function withFileLock<Value>({
    path: file,
    run,
    timeout = 30_000,
    staleAfter = 10_000,
    signal,
}: WithFileLockArgumentsType<Value>): Promise<Value> {
    assertRange({ name: "timeout", value: timeout, minimum: 0 });
    assertRange({
        name: "staleAfter",
        value: staleAfter,
        minimum: minimumStaleAfter,
    });
    signal?.throwIfAborted();

    const lock = `${await followLinks(file)}.lock`;
    const token = randomUUID();
    await acquireLock({ lock, token, timeout, staleAfter, signal });
    const heartbeat = startHeartbeat(lock, token, staleAfter);

    let outcome: { value: Value } | { error: unknown };
    try {
        signal?.throwIfAborted();
        const value = await run({
            signal:
                signal === undefined
                    ? heartbeat.signal
                    : AbortSignal.any([signal, heartbeat.signal]),
        });
        outcome = { value };
    } catch (error) {
        outcome = { error };
    }

    await heartbeat.stop();
    const isStillHeld = await releaseLock(lock, token, staleAfter);
    if ("error" in outcome) throw outcome.error;
    if (heartbeat.signal.aborted) throw heartbeat.signal.reason;
    if (!isStillHeld) throw createLostError(lock);

    return outcome.value;
}

/** Throws a `RangeError` for a number of milliseconds out of range. */
function assertRange({
    name,
    value,
    minimum,
}: {
    name: string;
    value: number;
    minimum: number;
}): void {
    if (value >= minimum && value <= maximumDelay) return;
    throw new RangeError(
        `withFileLock: ${name} must be from ${minimum} to ${maximumDelay}, received ${value}`,
    );
}

/** Waits until the lock file is made with `token`. */
async function acquireLock({
    lock,
    token,
    timeout,
    staleAfter,
    signal,
}: {
    lock: string;
    token: string;
    timeout: number;
    staleAfter: number;
    signal: AbortSignal | undefined;
}): Promise<void> {
    const deadline = performance.now() + timeout;
    for (;;) {
        signal?.throwIfAborted();
        if (await createLock(lock, token)) return;

        const held = await readToken(lock);
        // A lock that cannot be removed now is waited for, as a held one is.
        const removal =
            held !== undefined && (await isStale(lock, staleAfter))
                ? await removeLock({ lock, token: held, staleAfter }).catch(
                      () => undefined,
                  )
                : undefined;
        if (removal === "removed") continue;
        const left = deadline - performance.now();
        if (left <= 0) {
            // With the left claim gone, one more try can have the lock.
            if (removal === "cleared") continue;
            throw new FileLockError({
                reason: "timeout",
                message: `withFileLock: timed out waiting for the lock file ${lock}`,
            });
        }

        // Spread out, so waiting processes do not all try at once.
        const duration = Math.min(left, waitStep * (0.5 + Math.random()));
        await sleep(signal === undefined ? { duration } : { duration, signal });
    }
}

/** Makes the lock file, and reports whether it now holds `token`. */
async function createLock(lock: string, token: string): Promise<boolean> {
    if (!(await createFile(lock, token))) return false;

    // Another caller may have taken it over, if this process stood still.
    return (await readToken(lock)) === token;
}

/** Makes a new file with `text`, or reports that the name is taken. */
async function createFile(file: string, text: string): Promise<boolean> {
    let handle;
    try {
        handle = await retryOnWindows(() => open(file, "wx"));
    } catch (error) {
        if (hasCode(error, "EEXIST")) return false;
        throw error;
    }
    try {
        await handle.writeFile(text);
        await handle.close();
    } catch (error) {
        await handle.close().catch(() => undefined);
        await unlink(file).catch(() => undefined);
        throw error;
    }

    return true;
}

/** The text of the lock file, or `undefined` when it is gone. */
async function readToken(lock: string): Promise<string | undefined> {
    try {
        return await retryOnWindows(() => readFile(lock, "utf8"));
    } catch (error) {
        if (hasCode(error, "ENOENT")) return undefined;
        throw error;
    }
}

/** Whether a file has not been renewed for `staleAfter`. A gone file is not. */
async function isStale(file: string, staleAfter: number): Promise<boolean> {
    try {
        const { mtimeMs } = await retryOnWindows(() => stat(file));

        return Date.now() - mtimeMs > staleAfter;
    } catch (error) {
        if (hasCode(error, "ENOENT")) return false;
        throw error;
    }
}

/**
 * Removes a lock that holds `token`. Only the maker of the claim file
 * `.<token>.claim`, a name that does not grow with the lock's, removes it, so
 * two callers that saw the same stale lock cannot both remove a lock and both
 * get the next one.
 *
 * `"changed"` means the lock is gone, holds other text or was renewed.
 * `"claimed"` means another caller is removing it, and `"cleared"` that the
 * claim of a killed caller was removed, but not yet the lock.
 */
async function removeLock({
    lock,
    token,
    staleAfter,
    isOwn = false,
}: {
    lock: string;
    token: string;
    staleAfter: number;
    /** A holder removes its lock whatever its age. */
    isOwn?: boolean;
}): Promise<"removed" | "changed" | "claimed" | "cleared"> {
    const name = readClaimName(token);
    if (name === undefined) return "changed";
    const claim = path.join(path.dirname(lock), `.${name}.claim`);
    if (!(await createFile(claim, ""))) {
        // Left by a caller that was killed while it held the claim.
        if (!(await isStale(claim, staleAfter))) return "claimed";
        await removeFile(claim);

        return "cleared";
    }

    try {
        if ((await readToken(lock)) !== token) return "changed";
        if (!isOwn && !(await isStale(lock, staleAfter))) return "changed";

        return (await removeFile(lock)) ? "removed" : "changed";
    } finally {
        // A claim left behind does less harm than a lost result.
        await removeFile(claim).catch(() => undefined);
    }
}

/**
 * The part of the claim file name for a lock that holds `token`, or `undefined`
 * for text that no holder wrote. A lock is empty, or all NUL after a power
 * loss, when its holder stopped before the text reached the disk.
 */
function readClaimName(token: string): string | undefined {
    // More NUL than a token has characters is the file of another program.
    if (/^\0{0,36}$/u.test(token)) return "empty";

    return tokenPattern.test(token) ? token : undefined;
}

/** Removes a file, and reports whether it was there. */
async function removeFile(file: string): Promise<boolean> {
    try {
        await retryOnWindows(() => unlink(file));

        return true;
    } catch (error) {
        if (hasCode(error, "ENOENT")) return false;
        throw error;
    }
}

/**
 * Renews the lock on a timer until `stop`. The signal aborts when the lock is
 * lost.
 */
function startHeartbeat(
    lock: string,
    token: string,
    staleAfter: number,
): { signal: AbortSignal; stop: () => Promise<void> } {
    const controller = new AbortController();
    let lastBeat = performance.now();
    let beat: Promise<void> | undefined;
    const timer = setInterval(() => {
        if (performance.now() - lastBeat >= staleAfter) lose();
        else beat ??= renew().finally(() => (beat = undefined));
    }, staleAfter / 4);
    timer.unref();

    /** Aborts the signal and ends the timer. */
    function lose(): void {
        clearInterval(timer);
        controller.abort(createLostError(lock));
    }

    /** One sign of life. A failure other than a missing lock is tried again. */
    async function renew(): Promise<void> {
        try {
            if ((await readToken(lock)) !== token) {
                lose();
                return;
            }

            const now = new Date();
            await retryOnWindows(() => utimes(lock, now, now));
            lastBeat = performance.now();
        } catch (error) {
            if (hasCode(error, "ENOENT")) lose();
        }
    }

    return {
        signal: controller.signal,
        async stop() {
            clearInterval(timer);
            await beat;
            // Work that never let the timer run can also have gone too long.
            if (performance.now() - lastBeat >= staleAfter) lose();
        },
    };
}

/**
 * Removes the own lock, and reports whether it was still held. It never
 * rejects: after the work, only whether the lock was kept counts.
 */
async function releaseLock(
    lock: string,
    token: string,
    staleAfter: number,
): Promise<boolean> {
    const deadline = performance.now() + releaseWait;
    try {
        do {
            const result = await removeLock({
                lock,
                token,
                staleAfter,
                isOwn: true,
            });
            if (result === "removed") return true;
            if (result === "changed") return false;
            await sleep(waitStep);
        } while (performance.now() < deadline);
    } catch {
        // Such as a folder that is gone or may no longer be written.
    }

    // Left in place, the lock goes stale.
    return (await readToken(lock).catch(() => undefined)) === token;
}

/** The error for a lock that was taken away. */
function createLostError(lock: string): FileLockError {
    return new FileLockError({
        reason: "lost",
        message: `withFileLock: lost the lock file ${lock}`,
    });
}
