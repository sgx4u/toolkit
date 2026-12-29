import { toSystemPath } from "./environment.util.js";

/** The most characters `cmd.exe` takes on a command line. */
const maximumLineLength = 8191;

/** A batch file and what it is given. */
type BatchCommandType = {
    file: string;
    arguments: readonly string[];
    directory: string;
};

/**
 * Builds the `cmd.exe` call that runs a batch file, or says why it cannot
 * pass the arguments on unchanged. The result needs
 * `windowsVerbatimArguments`.
 */
export function toBatchCommand({
    file,
    arguments: commandArguments,
    directory,
}: BatchCommandType):
    | { file: string; arguments: string[] }
    | { reason: "invalidArgument" | "argumentsTooLong" } {
    if (
        commandArguments.some((argument) => /[\r\n]/.test(argument)) ||
        /[%^]/.test(file) ||
        // `cmd.exe` swaps a network folder for the Windows folder.
        directory.startsWith("\\\\")
    ) {
        return { reason: "invalidArgument" };
    }

    const shell = toSystemPath("cmd.exe");
    const flags = ["/d", "/q", "/e:ON", "/v:OFF", "/s", "/c"];
    const line = `"${[`"${file}"`, ...commandArguments.map(quoteBatchArgument)].join(" ")}"`;
    const length = [shell, ...flags, line].join(" ").length;
    if (length > maximumLineLength) return { reason: "argumentsTooLong" };

    return { file: shell, arguments: [...flags, line] };
}

/**
 * Quotes one argument for `cmd.exe` and for the program that reads it after.
 * `%cd:~,%` expands to nothing, so a `%` before it starts no variable.
 */
function quoteBatchArgument(argument: string): string {
    const escaped = argument
        // Backslashes before a quote or the end; the lookbehind keeps it linear.
        .replace(/(?<!\\)\\+(?="|$)/g, "$&$&")
        .replaceAll('"', '""')
        .replaceAll("%", "%%cd:~,%");

    return `"${escaped}"`;
}
