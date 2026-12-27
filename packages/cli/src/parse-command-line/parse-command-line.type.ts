import type {
    CommandDefinitionType,
    CommandLineDefinitionType,
    CommandOptionType,
    CommandPositionalType,
} from "../types/command-definition.type.js";

/** Arguments of `parseCommandLine`. */
export type ParseCommandLineArgumentsType<
    Definition extends CommandLineDefinitionType = CommandLineDefinitionType,
> = {
    /**
     * The words after the program name, such as `process.argv.slice(2)`.
     */
    arguments: readonly string[];
    /** The program: its options, positionals and subcommands. */
    definition: Definition;
    /**
     * The variables that `environmentVariable` names are read from, such as
     * `process.env`.
     *
     * @defaultValue `{}`
     */
    environment?: Readonly<Record<string, string | undefined>>;
};

/**
 * The same definition with `never` for each property that its place or type does
 * not have. TypeScript does not look for extra properties in a generic
 * argument, so this makes a mistyped one a type error.
 */
export type CheckedDefinitionType<Definition> = CheckedCommandType<
    Definition,
    keyof CommandLineDefinitionType
>;

/** A command, its values and its subcommands, checked. */
type CheckedCommandType<Command, Known = keyof CommandDefinitionType> = {
    [Key in keyof Command]: Key extends Known
        ? Key extends "options" | "positionals"
            ? {
                  [Name in keyof Command[Key]]: CheckedValueType<
                      Command[Key][Name]
                  >;
              }
            : Key extends "commands"
              ? {
                    [Name in keyof Command[Key]]: CheckedCommandType<
                        Command[Key][Name]
                    >;
                }
              : Key extends "version"
                ? OnlyKeysType<
                      Command[Key],
                      keyof NonNullable<CommandLineDefinitionType["version"]>
                  >
                : Command[Key]
        : never;
};

/** One option or positional, with the properties of its `type` only. */
type CheckedValueType<Value> = Value extends { type: infer Kind }
    ? OnlyKeysType<Value, keyof Extract<CommandOptionType, { type: Kind }>>
    : Value;

/** An object with `never` for each property that is not a known one. */
type OnlyKeysType<Value, Known> = {
    [Key in keyof Value]: Key extends Known ? Value[Key] : never;
};

/** Where the value of an option came from. */
export type CommandValueSourceType = "arguments" | "environment" | "default";

/** Why a command line was not read. */
export type UsageErrorCodeType =
    | "unknownCommand"
    | "unknownOption"
    | "missingValue"
    | "unexpectedValue"
    | "invalidValue"
    | "repeatedOption"
    | "missingOption"
    | "missingPositional"
    | "unexpectedPositional";

/**
 * The name of every command of a definition, such as `""`, `"remote"` or
 * `"remote add"`. It is `string` when the definition's type does not list the
 * commands.
 */
export type CommandPathType<
    Definition extends CommandDefinitionType = CommandLineDefinitionType,
> = "" | SubcommandPathType<Definition>;

/**
 * What `parseCommandLine` found: a run of one command, a request for help or
 * the version, or the first usage error.
 */
export type CommandLineResultType<
    Definition extends CommandLineDefinitionType = CommandLineDefinitionType,
> =
    | CommandRunsType<Definition, "", Record<never, never>>
    | {
          success: true;
          request: "help";
          command: CommandPathType<Definition>;
      }
    | { success: true; request: "version"; text: string }
    | {
          success: false;
          command: CommandPathType<Definition>;
          code: UsageErrorCodeType;
          reason: string;
      };

/** The names of the subcommands below a command, parents first. */
type SubcommandPathType<Definition> =
    CommandsOfType<Definition> extends infer Commands
        ? string extends keyof Commands
            ? string
            : {
                  [Name in keyof Commands & string]:
                      | Name
                      | `${Name} ${SubcommandPathType<NonNullable<Commands[Name]>>}`;
              }[keyof Commands & string]
        : never;

/**
 * The run of one command and of every command below it. `Inherited` holds the
 * option definitions of its parents.
 */
type CommandRunsType<Definition, Path extends string, Inherited> =
    | CommandRunType<
          Path,
          Inherited & OptionsOfType<Definition>,
          PositionalsOfType<Definition>
      >
    | SubcommandRunsType<
          CommandsOfType<Definition>,
          Path,
          Inherited & OptionsOfType<Definition>
      >;

/** The runs of the subcommands of one command. */
type SubcommandRunsType<
    Commands,
    Path extends string,
    Inherited,
> = string extends keyof Commands
    ? CommandRunType<
          string,
          Readonly<Record<string, CommandOptionType>>,
          Readonly<Record<string, CommandPositionalType>>
      >
    : {
          [Name in keyof Commands & string]: CommandRunsType<
              NonNullable<Commands[Name]>,
              Path extends "" ? Name : `${Path} ${Name}`,
              Inherited
          >;
      }[keyof Commands & string];

/** A run of one command with the values of its definitions. */
type CommandRunType<Path extends string, Options, Positionals> = {
    success: true;
    request: "run";
    command: Path;
    options: ValuesType<Options>;
    positionals: ValuesType<Positionals>;
    sources: {
        -readonly [Name in keyof Options]-?: CommandValueSourceType | undefined;
    };
};

/**
 * The value of each definition, by name. One that a condition may leave out of
 * the definition can be `undefined`.
 */
type ValuesType<Definitions> = {
    -readonly [Name in keyof Definitions]-?:
        | ValueType<NonNullable<Definitions[Name]>>
        | (IsLeftOutType<Definitions, Name> extends true ? undefined : never);
};

/** Whether a key is optional, not one of an index signature. */
type IsLeftOutType<Value, Key extends keyof Value> = string extends Key
    ? false
    : Record<never, never> extends Pick<Value, Key>
      ? true
      : false;

/** The value one option or positional gives. */
type ValueType<Definition> = Definition extends { type: "boolean" }
    ? boolean
    : Definition extends { type: "count" }
      ? number
      : Definition extends { multiple: true }
        ? ElementType<Definition>[]
        : "multiple" extends keyof Definition
          ? true extends Definition["multiple"]
              ? ElementType<Definition>[] | SingleValueType<Definition>
              : SingleValueType<Definition>
          : SingleValueType<Definition>;

/** The value of an option or positional that takes one. */
type SingleValueType<Definition> =
    | ElementType<Definition>
    | (Definition extends { required: true }
          ? never
          : Definition extends { default: string | number }
            ? never
            : undefined);

/** One value of an option or positional that takes text or numbers. */
type ElementType<Definition> = Definition extends { type: "number" }
    ? number
    : Definition extends { choices: readonly (infer Choice)[] }
      ? Choice
      : string;

/** The options a command declares. */
type OptionsOfType<Definition> = DeclaredType<Definition, "options">;

/** The positionals a command declares. */
type PositionalsOfType<Definition> = DeclaredType<Definition, "positionals">;

/**
 * The options or positionals of a command. When a condition may leave all of
 * them out, each one is optional.
 */
type DeclaredType<
    Definition,
    Key extends "options" | "positionals",
> = Key extends keyof Definition
    ? IsLeftOutType<Definition, Key> extends true
        ? Partial<NonNullable<Definition[Key]>>
        : NonNullable<Definition[Key]>
    : Record<never, never>;

/** The subcommands a command declares. */
type CommandsOfType<Definition> = "commands" extends keyof Definition
    ? NonNullable<Definition["commands"]>
    : Record<never, never>;
