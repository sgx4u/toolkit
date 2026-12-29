import path from "node:path";
import {
    assertEnvironmentNames,
    mergeEnvironment,
} from "../utils/environment.util.js";
import { locateCommand } from "../utils/locate-command.util.js";
import type { FindCommandArgumentsType } from "./find-command.type.js";

/**
 * Gives the absolute path of the file that a command names, searched as
 * `runCommand` searches, or `undefined` when there is none.
 *
 * `runCommand` can still refuse to start the file, such as for a missing
 * `directory`, a NUL character in the environment, a batch file in a folder
 * with `%` or `^` in its name or, on Windows, a path too long to start.
 *
 * A `command` with a `/`, or on Windows a `\` or a drive letter, is a path
 * from `directory`. Another is searched in the folders of `PATH`, in order.
 *
 * On Windows the current folder is not searched, and `PATH` entries that are
 * not absolute are skipped. The name as written counts only when it ends in
 * `.com`, `.exe`, `.bat` or `.cmd`; then each of those four in `PATHEXT` is
 * added to it, and all four when `PATHEXT` lists none of them. So `npm` finds
 * `npm.cmd`, not the script without an extension beside it.
 *
 * Elsewhere the file must be a regular file that this user may execute, and an
 * empty or relative `PATH` entry starts at `directory`.
 *
 * @throws As a rejection, `RangeError` when a name in `environment` holds `=`.
 * @example
 * await findCommand({ command: "npm" }); // "C:\\Program Files\\nodejs\\npm.cmd" on a default Windows install
 * await findCommand({ command: "no-such-tool" }); // undefined
 * @see {@link runCommand} Runs the command.
 */
export async function findCommand({
    command,
    directory = process.cwd(),
    environment,
}: FindCommandArgumentsType): Promise<string | undefined> {
    const changes = environment === undefined ? {} : { environment };
    assertEnvironmentNames(changes, "findCommand");
    const located = await locateCommand({
        command,
        directory: path.resolve(directory),
        environment: mergeEnvironment(changes),
    });

    return "path" in located ? located.path : undefined;
}
