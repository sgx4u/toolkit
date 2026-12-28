<div align="center">
<h1 align="center">⚙️ @sgx4u/cli ⚙️</h1>

<h3 align="center">Everything for a command line program: typed options and commands with help text, prompts and spinners, running other commands, and POSIX shell text.</h3>

<p align="center">
    <a href="https://github.com/sgx4u/toolkit/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sgx4u/toolkit/ci.yml?branch=production&style=for-the-badge&label=ci&labelColor=353535" alt="ci" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/production/LICENSE"><img src="https://img.shields.io/github/license/sgx4u/toolkit?style=for-the-badge&labelColor=353535&color=4f46e5" alt="License: MIT" /></a>
    <a href="https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.12-339933?style=for-the-badge&logo=nodedotjs&logoColor=white&labelColor=353535" alt="Node &gt;=22.12" /></a>
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">Part of <a href="https://github.com/sgx4u/toolkit#readme">@sgx4u/toolkit</a>.</p>
</div>

<br />

<h2 id="about">💫 About</h2>

`@sgx4u/cli` holds what a command line program written in Node needs: it reads the arguments, writes the help, asks the person questions, shows that work is running, and runs other programs on Windows, macOS and Linux. Every function is a named export of one entry point, so a bundler keeps only the ones you import.

- [Options and commands](#options-and-commands) — typed options, positional arguments and subcommands, and the help text, from one definition.
- [Prompts and spinners](#prompts-and-spinners) — questions for text, a password, yes or no and choices, and a spinner.
- [Running commands](#running-commands) — start a program, read its output, stop it with everything it started, and clean up before your own program ends.
- [Shell text](#shell-text) — read a `sh` or `bash` command line, split it, and quote an argument.

Every function is documented by the JSDoc above it in its source file. Your editor shows it on hover, and the arguments are described on the fields of the type in the function's `.type.ts` file.

Versions follow [semantic versioning](https://semver.org): a breaking change needs a new major version.

<br />

<h2 id="installation">📥 Installation</h2>

```sh
pnpm add @sgx4u/cli       # pnpm
npm install @sgx4u/cli    # npm
yarn add @sgx4u/cli       # yarn
```

Requires Node `>=22.12`. The package publishes ESM (`import`) and CommonJS (`require`).

<br />

<h2 id="options-and-commands">Options and commands</h2>

Describe the program once, with its options, positional arguments and subcommands; `parseCommandLine` gives back typed values and `formatCommandHelp` writes the help. Neither runs anything, prints anything or ends the process.

<h3 id="options-and-commands-usage">💡 Usage</h3>

```ts
import {
    formatCommandHelp,
    parseCommandLine,
    type CommandLineDefinitionType,
} from "@sgx4u/cli";

const definition = {
    name: "codemap",
    options: {
        config: {
            type: "string",
            valueName: "path",
            default: "codemap.config.json",
            description: "Config file",
        },
    },
    commands: {
        outline: {
            description: "Print what is inside the project, folders or files",
            options: {
                depth: {
                    type: "number",
                    integer: true,
                    minimum: 1,
                    valueName: "n",
                    description: "Levels to print",
                },
                json: { type: "boolean", description: "Print JSON" },
            },
            positionals: {
                targets: {
                    type: "string",
                    multiple: true,
                    description: "Folders or files",
                },
            },
        },
    },
} as const satisfies CommandLineDefinitionType;

parseCommandLine({
    arguments: ["outline", "src", "--depth=2", "--config", "a.json"],
    definition,
});
// { success: true, request: "run", command: "outline",
//   options: { config: "a.json", depth: 2, json: false },
//   positionals: { targets: ["src"] },
//   sources: { config: "arguments", depth: "arguments", json: undefined } }

parseCommandLine({ arguments: ["outline", "--dpeth", "2"], definition });
// { success: false, command: "outline", code: "unknownOption",
//   reason: 'unknown option "--dpeth". Did you mean "--depth"?' }

formatCommandHelp({ definition, command: "outline", width: 60 });
```

The last call returns this text:

```text
Usage: codemap outline [options] [targets...]

Print what is inside the project, folders or files

Arguments:
  [targets...]     Folders or files

Options:
  --depth <n>      Levels to print
  --json           Print JSON
  -h, --help       Print this help

Global options:
  --config <path>  Config file (default:
                   codemap.config.json)
```

A program reads `process` itself and decides what each answer does:

```ts
const result = parseCommandLine({
    arguments: process.argv.slice(2),
    environment: process.env,
    definition,
});

if (!result.success) {
    console.error(result.reason);
    process.exitCode = 2;
} else if (result.request === "help") {
    console.log(formatCommandHelp({ definition, command: result.command }));
} else if (result.request === "run") {
    switch (result.command) {
        case "outline":
            // result.options.depth is number | undefined
            break;
        case "":
            // No command was written.
            console.log(formatCommandHelp({ definition }));
            break;
    }
}
```

A `version` request appears only for a definition with a `version`; print its `text`.

For a command line that is one piece of text, split it with [`splitShellArguments`](#shell-text) first.

<h3 id="options-and-commands-conventions">📏 Conventions</h3>

- **Read right or refused.** Unclear input is an error: an unknown name, a text or number option given twice, a value that looks like an option. Only the first error is reported.
- **Text from the user never throws; a wrong definition does.** A definition that cannot be read without guessing is a `RangeError`.
- **Values** are written `--port 80`, `--port=80`, `-p 80` or `-p80`, and short names bundle: `-xvf file`. `-p=80` has the value `=80`. Write `--name=-x` for a value that starts with `-`; negative numbers and `-` alone need no `=`.
- **Booleans** have `--no-name`, may be repeated, and the last form wins. A `count` adds up, and `multiple: true` collects a list.
- **`--` ends** the options and the commands.
- **Order.** The value of an option is the argument, then the environment variable, then the default. An empty variable counts as unset.
- **Commands.** A command takes its parents' options before or after its name, and its own only after it. It does not take their positionals, so a required positional of a parent is not asked for once a command is written. `command` holds real names, such as `"remote add"`, never an alias.
- **A mistyped definition is a type error.** Nothing checks at run time for a property that a definition does not have, such as a mistyped `requried` or `required` on a boolean. A generic wrapper of your own cannot pass its type parameter straight to `parseCommandLine`; write `definition: definition as never` with `parseCommandLine<Definition>`.

Left out: starting the function of a command, printing, exit codes, colours, shell completion, config files, custom value parsers, rules between options, options with an optional value, `--tag a b` lists, shortened long names and a built-in `help` command.

<br />

<h2 id="prompts-and-spinners">Prompts and spinners</h2>

Ask a person for text, hidden text, yes or no, or one or several choices of a list, and show a spinner or a progress bar while work is running. A question always ends with a result, also on Ctrl+C, an abort, or where nobody can answer.

Left out: exit codes, several spinners or bars at once, full screens, and questions through piped input.

<h3 id="prompts-and-spinners-usage">💡 Usage</h3>

```ts
import {
    createSpinner,
    promptConfirm,
    promptSelect,
    promptText,
} from "@sgx4u/cli";

const name = await promptText({
    question: "Project name",
    defaultValue: "my-app",
});
if (!name.success) {
    console.error(name.message);
    process.exit(1);
}

const template = await promptSelect({
    question: "Template",
    options: [
        { value: "web", label: "Web app" },
        { value: "library", label: "Library", hint: "for npm" },
    ],
});

const install = await promptConfirm({
    question: "Install now?",
    defaultValue: true,
});

if (template.success && install.success && install.value) {
    const spinner = createSpinner({ text: "Installing" });
    spinner.log(`Creating ${name.value} from ${template.value}`);
    spinner.succeed("Installed");
}
```

A progress bar shows work of a known size, with the time left:

```ts
import { createProgressBar } from "@sgx4u/cli";

const files = ["a.png", "b.png"];
const bar = createProgressBar({ text: "Resizing", total: files.length });
for (const file of files) {
    bar.update({ text: `Resizing ${file}` });
    bar.increment();
}
bar.succeed("Resized 2 files");
```

A time limit is a signal:

```ts
import { promptPassword } from "@sgx4u/cli";

const token = await promptPassword({
    question: "Token",
    signal: AbortSignal.timeout(60_000),
});
if (!token.success) console.error(token.reason);
```

In a test, or for your own streams, give `input`, `output` and `isInteractive: true`.

<h3 id="prompts-and-spinners-conventions">📏 Conventions</h3>

- **No answer is a result.** A prompt resolves with `success: false`, a `message` and the `reason` `"cancelled"`, `"aborted"`, `"notInteractive"` or `"inputEnded"`. Your program chooses the exit code.
- **Nothing is chosen silently.** `defaultValue` is only what Enter accepts. Without a terminal or in CI, nothing is asked and no default is used.
- **Caller mistakes are errors.** A prompt rejects and `createSpinner` and `createProgressBar` throw. An empty list or a default that is not in it is a `RangeError`. A second prompt, spinner or bar on a stream in use is an `Error`. An error of your `validate` is passed on.
- **`stdout` stays clean.** Everything is drawn on `stderr` unless you give `output`.
- **The terminal is left as it was.** Only raw input is changed, and put back; the cursor is never hidden; no signal handler is added.
- **An input you were not reading is left paused,** as `readline.close()` leaves it. Call `process.stdin.resume()` before you read it yourself.
- **Keys typed early are kept.** What is typed while no question is open reaches the next one, as with `readline`, so an early Enter accepts its `defaultValue`. Of several answers that arrive at once, such as a paste of two lines, only the first is used and the rest is dropped.
- **Your texts cannot move the cursor.** ANSI codes, control characters and bidi controls are removed from questions, labels, hints, errors and spinner texts, so they cannot be styled.

<h3 id="prompts-and-spinners-keys">⌨️ Keys</h3>

| Prompt          | Keys                                                             |
| --------------- | ---------------------------------------------------------------- |
| Text, password  | Left, Right, Home, End, Backspace, Delete, Ctrl+U, Enter         |
| Yes or no       | `y`, `n`, Backspace, Enter                                       |
| Lists           | Up, Down, Home, End, Page Up, Page Down, typing to filter, Enter |
| Several choices | The keys of lists, and Space to choose                           |

Ctrl+C cancels every prompt. Ctrl+D cancels too, in a text or password field only while it is empty.

<br />

<h2 id="running-commands">Running commands</h2>

Run other programs from Node: a build step, `git`, `npm`, a compiler, a test server. Arguments reach the program as you wrote them, output is bounded, and a time limit or an abort stops the program together with everything it started. `onShutdown` runs the cleanup of your own program when the system asks it to end.

**There is no shell.** A command line such as `"a | b > c"` is not a command here: there are no pipes, redirects, globs or `$NAME`. To split a line of text into a command and its arguments, use [`splitShellArguments`](#shell-text). There are no synchronous calls, no terminal emulation and no background services.

<h3 id="running-commands-usage">💡 Usage</h3>

```ts
import { findCommand, runCommand, streamCommandLines } from "@sgx4u/cli";

const result = await runCommand({
    command: "git",
    arguments: ["status", "--short"],
    timeout: 30_000,
});
if (result.success) console.log(result.stdout);
else console.error(result.reason, result.message, result.stderr);

for await (const line of streamCommandLines({
    command: "npm",
    arguments: ["install"],
})) {
    console.log(line.source, line.text);
}

await findCommand({ command: "no-such-tool" }); // undefined
```

In the entry file of a server or a worker, `onShutdown` runs your cleanup once and then exits, also when the cleanup hangs:

```ts
import { createServer } from "node:http";
import { onShutdown } from "@sgx4u/cli";

const server = createServer((request, response) => response.end("ok"));
server.listen(3000);

onShutdown({
    run: () => new Promise<void>((resolve) => server.close(() => resolve())),
});
```

<h3 id="running-commands-conventions">📏 Conventions</h3>

- **A failed command is a result.** `runCommand` resolves with `success: false` and a `reason`; `streamCommandLines` throws a `CommandError` that holds the same result. A limit out of range, or an environment name that holds `=`, is a `RangeError`.
- **Messages hold no arguments.** `message` names the command or the folder, never an argument or an environment value, which may be secrets.
- **Output is bounded.** `maximumOutputSize` bytes of each pipe are kept, 10 MiB by default, and `isTruncated` says when something was left out.
- **No call hangs on a pipe.** A process that keeps a pipe open after the program has ended is waited for 1 second, and `isOutputComplete` is then `false`.
- **Stopping means the tree.** A time limit, an abort and leaving a loop early stop the program and its descendants. A process whose parent had already ended cannot be found.

<h3 id="running-commands-windows">🪟 Windows</h3>

- A `.cmd` or `.bat` file, such as `npm.cmd`, runs through `cmd.exe` with every argument quoted. An argument with a line break, a `%` or `^` in the path of the batch file and a network folder are refused with `"invalidArgument"`, and a command line over 8191 characters with `"argumentsTooLong"`.
- A batch file can read its arguments a second time: one that uses `%~1` outside quotes lets `&` in them run another command, one that gives them to `call` expands `%NAME%` in them and doubles `^`, and one that turns delayed expansion on expands `!NAME!` in them and drops a lone `!`.
- A command shares the console of this process, so Ctrl+C reaches it as on Linux and macOS. From a process without a console it starts with its window hidden.
- A process is forced to end at once, so `killGracePeriod` has no effect, and a stopped program exits with code 1.
- A program always gets `PATH`, `TEMP`, `USERNAME`, `USERPROFILE`, `SystemRoot` and a few other variables of the system from this process, also after `undefined` or `inheritsEnvironment: false`. Give `""` to blank one.
- `onShutdown` hears Ctrl+C, Ctrl+Break when `signals` lists `SIGBREAK`, and the closing of the console, after which Windows ends the program in about 10 seconds. A `SIGTERM` or `SIGINT` from another process ends the program without the cleanup.
- The current folder is never searched for a command.
- A `directory` over 258 characters and a `.exe` or `.com` path over 259 give `"invalidArgument"`.
- A script that starts with `#!` is not a program here. Run it with its interpreter, such as `process.execPath`.

<br />

<h2 id="shell-text">Shell text</h2>

Three functions for the command line of a POSIX shell: read a line into its commands, split a command into its arguments, and quote a text so it is one argument.

<h3 id="shell-text-usage">💡 Usage</h3>

```ts
import {
    parseShellCommand,
    quoteShellArgument,
    splitShellArguments,
} from "@sgx4u/cli";

parseShellCommand("npm test && git push")?.map((command) => command.arguments);
// [["npm", "test"], ["git", "push"]]

splitShellArguments("git commit -m 'first version'");
// ["git", "commit", "-m", "first version"]

quoteShellArgument("hello world");
// "'hello world'"
```

<h3 id="shell-text-conventions">📏 Conventions</h3>

- **Nothing throws.** Text of any kind gets an answer.
- **POSIX shells only.** The rules are those of `sh` and `bash`. Windows `cmd.exe` and PowerShell quote differently and are not covered.
- **Nothing is expanded and nothing runs.** `parseShellCommand` marks a command with a variable, a glob, braces, a tilde or a `$'...'` word. To `splitShellArguments`, those and `|` and `;` are plain characters.
- **Not read is `undefined`.** A reader gives `undefined` for text it cannot read, so refuse such a command.
- **Checking is not sandboxing.** A program you allow can run others, such as `sh -c`, `xargs` or a package script.
- **Quoting reads back.** `splitShellArguments` gives back the text `quoteShellArgument` was given.

<br />

<h2 id="conventions">📏 Conventions</h2>

These hold for every function. What differs is in the section of its topic.

- **Nothing is mutated.** No function changes its input, and every list or object it makes is a separate one.
- **One options object.** A function takes one flat object. The three functions for shell text take the text itself.
- **What a person or a program does is a result.** A wrong argument, a cancelled question and a failed command come back with a reason. Only a mistake in your own call throws, or rejects when the function is async; `streamCommandLines` also throws for a failed command, because a loop has no return value.
- **The types are the contract.** A function takes what its types say and does not check a typed argument at run time.

<br />

<h2 id="functions">📘 Functions</h2>

Every function links to its source file, where its JSDoc holds the description, the arguments, the examples and the edge cases. [FUNCTIONS.md](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/FUNCTIONS.md) lists all 18 in one table; `pnpm functions` writes it and these lines.

<h3 id="options-and-commands-functions">Options and commands</h3>

- [`parseCommandLine`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/parse-command-line/parse-command-line.ts) — Reads command line arguments into typed values, by one definition of the program.
- [`formatCommandHelp`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/format-command-help/format-command-help.ts) — Writes the help of a program or of one of its commands, from the definition that `parseCommandLine` reads.

<h3 id="prompts-and-spinners-functions">Prompts and spinners</h3>

<h4 id="prompts-and-spinners-prompts">Prompts</h4>

- [`promptText`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/prompt-text/prompt-text.ts) — Asks for one line of text.
- [`promptPassword`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/prompt-password/prompt-password.ts) — Asks for one line of text that does not show.
- [`promptConfirm`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/prompt-confirm/prompt-confirm.ts) — Asks a question that is answered with yes or no.
- [`promptSelect`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/prompt-select/prompt-select.ts) — Asks for one choice of a list.
- [`promptMultiSelect`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/prompt-multi-select/prompt-multi-select.ts) — Asks for any number of choices of a list.

<h4 id="prompts-and-spinners-progress">Progress</h4>

- [`createSpinner`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/create-spinner/create-spinner.ts) — Shows that work is running.
- [`createProgressBar`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/create-progress-bar/create-progress-bar.ts) — Shows how far work of a known size is.

<h3 id="running-commands-functions">Running commands</h3>

- [`runCommand`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/run-command/run-command.ts) — Runs a program without a shell and resolves with how it ended and what it wrote.
- [`streamCommandLines`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/stream-command-lines/stream-command-lines.ts) — Runs a program without a shell and gives the lines it writes while it runs.
- [`CommandError`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/command-error/command-error.ts) — The error `streamCommandLines` throws after the last line when the command did not succeed or its output is incomplete.
- [`killProcessTree`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/kill-process-tree/kill-process-tree.ts) — Stops a process and everything it started.
- [`findCommand`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/find-command/find-command.ts) — Gives the absolute path of the file that a command names, searched as `runCommand` searches, or `undefined` when there is none.
- [`onShutdown`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/on-shutdown/on-shutdown.ts) — Runs a cleanup when the system asks the program to end, then exits, also when the cleanup hangs.

<h3 id="shell-text-functions">Shell text</h3>

- [`parseShellCommand`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/parse-shell-command/parse-shell-command.ts) — Reads a `sh` or `bash` command line into its simple commands, without running or expanding anything, so you can check what it would run.
- [`splitShellArguments`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/split-shell-arguments/split-shell-arguments.ts) — Splits a command line as a POSIX shell does, without expansion.
- [`quoteShellArgument`](https://github.com/sgx4u/toolkit/blob/release/cli/v1/packages/cli/src/quote-shell-argument/quote-shell-argument.ts) — Quotes one argument for a POSIX shell so `splitShellArguments` reads it back as the same text.

<br />

<h2 id="runtime-support">🌐 Runtime support</h2>

Runtime: `node`. Universal code uses web standards and runs in browsers, workers, and Node. Node code may use Node built-ins.

<br />

<h2 id="contributing">🤝 Contributing</h2>

Repository rules are in [CONTRIBUTING.md](https://github.com/sgx4u/toolkit/blob/production/CONTRIBUTING.md).

Owner: `@sgx4u`

<br />

<h2 id="license">📄 License</h2>

[MIT](https://github.com/sgx4u/toolkit/blob/production/LICENSE) © 2026 Subhajit Ghosh
