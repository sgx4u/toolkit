import { formatQueryString } from "../format-query-string/format-query-string.js";
import { decodeQueryText } from "../utils/percent.util.js";
import { splitUrl, writeUrlParts } from "../utils/url-text.util.js";
import type { SetQueryParametersArgumentsType } from "./set-query-parameters.type.js";

/**
 * Adds, replaces or removes query parameters of a URL.
 *
 * Takes a full URL or a relative reference and changes only the query: the
 * scheme, host, path and fragment stay as written, and so does the text of
 * every other parameter. A replaced parameter takes the place of its first
 * occurrence, and one that was not there goes at the end. A query that ends
 * up empty loses its `?`, and empty `&&` pairs are dropped.
 *
 * @example
 * setQueryParameters({ url: "/search?q=a%20b&page=1", parameters: { page: 2 } }) // "/search?q=a%20b&page=2"
 * setQueryParameters({ url: "https://example.com/#top", parameters: { tag: ["a", "b"] } }) // "https://example.com/?tag=a&tag=b#top"
 * setQueryParameters({ url: "/list?page=3", parameters: { page: undefined } }) // "/list"
 * @see {@link removeTrackingParameters} Removes tracking parameters.
 * @see {@link formatQueryString} Writes a query string alone.
 */
export function setQueryParameters(
    setQueryParametersArguments: SetQueryParametersArgumentsType,
): string {
    const {
        url,
        parameters,
        arrayFormat = "repeat",
    } = setQueryParametersArguments;
    const { path, query = "", hash } = splitUrl(url);
    const pending = new Map(
        Object.entries(parameters).map(([name, value]) => [
            name,
            formatQueryString({ query: { [name]: value }, arrayFormat }),
        ]),
    );
    const replaced = new Set<string>();
    const pairs: string[] = [];

    for (const pair of query.split("&")) {
        const name = decodeQueryText(pair.split("=", 1)[0]!);
        const key =
            arrayFormat === "bracket" && name.endsWith("[]")
                ? name.slice(0, -2)
                : name;
        const written = pending.get(key);
        if (written === undefined) {
            if (!replaced.has(key)) pairs.push(pair);
            continue;
        }

        pairs.push(written);
        pending.delete(key);
        replaced.add(key);
    }
    for (const written of pending.values()) pairs.push(written);

    return writeUrlParts({
        path,
        query: pairs.filter((pair) => pair !== "").join("&") || undefined,
        hash,
    });
}
