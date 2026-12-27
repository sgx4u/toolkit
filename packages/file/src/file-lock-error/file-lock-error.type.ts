/** Why a locked call failed. */
export type FileLockReasonType = "timeout" | "lost";

/** What a `FileLockError` is made of. */
export type FileLockErrorArgumentsType = {
    /**
     * `"timeout"` when the lock was not free in time, `"lost"` when it was
     * taken away while the work ran.
     */
    reason: FileLockReasonType;
    /** The message of the error. */
    message: string;
};
