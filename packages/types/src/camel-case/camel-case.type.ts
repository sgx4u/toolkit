import type { ToCaseType } from "../types/words.type.js";

/**
 * A string literal in camel case (`fooBar`), as `toCamelCase` of
 * `@sgx4u/string` writes it with its default options.
 *
 * Words split at separators, at a change from lower to upper case, before the
 * last capital of an acronym, and between letters and digits. Capitals with a
 * lone final `s` stay one word (`IDs`). An apostrophe between letters is
 * dropped. The first word that is not a number is in lower case (`3dModel`). A
 * text that is not one literal, or that has 200 characters or more,
 * gives `string`. A union is converted member by member.
 *
 * Outside ASCII it knows less than the function. The only separator there is
 * the apostrophe `’`, and there are no digits. Any other symbol or space, a
 * soft hyphen and a separate combining mark are read as a letter without a
 * case, which can form a word of its own.
 *
 * @example
 * type Name = CamelCase<"XMLHttpRequest">;
 * // "xmlHttpRequest"
 *
 * @see {@link PascalCase}
 * @see {@link SnakeCase}
 * @see {@link KebabCase}
 * @see {@link CamelCaseKeys}
 */
export type CamelCase<Text extends string> = Text extends unknown
    ? // Its own conditional, so that a declaration file keeps its name.
      ToCaseType<Text, "camel">
    : never;
