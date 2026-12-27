/** What every option of a command may say. */
type CommandOptionBaseType = {
    /** The text the help prints beside the option. */
    description?: string;
    /** One ASCII letter, so `-p` means the same as the long name. */
    short?: string;
};

/**
 * One value or a list of them. A list is filled by writing the option or the
 * positional more than once, and cannot come from an environment variable.
 */
type CommandValueListType<Value> =
    | {
          /**
           * Takes a list of values instead of one.
           *
           * @defaultValue false
           */
          multiple?: false;
          /** The value used when none is given. */
          default?: Value;
          /**
           * Name of the environment variable read when the arguments do not
           * give the value. An empty variable counts as unset.
           */
          environmentVariable?: string;
      }
    | {
          /** Takes a list of values: each use adds one. */
          multiple: true;
          /**
           * The list used when no value is given.
           *
           * @defaultValue `[]`
           */
          default?: readonly Value[];
          environmentVariable?: never;
      };

/** What a text value and a number value share. */
type CommandValueBaseType = CommandOptionBaseType & {
    /**
     * The word the help writes for the value, as in `--config <path>`.
     *
     * @defaultValue `"value"` for text, `"number"` for a number, and the key
     * for a positional
     */
    valueName?: string;
    /**
     * Makes a run fail when there is neither a value nor a default.
     *
     * @defaultValue false
     */
    required?: boolean;
};

/** An option or positional that takes text. */
export type CommandStringDefinitionType = CommandValueBaseType &
    CommandValueListType<string> & {
        type: "string";
        /** The only values taken, compared exactly. */
        choices?: readonly string[];
    };

/** An option or positional that takes a decimal number. */
export type CommandNumberDefinitionType = CommandValueBaseType &
    CommandValueListType<number> & {
        type: "number";
        /**
         * Takes whole numbers only, between `Number.MIN_SAFE_INTEGER` and
         * `Number.MAX_SAFE_INTEGER`.
         *
         * @defaultValue false
         */
        integer?: boolean;
        /** The smallest value taken. */
        minimum?: number;
        /** The largest value taken. */
        maximum?: number;
    };

/** An on or off option: `--name` turns it on and `--no-name` off. */
export type CommandBooleanDefinitionType = CommandOptionBaseType & {
    type: "boolean";
    /**
     * The value used when none is given.
     *
     * @defaultValue false
     */
    default?: boolean;
    /**
     * Name of the environment variable read when the arguments do not give the
     * option. It holds a word such as `yes`, `off`, `1` or `false`, and an
     * empty variable counts as unset.
     */
    environmentVariable?: string;
};

/** An option whose value is how many times it is written, as `-vvv` is 3. */
export type CommandCountDefinitionType = CommandOptionBaseType & {
    type: "count";
};

/** One option of a command. Its key is the exact long name. */
export type CommandOptionType =
    | CommandStringDefinitionType
    | CommandNumberDefinitionType
    | CommandBooleanDefinitionType
    | CommandCountDefinitionType;

/** One positional argument of a command. Its key names it in the result. */
export type CommandPositionalType =
    | (CommandStringDefinitionType & {
          short?: never;
          environmentVariable?: never;
      })
    | (CommandNumberDefinitionType & {
          short?: never;
          environmentVariable?: never;
      });

/**
 * A command: the program itself, or one of its subcommands.
 *
 * To keep the result typed when a condition chooses an option, positional or
 * command, spread it into its record, as in
 * `options: { ...(isDebug ? { trace } : {}) }`. A ternary as the record or the
 * command itself, as in `options: isDebug ? { trace } : {}`, loses the types
 * or does not compile. To choose between two, spread each on its own:
 * `{ ...(isDebug ? { trace } : {}), ...(isDebug ? {} : { quiet }) }`.
 */
export type CommandDefinitionType = {
    /** What the command does, printed by its help. */
    description?: string;
    /** Other names the command is written by. */
    aliases?: readonly string[];
    /** The options by long name. Subcommands take them too. */
    options?: Readonly<Record<string, CommandOptionType>>;
    /** The positional arguments by name, in the order they are written. */
    positionals?: Readonly<Record<string, CommandPositionalType>>;
    /** The subcommands by name. */
    commands?: Readonly<Record<string, CommandDefinitionType>>;
};

/** A whole program. */
export type CommandLineDefinitionType = CommandDefinitionType & {
    /** The word the program is run by, printed in the usage line. */
    name: string;
    /** Turns on `--version`. */
    version?: {
        /** The text a version request carries. */
        text: string;
        /** One ASCII letter that asks for the version too. */
        short?: string;
    };
};
