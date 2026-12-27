# Function reference

Every function `@sgx4u/codemap` exports. `pnpm functions` writes this file from the summary of each function's JSDoc; do not edit it by hand. Each name links to its source: the comment above the function gives its behaviour, errors and examples, and the type file beside it documents each argument.

| Function                                                | What it does                                                                                                         |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [`loadConfig`](./src/config/load-config/load-config.ts) | Reads `codemap.config.json`, checks it, fills the defaults and resolves every path against the config file's folder. |
| [`runCli`](./src/cli/run-cli/run-cli.ts)                | Runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code.          |
