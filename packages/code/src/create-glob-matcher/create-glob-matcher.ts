import { compileGlobs } from "../utils/glob-automaton.util.js";
import type { CreateGlobMatcherArgumentsType } from "./create-glob-matcher.type.js";

/**
 * How many automaton steps and transitions one matcher keeps. Common lists
 * use far fewer, and the number bounds the memory of the rest.
 */
const cacheRoom = 100_000;

/**
 * Makes a function that tests paths against one glob `pattern`, or a list of
 * patterns with `!` exclusions, that is read once.
 *
 * The function answers for each path as {@link matchesGlob} does with the
 * same pattern and options, whose syntax, list order and limits apply. The
 * call takes the bare pattern or list, or one arguments object. A later
 * change to the list or the object has no effect. The function reads only
 * its first argument, so `paths.filter(matcher)` works.
 *
 * It keeps the automaton states it meets, so paths that look like earlier
 * ones are tested by looking states up. What it keeps has a fixed cap, and
 * past the cap new states are worked out each time. A brace
 * alternative with `!(…)` keeps no states. Like {@link matchesGlob}, it
 * never backtracks.
 *
 * @returns A function that reports whether a path matches.
 * @example
 * ["a.ts", "a.md"].filter(createGlobMatcher("*.ts")) // ["a.ts"]
 * const isSource = createGlobMatcher(["src/**", "!src/*.test.ts"])
 * isSource("src/a.ts") // true
 * isSource("src/a.test.ts") // false
 * createGlobMatcher({ pattern: "*", dot: true })(".env") // true
 * @see {@link matchesGlob} Tests one path.
 */
export function createGlobMatcher(
    input: string | readonly string[] | CreateGlobMatcherArgumentsType,
): (path: string) => boolean {
    const {
        pattern,
        dot = false,
        ignoreCase = false,
    } = typeof input !== "string" && "pattern" in input
        ? input
        : { pattern: input };

    return compileGlobs(pattern, { dot, ignoreCase }, cacheRoom);
}
