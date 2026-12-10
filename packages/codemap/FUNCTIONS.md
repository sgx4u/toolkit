# Function reference

Every export of `@sgx4u/codemap`. A function that takes one value takes that value directly. A function that takes several takes one flat object. Optional fields show their default in the parameters column.

| Function                                                | Parameters                                                                                 | Returns                      | Description                                                                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [`runCli`](./src/cli/run-cli/run-cli.md)                | `{ argv: readonly string[], stdout: CliOutputType, stderr: CliOutputType, cwd: string }`   | `Promise<ExitCodeType>`      | Runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code.          |
| [`loadConfig`](./src/config/load-config/load-config.md) | `{ configPath?: string = "docs/graph/codemap.config.json", cwd?: string = process.cwd() }` | `Promise<CodemapConfigType>` | Reads `codemap.config.json`, checks it, fills the defaults and resolves every path against the config file's folder. |

`loadConfig` throws `CodemapConfigError`, which is exported too: its `message` names the file and every problem, `configPath` is the absolute file path, and `issues` lists each problem as `{ path, message }`.
