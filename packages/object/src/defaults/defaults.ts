import type { KeyedCopyType } from "../types/keyed-copy.type.js";
import type {
    DefaultsArgumentsType,
    DefaultsResultType,
} from "./defaults.type.js";

/**
 * Fills the missing and `undefined` keys of an object from another one, one level deep.
 *
 * `null`, `0`, `false` and empty text are values and are kept. A class instance passed as `object`
 * or `defaults` is read by its own properties. An array passed as `object` gives a plain object
 * keyed by index.
 *
 * @example
 * defaults({ object: { port: undefined, host: "a" }, defaults: { port: 80, host: "b" } });
 * // { port: 80, host: "a" }
 *
 * @see {@link defaultsDeep}
 */
export function defaults<Source extends object, Defaults extends object>({
    object,
    defaults: fallbacks,
}: DefaultsArgumentsType<Source, Defaults>): KeyedCopyType<
    Source,
    DefaultsResultType<Source, Defaults>,
    | (Source extends readonly (infer Item)[] ? Item : never)
    | Defaults[keyof Defaults & (number | string)]
> {
    const defined = Object.entries(object).filter(
        ([, value]) => value !== undefined,
    );

    return Object.fromEntries([
        ...Object.entries(object),
        ...Object.entries(fallbacks),
        ...defined,
    ]) as ReturnType<typeof defaults<Source, Defaults>>;
}
