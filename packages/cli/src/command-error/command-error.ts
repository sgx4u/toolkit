import type { CommandResultType } from "../run-command/run-command.type.js";
import type { CommandErrorArgumentsType } from "./command-error.type.js";

/**
 * The error `streamCommandLines` throws after the last line when the command
 * did not succeed or its output is incomplete.
 *
 * `result` is what `runCommand` would give: the reason, the exit code and the
 * bounded output. When the program exited with 0 but a pipe stayed open,
 * `result.success` is `true` and `result.isOutputComplete` is `false`. After
 * an abort, `cause` is the reason of the signal.
 *
 * @example
 * try {
 *     for await (const line of streamCommandLines({ command: "npm", arguments: ["test"] })) {
 *         console.log(line.text);
 *     }
 * } catch (error) {
 *     if (error instanceof CommandError) console.error(error.result.stderr);
 * }
 * @see {@link streamCommandLines} Throws it.
 */
export class CommandError extends Error {
    /** How the command ended. */
    readonly result: CommandResultType;

    /** Keeps the result and takes its message when none is given. */
    constructor({ result, message, cause }: CommandErrorArgumentsType) {
        super(
            message ?? (result.success ? "Command failed" : result.message),
            cause === undefined ? undefined : { cause },
        );
        this.name = "CommandError";
        this.result = result;
    }
}
