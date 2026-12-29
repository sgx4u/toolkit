import type { MapEntriesArgumentsType } from "./map-entries.type.js";

/**
 * Builds an object from the key and value the mapper returns for each entry.
 *
 * An entry for which the mapper returns `undefined` is left out. When two entries get the same key,
 * the later one wins.
 *
 * @example
 * mapEntries({
 *     object: { a: 1, b: 2 },
 *     mapper: (value, key) => (value > 1 ? [key.toUpperCase(), value] : undefined),
 * });
 * // { B: 2 }
 *
 * @see {@link mapValues}
 * @see {@link mapKeys}
 */
export function mapEntries<Source extends object, Result>({
    object,
    mapper,
}: MapEntriesArgumentsType<Source, Result>): Record<string, Result> {
    return Object.fromEntries(
        Object.entries(object).flatMap(([key, value]) => {
            const entry = mapper(value, key);

            return entry === undefined ? [] : [entry];
        }),
    );
}
