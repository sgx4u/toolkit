/** A Markdown thematic break such as `---` or `* * *`, without its indent. */
export const ruleExpression: RegExp =
    /^(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;

/**
 * Writes each tab among the block markers at the start of a line as the spaces
 * up to the next multiple of four. A later tab stays, also one after a number
 * or an arrow such as `->` that is no marker.
 */
export function expandMarkdownTabs(line: string): string {
    if (!line.includes("\t")) return line;
    const markers = /^(?:[\s>]|(?:[*+-]|#{1,6}|\d{1,9}[.)])(?=\s))*/.exec(
        line,
    )![0];
    let result = "";
    for (const part of markers.split(/(\t)/)) {
        result += part === "\t" ? " ".repeat(4 - (result.length % 4)) : part;
    }

    return result + line.slice(markers.length);
}

/**
 * Index of the first line after YAML front matter, or `0` without it. It
 * starts with a `key:`, after blank lines or after comments. Both together are
 * read as a rule and a heading, which is how a slide deck starts.
 */
export function findYamlFrontMatterEnd(lines: readonly string[]): number {
    if (lines[0]?.trimEnd() !== "---") return 0;
    let first = 1;
    const skipped = lines[1]?.trim() === "" ? /^\s*$/ : /^\s*#/;
    while (first < lines.length && skipped.test(lines[first]!)) first += 1;
    if (!/^[^\s#:][^:]*:(?:\s|$)/.test(lines[first] ?? "")) return 0;
    const end = lines.findIndex(
        (line, index) => index > 0 && line.trimEnd() === "---",
    );

    return end + 1;
}

/**
 * Index of the first line after TOML front matter, or `0` without it. A
 * first line of `+++` and a later `+++` line are enough, since Markdown
 * gives `+++` no meaning of its own.
 */
export function findTomlFrontMatterEnd(lines: readonly string[]): number {
    if (lines[0]?.trimEnd() !== "+++") return 0;
    const end = lines.findIndex(
        (line, index) => index > 0 && line.trimEnd() === "+++",
    );

    return end + 1;
}

/**
 * Whether `character` is ASCII punctuation, which a backslash escapes.
 *
 * @example
 * isAsciiPunctuation("*") // true
 */
export function isAsciiPunctuation(character: string): boolean {
    return /^[!-/:-@[-`{-~]$/.test(character);
}
