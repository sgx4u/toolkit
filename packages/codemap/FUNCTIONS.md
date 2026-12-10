# Function reference

Every export of `@sgx4u/codemap`. A function that takes one value takes that value directly. A function that takes several takes one flat object. Optional fields show their default in the parameters column.

| Function                                 | Parameters                                                                  | Returns                 | Description                                                                                                 |
| ---------------------------------------- | --------------------------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| [`runCli`](./src/cli/run-cli/run-cli.md) | `{ argv: readonly string[], stdout: CliOutputType, stderr: CliOutputType }` | `Promise<ExitCodeType>` | Runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code. |
