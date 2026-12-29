import path from "node:path";

/**
 * An option as it is typed in a suggested command, with a space before it, or
 * nothing when there is no value.
 */
export function formatOption(name: string, value: string | undefined): string {
    if (value === undefined) {
        return "";
    }

    // cmd, PowerShell and sh all read a double-quoted path as one argument.
    return ` ${name} ${/^[\w./-]+$/u.test(value) ? value : `"${value}"`}`;
}

/** A path from the folder a command runs in, with `/`. */
export function toRelativePath(from: string, to: string): string {
    return path.relative(from, to).split(path.sep).join("/") || ".";
}
