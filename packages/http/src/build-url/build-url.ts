import { formatPathPattern } from "../format-path-pattern/format-path-pattern.js";
import { formatQueryString } from "../format-query-string/format-query-string.js";
import { joinUrl } from "../join-url/join-url.js";
import {
    placeholderOrigin,
    splitUrl,
    writeUrlParts,
} from "../utils/url-text.util.js";
import type { BuildUrlArgumentsType } from "./build-url.type.js";

/**
 * Builds a URL from a base, a path, a query and a fragment.
 *
 * The base and the path are joined as {@link joinUrl} joins them. With
 * `pathParameters`, `path` is filled as {@link formatPathPattern} fills a
 * pattern, so each value is encoded, and it cannot hold a query or a
 * fragment: give those as `query` and `hash`. Without `pathParameters`,
 * `path` is used as written.
 * `query` is written as {@link formatQueryString} writes it, after any query
 * the base or the path already has. `hash` replaces the fragment.
 *
 * @throws {RangeError} When `path` is not a valid pattern, a path parameter is
 * missing or cannot be written, or `query` is nested and `nested` is not set.
 * @example
 * buildUrl({ base: "https://api.example.com/v1/", path: "/users/:id", pathParameters: { id: "a/b" }, query: { page: 2 } }) // "https://api.example.com/v1/users/a%2Fb?page=2"
 * buildUrl({ path: "/docs", hash: "set up" }) // "/docs#set%20up"
 * @see {@link setQueryParameters} Changes the query of a URL.
 */
export function buildUrl(buildUrlArguments: BuildUrlArgumentsType): string {
    const {
        base = "",
        path = "",
        pathParameters,
        query = {},
        hash,
        arrayFormat,
        nested,
    } = buildUrlArguments;
    const filled =
        pathParameters === undefined
            ? path
            : formatPathPattern({
                  pattern: path,
                  parameters: pathParameters,
              });
    const joined = splitUrl(joinUrl([base, filled]));
    const written = formatQueryString({
        query,
        ...(arrayFormat === undefined ? {} : { arrayFormat }),
        ...(nested === undefined ? {} : { nested }),
    });

    return writeUrlParts({
        path: joined.path,
        query: [joined.query, written].filter(Boolean).join("&") || undefined,
        hash:
            hash === undefined ? joined.hash : writeFragment(hash) || undefined,
    });
}

/** Encodes a fragment as the platform does, without its `#`. */
function writeFragment(hash: string): string {
    const url = new URL(placeholderOrigin);
    url.hash = hash;

    return url.hash.slice(1);
}
