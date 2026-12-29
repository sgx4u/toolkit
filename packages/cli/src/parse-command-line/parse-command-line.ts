import { parseBoolean } from "@sgx4u/boolean";
import { parseNumber } from "@sgx4u/number";
import { findClosestMatch } from "@sgx4u/search";
import type {
    CommandDefinitionType,
    CommandLineDefinitionType,
    CommandOptionType,
    CommandPositionalType,
} from "../types/command-definition.type.js";
import { cleanEchoedWord, echoLimit } from "../utils/echoed-word.util.js";
import {
    assertCommandDefinition,
    findNumberProblem,
    listChoices,
} from "../utils/command-definition.util.js";
import type {
    CheckedDefinitionType,
    CommandLineResultType,
    CommandValueSourceType,
    ParseCommandLineArgumentsType,
    UsageErrorCodeType,
} from "./parse-command-line.type.js";

/** A word such as `-1` or `-.5`, which is never an option. */
const negativeNumberPattern = /^-\.?\d/;

/** The similarity a name needs to be suggested for a mistyped one. */
const suggestionScore = 0.8;

/** A usage error. */
type ProblemType = { code: UsageErrorCodeType; reason: string };

/** An option with its long name. */
type NamedOptionType = { name: string; option: CommandOptionType };

/** A subcommand with its real name. */
type NamedCommandType = { name: string; command: CommandDefinitionType };

/** What has been read so far. */
type ReadingType = {
    words: readonly string[];
    /** Index of the next word. */
    index: number;
    /** The real names of the commands entered. */
    path: string[];
    /** The options of the commands entered, by long name. */
    options: Map<string, CommandOptionType>;
    shorts: Map<string, NamedOptionType>;
    /** The subcommands of the current command, by name and alias. */
    commands: Map<string, NamedCommandType>;
    positionals: [string, CommandPositionalType][];
    /** How many positionals have their value. A list stays the last one. */
    positionalIndex: number;
    /** True until a word of the current command is a positional. */
    isCommandExpected: boolean;
    isOptionsEnded: boolean;
    /** The values given in the arguments, by name. */
    optionValues: Map<string, unknown>;
    positionalValues: Map<string, unknown>;
    version: CommandLineDefinitionType["version"];
    isHelpRequested: boolean;
    isVersionRequested: boolean;
    problem: ProblemType | undefined;
};

/**
 * Reads command line arguments into typed values, by one definition of the
 * program.
 *
 * The result is one of four: a run of a command with its `options`,
 * `positionals` and `sources`, a request for help, a request for the version,
 * or the first usage error as a `code` and a `reason`. Nothing is printed, no
 * process ends and `process` is not read. Text from the user never throws.
 *
 * A value is written as `--port 80`, `--port=80`, `-p 80` or `-p80`, and short
 * names bundle, as in `-xvf file`. `-p=80` has the value `=80`. A value written
 * as a word of its own cannot start with `-`, unless it is `-` or starts like a
 * negative number; `--name=-x` takes any value. A word that starts like a
 * negative number is never an option. `--` ends options and commands.
 * `--no-name` turns a boolean off, and the last of `--name` and `--no-name`
 * wins. A boolean may be repeated. A count adds up. A list keeps every value.
 * Any other option given twice is an error.
 *
 * The first word of a command that is not an option is looked up in its
 * subcommand names, then aliases. A match enters that command, and `command`
 * holds the real names, such as `"remote add"`. A command takes its parents'
 * options, and its own only after its name. It does not take its parents'
 * positionals, so a required one of a parent is not asked for once a command is
 * written. A run with `command: ""` means no command was written.
 *
 * `--help` and `-h` win over every error except an unknown command; a command
 * that gives the short name `h` to an option takes `-h`. `--version` does the
 * same before a command name, when the definition has a `version`, but a
 * bundle with an unknown letter never asks for the version, so a mistyped
 * `-verbose` is an error.
 *
 * A value comes from the arguments, then the environment variable, then the
 * default, and `sources` says which. `sources` is `undefined` for an option
 * that has none of them, such as a boolean that is `false` without a default.
 *
 * A property that the definition does not have, such as a mistyped name or
 * `required` on a boolean, is a type error. An option, positional or command
 * added by a condition, as in `...(isDebug ? { trace } : {})`, is typed too,
 * and its value can be `undefined`.
 *
 * A `reason` repeats at most 100 characters of a word, with control characters
 * replaced, and never the content of an environment variable.
 *
 * Help does not see an `h` that follows an unknown letter in a bundle.
 *
 * @throws {RangeError} For a definition with a name that is not letters and
 * digits joined by single hyphens, starting with a letter, a short name that is
 * not one ASCII letter, a name used twice, an option named `help`, a
 * `version.short` of `h`, a `--no-` form that two options share, a list
 * positional before another one, a required positional after one that is not
 * required, or one without a default after a required one with a default, empty
 * `choices`, a `minimum` above the `maximum`, a default outside its own limits,
 * or more than 16 levels of commands.
 *
 * @example
 * const definition = {
 *     name: "copy",
 *     options: { depth: { type: "number", integer: true, minimum: 1 } },
 *     positionals: { source: { type: "string", required: true } },
 * } as const satisfies CommandLineDefinitionType;
 * parseCommandLine({ arguments: ["src", "--depth=2"], definition });
 * // { success: true, request: "run", command: "",
 * //   options: { depth: 2 }, positionals: { source: "src" },
 * //   sources: { depth: "arguments" } }
 * parseCommandLine({ arguments: ["src", "--dpeth", "2"], definition });
 * // { success: false, command: "", code: "unknownOption",
 * //   reason: 'unknown option "--dpeth". Did you mean "--depth"?' }
 * @see {@link formatCommandHelp} Writes the help from the same definition.
 */
export function parseCommandLine<
    const Definition extends CommandLineDefinitionType,
>(
    input: ParseCommandLineArgumentsType<Definition> & {
        definition: CheckedDefinitionType<Definition>;
    },
): CommandLineResultType<Definition> {
    const { arguments: words, definition, environment = {} } = input;
    assertCommandDefinition("parseCommandLine", definition);
    const reading = readWords(words, definition);

    return writeResult(
        reading,
        environment,
    ) as CommandLineResultType<Definition>;
}

/** Reads every word, keeping the first problem, until an unknown command. */
function readWords(
    words: readonly string[],
    definition: CommandLineDefinitionType,
): ReadingType {
    const reading: ReadingType = {
        words,
        index: 0,
        path: [],
        options: new Map(),
        shorts: new Map(),
        commands: new Map(),
        positionals: [],
        positionalIndex: 0,
        isCommandExpected: true,
        isOptionsEnded: false,
        optionValues: new Map(),
        positionalValues: new Map(),
        version: definition.version,
        isHelpRequested: false,
        isVersionRequested: false,
        problem: undefined,
    };
    enterCommand(reading, definition);

    while (reading.index < words.length) {
        const word = words[reading.index++]!;
        if (reading.isOptionsEnded) {
            readPositional(reading, word);
        } else if (word === "--") {
            reading.isOptionsEnded = true;
        } else if (word.startsWith("--")) {
            readLongOption(reading, word);
        } else if (
            word.length > 1 &&
            word.startsWith("-") &&
            !negativeNumberPattern.test(word)
        ) {
            readShortOptions(reading, word);
        } else if (!readCommandWord(reading, word)) {
            break;
        }
    }

    return reading;
}

/** Turns what was read into the result, filling in the values not given. */
function writeResult(
    reading: ReadingType,
    environment: Readonly<Record<string, string | undefined>>,
): unknown {
    const command = reading.path.join(" ");
    if (reading.isHelpRequested) {
        return { success: true, request: "help", command };
    }
    if (reading.isVersionRequested) {
        return {
            success: true,
            request: "version",
            text: reading.version!.text,
        };
    }

    const options = new Map<string, unknown>();
    const sources = new Map<string, CommandValueSourceType | undefined>();
    if (reading.problem === undefined) {
        for (const [name, option] of reading.options) {
            const { value, source } = resolveOption(
                reading,
                name,
                option,
                environment,
            );
            options.set(name, value);
            sources.set(name, source);
        }
    }

    const positionals = new Map<string, unknown>();
    if (reading.problem === undefined) {
        for (const [name, positional] of reading.positionals) {
            const value =
                reading.positionalValues.get(name) ?? readDefault(positional);
            if (value === undefined && positional.required === true) {
                addProblem(
                    reading,
                    "missingPositional",
                    `missing ${writeValueLabel(name, positional)}`,
                );
            }

            positionals.set(
                name,
                value ?? (positional.multiple === true ? [] : undefined),
            );
        }
    }
    if (reading.problem !== undefined) {
        return { success: false, command, ...reading.problem };
    }

    return {
        success: true,
        request: "run",
        command,
        options: Object.fromEntries(options),
        positionals: Object.fromEntries(positionals),
        sources: Object.fromEntries(sources),
    };
}

/** Makes the options, subcommands and positionals of a command current. */
function enterCommand(
    reading: ReadingType,
    command: CommandDefinitionType,
): void {
    for (const [name, option] of Object.entries(command.options ?? {})) {
        reading.options.set(name, option);
        if (option.short !== undefined) {
            reading.shorts.set(option.short, { name, option });
        }
    }

    reading.commands = new Map();
    for (const [name, child] of Object.entries(command.commands ?? {})) {
        for (const word of [name, ...(child.aliases ?? [])]) {
            reading.commands.set(word, { name, command: child });
        }
    }

    reading.positionals = Object.entries(command.positionals ?? {});
}

/** Gives a word to the next positional. */
function readPositional(reading: ReadingType, word: string): void {
    reading.isCommandExpected = false;
    const entry = reading.positionals[reading.positionalIndex];
    if (entry === undefined) {
        addProblem(
            reading,
            "unexpectedPositional",
            `unexpected argument ${quote(word)}`,
        );
        return;
    }

    const [name, positional] = entry;
    if (positional.multiple !== true) reading.positionalIndex += 1;
    storeValue(
        reading,
        reading.positionalValues,
        name,
        positional,
        writeValueLabel(name, positional),
        word,
    );
}

/** Reads `--name`, `--name=value` or `--no-name`. */
function readLongOption(reading: ReadingType, word: string): void {
    const equals = word.indexOf("=");
    const name = word.slice(2, equals === -1 ? undefined : equals);
    const value = equals === -1 ? undefined : word.slice(equals + 1);

    const option = reading.options.get(name);
    if (option !== undefined) {
        readOption(reading, { name, option }, value);
        return;
    }
    if (name === "help") {
        readRequest(reading, name, value);
        return;
    }
    if (name === "version" && isVersionOffered(reading)) {
        readRequest(reading, name, value);
        return;
    }

    const negated = name.startsWith("no-") ? name.slice(3) : "";
    if (reading.options.get(negated)?.type === "boolean") {
        if (value === undefined) {
            reading.optionValues.set(negated, false);
        } else {
            addUnexpectedValue(reading, name);
        }

        return;
    }

    addUnknownOption(reading, `--${name}`, name);
}

/** Reads a word of short names, the last of which may carry a value. */
function readShortOptions(reading: ReadingType, word: string): void {
    const wasVersionRequested = reading.isVersionRequested;
    for (let at = 1; at < word.length; at += 1) {
        // A whole character, so that a reason never echoes half of one.
        const letter = String.fromCodePoint(word.codePointAt(at)!);
        const rest = word.slice(at + 1);
        const named = reading.shorts.get(letter);
        const request =
            named !== undefined
                ? undefined
                : letter === "h"
                  ? "help"
                  : letter === reading.version?.short &&
                      isVersionOffered(reading)
                    ? "version"
                    : undefined;

        if (named === undefined && request === undefined) {
            // The whole word may be a long name written with one hyphen.
            const whole = at === 1 ? word.slice(1).split("=", 1)[0]! : "";
            const shown = at === 1 ? word.split("=", 1)[0]! : `-${letter}`;
            addUnknownOption(reading, shown, whole, `-${letter}`);
            reading.isVersionRequested = wasVersionRequested;
            return;
        }

        const takesValue =
            named?.option.type === "string" || named?.option.type === "number";
        if (takesValue) {
            readOption(reading, named!, rest === "" ? undefined : rest);
            return;
        }
        if (rest.startsWith("=")) {
            addUnexpectedValue(reading, named?.name ?? request!);
            return;
        }
        if (named === undefined) {
            readRequest(reading, request!, undefined);
        } else {
            readOption(reading, named, undefined);
        }
    }
}

/**
 * Reads a word that is not an option: a subcommand or a positional. Returns
 * `false` for an unknown command, after which nothing can be read.
 */
function readCommandWord(reading: ReadingType, word: string): boolean {
    if (!reading.isCommandExpected || reading.commands.size === 0) {
        readPositional(reading, word);
        return true;
    }

    const found = reading.commands.get(word);
    if (found !== undefined) {
        reading.path.push(found.name);
        enterCommand(reading, found.command);
        return true;
    }
    if (reading.positionals.length > 0) {
        readPositional(reading, word);
        return true;
    }

    const suggestion =
        reading.problem === undefined
            ? suggest(word, [...reading.commands.keys()])
            : undefined;
    const hint =
        suggestion === undefined ? "" : `. Did you mean "${suggestion}"?`;
    addProblem(
        reading,
        "unknownCommand",
        `unknown command ${quote(word)}${hint}`,
    );
    // Help never wins over an unknown command.
    reading.isHelpRequested = false;
    reading.isVersionRequested = false;

    return false;
}

/** The value of one option and where it came from. */
function resolveOption(
    reading: ReadingType,
    name: string,
    option: CommandOptionType,
    environment: Readonly<Record<string, string | undefined>>,
): { value: unknown; source?: CommandValueSourceType } {
    const given = reading.optionValues.get(name);
    if (given !== undefined) return { value: given, source: "arguments" };
    if (option.type === "count") return { value: 0 };

    const { environmentVariable: variable } = option;
    const text =
        variable !== undefined && Object.hasOwn(environment, variable)
            ? environment[variable]
            : undefined;
    if (text !== undefined && text !== "") {
        const { value, problem } = convertValue(option, text);
        if (problem !== undefined) {
            addProblem(
                reading,
                "invalidValue",
                `the environment variable ${variable}, read for --${name}, must be ${problem}`,
            );
        }

        return { value, source: "environment" };
    }

    const value = readDefault(option);
    if (value !== undefined) return { value, source: "default" };
    if (option.type === "boolean") return { value: false };
    if (option.required === true) {
        addProblem(reading, "missingOption", `--${name} is required`);
    }

    return { value: option.multiple === true ? [] : undefined };
}

/** The default of a definition, a list as a copy. */
function readDefault(spec: CommandOptionType | CommandPositionalType): unknown {
    const value = (spec as { default?: unknown }).default;

    return Array.isArray(value) ? [...value] : value;
}

/** A positional as a reason names it. */
function writeValueLabel(
    name: string,
    positional: CommandPositionalType,
): string {
    return `<${positional.valueName ?? name}>`;
}

/** Keeps the first problem. */
function addProblem(
    reading: ReadingType,
    code: UsageErrorCodeType,
    reason: string,
): void {
    reading.problem ??= { code, reason };
}

/** A word in quotes, safe to print. */
function quote(text: string): string {
    return `"${cleanEchoedWord(text)}"`;
}

/** Converts a word and stores it, adding it to a list when it takes one. */
function storeValue(
    reading: ReadingType,
    values: Map<string, unknown>,
    name: string,
    spec: CommandOptionType | CommandPositionalType,
    label: string,
    text: string,
): void {
    // After a problem no value is returned, so none is read.
    if (reading.problem !== undefined) return;

    const converted = convertValue(spec, text);
    if (converted.problem !== undefined) {
        addProblem(
            reading,
            "invalidValue",
            `${label} must be ${converted.problem}, received ${quote(text)}`,
        );
    }
    if ((spec as { multiple?: boolean }).multiple !== true) {
        values.set(name, converted.value);
        return;
    }

    const list = values.get(name) as unknown[] | undefined;
    if (list === undefined) {
        values.set(name, [converted.value]);
    } else {
        list.push(converted.value);
    }
}

/** Stores one use of an option, taking the next word as its value if needed. */
function readOption(
    reading: ReadingType,
    { name, option }: NamedOptionType,
    written: string | undefined,
): void {
    const { optionValues } = reading;
    if (option.type === "boolean" || option.type === "count") {
        if (written !== undefined) {
            addUnexpectedValue(reading, name);
        } else if (option.type === "boolean") {
            optionValues.set(name, true);
        } else {
            const count = (optionValues.get(name) as number | undefined) ?? 0;
            optionValues.set(name, count + 1);
        }

        return;
    }

    let text = written;
    if (text === undefined) {
        const next = reading.words[reading.index];
        const isValue =
            next !== undefined &&
            (!next.startsWith("-") ||
                next === "-" ||
                negativeNumberPattern.test(next));
        if (!isValue) {
            const hint =
                next === undefined
                    ? ""
                    : `. Write --${name}=${cleanEchoedWord(next)} if ${quote(next)} is the value`;
            addProblem(
                reading,
                "missingValue",
                `--${name} needs a value${hint}`,
            );
            return;
        }

        text = next;
        reading.index += 1;
    }

    if (option.multiple !== true && optionValues.has(name)) {
        addProblem(
            reading,
            "repeatedOption",
            `--${name} is given more than once`,
        );
        return;
    }

    storeValue(reading, optionValues, name, option, `--${name}`, text);
}

/** Notes `--help` or `--version`, which take no value. */
function readRequest(
    reading: ReadingType,
    name: string,
    value: string | undefined,
): void {
    if (value !== undefined) {
        addUnexpectedValue(reading, name);
    } else if (name === "help") {
        reading.isHelpRequested = true;
    } else {
        reading.isVersionRequested = true;
    }
}

/** Whether `--version` means the program's version at this point. */
function isVersionOffered(reading: ReadingType): boolean {
    return reading.version !== undefined && reading.path.length === 0;
}

/** Records the problem of a value written for an option that takes none. */
function addUnexpectedValue(reading: ReadingType, name: string): void {
    addProblem(reading, "unexpectedValue", `--${name} takes no value`);
}

/** Records an unknown option, with the closest known name. */
function addUnknownOption(
    reading: ReadingType,
    shown: string,
    name: string,
    fallback: string = shown,
): void {
    if (reading.problem !== undefined) return;

    const names = [...reading.options.keys(), "help"];
    for (const [known, option] of reading.options) {
        if (option.type === "boolean") names.push(`no-${known}`);
    }

    if (isVersionOffered(reading)) names.push("version");
    const suggestion = suggest(name, names);
    addProblem(
        reading,
        "unknownOption",
        suggestion === undefined
            ? `unknown option ${quote(fallback)}`
            : `unknown option ${quote(shown)}. Did you mean "--${suggestion}"?`,
    );
}

/** The candidate that a mistyped word most likely stands for, if any. */
function suggest(word: string, candidates: string[]): string | undefined {
    // A single letter or a very long word is not a mistyped name.
    if (word.length < 2 || word.length > echoLimit) return undefined;

    return findClosestMatch({
        text: word,
        candidates,
        minimumScore: suggestionScore,
    })?.text;
}

/** Reads text as the value a definition asks for, or says what it must be. */
function convertValue(
    spec: CommandOptionType | CommandPositionalType,
    text: string,
): { value: unknown; problem?: string } {
    if (spec.type === "number") {
        const value = parseNumber(text);
        const problem = findNumberProblem(spec, value);

        return problem === undefined ? { value } : { value, problem };
    }
    if (spec.type === "boolean") {
        const value = parseBoolean(text);

        return value === undefined
            ? { value, problem: "a yes or no word" }
            : { value };
    }

    const { choices } = spec as { choices?: readonly string[] };
    if (choices === undefined || choices.includes(text)) return { value: text };

    return { value: text, problem: `one of ${listChoices(choices)}` };
}
