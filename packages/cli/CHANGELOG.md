# @sgx4u/cli

## 1.1.1

### Patch Changes

- b60d689: Published from GitHub with provenance. The code does not change.

## 1.1.0

### Major Changes

- First release. The package ships ESM and CommonJS with types and needs Node 22.12 or newer.
    - Options and commands: `parseCommandLine` reads command line arguments into typed options, positionals and commands by one definition, and `formatCommandHelp` writes the help text from the same definition.
    - Prompts and spinners: `promptText`, `promptPassword`, `promptConfirm`, `promptSelect` and `promptMultiSelect` ask questions in the terminal and resolve with the answer or the reason there is none, `createSpinner` shows that work is running, and `createProgressBar` how far work of a known size is, with plain lines without a terminal or in CI.
    - Running commands: `runCommand` and `streamCommandLines` run programs without a shell on Windows, macOS and Linux, with bounded output, time limits and aborts that stop the whole process tree, `killProcessTree` stops a tree you started yourself, `findCommand` says which file a name starts, `CommandError` is what `streamCommandLines` throws for a failed command, and `onShutdown` runs the cleanup of your own program before it ends, with a time limit.
    - Shell text: `parseShellCommand` reads a `sh` or `bash` line into its commands, `splitShellArguments` splits a command into its arguments, and `quoteShellArgument` quotes a text so it is one argument.
