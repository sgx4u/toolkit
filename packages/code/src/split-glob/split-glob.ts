import { findBraceGroup } from "../utils/expand-braces.util.js";
import { stripDotSlash } from "../utils/parse-glob.util.js";
import {
    readClassEnds,
    readGroupEnd,
    readGroupEnds,
} from "../utils/read-class-ends.util.js";
import type { SplitGlobType } from "./split-glob.type.js";

/**
 * Splits a glob into the folder it starts in and the part that has wildcards.
 *
 * Use it to know which folder to read or watch: every path the pattern
 * matches is in `base`, and `glob` matches the rest of the path. The split is
 * at a `/`, so `src/ab*.ts` starts in `src`. `base` is plain text, with the
 * `\` of escaped characters and a leading `./` removed. It is `""` when the
 * pattern starts with a wildcard, and for a pattern that starts with `!`,
 * which matches what it does not name. An absolute pattern keeps its `/`.
 *
 * A pattern without a wildcard is one path: it is all in `base`, and `glob`
 * is `undefined`.
 *
 * @returns The folder and the rest of the pattern.
 * @example
 * splitGlob("src/pages/*.{ts,tsx}") // { base: "src/pages", glob: "*.{ts,tsx}" }
 * splitGlob("app/\\[id\\]/*.ts") // { base: "app/[id]", glob: "*.ts" }
 * splitGlob("src/index.ts") // { base: "src/index.ts", glob: undefined }
 * @see {@link matchesGlob} Tests a path against the pattern.
 * @see {@link escapeGlob} Makes a file name match only itself.
 */
export function splitGlob(pattern: string): SplitGlobType {
    if (pattern.startsWith("!")) return { base: "", glob: pattern };
    const text = stripDotSlash(pattern);
    const wildcard = findWildcard(text);
    if (wildcard < 0) return { base: removeEscapes(text), glob: undefined };

    const slash = text.lastIndexOf("/", wildcard);
    if (slash < 0) return { base: "", glob: keepLiteral(text) };

    // With its `/`, so that the `\` of an escaped `\/` goes too.
    const folder = removeEscapes(text.slice(0, slash + 1));

    return {
        // The folder of `/*.ts` is the root itself.
        base: folder.length > 1 ? folder.slice(0, -1) : folder,
        glob: keepLiteral(text.slice(slash + 1)),
    };
}

/** Escapes a `!` that did not start the whole pattern, so it stays plain text. */
function keepLiteral(glob: string): string {
    return glob.replace(/^!(?!\()/, "\\!");
}

/** The index of the first character that is not plain text, or `-1`. */
function findWildcard(text: string): number {
    const group = findBraceGroup(text);
    // Braces that nest too deep match nothing, wherever they are.
    const brace = group === null ? text.indexOf("{") : group?.start;
    const end = brace ?? text.length;
    const classEnds = readClassEnds(text);
    const groupEnds = readGroupEnds(text, classEnds);
    for (let index = 0; index < end; index += 1) {
        const character = text.charAt(index);
        if (character === "\\") {
            index += 1;
        } else if (
            character === "*" ||
            character === "?" ||
            (classEnds[index] as number) >= 0 ||
            readGroupEnd(text, groupEnds, index) >= 0
        ) {
            return index;
        }
    }

    return brace ?? -1;
}

/** Plain text without the `\` in front of an escaped character. */
function removeEscapes(text: string): string {
    return text.replace(/\\(.)/gsu, "$1");
}
