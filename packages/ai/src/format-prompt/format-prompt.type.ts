/** A value a placeholder can be filled with. */
export type PromptValueType = string | number | boolean | bigint;

/**
 * The placeholder names of a template written as a literal, such as `"name"`
 * for `"Hi {{name}}"`.
 */
export type PromptVariableNameType<
    Template extends string,
    Found extends string = never,
> = Template extends `${string}{{${infer Rest}`
    ? Rest extends `{${string}`
        ? PromptVariableNameType<`{${Rest}`, Found>
        : Rest extends `${infer Name}}}${infer Tail}`
          ? [CleanNameType<TrimNameType<Name>>] extends [never]
              ? PromptVariableNameType<Rest, Found>
              : PromptVariableNameType<
                    Tail,
                    Found | CleanNameType<TrimNameType<Name>>
                >
          : Found
    : Found;

/** `Name` without the spaces around it. */
type TrimNameType<Name extends string> = Name extends ` ${infer Rest}`
    ? TrimNameType<Rest>
    : Name extends `${infer Rest} `
      ? TrimNameType<Rest>
      : Name;

/** `Name`, or nothing when it cannot be a placeholder name. */
type CleanNameType<Name extends string> = Name extends
    | ""
    | `${NameSeparatorType}${string}`
    | `${string}${NameSeparatorType}`
    | `${string}${NameSeparatorType}${NameSeparatorType}${string}`
    ? never
    : HasOnlyNameCharactersType<Name> extends true
      ? Name
      : never;

/** What stands between the pieces of a name. */
type NameSeparatorType = "." | "-";

/** Whether `Name` is made of name characters only. */
type HasOnlyNameCharactersType<Name extends string> =
    Name extends `${infer First}${infer Rest}`
        ? Lowercase<First> extends NameCharacterType
            ? HasOnlyNameCharactersType<Rest>
            : false
        : true;

/** A character of a placeholder name, in lower case. */
type NameCharacterType =
    | "a"
    | "b"
    | "c"
    | "d"
    | "e"
    | "f"
    | "g"
    | "h"
    | "i"
    | "j"
    | "k"
    | "l"
    | "m"
    | "n"
    | "o"
    | "p"
    | "q"
    | "r"
    | "s"
    | "t"
    | "u"
    | "v"
    | "w"
    | "x"
    | "y"
    | "z"
    | "0"
    | "1"
    | "2"
    | "3"
    | "4"
    | "5"
    | "6"
    | "7"
    | "8"
    | "9"
    | "_"
    | NameSeparatorType;

/** Arguments of `formatPrompt`. */
export type FormatPromptArgumentsType<Template extends string> = {
    /** The template with `{{name}}` placeholders. */
    template: Template;
    /**
     * One value for each placeholder. When the template is a literal, its
     * names are the keys TypeScript asks for. A template literal type with a
     * `${string}` in it asks for the names written out and accepts others.
     */
    values: Record<never, never> extends Record<Template, 1>
        ? Record<PromptVariableNameType<Template>, PromptValueType> &
              Record<string, PromptValueType>
        : [PromptVariableNameType<Template>] extends [never]
          ? Record<string, never>
          : Record<PromptVariableNameType<Template>, PromptValueType>;
};
