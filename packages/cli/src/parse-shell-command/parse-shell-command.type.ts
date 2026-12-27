/** One simple command of a shell line. */
export type ShellCommandType = {
    /** The `NAME=value` words before the program, in the order written. */
    assignments: ShellAssignmentType[];
    /**
     * The program and then its arguments, without quotes. Empty when the
     * command is only assignments or redirections.
     */
    arguments: string[];
    /** The redirections, in the order written. */
    redirections: ShellRedirectionType[];
    /**
     * What joins this command to the next one. A line break is `;`. The last
     * command has one only when the line ends with `;` or `&`.
     */
    operator: ShellOperatorType | undefined;
    /**
     * Whether a shell would change a word of this command before running it:
     * a variable or another `$` parameter, a glob (`*`, `?`, `[...]`), braces
     * (`{a,b}`) or a tilde. The words are given as written, so the program,
     * the arguments and the files that really run may differ from them, and
     * one word may become several. Also true for a `$'...'` word, which
     * bash reads as given here and a `sh` such as `dash` does not.
     */
    hasExpansion: boolean;
};

/** A variable set for one command, or for the shell when there is no program. */
export type ShellAssignmentType = {
    /** The name before `=`. */
    name: string;
    /** The text after `=`, without quotes. */
    value: string;
};

/** One redirection of a command, such as `2>>errors.log`. */
export type ShellRedirectionType = {
    /**
     * `<` reads, `>` writes, `>>` appends, `>|` writes over a protected file,
     * `<>` reads and writes, `<&` and `>&` copy or close a descriptor.
     */
    operator: "<" | ">" | ">>" | ">|" | "<>" | "<&" | ">&";
    /** The file, or for `<&` and `>&` one digit or `-`. */
    target: string;
    /** The digit written before the operator, or `undefined` without one. */
    fileDescriptor: number | undefined;
};

/** An operator between two commands. */
export type ShellOperatorType = "&&" | "||" | "|" | ";" | "&";
