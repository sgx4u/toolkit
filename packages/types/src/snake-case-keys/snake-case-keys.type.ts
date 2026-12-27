import type { CaseKeysType } from "../types/case-keys.type.js";

/**
 * An object type with its keys in snake case, at every level and inside arrays.
 *
 * It is the type of what `convertKeys` of `@sgx4u/object` returns for `deep`
 * and `toSnakeCase`: give it as the type argument. Keys follow the word rules
 * of `SnakeCase`. Two keys that convert to the same name hold either value.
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
 * type Row = SnakeCaseKeys<{ userId: number; createdAt: Date }>;
 * // { user_id: number; created_at: Date }
 *
 * @see {@link CamelCaseKeys}
 * @see {@link SnakeCase}
 */
export type SnakeCaseKeys<Value> = Value extends unknown
    ? // Its own conditional, so that a declaration file keeps its name.
      CaseKeysType<Value, "snake">
    : never;
