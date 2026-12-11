import { rangeError, typeError } from "./errors.util.js";

/** Directions a sort key accepts. */
export const sortDirections = ["ascending", "descending"] as const;

/** Collator sensitivities a sort key accepts. */
export const sortSensitivities = ["base", "accent", "case", "variant"] as const;

/** Where nullish sort keys can be placed. */
export const sortNullPlacements = ["first", "last"] as const;

/**
 * Checks a locale by asking `Intl.Collator` to construct it.
 *
 * The collator it builds is cached, so a later call with the same locale
 * reuses it.
 *
 * @param locale - A BCP 47 tag or a list of tags.
 * @param name - The name errors use for the locale.
 * @throws {@link TypeError} When `locale` is not a string or a list of strings.
 * @throws {@link RangeError} When `Intl` rejects the tag.
 */
export function assertLocale(
    locale: string | readonly string[] | undefined,
    functionName: string,
    name = "locale",
): void {
    if (locale === undefined) return;
    if (!isLocaleList(locale) && typeof locale !== "string") {
        throw typeError({
            functionName: functionName,
            name,
            requirement: "a BCP 47 language tag or a list of tags",
            received: locale,
        });
    }

    createCollator({
        functionName: functionName,
        name,
        locale,
        numeric: false,
        sensitivity: "variant",
    });
}

/**
 * Most collators kept at once. A full cache is emptied, so a caller that
 * passes many distinct locales cannot grow it without bound.
 */
const collatorCacheLimit = 64;

/** Collators by locale, numeric, and sensitivity, created on first use. */
let collatorCache: Map<string, Intl.Collator> | undefined;

/**
 * Builds a collator, or returns the cached one for the same options,
 * converting an `Intl` rejection into a range error.
 *
 * Only an absent locale, a string, or a list of strings is cached. Any
 * other value goes straight to `Intl`, so it fails exactly as before. A
 * rejected locale is never cached.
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
    // JSON quotes a tag and brackets a list, so "en" and ["en"] differ.
    const cacheKey =
        locale === undefined ||
        typeof locale === "string" ||
        isLocaleList(locale)
            ? JSON.stringify([locale ?? null, numeric, sensitivity])
            : undefined;
    const cached =
        cacheKey === undefined ? undefined : collatorCache?.get(cacheKey);
    if (cached !== undefined) return cached;

    const localeArgument = Array.isArray(locale) ? [...locale] : locale;
    let collator: Intl.Collator;
    try {
        collator = new Intl.Collator(localeArgument, { numeric, sensitivity });
    } catch {
        throw rangeError({
            functionName: functionName,
            name,
            requirement: "a BCP 47 language tag or a list of tags",
            received: locale,
        });
    }

    if (cacheKey !== undefined) {
        collatorCache ??= new Map();
        if (collatorCache.size >= collatorCacheLimit) collatorCache.clear();
        collatorCache.set(cacheKey, collator);
    }

    return collator;
}

/** Whether `locale` is an array whose every entry is a string. */
function isLocaleList(locale: unknown): locale is readonly string[] {
    return (
        Array.isArray(locale) &&
        // Array.from reads a hole as undefined, so a hole fails the check.
        Array.from(locale).every((tag) => typeof tag === "string")
    );
}
