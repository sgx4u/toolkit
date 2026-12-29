/** The `Intl` objects that are kept, by what they were made from. */
const cache = new Map<string, unknown>();
const cacheLimit = 200;

/** A number formatter, made once for a locale and options. */
export function getNumberFormat(
    locale: string,
    options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
    return getCached(
        ["number", locale, options],
        // `en` comes second so that an unknown tag does not give the machine's locale.
        () => new Intl.NumberFormat([locale, "en"], options),
    );
}

/** A date formatter, made once for a locale and options. */
export function getDateTimeFormat(
    locale: string,
    options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
    return getCached(
        ["date", locale, options],
        () => new Intl.DateTimeFormat([locale, "en"], options),
    );
}

/**
 * Whether `Intl` had no pattern for the fields of a date it wrote. It then
 * names a field in brackets, as in "2024 (day: 5)".
 */
export function hasFiller(text: string): boolean {
    return /\([^()]+: /.test(text);
}

/** Plural rules, made once for a locale and type. */
export function getPluralRules(
    locale: string,
    isOrdinal: boolean,
): Intl.PluralRules {
    return getCached(
        ["plural", locale, isOrdinal],
        () =>
            new Intl.PluralRules([locale, "en"], {
                type: isOrdinal ? "ordinal" : "cardinal",
            }),
    );
}

/**
 * Display names, made once for a locale and type. An unknown code has none.
 * The locale is one that `Intl.DisplayNames` supports.
 */
export function getDisplayNames(
    locale: string,
    type: "region" | "currency" | "language",
): Intl.DisplayNames {
    return getCached(
        ["names", locale, type],
        () => new Intl.DisplayNames(locale, { type, fallback: "none" }),
    );
}

/** Takes an object from the cache, or makes it and drops the oldest when full. */
function getCached<Value>(parts: unknown[], create: () => Value): Value {
    const key = JSON.stringify(parts);
    let value = cache.get(key) as Value | undefined;

    if (value === undefined) {
        value = create();
        if (cache.size >= cacheLimit) {
            cache.delete(cache.keys().next().value!);
        }

        cache.set(key, value);
    }

    return value;
}
