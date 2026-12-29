import { readAcceptLanguage } from "../utils/accept-language.util.js";
import type { NegotiateLanguageArgumentsType } from "./negotiate-language.type.js";

/** The language with its script, and the region, of a tag. */
type LocaleType = { language: string; region: string | undefined };

/**
 * Picks the best supported language for an `Accept-Language` header.
 *
 * Ranges are tried from highest quality to lowest, ties in header order.
 * For each range: an exact match, ignoring case; then a supported tag that
 * the range is a prefix of at a `-` boundary, the first such in `supported`
 * order (`en` picks `en-US`); then a tag of the same language and script with
 * the same region or with none, where `Intl.Locale` supplies a script that is
 * not written, so `zh-TW` picks `zh-Hant` and `en-GB` picks `en`; then the
 * range cut back one subtag at a time. A range with no such match takes
 * another region of its language and script (`en-GB` picks `en-US`, `zh-CN`
 * picks `zh-Hans`), unless a later range of that language matches directly;
 * ranges of other languages do not take the place of that other region.
 * A `q=0` range excludes the supported tags equal to it or starting with it
 * at a `-` boundary, at every step and for `*`: `en;q=0` excludes `en` and
 * `en-US`, while `en-US;q=0` excludes `en-US` and leaves `en`. A later range
 * with a higher quality does not lift that exclusion. `*` picks the first
 * supported tag not excluded. `*;q=0` leaves only the languages that the
 * header names. The result is the tag as written in
 * `supported`. No match, or no header, returns `undefined`.
 *
 * Prefix expansion follows `negotiator`. Ranges are tried in quality order,
 * so `en-GB, fr` with supported `en` and `fr` picks `en`, while `negotiator`
 * may pick `fr` by supported-tag score. `*` is tried in that same order.
 * Nothing throws and no input is mutated.
 *
 * @example
 * negotiateLanguage({ header: "en", supported: ["en-US", "fr"] }) // "en-US"
 * negotiateLanguage({ header: "en-GB", supported: ["fr", "en-US"] }) // "en-US"
 * negotiateLanguage({ header: "zh-TW", supported: ["zh-Hans", "zh-Hant"] }) // "zh-Hant"
 * negotiateLanguage({ header: "de", supported: ["en"] }) // undefined
 * @see {@link parseAcceptLanguage} Lists the ranges of a header.
 */
export function negotiateLanguage({
    header,
    supported,
}: NegotiateLanguageArgumentsType): string | undefined {
    if (supported.length === 0) return undefined;

    const ranges = readAcceptLanguage(header ?? "", true);
    const excluded = ranges.filter((range) => range.quality === 0);
    // Built once: a header can hold thousands of ranges.
    const open = supported.filter((tag) => !isExcluded(tag, excluded));
    const readLocale = createLocaleReader();
    // `*;q=0` leaves only what the header names, so no other region either.
    const isClosed = excluded.some((range) => range.tag === "*");
    let sibling: { language: string; tag: string } | undefined;
    for (const range of ranges) {
        if (range.quality === 0) continue;
        const locale = readLocale(range.tag);
        // A sibling of a higher range beats any other language, so only a
        // later range of its own language can still replace it.
        if (sibling !== undefined && locale?.language !== sibling.language) {
            continue;
        }
        if (range.tag === "*") {
            if (open[0] !== undefined) return open[0];
            continue;
        }

        const matched = matchRange(range.tag, open, readLocale);
        if (matched !== undefined) return matched;

        const other =
            !isClosed &&
            locale &&
            open.find((tag) => readLocale(tag)?.language === locale.language);
        if (other) {
            sibling ??= { language: locale!.language, tag: other };
        }
    }

    return sibling?.tag;
}

/** Whether a `q=0` range excludes `tag`. */
function isExcluded(
    tag: string,
    excluded: readonly { tag: string }[],
): boolean {
    const candidate = tag.toLowerCase();

    // A `q=0` range is not cut back, so `en-US;q=0` leaves `en` usable.
    return excluded.some((range) => {
        const lowered = range.tag.toLowerCase();

        return candidate === lowered || candidate.startsWith(`${lowered}-`);
    });
}

/**
 * Returns a reader of tags that fills in the script and remembers each
 * answer. A tag that `Intl.Locale` does not accept gives `undefined`.
 */
function createLocaleReader(): (tag: string) => LocaleType | undefined {
    const known = new Map<string, LocaleType | undefined>();

    return (tag) => {
        if (!known.has(tag)) known.set(tag, readLocaleParts(tag));

        return known.get(tag);
    };
}

/** The supported tag that `range` selects directly, or `undefined`. */
function matchRange(
    range: string,
    supported: readonly string[],
    readLocale: (tag: string) => LocaleType | undefined,
): string | undefined {
    const lowered = range.toLowerCase();
    const direct =
        supported.find((tag) => tag.toLowerCase() === lowered) ??
        supported.find((tag) => tag.toLowerCase().startsWith(`${lowered}-`));
    if (direct !== undefined) return direct;

    const wanted = readLocale(range);
    if (wanted !== undefined) {
        const sameScript = supported.filter(
            (tag) => readLocale(tag)?.language === wanted.language,
        );
        const found =
            sameScript.find(
                (tag) => readLocale(tag)!.region === wanted.region,
            ) ??
            sameScript.find((tag) => readLocale(tag)!.region === undefined);
        if (found !== undefined) return found;
    }

    let candidate = lowered;
    while (candidate.includes("-")) {
        candidate = candidate.slice(0, candidate.lastIndexOf("-"));
        const shorter = supported.find(
            (tag) => tag.toLowerCase() === candidate,
        );
        if (shorter !== undefined) return shorter;
    }

    return undefined;
}

/** Reads one tag with `Intl.Locale`. */
function readLocaleParts(tag: string): LocaleType | undefined {
    try {
        const locale = new Intl.Locale(tag);
        const full = locale.maximize();

        return {
            language: `${full.language}-${full.script ?? ""}`,
            region: locale.region,
        };
    } catch {
        return undefined;
    }
}
