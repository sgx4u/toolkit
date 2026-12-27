import type { KeyedCopyType } from "../types/keyed-copy.type.js";
import type {
    RenameKeysArgumentsType,
    RenamedObjectType,
} from "./rename-keys.type.js";

/**
 * Copies an object with some of its keys renamed.
 *
 * Keys keep their order, and a key that is not listed keeps its name. When two keys end up with the
 * same name, the later one wins.
 *
 * The result type lists the renamed keys when each new name is one exact literal, as in a mapping
 * written inline. Otherwise it is a record of the values.
 *
 * @example
 * renameKeys({ object: { id: 1, nm: "Ann" }, keys: { nm: "name" } });
 * // { id: 1, name: "Ann" }
 *
 * @see {@link mapKeys}
 */
export function renameKeys<
    Source extends object,
    const Names extends Partial<Record<keyof Source, string>>,
>({
    object,
    keys,
}: RenameKeysArgumentsType<Source, Names>): KeyedCopyType<
    Source,
    RenamedObjectType<Source, Names>
> {
    const names = new Map(Object.entries(keys as Record<string, string>));

    return Object.fromEntries(
        Object.entries(object).map(([key, value]) => [
            names.get(key) ?? key,
            value,
        ]),
    ) as KeyedCopyType<Source, RenamedObjectType<Source, Names>>;
}
