import type { JsonValue } from "../json-value/json-value.type.js";

/**
 * A JSON object: text keys with JSON values.
 *
 * Arrays and `null` do not fit.
 *
 * @example
 * const body: JsonObject = { id: 1 };
 *
 * @see {@link JsonValue}
 */
export type JsonObject = { [key: string]: JsonValue };
