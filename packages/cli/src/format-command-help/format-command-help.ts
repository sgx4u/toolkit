import { getDisplayWidth, wrapText } from "@sgx4u/string";
import type {
    CommandDefinitionType,
    CommandLineDefinitionType,
    CommandOptionType,
    CommandPositionalType,
} from "../types/command-definition.type.js";
import { cleanEchoedWord } from "../utils/echoed-word.util.js";
import { assertCommandDefinition } from "../utils/command-definition.util.js";
import type { FormatCommandHelpArgumentsType } from "./format-command-help.type.js";

/** The narrowest width the help is written for. */
const minimumWidth = 40;

/** As many spaces as `Usage: ` has columns. */
const usageIndent = "       ";

/** One line of a section: what is written, and what it does. */
type RowType = { term: string; description: string };

/** A titled list of rows. */
type SectionType = { title: string; rows: RowType[] };

/** A command with the options of its parents. */
type FoundCommandType = {
    command: CommandDefinitionType;
    inherited: [string, CommandOptionType][];
};

/**
 * Writes the help of a program or of one of its commands, from the definition
 * that `parseCommandLine` reads.
 *
 * The text holds a usage line, the command's description, and the sections
 * Arguments, Commands, Options and, for a subcommand, Global options with the
 * options of its parents. A command with both positionals and subcommands has
 * a second usage line, as the two are not written together. A section without
 * rows is left out, and rows keep the order of the definition. All sections
 * share one left column; a term wider than half of `width` puts its
 * description on the next line. A description ends with notes: `(required)`
 * for an option without a default, `(choices: …)`, `(default: …)`,
 * `(repeatable)` and `(env: NAME)`. A boolean whose default is `true`, or that
 * an environment variable can turn on, is written `--[no-]name`. White space
 * at the end of a description is dropped, and the text has no newline at the
 * end, so a caller can append examples.
 *
 * @throws {RangeError} For a definition that `parseCommandLine` refuses, and
 * for a `command` the definition does not have.
 *
 * @example
 * formatCommandHelp({
 *     definition: {
 *         name: "copy",
 *         options: { force: { type: "boolean", description: "Overwrite" } },
 *         positionals: { source: { type: "string", required: true } },
 *     },
 * });
 * // Usage: copy [options] <source>
 * //
 * // Arguments:
 * //   <source>
 * //
 * // Options:
 * //   --force     Overwrite
 * //   -h, --help  Print this help
 * @see {@link parseCommandLine} Reads the arguments by the same definition.
 */
export function formatCommandHelp(
    input: FormatCommandHelpArgumentsType,
): string {
    const { definition, command = "", width = 80 } = input;
    assertCommandDefinition("formatCommandHelp", definition);
    const found = findCommand(definition, command);
    const columns = width >= minimumWidth ? width : minimumWidth;

    const usage = writeUsageLines(definition.name, command, found.command)
        .map((line, index) => {
            const wrapped = wrapText({
                text: line,
                maximumWidth: columns,
                indent: usageIndent,
                breakLongWords: false,
            });

            // Wrapped lines and a second form start under the program name.
            return index === 0
                ? `Usage: ${wrapped.slice(usageIndent.length)}`
                : wrapped;
        })
        .join("\n");
    const description = found.command.description?.trimEnd();
    const blocks = [usage];
    if (description !== undefined && description !== "") {
        blocks.push(wrapText({ text: description, maximumWidth: columns }));
    }

    return [
        ...blocks,
        ...writeSections(listSections(definition, command, found), columns),
    ].join("\n\n");
}

/** The command a path of real names leads to. */
function findCommand(
    definition: CommandLineDefinitionType,
    path: string,
): FoundCommandType {
    let command: CommandDefinitionType = definition;
    const inherited: [string, CommandOptionType][] = [];
    for (const name of path === "" ? [] : path.split(" ")) {
        const commands: CommandDefinitionType["commands"] = command.commands;
        if (commands === undefined || !Object.hasOwn(commands, name)) {
            throw new RangeError(
                `formatCommandHelp: command must be a command of the definition, received "${cleanEchoedWord(path)}"`,
            );
        }

        inherited.push(...Object.entries(command.options ?? {}));
        command = commands[name]!;
    }

    return { command, inherited };
}

/**
 * The usage lines without their `Usage: ` start. Positionals and subcommands
 * are never written together, so a command with both has a line for each.
 */
function writeUsageLines(
    program: string,
    path: string,
    command: CommandDefinitionType,
): string[] {
    const start = [program];
    if (path !== "") start.push(path);
    start.push("[options]");

    const positionals = Object.entries(command.positionals ?? {}).map(
        ([name, positional]) => writePositionalTerm(name, positional),
    );
    const hasCommands = Object.keys(command.commands ?? {}).length > 0;
    const forms: string[][] = [];
    if (positionals.length > 0 || !hasCommands) forms.push(positionals);
    if (hasCommands) forms.push(["[command]"]);

    return forms.map((form) => [...start, ...form].join(" "));
}

/** The sections of one command's help, in their order. */
function listSections(
    definition: CommandLineDefinitionType,
    path: string,
    { command, inherited }: FoundCommandType,
): SectionType[] {
    const own = Object.entries(command.options ?? {});
    const shorts = new Set(
        [...inherited, ...own].map(([, option]) => option.short),
    );
    const options = own.map(writeOptionRow);
    options.push({
        term: shorts.has("h") ? "--help" : "-h, --help",
        description: "Print this help",
    });
    const { version } = definition;
    if (path === "" && version !== undefined) {
        const { short } = version;
        options.push({
            term: short === undefined ? "--version" : `-${short}, --version`,
            description: "Print the version",
        });
    }

    return [
        {
            title: "Arguments",
            rows: Object.entries(command.positionals ?? {}).map(
                ([name, positional]) => ({
                    term: writePositionalTerm(name, positional),
                    description: writeDescription(positional),
                }),
            ),
        },
        {
            title: "Commands",
            rows: Object.entries(command.commands ?? {}).map(
                ([name, child]) => ({
                    term: [name, ...(child.aliases ?? [])].join(", "),
                    description: child.description?.trimEnd() ?? "",
                }),
            ),
        },
        { title: "Options", rows: options },
        { title: "Global options", rows: inherited.map(writeOptionRow) },
    ].filter((section) => section.rows.length > 0);
}

/** Every section as text, with one left column for all of them. */
function writeSections(sections: SectionType[], width: number): string[] {
    const widest = width / 2;
    let column = 0;
    for (const { rows } of sections) {
        for (const { term } of rows) {
            const termWidth = getDisplayWidth(term);
            if (termWidth <= widest) column = Math.max(column, termWidth);
        }
    }

    return sections.map(({ title, rows }) =>
        [`${title}:`, ...rows.map((row) => writeRow(row, column, width))].join(
            "\n",
        ),
    );
}

/** A positional as `<name>` or `[name]`, with `...` for a list. */
function writePositionalTerm(
    name: string,
    positional: CommandPositionalType,
): string {
    const word = `${positional.valueName ?? name}${positional.multiple === true ? "..." : ""}`;

    const isRequired =
        positional.required === true && positional.default === undefined;

    return isRequired ? `<${word}>` : `[${word}]`;
}

/** The row of one option. */
function writeOptionRow([name, option]: [string, CommandOptionType]): RowType {
    let long = `--${name}`;
    let isRequired = false;
    const canBeOn =
        option.type === "boolean" &&
        (option.default === true || option.environmentVariable !== undefined);
    if (canBeOn) {
        long = `--[no-]${name}`;
    } else if (option.type === "string" || option.type === "number") {
        const word =
            option.valueName ?? (option.type === "number" ? "number" : "value");
        long = `--${name} <${word}>`;
        isRequired = option.required === true && option.default === undefined;
    }

    return {
        term: option.short === undefined ? long : `-${option.short}, ${long}`,
        description: writeDescription(
            option,
            isRequired,
            option.type === "count" ||
                (option.type !== "boolean" && option.multiple === true),
        ),
    };
}

/** A description followed by its notes. */
function writeDescription(
    spec: CommandOptionType | CommandPositionalType,
    isRequired = false,
    isRepeatable = false,
): string {
    const description = spec.description?.trimEnd() ?? "";
    const parts = description === "" ? [] : [description];
    if (isRequired) parts.push("(required)");
    if (spec.type === "string" && spec.choices !== undefined) {
        parts.push(`(choices: ${writeList(spec.choices)})`);
    }
    if (spec.type !== "count" && spec.default !== undefined) {
        const value = spec.default;
        const isHidden =
            value === false || (Array.isArray(value) && value.length === 0);
        if (!isHidden) {
            parts.push(`(default: ${writeList([value].flat())})`);
        }
    }
    if (isRepeatable) parts.push("(repeatable)");
    if (spec.type !== "count" && spec.environmentVariable !== undefined) {
        parts.push(`(env: ${spec.environmentVariable})`);
    }

    return parts.join(" ");
}

/**
 * Values joined by commas. An empty one, or one of white space only, is quoted
 * and escaped, such as `"\n"`, so that it can be seen.
 */
function writeList(values: readonly (string | number | boolean)[]): string {
    return values
        .map((value) =>
            typeof value === "string" && value.trim() === ""
                ? JSON.stringify(value)
                : value,
        )
        .join(", ");
}

/** One row, its description wrapped under its own start. */
function writeRow(
    { term, description }: RowType,
    column: number,
    width: number,
): string {
    const start = `  ${term}`;
    if (description === "") return start;

    const indent = column + 4;
    const lines = wrapText({
        text: description,
        maximumWidth: width - indent,
    }).split("\n");
    const padding = " ".repeat(indent);
    const isTooWide = getDisplayWidth(term) > column;
    const first = isTooWide
        ? start
        : start +
          " ".repeat(indent - 2 - getDisplayWidth(term)) +
          lines.shift()!;

    return [first, ...lines.map((line) => padding + line)]
        .map((line) => line.trimEnd())
        .join("\n");
}
