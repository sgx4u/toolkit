import { getPathSegments } from "../get-path-segments/get-path-segments.js";
import { decodePercent } from "../utils/percent.util.js";
import { readPathPattern } from "../utils/path-pattern.util.js";
import type { PathPatternSegmentType } from "../utils/path-pattern.util.js";
import type {
    MatchPathPatternArgumentsType,
    PathParametersType,
} from "./match-path-pattern.type.js";

/**
 * Matches a path against a pattern such as `/users/:id` and gives its
 * parameters.
 *
 * The path is read as {@link getPathSegments} reads it, so the query, the
 * fragment, empty segments and a trailing slash are ignored, `.` and `..` are
 * resolved and the values are decoded. A path that starts with two slashes is
 * therefore read as `//host/path`, and its first part is not matched. Text is
 * compared with its case. `*` takes the rest of the path, which may be empty,
 * joined with `/`, under the name `*`. An optional parameter takes a segment
 * when the rest still fits, and is left out otherwise. A value may hold a `/`
 * that was written as `%2F`, so check it before you use it in a file path. A
 * path that does not match gives `undefined`.
 *
 * @throws {RangeError} When `pattern` is not valid.
 * @example
 * matchPathPattern({ pattern: "/users/:id", path: "/users/42?tab=1" }) // { id: "42" }
 * matchPathPattern({ pattern: "/:lang?/docs/*", path: "/docs/a/b" }) // { "*": "a/b" }
 * matchPathPattern({ pattern: "/users/:id", path: "/posts/42" }) // undefined
 * @see {@link formatPathPattern} Fills a pattern with parameters.
 * @see {@link matchesUrlPattern} Checks a whole URL against patterns.
 */
export function matchPathPattern<const Pattern extends string>(
    matchPathPatternArguments: MatchPathPatternArgumentsType<Pattern>,
): PathParametersType<Pattern> | undefined {
    const { pattern, path } = matchPathPatternArguments;
    const segments = readPathPattern({
        pattern,
        functionName: "matchPathPattern",
    });
    const parts = getPathSegments(path);
    if (parts === undefined) return undefined;

    const entries = matchSegments({
        segments,
        parts,
        segmentIndex: 0,
        partIndex: 0,
        failed: new Set(),
    });

    return entries === undefined
        ? undefined
        : (Object.fromEntries(entries) as PathParametersType<Pattern>);
}

/**
 * Matches the rest of the pattern with the rest of the path. `failed` keeps
 * the positions that did not match, so optional segments stay fast.
 */
function matchSegments(state: {
    segments: PathPatternSegmentType[];
    parts: string[];
    segmentIndex: number;
    partIndex: number;
    failed: Set<string>;
}): [string, string][] | undefined {
    const { segments, parts, segmentIndex, partIndex, failed } = state;
    const segment = segments[segmentIndex];
    if (segment === undefined) {
        return partIndex === parts.length ? [] : undefined;
    }
    if (segment.kind === "wildcard") {
        return [["*", parts.slice(partIndex).join("/")]];
    }

    const position = `${segmentIndex} ${partIndex}`;
    if (failed.has(position)) return undefined;

    const part = parts[partIndex];
    const next = { ...state, segmentIndex: segmentIndex + 1 };
    if (part !== undefined) {
        const isStatic = segment.kind === "static";
        if (!isStatic || decodePercent(segment.value) === part) {
            const rest = matchSegments({ ...next, partIndex: partIndex + 1 });
            if (rest !== undefined) {
                return isStatic ? rest : [[segment.name, part], ...rest];
            }
        }
    }
    if (segment.kind === "parameter" && segment.isOptional) {
        const rest = matchSegments(next);
        if (rest !== undefined) return rest;
    }

    failed.add(position);

    return undefined;
}
