const safeArgumentExpression = /^[A-Za-z0-9_./:@%+=,-]+$/;

/**
 * Quotes one argument for a POSIX shell so `splitShellArguments` reads it
 * back as the same text.
 *
 * Plain safe characters stay unquoted. Empty text is `''`. Any other text
 * is wrapped in single quotes, and a single quote inside becomes `'\''`.
 * Windows `cmd.exe` and PowerShell quote differently and are not covered.
 * Nothing throws and no input is mutated.
 *
 * @example
 * quoteShellArgument("hello") // "hello"
 * quoteShellArgument("hello world") // "'hello world'"
 * quoteShellArgument("it's") // "'it'\\''s'"
 * quoteShellArgument("") // "''"
 * @see {@link splitShellArguments} Splits a POSIX command line.
 * @see {@link parseShellCommand} Reads the commands of a line.
 */
export function quoteShellArgument(text: string): string {
    if (text.length === 0) return "''";
    if (safeArgumentExpression.test(text)) return text;

    return `'${text.replaceAll("'", `'\\''`)}'`;
}
