import type { CaseKeysType } from "../types/case-keys.type.js";

/**
 * An object type with its keys in camel case, at every level and inside arrays.
 *
 * It is the type of what `convertKeys` of `@sgx4u/object` returns for `deep`
 * and `toCamelCase`: give it as the type argument. Keys follow the word rules
 * of `CamelCase`. Two keys that convert to the same name hold either value.
 * Symbol keys are dropped. A `string` or `number` index signature stays. A
 * pattern one, such as `x_${string}`, becomes a `string` index signature, since
 * its keys are converted too, and a named key with another type of value then
 * conflicts with it.
 *
 * Functions, dates, maps, sets and other built-ins stay. An array with keys of
 * its own becomes a plain array. A class instance is converted like an object,
 * which the function does not do. It goes down 20 levels; deeper values stay as
 * they are. A union is converted member by member.
 *
 * @decision The tag of a `Brand` keeps its key and value, since no value holds
 * that key when the code runs.
 *
 * @example
 * type Row = CamelCaseKeys<{ user_id: number; tags_list: { tag_name: string }[] }>;
 * // { userId: number; tagsList: { tagName: string }[] }
 *
 * @see {@link SnakeCaseKeys}
 * @see {@link CamelCase}
 */
export type CamelCaseKeys<Value> = Value extends unknown
    ? // Its own conditional, so that a declaration file keeps its name.
      CaseKeysType<Value, "camel">
    : never;
