import type {
    DefaultsArgumentsType,
    DefaultsDeepResultType,
} from "../defaults/defaults.type.js";
import { mergeDeep } from "../merge-deep/merge-deep.js";

/**
 * Fills the missing and `undefined` values of an object from another one, at every level.
 *
 * Nested plain objects are filled key by key. An array in `object` is kept whole. A class instance
 * passed as `object` or `defaults` is read by its own properties, so the result is a plain object
 * without its methods. A `__proto__` key is skipped. Nothing below 500 levels of nesting is filled.
 *
 * @example
 * defaultsDeep({ object: { db: { host: "a" } }, defaults: { db: { host: "b", port: 5 } } });
 * // { db: { host: "a", port: 5 } }
 *
 * @see {@link defaults}
 * @see {@link mergeDeep}
 */
export function defaultsDeep<Source extends object, Defaults extends object>({
    object,
    defaults: fallbacks,
}: DefaultsArgumentsType<Source, Defaults>): DefaultsDeepResultType<
    Source,
    Defaults
> {
    return mergeDeep<DefaultsDeepResultType<Source, Defaults>>({
        objects: [fallbacks, object],
    });
}
