import type { CommandResultType } from "../run-command/run-command.type.js";

/** What a `CommandError` is made of. */
export type CommandErrorArgumentsType = {
    /** How the command ended. */
    result: CommandResultType;
    /**
     * The message of the error.
     *
     * @defaultValue the message of a failed `result`, else `"Command failed"`
     */
    message?: string;
    /** What led to the failure, such as the reason of an abort. */
    cause?: unknown;
};
