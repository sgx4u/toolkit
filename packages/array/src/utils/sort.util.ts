import type { DirectionType, SortKeyType } from "../types/sort.type.js";
import type { IterateeType } from "../types/iteratee.type.js";
import { assertChoice, typeError } from "./errors.util.js";
import { assertIteratee, resolveIteratee } from "./iteratee.util.js";
import {
    assertLocaleType,
    cachedCollator,
    sortDirections,
    sortNullPlacements,
    sortSensitivities,
} from "./locale.util.js";

export { sortDirections, sortNullPlacements, sortSensitivities };

/** Locale and numeric options shared by sort and search. */
export type SortDefaultsType = {
    locale?: string | readonly string[] | undefined;
    numeric?: boolean | undefined;
    sensitivity?: "base" | "accent" | "case" | "variant" | undefined;
    nulls?: "first" | "last" | undefined;
    direction?: DirectionType | undefined;
};

/**
 * One key after defaults are filled in.
 *
 * `read` is called with the item, its index in the source array, and that
 * array. `createComparator` has no source array, so it passes index `0` and
 * a one-element array.
 */
export type PreparedSortKeyType<Item> = {
    read: (item: Item, index: number, array: readonly Item[]) => unknown;
    direction: DirectionType;
    nulls: "first" | "last";
    collator: Intl.Collator;
};

/**
 * Turns public sort keys into readers and collators.
 *
 * An empty key list is valid. A bare property key or function inherits the
 * call-level options.
 *
 * @param defaults - Call-level options, already validated.
 * @throws {@link TypeError} When `keys` is not an array or a key is not an iteratee.
 * @throws {@link RangeError} When a key names an unknown option.
 */
export function normalizeSortKeys<Item>({
    functionName,
    keys,
    defaults,
}: {
    functionName: string;
    keys: readonly SortKeyType<Item>[];
    defaults: SortDefaultsType;
}): PreparedSortKeyType<Item>[] {
    if (!Array.isArray(keys)) {
        throw typeError({
            functionName: functionName,
            name: "keys",
            requirement: "an array",
            received: keys,
        });
    }

    // Array.from reads a hole as undefined, which then fails the key check.
    return Array.from(keys, (key, index) =>
        normalizeOneKey({
            functionName,
            key,
            name: `keys[${index}]`,
            defaults,
        }),
    );
}

/**
 * Compares two items by normalized keys, left to right.
 *
 * Later keys are consulted only when earlier keys compare equal. The
 * iteratee receives the item, index `0`, and a one-element array, because a
 * pairwise comparator does not know the source array.
 */
export function comparatorForKeys<Item>(
    keys: readonly PreparedSortKeyType<Item>[],
): (left: Item, right: Item) => -1 | 0 | 1 {
    return (left: Item, right: Item) => {
        for (const key of keys) {
            const leftValue = key.read(left, 0, [left]);
            const rightValue = key.read(right, 0, [right]);
            const comparison = compareSortKeys({
                left: leftValue,
                right: rightValue,
                direction: key.direction,
                nulls: key.nulls,
                collator: key.collator,
            });
            if (comparison !== 0) return comparison;
        }

        return 0;
    };
}

/**
 * Reads one search key from an item.
 *
 * When `by` is omitted, the item itself is the key. Index `0` and a
 * one-element array are passed to a function iteratee.
 */
export function searchKeyReader<Item>(
    by: IterateeType<Item> | undefined,
    functionName: string,
): (item: Item) => unknown {
    if (by === undefined) return (item: Item) => item;

    assertIteratee({ functionName: functionName, name: "by", value: by });
    const read = resolveIteratee(by);
    return (item: Item) => read(item, 0, [item]);
}

/** Compares two items at known indexes. */
export function comparePreparedItems<Item>({
    left,
    leftIndex,
    right,
    rightIndex,
    array,
    keys,
}: {
    left: Item;
    leftIndex: number;
    right: Item;
    rightIndex: number;
    array: readonly Item[];
    keys: readonly PreparedSortKeyType<Item>[];
}): -1 | 0 | 1 {
    for (const key of keys) {
        const comparison = compareSortKeys({
            left: key.read(left, leftIndex, array),
            right: key.read(right, rightIndex, array),
            direction: key.direction,
            nulls: key.nulls,
            collator: key.collator,
        });
        if (comparison !== 0) return comparison;
    }

    return 0;
}

/** A collator and null placement for search and natural sort of one key. */
export function searchComparison({
    functionName,
    defaults,
    numeric,
}: {
    functionName: string;
    defaults: SortDefaultsType;
    numeric: boolean;
}): {
    collator: Intl.Collator;
    nulls: "first" | "last";
    direction: DirectionType;
} {
    const validated = assertSortDefaults(defaults, functionName);
    return {
        collator: cachedCollator({
            functionName: functionName,
            locale: validated.locale,
            numeric,
            sensitivity: validated.sensitivity ?? "variant",
        }),
        nulls: validated.nulls ?? "last",
        direction: validated.direction ?? "ascending",
    };
}

/**
 * @param name - The key's position for errors, such as `keys[0]`.
 */
function normalizeOneKey<Item>({
    functionName,
    key,
    name,
    defaults,
}: {
    functionName: string;
    key: SortKeyType<Item>;
    name: string;
    defaults: SortDefaultsType;
}): PreparedSortKeyType<Item> {
    if (isBareIteratee(key)) {
        return {
            read: resolveIteratee(key),
            direction: defaults.direction ?? "ascending",
            nulls: defaults.nulls ?? "last",
            collator: cachedCollator({
                functionName: functionName,
                locale: defaults.locale,
                numeric: defaults.numeric === true,
                sensitivity: defaults.sensitivity ?? "variant",
            }),
        };
    }

    if (key === null || typeof key !== "object") {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a property key, a function, or a key object",
            received: key,
        });
    }

    const keyObject = key as {
        by?: unknown;
        direction?: unknown;
        locale?: unknown;
        numeric?: unknown;
        sensitivity?: unknown;
        nulls?: unknown;
    };
    assertIteratee({
        functionName: functionName,
        name: `${name}.by`,
        value: keyObject.by,
    });
    assertChoice({
        functionName: functionName,
        name: `${name}.direction`,
        value: keyObject.direction,
        choices: sortDirections,
    });
    assertChoice({
        functionName: functionName,
        name: `${name}.sensitivity`,
        value: keyObject.sensitivity,
        choices: sortSensitivities,
    });
    assertChoice({
        functionName: functionName,
        name: `${name}.nulls`,
        value: keyObject.nulls,
        choices: sortNullPlacements,
    });
    if (
        keyObject.numeric !== undefined &&
        typeof keyObject.numeric !== "boolean"
    ) {
        throw typeError({
            functionName: functionName,
            name: `${name}.numeric`,
            requirement: "a boolean",
            received: keyObject.numeric,
        });
    }

    const locale = resolveKeyLocale({
        functionName,
        name: `${name}.locale`,
        keyLocale: keyObject.locale,
        defaultLocale: defaults.locale,
    });
    const numeric = keyObject.numeric ?? defaults.numeric === true;
    const sensitivity =
        (keyObject.sensitivity as SortDefaultsType["sensitivity"]) ??
        defaults.sensitivity ??
        "variant";
    return {
        read: resolveIteratee(keyObject.by as IterateeType<Item>),
        direction:
            (keyObject.direction as DirectionType | undefined) ??
            defaults.direction ??
            "ascending",
        nulls:
            (keyObject.nulls as "first" | "last" | undefined) ??
            defaults.nulls ??
            "last",
        collator: cachedCollator({
            functionName: functionName,
            name: keyObject.locale === undefined ? "locale" : `${name}.locale`,
            locale,
            numeric: numeric === true,
            sensitivity,
        }),
    };
}

/**
 * Compares two keys, applying null placement and direction.
 *
 * Direction flips ordered keys only. Null placement stays the same in both
 * directions, so `nulls: "last"` keeps nullish keys at the end of a
 * descending sort.
 *
 * @param direction - `"ascending"` or `"descending"`.
 */
export function compareSortKeys({
    left,
    right,
    direction,
    nulls,
    collator,
}: {
    left: unknown;
    right: unknown;
    direction: DirectionType;
    nulls: "first" | "last";
    collator: Intl.Collator;
}): -1 | 0 | 1 {
    const leftUnordered = isUnorderedKey(left);
    const rightUnordered = isUnorderedKey(right);
    if (leftUnordered || rightUnordered) {
        if (leftUnordered && rightUnordered) return 0;
        if (leftUnordered) return nulls === "first" ? -1 : 1;

        return nulls === "first" ? 1 : -1;
    }

    const comparison = compareOrdered({ left, right, collator });
    if (direction === "ascending" || comparison === 0) return comparison;

    return comparison === -1 ? 1 : -1;
}

/**
 * Copies the sort options a call set, leaving out the ones it omitted, so
 * `assertSortDefaults` and the defaults below see only real choices.
 */
export function sortDefaultsFrom(source: SortDefaultsType): SortDefaultsType {
    const defaults: SortDefaultsType = {};
    if (source.direction !== undefined) defaults.direction = source.direction;
    if (source.locale !== undefined) defaults.locale = source.locale;
    if (source.numeric !== undefined) defaults.numeric = source.numeric;
    if (source.sensitivity !== undefined) {
        defaults.sensitivity = source.sensitivity;
    }
    if (source.nulls !== undefined) defaults.nulls = source.nulls;

    return defaults;
}

/**
 * Validates call-level sort options and returns them unchanged when valid.
 *
 * @throws {@link RangeError} When a named option is not one of the allowed values.
 * @throws {@link TypeError} When `numeric` is not a boolean or `locale` has the wrong type.
 */
export function assertSortDefaults(
    defaults: SortDefaultsType,
    functionName: string,
): SortDefaultsType {
    assertChoice({
        functionName: functionName,
        name: "direction",
        value: defaults.direction,
        choices: sortDirections,
    });
    assertChoice({
        functionName: functionName,
        name: "sensitivity",
        value: defaults.sensitivity,
        choices: sortSensitivities,
    });
    assertChoice({
        functionName: functionName,
        name: "nulls",
        value: defaults.nulls,
        choices: sortNullPlacements,
    });
    if (
        defaults.numeric !== undefined &&
        typeof defaults.numeric !== "boolean"
    ) {
        throw typeError({
            functionName: functionName,
            name: "numeric",
            requirement: "a boolean",
            received: defaults.numeric,
        });
    }

    assertLocaleType(defaults.locale, functionName, "locale");
    if (defaults.locale !== undefined) {
        // Built through the cache, so the call that uses it reuses it.
        cachedCollator({
            functionName: functionName,
            locale: defaults.locale,
            numeric: false,
            sensitivity: "variant",
        });
    }

    return defaults;
}

/**
 * A bare iteratee is a key or a function. An object is a key descriptor.
 *
 * A function is also an object in JavaScript, so functions are tested first.
 */
function isBareIteratee<Item>(
    key: SortKeyType<Item>,
): key is IterateeType<Item> {
    if (
        typeof key === "function" ||
        typeof key === "string" ||
        typeof key === "symbol"
    ) {
        return true;
    }

    if (typeof key === "number") return true;

    return false;
}

/**
 * @param keyLocale - Locale on the key, when the caller set it.
 */
function resolveKeyLocale({
    functionName,
    name,
    keyLocale,
    defaultLocale,
}: {
    functionName: string;
    name: string;
    keyLocale: unknown;
    defaultLocale: string | readonly string[] | undefined;
}): string | readonly string[] | undefined {
    if (keyLocale === undefined) return defaultLocale;
    if (typeof keyLocale === "string") return keyLocale;
    if (
        Array.isArray(keyLocale) &&
        // Array.from reads a hole as undefined, so a hole fails the check.
        Array.from(keyLocale).every((tag) => typeof tag === "string")
    ) {
        return keyLocale as readonly string[];
    }

    throw typeError({
        functionName: functionName,
        name,
        requirement: "a BCP 47 language tag or a list of tags",
        received: keyLocale,
    });
}

/**
 * Whether a sort key has no order of its own.
 *
 * `null`, `undefined`, `NaN`, and an invalid `Date` use the `nulls`
 * placement. `NaN` and an invalid date are included because they do not
 * compare as less than or greater than any other value.
 */
function isUnorderedKey(value: unknown): boolean {
    return (
        value === null ||
        value === undefined ||
        (typeof value === "number" && Number.isNaN(value)) ||
        Number.isNaN(readDateTime(value))
    );
}

/**
 * Compares two keys that are already known to be ordered.
 *
 * Keys of different kinds order by kind first: numbers and bigints, then
 * dates, then booleans, then everything else. Without that step a number
 * and a string would compare as text while two numbers compare by value,
 * and three such keys could form a cycle. Numbers and bigints compare by
 * value with each other, dates by time, and booleans `false` then
 * `true`. Everything else is compared as text through `collator`.
 */
function compareOrdered({
    left,
    right,
    collator,
}: {
    left: unknown;
    right: unknown;
    collator: Intl.Collator;
}): -1 | 0 | 1 {
    const leftKind = keyKind(left);
    const rightKind = keyKind(right);
    if (leftKind !== rightKind) return leftKind < rightKind ? -1 : 1;

    if (leftKind === "text") {
        const result = collator.compare(String(left), String(right));
        if (result < 0) return -1;
        if (result > 0) return 1;

        return 0;
    }

    const leftValue = orderedValue(left);
    const rightValue = orderedValue(right);
    if (leftValue < rightValue) return -1;
    if (leftValue > rightValue) return 1;

    return 0;
}

/**
 * The kind a key is ordered within. The letters sort in kind order.
 */
function keyKind(value: unknown): "a-number" | "b-date" | "c-boolean" | "text" {
    if (typeof value === "number" || typeof value === "bigint") {
        return "a-number";
    }

    if (readDateTime(value) !== undefined) return "b-date";
    if (typeof value === "boolean") return "c-boolean";

    return "text";
}

/**
 * The value `<` compares for a number, bigint, date, or boolean key.
 * A number and a bigint compare by value without conversion.
 */
function orderedValue(value: unknown): number | bigint {
    if (typeof value === "boolean") return value ? 1 : 0;

    return readDateTime(value) ?? (value as number | bigint);
}

/**
 * Reads a date's time through the internal slot, not `instanceof`, so a
 * `Date` from another realm (an iframe or `node:vm`) is still a date, and
 * an object that only inherits from `Date.prototype` is not. The tag check
 * skips the throw for ordinary objects; a forged tag still fails `getTime`.
 *
 * @returns The time, `NaN` for an invalid date, or `undefined` for a value that is not a date.
 */
function readDateTime(value: unknown): number | undefined {
    if (Object.prototype.toString.call(value) !== "[object Date]") {
        return undefined;
    }

    try {
        return Date.prototype.getTime.call(value);
    } catch {
        return undefined;
    }
}
