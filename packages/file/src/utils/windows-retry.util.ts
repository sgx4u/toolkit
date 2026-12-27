import { retry } from "@sgx4u/async";
import { hasCode } from "./error.util.js";

/**
 * Runs a file operation. On Windows it is run again for about 2 seconds while
 * it fails because another process holds the file for a moment.
 */
export function retryOnWindows<Value>(
    run: () => Promise<Value>,
): Promise<Value> {
    if (process.platform !== "win32") return run();

    return retry({
        run,
        maximumAttempts: 10,
        baseDelay: 10,
        maximumDelay: 500,
        jitter: "none",
        shouldRetry: (error) => hasCode(error, "EPERM", "EACCES", "EBUSY"),
    });
}
