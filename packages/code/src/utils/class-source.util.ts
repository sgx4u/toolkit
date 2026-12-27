import type { GlobNodeType } from "./parse-glob.util.js";

type ClassNodeType = Extract<GlobNodeType, { kind: "characterClass" }>;

/**
 * Writes a character class as regular expression source. It takes one
 * character and never `/`.
 */
export function writeClassSource(node: ClassNodeType): string {
    let body = "";
    for (const [start, end] of node.ranges) {
        body += `${escapeClassCharacter(start)}-${escapeClassCharacter(end)}`;
    }

    return `(?!\\/)[${node.negated ? "^" : ""}${body}]`;
}

/**
 * Whether a class names the dot on its own, as `[.]` does, so it may start
 * a hidden name. A range or a named class that holds the dot does not.
 */
export function isDotListed(node: ClassNodeType): boolean {
    return (
        !node.negated &&
        node.ranges.some(([start, end]) => start === "." && end === ".")
    );
}

/** Escapes a character class member. */
function escapeClassCharacter(character: string): string {
    return /[\\\]^-]/u.test(character) ? `\\${character}` : character;
}
