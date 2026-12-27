/**
 * Any value JSON text can hold.
 *
 * It is the same type as the one `@sgx4u/json` uses. `undefined`,
 * functions, dates and class instances do not fit; `Jsonify` says what they
 * turn into. A value typed by an `interface` does not fit either, because an
 * interface has no index signature.
 *
 * @example
 * const value: JsonValue = { tags: ["a"], count: 1, note: null };
 *
 * @see {@link JsonObject}
 * @see {@link Jsonify}
 */
export type JsonValue =
    | string
    | number
    | boolean
    | null
    | JsonValue[]
    | { [key: string]: JsonValue };
