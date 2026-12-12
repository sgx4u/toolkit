# `runCli`

Runs the `codemap` command line with the given arguments and output streams, and resolves to the exit code.

## Import

```ts
import { runCli } from "@sgx4u/codemap";
```

## Signature

```ts
function runCli(options: RunCliOptionsType): Promise<ExitCodeType>;
```

`ExitCodeType` is `0 | 1 | 2`: `0` on success, `1` when a command found problems in the project, and `2` when it was called wrongly or its config is bad.

## Parameters

### `argv`

- **Type:** `readonly string[]`
- **Required:** yes
- **Default:**
- **Meaning:** The arguments after the program name, such as `process.argv.slice(2)`. The first one names the command, and the command receives the rest.

### `stdout`

- **Type:** `CliOutputType`, any object with a `write(text: string)` method
- **Required:** yes
- **Default:**
- **Meaning:** Receives help, the version and a command's normal output. Pass `process.stdout`, or a collector in a test.

### `stderr`

- **Type:** `CliOutputType`
- **Required:** yes
- **Default:**
- **Meaning:** Receives usage errors and a command's problem reports. Pass `process.stderr`, or a collector in a test.

### `cwd`

- **Type:** `string`
- **Required:** yes
- **Default:**
- **Meaning:** The folder the command runs in. Pass `process.cwd()`. A relative `--config` path and the default config path `docs/graph/codemap.config.json` resolve against it.

## Examples

```ts
process.exitCode = await runCli({
    argv: process.argv.slice(2),
    stdout: process.stdout,
    stderr: process.stderr,
    cwd: process.cwd(),
});
```

```ts
let text = "";
const code = await runCli({
    argv: ["--version"],
    stdout: { write: (chunk) => (text += chunk) },
    stderr: { write: () => undefined },
    cwd: "/repo",
});
// code is 0, text is "1.0.0\n"
```

## Edge cases

No argument, `--help` and `-h` print usage and the registered commands to `stdout` and resolve to `0`. `--version` and `-v` print the version from the package's `package.json` and resolve to `0`. Any other first argument that is not a registered command, an unknown option included, prints `codemap: unknown command "<name>".` and usage to `stderr` and resolves to `2`. `--config <path>` or `--config=<path>` may come before or after the command name and is removed from the command's arguments; without a path, or given twice, it prints an error and usage to `stderr` and resolves to `2`. A command that throws `CodemapConfigError` (from [`loadConfig`](../../config/load-config/load-config.md)) has `codemap: <message>` printed to `stderr`, and `runCli` resolves to `2`. Any other error a command throws rejects the promise unchanged.

`runCli` never calls `process.exit` and never reads `process`, so the caller sets the exit code. An `argv` that is not an array of strings, a `stdout` or `stderr` without a `write` method, or a `cwd` that is not a non-empty string throws `TypeError`.
