import type { ToCaseType } from "../types/words.type.js";

/**
 * A string literal in snake case (`foo_bar`), as `toSnakeCase` of
 * `@sgx4u/string` writes it with its default options.
 *
 * Words split at separators, at a change from lower to upper case, before the
 * last capital of an acronym, and between letters and digits. Capitals with a
 * lone final `s` stay one word (`IDs`). An apostrophe between letters is
 * dropped. A text that is not one literal, or that has 200 characters or more,
 * gives `string`. A union is converted member by member.
 *
 * Outside ASCII it knows less than the function. The only separator there is
 * the apostrophe `’`, and there are no digits. Any other symbol or space, a
 * soft hyphen and a separate combining mark are read as a letter without a
 * case, which can form a word of its own.
 *
 * @example
 * type Name = SnakeCase<"userID">;
 * // "user_id"
 *
 * @see {@link CamelCase}
 * @see {@link KebabCase}
 * @see {@link SnakeCaseKeys}
 */
export type SnakeCase<Text extends string> = Text extends unknown
    ? // Its own conditional, so that a declaration file keeps its name.
      ToCaseType<Text, "snake">
    : never;
