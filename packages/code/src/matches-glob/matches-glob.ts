import { compileGlobs } from "../utils/glob-automaton.util.js";
import type { MatchesGlobArgumentsType } from "./matches-glob.type.js";

/**
 * Reports whether `path` matches a glob `pattern`, or a list of patterns
 * with `!` exclusions.
 *
 * `/` is the only separator. Turn a Windows `\` into `/` before the call.
 * A `./` in front of the path or the pattern is ignored.
 *
 * `*` matches any run of characters except `/`, and `?` one UTF-16 code
 * unit except `/`. A `*` that is a whole segment needs at least one
 * character. Two stars as a whole segment match zero or more segments, so
 * `a` slash, two stars, slash `b` matches `a/b`. `a/**` matches `a/` and
 * `a/b/c` and does not match `a`. Three or more stars are one `*`.
 *
 * `{a,b}` is a choice and braces nest. `{1..5}` is a number range; a
 * leading zero, as in `{01..12}`, pads the numbers, and `{1..9..2}` takes
 * steps. Inside a group, the choices of braces are more options of that
 * group: `!(*.{test,spec}).ts` excludes both, as `!(*.test|*.spec).ts`
 * does. `[abc]`, `[a-z]`, `[!abc]`, `[^abc]` and `[[:digit:]]` match one
 * character and never `/`. Like `?`, a class takes one UTF-16 code unit, so
 * it does not match a character such as an emoji, which is two: `[😀]` does
 * not match `😀`. The named classes (`alnum`, `alpha`, `ascii`,
 * `blank`, `cntrl`, `digit`, `graph`, `lower`, `print`, `punct`, `space`,
 * `upper`, `word`, `xdigit`) hold ASCII characters. `@(a|b)` matches one
 * option, `?(a|b)` at most one, `*(a|b)` any number, `+(a|b)` at least
 * one, and `!(a|b)` any text of the segment unless an option followed by
 * the rest of the segment matches there. A group does not hold a `/`. `\`
 * escapes the next character. An unclosed `[`, `{` or group is literal
 * text.
 *
 * Without `dot`, a segment that starts with `.` matches only when the
 * pattern writes that dot: a plain `.`, or a class that lists it on its
 * own, as `[.]` does. `[[:punct:]]` and `[!a]` do not take it. A `.` or
 * `..` segment is matched only by plain characters, also with `dot`, so
 * `src/**` does not match `src/../secret`. The empty path matches `**` and
 * does not match `*`, `?` or `{,a}`.
 *
 * With `ignoreCase`, two characters are the same when a `RegExp` with the
 * `i` flag and no `u` flag says so.
 *
 * A pattern that starts with `!` matches the paths the rest of it does
 * not. `!!` cancels out, and `\!` is a literal `!`. In a list the patterns
 * apply in order: a plain one adds its matches and a `!` one takes them
 * away. A list of only `!` patterns starts with every path, as micromatch
 * does, so it matches what none of them excludes. An empty list matches
 * nothing.
 *
 * Braces that expand past 256 alternatives or nest deeper than 64, or take more
 * than 1 million characters to expand, a group that braces give more than 256
 * options, more than 32 `!(…)` groups, groups nested deeper than 64, and a
 * `!(…)` inside `*(…)` or `+(…)` are past the limits: such a pattern matches
 * nothing, and a list that excludes with it matches nothing. Each brace
 * alternative is run as an automaton, so it never backtracks: the time grows
 * with the length of the alternatives times the path length, and once more for
 * each `!(…)` in an alternative.
 *
 * Each call reads the pattern again. To test many paths against one
 * pattern or list, make the test once with {@link createGlobMatcher}.
 *
 * @example
 * matchesGlob({ path: "src/index.ts", pattern: "src/*.ts" }) // true
 * matchesGlob({ path: "src/a.test.ts", pattern: ["src/**", "!src/*.test.ts"] }) // false
 * matchesGlob({ path: "page-07.md", pattern: "page-{01..12}.md" }) // true
 * matchesGlob({ path: "a.tsx", pattern: "*.@(ts|tsx)" }) // true
 * matchesGlob({ path: ".env", pattern: "*" }) // false
 * @see {@link createGlobMatcher} Makes the test once, for many paths.
 * @see {@link escapeGlob} Makes a file name match only itself.
 */
export function matchesGlob({
    path,
    pattern,
    dot = false,
    ignoreCase = false,
}: MatchesGlobArgumentsType): boolean {
    return compileGlobs(pattern, { dot, ignoreCase }, 0)(path);
}
