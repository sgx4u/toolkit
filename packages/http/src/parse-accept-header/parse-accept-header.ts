import {
    readAcceptEntries,
    readSpecificity,
} from "../utils/accept-header.util.js";
import type { AcceptEntryType } from "./parse-accept-header.type.js";

/**
 * Reads an `Accept` header as media ranges, best first.
 *
 * A higher `q` comes first, then a fuller range (`text/html` before `text/*`
 * before `*\/*`), then header order. `parameters` are those before `q`. A
 * range with `q=0`, a bad `q` or a bad type is left out. Empty text returns
 * `[]`. Nothing throws.
 * Unlike `negotiator`, each range keeps its `q` and parameters.
 *
 * @example
 * parseAcceptHeader("*\/*;q=0.1, application/json").map((entry) => entry.mediaType) // ["application/json", "*\/*"]
 * parseAcceptHeader("text/html;level=1")
 * // [{ mediaType: "text/html", quality: 1, parameters: { level: "1" } }]
 * @see {@link negotiateContentType} Picks a type to send.
 * @see {@link parseAcceptLanguage} Reads an `Accept-Language` header.
 */
export function parseAcceptHeader(header: string): AcceptEntryType[] {
    return readAcceptEntries(header)
        .filter((entry) => entry.quality > 0)
        .sort(
            (first, second) =>
                second.quality - first.quality ||
                readSpecificity(second.mediaType) -
                    readSpecificity(first.mediaType),
        );
}
