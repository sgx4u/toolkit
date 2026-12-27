import { isUnsafeKey } from "../utils/safe-key.util.js";
import type { ZipObjectArgumentsType } from "./zip-object.type.js";

/**
 * Builds an object from a list of keys and a list of values.
 *
 * There is one entry for each key: a key without a value gets `undefined`, and extra values are
 * ignored. A `__proto__` key is skipped.
 *
 * @example
 * zipObject({ keys: ["a", "b"], values: [1, 2] });
 * // { a: 1, b: 2 }
 */
export function zipObject<Value>({
    keys,
    values,
}: ZipObjectArgumentsType<Value>): Record<string, Value | undefined> {
    return Object.fromEntries(
        keys.flatMap((key, index) =>
            isUnsafeKey(key) ? [] : [[key, values[index]] as const],
        ),
    );
}
