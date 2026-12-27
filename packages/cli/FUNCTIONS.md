# Function reference

Every function `@sgx4u/cli` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                                      | What it does                                                                                                                             |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| [`CommandError`](./src/command-error/command-error.ts)                        | The error `streamCommandLines` throws after the last line when the command did not succeed or its output is incomplete.                  |
| [`createProgressBar`](./src/create-progress-bar/create-progress-bar.ts)       | Shows how far work of a known size is.                                                                                                   |
| [`createSpinner`](./src/create-spinner/create-spinner.ts)                     | Shows that work is running.                                                                                                              |
| [`findCommand`](./src/find-command/find-command.ts)                           | Gives the absolute path of the file that a command names, searched as `runCommand` searches, or `undefined` when there is none.          |
| [`formatCommandHelp`](./src/format-command-help/format-command-help.ts)       | Writes the help of a program or of one of its commands, from the definition that `parseCommandLine` reads.                               |
| [`killProcessTree`](./src/kill-process-tree/kill-process-tree.ts)             | Stops a process and everything it started.                                                                                               |
| [`onShutdown`](./src/on-shutdown/on-shutdown.ts)                              | Runs a cleanup when the system asks the program to end, then exits, also when the cleanup hangs.                                         |
| [`parseCommandLine`](./src/parse-command-line/parse-command-line.ts)          | Reads command line arguments into typed values, by one definition of the program.                                                        |
| [`parseShellCommand`](./src/parse-shell-command/parse-shell-command.ts)       | Reads a `sh` or `bash` command line into its simple commands, without running or expanding anything, so you can check what it would run. |
| [`promptConfirm`](./src/prompt-confirm/prompt-confirm.ts)                     | Asks a question that is answered with yes or no.                                                                                         |
| [`promptMultiSelect`](./src/prompt-multi-select/prompt-multi-select.ts)       | Asks for any number of choices of a list.                                                                                                |
| [`promptPassword`](./src/prompt-password/prompt-password.ts)                  | Asks for one line of text that does not show.                                                                                            |
| [`promptSelect`](./src/prompt-select/prompt-select.ts)                        | Asks for one choice of a list.                                                                                                           |
| [`promptText`](./src/prompt-text/prompt-text.ts)                              | Asks for one line of text.                                                                                                               |
| [`quoteShellArgument`](./src/quote-shell-argument/quote-shell-argument.ts)    | Quotes one argument for a POSIX shell so `splitShellArguments` reads it back as the same text.                                           |
| [`runCommand`](./src/run-command/run-command.ts)                              | Runs a program without a shell and resolves with how it ended and what it wrote.                                                         |
| [`splitShellArguments`](./src/split-shell-arguments/split-shell-arguments.ts) | Splits a command line as a POSIX shell does, without expansion.                                                                          |
| [`streamCommandLines`](./src/stream-command-lines/stream-command-lines.ts)    | Runs a program without a shell and gives the lines it writes while it runs.                                                              |
