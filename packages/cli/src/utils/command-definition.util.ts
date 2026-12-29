import type {
    CommandDefinitionType,
    CommandLineDefinitionType,
    CommandOptionType,
    CommandPositionalType,
} from "../types/command-definition.type.js";

/** The levels of subcommands a definition may have. */
const maximumCommandDepth = 16;

/** Letters and digits joined by single hyphens, starting with a letter. */
const namePattern = /^\p{L}[\p{L}\p{M}\p{N}]*(?:-[\p{L}\p{M}\p{N}]+)*$/u;

/** One ASCII letter. */
const shortPattern = /^[A-Za-z]$/;

/** The long and short names already taken on the way to a command. */
type TakenNamesType = {
    options: Map<string, CommandOptionType>;
    shorts: Set<string>;
};

/** Where a part of a definition is, for an error message. */
type PlaceType = {
    functionName: string;
    path: string;
};

/**
 * Throws a `RangeError` for a definition that cannot be read without guessing:
 * a bad or repeated name, a positional out of order, or limits and defaults
 * that contradict each other.
 */
export function assertCommandDefinition(
    functionName: string,
    definition: CommandLineDefinitionType,
): void {
    const taken: TakenNamesType = { options: new Map(), shorts: new Set() };
    assertCommand({ functionName, path: "definition" }, definition, taken, 0);

    const { version } = definition;
    if (version === undefined) return;

    const path = "definition.version.short";
    const clash = taken.options.has("version")
        ? "version"
        : version.short !== undefined && taken.shorts.has(version.short)
          ? version.short
          : undefined;
    if (clash !== undefined) {
        fail(
            { functionName, path: "definition.options" },
            "free of the names version takes",
            clash,
        );
    }
    if (version.short !== undefined && !shortPattern.test(version.short)) {
        fail({ functionName, path }, "one ASCII letter", version.short);
    }
    if (version.short === "h") {
        fail({ functionName, path }, "a letter other than h", version.short);
    }
}

/** Checks one command and, below it, its subcommands. */
function assertCommand(
    place: PlaceType,
    command: CommandDefinitionType,
    inherited: TakenNamesType,
    depth: number,
): void {
    const { options = {}, positionals = {}, commands = {} } = command;
    for (const [name, option] of Object.entries(options)) {
        assertOption(
            { ...place, path: `${place.path}.options.${name}` },
            name,
            option,
            inherited,
        );
    }

    assertPositionals(place, Object.entries(positionals));

    const siblings = new Set<string>();
    for (const [name, child] of Object.entries(commands)) {
        const path = `${place.path}.commands.${name}`;
        if (depth >= maximumCommandDepth) {
            fail(
                { ...place, path: "definition.commands" },
                `at most ${maximumCommandDepth} levels deep`,
                name,
            );
        }

        for (const word of [name, ...(child.aliases ?? [])]) {
            assertName({ ...place, path }, word);
            if (siblings.has(word)) {
                fail({ ...place, path }, "a name used once", word);
            }

            siblings.add(word);
        }

        assertCommand(
            { ...place, path },
            child,
            {
                options: new Map(inherited.options),
                shorts: new Set(inherited.shorts),
            },
            depth + 1,
        );
    }
}

/** Throws the `RangeError` for one broken requirement. */
function fail(
    { functionName, path }: PlaceType,
    requirement: string,
    received: string | number,
): never {
    throw new RangeError(
        `${functionName}: ${path} must be ${requirement}, received ${received}`,
    );
}

/** Checks one option and adds its names to the taken ones. */
function assertOption(
    place: PlaceType,
    name: string,
    option: CommandOptionType,
    taken: TakenNamesType,
): void {
    assertName(place, name);
    if (name === "help") {
        fail(place, "a name other than help", name);
    }
    if (taken.options.has(name)) fail(place, "a name used once", name);

    // `--no-x` turns the boolean `x` off, so no option may be named that too.
    const negated = name.startsWith("no-")
        ? taken.options.get(name.slice(3))
        : undefined;
    const negation = taken.options.has(`no-${name}`);
    if (
        negated?.type === "boolean" ||
        (option.type === "boolean" && negation)
    ) {
        fail(place, "a name that no --no- form takes", name);
    }

    taken.options.set(name, option);

    const { short } = option;
    if (short !== undefined) {
        const path = `${place.path}.short`;
        if (!shortPattern.test(short)) {
            fail({ ...place, path }, "one ASCII letter", short);
        }
        if (taken.shorts.has(short)) {
            fail({ ...place, path }, "a letter used once", short);
        }

        taken.shorts.add(short);
    }

    assertValue(place, option);
}

/** Checks the order of the positionals and each of them. */
function assertPositionals(
    place: PlaceType,
    entries: [string, CommandPositionalType][],
): void {
    let hasOptional = false;
    let hasDefaulted = false;
    for (const [index, [name, positional]] of entries.entries()) {
        const at = { ...place, path: `${place.path}.positionals.${name}` };
        assertName(at, name);
        // A default lets a required positional be left out, but one after it
        // without a default could then never be given alone.
        const hasDefault = positional.default !== undefined;
        if (positional.required !== true) {
            hasOptional = true;
        } else if (hasOptional || (hasDefaulted && !hasDefault)) {
            fail(
                at,
                "optional, as one before it can be left out",
                "required: true",
            );
        } else {
            hasDefaulted ||= hasDefault;
        }
        if (positional.multiple === true && index < entries.length - 1) {
            fail(at, "the last positional to be multiple", name);
        }

        assertValue(at, positional);
    }
}

/** Checks a name of an option, a positional or a command. */
function assertName(place: PlaceType, name: string): void {
    if (!namePattern.test(name)) {
        fail(
            place,
            "letters and digits joined by single hyphens, starting with a letter",
            name,
        );
    }
}

/** Checks that the limits of a value agree and that its default keeps them. */
function assertValue(
    place: PlaceType,
    spec: CommandOptionType | CommandPositionalType,
): void {
    if (spec.type !== "string" && spec.type !== "number") return;

    if (spec.type === "string") {
        const { choices } = spec;
        if (choices === undefined) return;
        if (choices.length === 0) {
            fail(
                { ...place, path: `${place.path}.choices` },
                "a list that is not empty",
                "[]",
            );
        }
    } else if (
        spec.minimum !== undefined &&
        spec.maximum !== undefined &&
        spec.minimum > spec.maximum
    ) {
        fail(
            { ...place, path: `${place.path}.minimum` },
            `at most the maximum ${spec.maximum}`,
            spec.minimum,
        );
    }
    if (spec.default === undefined) return;

    const defaults: readonly (string | number)[] = [spec.default].flat();
    for (const value of defaults) {
        const problem =
            spec.type === "number"
                ? findNumberProblem(spec, value as number)
                : spec.choices!.includes(value as string)
                  ? undefined
                  : `one of ${listChoices(spec.choices!)}`;
        if (problem !== undefined) {
            fail(
                { ...place, path: `${place.path}.default` },
                problem,
                typeof value === "string" ? `"${value}"` : value,
            );
        }
    }
}

/**
 * Says what a number value must be, such as `a whole number of at least 1`,
 * or returns `undefined` when `value` is allowed.
 */
export function findNumberProblem(
    spec: { integer?: boolean; minimum?: number; maximum?: number },
    value: number | undefined,
): string | undefined {
    const { integer = false } = spec;
    let { minimum, maximum } = spec;
    const isUnsafe =
        integer && Number.isInteger(value) && !Number.isSafeInteger(value);
    if (isUnsafe) {
        minimum ??= Number.MIN_SAFE_INTEGER;
        maximum ??= Number.MAX_SAFE_INTEGER;
    }

    const isAllowed =
        value !== undefined &&
        !isUnsafe &&
        Number.isFinite(value) &&
        (!integer || Number.isInteger(value)) &&
        (minimum === undefined || value >= minimum) &&
        (maximum === undefined || value <= maximum);
    if (isAllowed) return undefined;

    const kind = integer ? "a whole number" : "a number";
    if (minimum !== undefined && maximum !== undefined) {
        return `${kind} from ${minimum} to ${maximum}`;
    }
    if (minimum !== undefined) return `${kind} of at least ${minimum}`;
    if (maximum !== undefined) return `${kind} of at most ${maximum}`;

    return kind;
}

/** Lists choices for a message, each in quotes. */
export function listChoices(choices: readonly string[]): string {
    return choices.map((choice) => `"${choice}"`).join(", ");
}
