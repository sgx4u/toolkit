import type {
    FileLockErrorArgumentsType,
    FileLockReasonType,
} from "./file-lock-error.type.js";

/**
 * The error of `withFileLock` when the lock could not be had or was lost.
 *
 * With `reason: "timeout"` the work did not run. With `reason: "lost"` it ran,
 * and another holder may have worked at the same time.
 *
 * @example
 * try {
 *     await withFileLock({ path: "db.json", timeout: 0, run: async () => 5 });
 * } catch (error) {
 *     if (error instanceof FileLockError) console.error(error.reason); // "timeout", while another holds the lock
 * }
 * @see {@link withFileLock} Throws it.
 */
export class FileLockError extends Error {
    /** Why the call failed. */
    readonly reason: FileLockReasonType;

    /** Keeps the reason. */
    constructor({ reason, message }: FileLockErrorArgumentsType) {
        super(message);
        this.name = "FileLockError";
        this.reason = reason;
    }
}
