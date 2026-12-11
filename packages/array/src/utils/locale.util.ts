import { rangeError, typeError } from "./errors.util.js";

/** Directions a sort key accepts. */
export const sortDirections = ["ascending", "descending"] as const;

/** Collator sensitivities a sort key accepts. */
export const sortSensitivities = ["base", "accent", "case", "variant"] as const;

/** Where nullish sort keys can be placed. */
export const sortNullPlacements = ["first", "last"] as const;

/**
 * Checks that a locale, when present, is a string or a list of strings.
 *
 * @throws {@link TypeError} When `locale` is not a string or a list of strings.
 */
export function assertLocaleType(
    locale: string | readonly string[] | undefined,
    functionName: string,
    name: string,
): void {
    if (
        locale !== undefined &&
        typeof locale !== "string" &&
        (!Array.isArray(locale) ||
            // Array.from reads a hole as undefined, so a hole fails the check.
            Array.from(locale).some((tag) => typeof tag !== "string"))
    ) {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a BCP 47 language tag or a list of tags",
            received: locale,
        });
    }
}

/**
 * Builds a collator, converting an `Intl` rejection into a range error.
 *
 * @param locale - Tags, or `undefined` for the runtime locale.
 * @param name - The name errors use for the locale. Defaults to `"locale"`.
 */
export function createCollator({
    functionName,
    name = "locale",
    locale,
    numeric,
    sensitivity,
}: {
    functionName: string;
    name?: string;
    locale: string | readonly string[] | undefined;
    numeric: boolean;
    sensitivity: "base" | "accent" | "case" | "variant";
}): Intl.Collator {
    const localeArgument = Array.isArray(locale) ? [...locale] : locale;
    try {
        return new Intl.Collator(localeArgument, { numeric, sensitivity });
    } catch {
        throw rangeError({
            functionName: functionName,
            name,
            requirement: "a BCP 47 language tag or a list of tags",
            received: locale,
        });
    }
}

/**
 * Most collators kept at once. A full cache is emptied, so a caller that
 * passes many distinct locales cannot grow it without bound.
 */
const collatorCacheLimit = 64;

/** Collators by locale, numeric, and sensitivity, created on first use. */
let collatorCache: Map<string, Intl.Collator> | undefined;

/**
 * {@link createCollator}, but returns the collator already built for the
 * same locale, numeric, and sensitivity.
 *
 * The locale must already have passed {@link assertLocaleType}, so its JSON
 * is a safe key. A rejected locale throws as before and is never cached.
 */
export function cachedCollator(
    options: Parameters<typeof createCollator>[0],
): Intl.Collator {
    // JSON quotes a tag and brackets a list, so "en" and ["en"] differ.
    const cacheKey = JSON.stringify([
        options.locale,
        options.numeric,
        options.sensitivity,
    ]);
    let collator = collatorCache?.get(cacheKey);
    if (collator === undefined) {
        collator = createCollator(options);
        collatorCache ??= new Map();
        if (collatorCache.size >= collatorCacheLimit) collatorCache.clear();
        collatorCache.set(cacheKey, collator);
    }

    return collator;
}
