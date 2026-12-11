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
 * @param locale - A BCP 47 tag or a list of tags.
 * @throws {@link TypeError} When `locale` is not a string or a list of strings.
 * @throws {@link RangeError} When `Intl` rejects the tag.
 */
export function assertLocale(
    locale: string | readonly string[] | undefined,
    functionName: string,
): void {
    if (locale === undefined) return;
    if (typeof locale === "string") {
        createCollator({
            functionName: functionName,
            locale,
            numeric: false,
            sensitivity: "variant",
        });
        return;
    }

    if (
        !Array.isArray(locale) ||
        // Array.from reads a hole as undefined, so a hole fails the check.
        Array.from(locale).some((tag) => typeof tag !== "string")
    ) {
        throw typeError({
            functionName: functionName,
            name: "locale",
            requirement: "a BCP 47 language tag or a list of tags",
            received: locale,
        });
    }

    createCollator({
        functionName: functionName,
        locale,
        numeric: false,
        sensitivity: "variant",
    });
}

/**
 * Builds a collator, converting an `Intl` rejection into a range error.
 *
 * @param locale - Tags, or `undefined` for the runtime locale.
 */
export function createCollator({
    functionName,
    locale,
    numeric,
    sensitivity,
}: {
    functionName: string;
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
            name: "locale",
            requirement: "a BCP 47 language tag or a list of tags",
            received: locale,
        });
    }
}
