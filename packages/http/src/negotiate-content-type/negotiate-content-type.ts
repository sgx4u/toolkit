import type { AcceptEntryType } from "../parse-accept-header/parse-accept-header.type.js";
import { parseContentType } from "../parse-content-type/parse-content-type.js";
import type { ContentTypeEntryType } from "../parse-content-type/parse-content-type.type.js";
import {
    readAcceptEntries,
    readSpecificity,
} from "../utils/accept-header.util.js";
import type { NegotiateContentTypeArgumentsType } from "./negotiate-content-type.type.js";

/** How well one supported type is accepted. */
type MatchType = {
    quality: number;
    specificity: number;
    order: number;
};

/**
 * Picks the best media type a server offers for an `Accept` header.
 *
 * Each supported type takes the `q` of the fullest range that matches it, so
 * `text/html;q=0, *\/*` refuses HTML. A range with parameters matches a type
 * that has them. The highest `q` wins, then the fuller range, then the earlier
 * range in the header, then `supported` order. With no header, or an empty
 * one, the first supported type is picked. The result is the text as written
 * in `supported`; `undefined` means none is accepted, which is a 406 answer.
 * Nothing throws and nothing is mutated.
 *
 * @example
 * negotiateContentType({ header: "text/html, application/json;q=0.9", supported: ["application/json", "text/html"] }) // "text/html"
 * negotiateContentType({ header: "*\/*", supported: ["application/json", "text/html"] }) // "application/json"
 * negotiateContentType({ header: "image/png", supported: ["text/html"] }) // undefined
 * @see {@link parseAcceptHeader} Lists the ranges of a header.
 * @see {@link negotiateLanguage} Picks a language.
 */
export function negotiateContentType({
    header,
    supported,
}: NegotiateContentTypeArgumentsType): string | undefined {
    if (header === null || header === undefined || header.trim() === "") {
        return supported[0];
    }

    const ranges = readAcceptEntries(header);
    let best: (MatchType & { offer: string }) | undefined;
    for (const offer of supported) {
        const parsed = parseContentType(offer);
        if (parsed === undefined) continue;
        const match = findMatch(ranges, parsed);
        if (match === undefined || match.quality === 0) continue;
        if (best === undefined || compareMatches(match, best) < 0) {
            best = { ...match, offer };
        }
    }

    return best?.offer;
}

/** The fullest range that matches a type, or `undefined`. */
function findMatch(
    ranges: readonly AcceptEntryType[],
    offer: ContentTypeEntryType,
): MatchType | undefined {
    let best: MatchType | undefined;
    ranges.forEach(({ mediaType, quality, parameters }, order) => {
        const wanted = Object.entries(parameters);
        const isMatch =
            (mediaType === "*/*" ||
                mediaType === offer.mediaType ||
                mediaType === `${offer.type}/*`) &&
            wanted.every(
                ([name, value]) =>
                    // `constructor` is a name a client can send.
                    Object.hasOwn(offer.parameters, name) &&
                    offer.parameters[name]!.toLowerCase() ===
                        value.toLowerCase(),
            );
        // A range with parameters is fuller than the same range without.
        const specificity =
            readSpecificity(mediaType) * 1000 + Math.min(wanted.length, 999);
        if (isMatch && (best === undefined || specificity > best.specificity)) {
            best = { quality, specificity, order };
        }
    });

    return best;
}

/** Sorts the better match first. */
function compareMatches(first: MatchType, second: MatchType): number {
    return (
        second.quality - first.quality ||
        second.specificity - first.specificity ||
        first.order - second.order
    );
}
