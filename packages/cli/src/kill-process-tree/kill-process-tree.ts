import { maximumDelay } from "../constants/maximum-delay.constant.js";
import { assertArgument } from "../utils/assert.util.js";
import { stopProcessTree } from "../utils/process-tree.util.js";
import type {
    KillProcessTreeArgumentsType,
    KillProcessTreeResultType,
} from "./kill-process-tree.type.js";

/**
 * Stops a process and everything it started.
 *
 * On Linux and macOS the processes are asked to end with `SIGTERM`, parents
 * first. Those still running after `gracePeriod`, and what they started
 * meanwhile, are forced with `SIGKILL`. On Windows `taskkill /T /F` forces the
 * whole tree at once.
 *
 * The answer is `"notFound"` when no process has the id or it has already
 * ended, `"notPermitted"` when this user may not stop it, and
 * `"stillRunning"` when it did not end after it was forced. On Windows these
 * answers are about `processId` itself.
 *
 * The tree is found through the parent of each process, so a process whose
 * parent ended before the call is not found. Naming a process that started
 * this one stops this one too.
 *
 * @throws As a rejection, `RangeError` when `processId` is not an integer above
 * 1 or is this process, or when `gracePeriod` is out of range; and an error
 * when the list of processes cannot be read or `taskkill` cannot be run.
 * @example
 * const server = spawn(process.execPath, ["server.js"]);
 * if (server.pid !== undefined) {
 *     await killProcessTree({ processId: server.pid }); // { success: true }
 * }
 * await killProcessTree({ processId: 0 });
 * // RangeError: killProcessTree: processId must be an integer above 1 and not this process, received 0
 */
export async function killProcessTree({
    processId,
    gracePeriod = 5000,
}: KillProcessTreeArgumentsType): Promise<KillProcessTreeResultType> {
    // 0 and negative ids signal whole groups of processes.
    assertArgument({
        isValid:
            Number.isInteger(processId) &&
            processId > 1 &&
            processId !== process.pid,
        functionName: "killProcessTree",
        argument: "processId",
        requirement: "an integer above 1 and not this process",
        value: processId,
    });
    assertArgument({
        isValid: gracePeriod >= 0 && gracePeriod <= maximumDelay,
        functionName: "killProcessTree",
        argument: "gracePeriod",
        requirement: `from 0 to ${maximumDelay}`,
        value: gracePeriod,
    });

    return stopProcessTree({ processId, gracePeriod });
}
