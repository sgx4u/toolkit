import { decodeQueryText } from "../utils/percent.util.js";
import { splitUrl, writeUrlParts } from "../utils/url-text.util.js";
import type { RemoveTrackingParametersArgumentsType } from "./remove-tracking-parameters.type.js";

/** Click and campaign ids of ad, mail and analytics services. */
const trackingParameters: readonly string[] = [
    "_ga",
    "_gl",
    "_hsenc",
    "_hsmi",
    "dclid",
    "epik",
    "fbclid",
    "gbraid",
    "gclid",
    "gclsrc",
    "igsh",
    "igshid",
    "li_fat_id",
    "mc_cid",
    "mc_eid",
    "mkt_tok",
    "msclkid",
    "oly_anon_id",
    "oly_enc_id",
    "rdt_cid",
    "s_cid",
    "ttclid",
    "twclid",
    "vero_id",
    "wbraid",
    "yclid",
];

/**
 * Removes tracking parameters such as `utm_source`, `gclid` and `fbclid`.
 *
 * Every name that starts with `utm_` goes, and so do the click and campaign
 * ids of common ad, mail and analytics services. Case is ignored. The rest of
 * the URL stays as written, and a URL with nothing to remove is returned
 * unchanged. The fragment is not read.
 *
 * @example
 * removeTrackingParameters("https://example.com/a?id=1&utm_source=x&gclid=abc") // "https://example.com/a?id=1"
 * removeTrackingParameters({ url: "/a?ref=home", extraParameters: ["ref"] }) // "/a"
 * @see {@link setQueryParameters} Removes one named parameter.
 * @see {@link normalizeUrl} Writes a URL in one canonical form.
 */
export function removeTrackingParameters(
    input: string | RemoveTrackingParametersArgumentsType,
): string {
    const { url, extraParameters = [] } =
        typeof input === "string" ? { url: input } : input;
    const { path, query, hash } = splitUrl(url);
    if (query === undefined) return url;

    const names = new Set(
        [...trackingParameters, ...extraParameters].map((name) =>
            name.toLowerCase(),
        ),
    );
    const pairs = query.split("&");
    const kept = pairs.filter((pair) => {
        const name = decodeQueryText(pair.split("=", 1)[0]!).toLowerCase();

        return !name.startsWith("utm_") && !names.has(name);
    });
    if (kept.length === pairs.length) return url;

    return writeUrlParts({
        path,
        query: kept.filter((pair) => pair !== "").join("&") || undefined,
        hash,
    });
}
