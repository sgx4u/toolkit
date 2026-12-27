import type { CliCommandType } from "./command-registry.type.js";

/** Every `codemap` subcommand, in the order `codemap --help` lists them. */
export const commandRegistry: readonly CliCommandType[] = [
    {
        name: "init",
        description:
            "Write a config for this repository (--docs, --write-scripts, --force)",
        run: async (context) =>
            (await import("../init-command/init-command.js")).runInitCommand(
                context,
            ),
    },
    {
        name: "update",
        description: "Write the facts files and add the empty notes",
        // Loaded on use, so `codemap --help` and the runCli bundle stay free of ts-morph.
        run: async (context) =>
            (
                await import("../load-commands/load-commands.js")
            ).runUpdateCommand(context),
    },
    {
        name: "ack",
        description:
            "Mark edited notes as reviewed against the code (--all-edited or ids)",
        run: async (context) =>
            (await import("../load-commands/load-commands.js")).runAckCommand(
                context,
            ),
    },
    {
        name: "check",
        description:
            "Fail when the facts or notes do not match the code (--format, --strict)",
        run: async (context) =>
            (await import("../load-commands/load-commands.js")).runCheckCommand(
                context,
            ),
    },
    {
        name: "tasks",
        description:
            "Write the Next up list and the task tables in the docs (--docs)",
        // Like `docs-check`: the docs commands must not load ts-morph.
        run: async (context) =>
            (await import("../tasks-command/tasks-command.js")).runTasksCommand(
                context,
            ),
    },
    {
        name: "build",
        description:
            "Write the map to graph.json and index.html in the view folder (--check)",
        run: async (context) =>
            (await import("../load-commands/load-commands.js")).runBuildCommand(
                context,
            ),
    },
    {
        name: "outline",
        description:
            "Print what is inside the project, folders or files (--depth, --json)",
        run: async (context) =>
            (
                await import("../load-commands/load-commands.js")
            ).runOutlineCommand(context),
    },
    {
        name: "show",
        description:
            "Print one node: its note, what it uses and what uses it (--json)",
        run: async (context) =>
            (await import("../load-commands/load-commands.js")).runShowCommand(
                context,
            ),
    },
    {
        name: "impact",
        description: "List everything that depends on nodes or files (--json)",
        run: async (context) =>
            (
                await import("../load-commands/load-commands.js")
            ).runImpactCommand(context),
    },
    {
        name: "docs-check",
        description:
            "Fail when the docs folder breaks the docs standard (--docs)",
        // A module of its own: checking docs must not load ts-morph.
        run: async (context) =>
            (
                await import("../docs-check-command/docs-check-command.js")
            ).runDocsCheckCommand(context),
    },
];
