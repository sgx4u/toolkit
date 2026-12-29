import { readLabel } from "./inline-tokens.util.js";
import { isAsciiPunctuation } from "./markdown-block.util.js";

/** Parentheses nested deeper than this in an address are not a link. */
const maximumParentheses = 32;

/** What the reads in one text share, so no long run is read twice. */
export type LinkTargetStateType = {
    /** Offset of the last `)` of the text. */
    lastParenthesis: number;
    /** For each quote, the lowest offset of a title that nothing closes. */
    unclosedTitles: Map<string, number>;
};

/** A link target as written, without any decoding. */
export type LinkTargetType = {
    /** The address without its `<` and `>`. */
    address: string;
    /** Offset of the address, with its `<`. */
    start: number;
    /** Offset after the address. */
    end: number;
    /** The title without its quotes, when there is one. */
    title: string | undefined;
    /** Offset after the `)`. */
    next: number;
};

/** A link definition, with its address and title as written. */
export type LinkDefinitionType = {
    label: string;
    /** The address without its `<` and `>`. */
    url: string;
    title: string | undefined;
    /** Offset of the address, with its `<`. */
    start: number;
    /** Offset after the address. */
    end: number;
    /** Offset of the line after the definition. */
    next: number;
};

/** The state for the reads in `text`. */
export function createLinkTargetState(text: string): LinkTargetStateType {
    return {
        lastParenthesis: text.lastIndexOf(")"),
        unclosedTitles: new Map(),
    };
}

/**
 * The address and the optional title of a link, from the `(` at `open` to its
 * `)`, or `undefined` when CommonMark reads none there.
 *
 * @example
 * readLinkTarget("(/a)", 0, createLinkTargetState("(/a)"))?.address // "/a"
 */
export function readLinkTarget(
    text: string,
    open: number,
    state: LinkTargetStateType,
): LinkTargetType | undefined {
    if (open >= state.lastParenthesis || text.charAt(open) !== "(") {
        return undefined;
    }

    const start = skipMarkdownSpace(text, open + 1);
    const destination = readDestination(text, start);
    if (destination === undefined) return undefined;
    const { address, next: end } = destination;
    let index = skipMarkdownSpace(text, end);
    const title = index > end ? readTitle(text, index, state) : undefined;
    if (title !== undefined) index = skipMarkdownSpace(text, title.next);
    if (text.charAt(index) !== ")") return undefined;

    return {
        address,
        start,
        end,
        title: title?.title,
        next: index + 1,
    };
}

/**
 * The link definition at `start` of a paragraph, or `undefined`. A label that
 * starts with `^` is a footnote of GitHub and not a definition.
 *
 * @example
 * readLinkDefinition("[a]: /b", 0, createLinkTargetState("[a]: /b"))?.url // "/b"
 */
export function readLinkDefinition(
    text: string,
    start: number,
    state: LinkTargetStateType,
): LinkDefinitionType | undefined {
    const label = readLabel(text, start);
    if (
        label === undefined ||
        label.text.trim() === "" ||
        label.text.startsWith("^") ||
        text.charAt(label.next) !== ":"
    ) {
        return undefined;
    }

    const from = skipMarkdownSpace(text, label.next + 1);
    const destination = readDestination(text, from);
    if (destination === undefined || destination.next === from) {
        return undefined;
    }

    const { address, next: end } = destination;
    const definition = {
        label: label.text,
        url: address,
        start: from,
        end,
    };
    const titleStart = skipMarkdownSpace(text, end);
    const title =
        titleStart > end ? readTitle(text, titleStart, state) : undefined;
    const afterTitle = title && readLineEnd(text, title.next);
    if (afterTitle !== undefined) {
        return { ...definition, title: title!.title, next: afterTitle };
    }

    // What is no title may still be the line after the definition.
    const next = readLineEnd(text, end);

    return next === undefined
        ? undefined
        : { ...definition, title: undefined, next };
}

/** Index of the next character that is no space, tab or line break. */
function skipMarkdownSpace(text: string, start: number): number {
    let index = start;
    while (
        text.charAt(index) === " " ||
        text.charAt(index) === "\t" ||
        text.charAt(index) === "\n"
    ) {
        index += 1;
    }

    return index;
}

/** A destination at `start`, as written. */
function readDestination(
    text: string,
    start: number,
): { address: string; next: number } | undefined {
    if (text.charAt(start) === "<") {
        let index = start + 1;
        while (index < text.length && text.charAt(index) !== ">") {
            const character = text.charAt(index);
            if (character === "\n" || character === "<") return undefined;
            index += isEscape(text, index) ? 2 : 1;
        }

        if (text.charAt(index) !== ">") return undefined;

        return {
            address: text.slice(start + 1, index),
            next: index + 1,
        };
    }

    let index = start;
    let depth = 0;
    while (index < text.length) {
        const character = text.charAt(index);
        if (isEscape(text, index)) {
            index += 2;
            continue;
        }
        if (character === "(") {
            depth += 1;
            if (depth > maximumParentheses) return undefined;
        }
        if (character === ")") {
            if (depth === 0) break;
            depth -= 1;
        }
        // A space, a line break or another control character.
        if (character <= " " || character === "\x7f") break;
        index += 1;
    }

    if (depth !== 0) return undefined;

    return {
        address: text.slice(start, index),
        next: index,
    };
}

/** A quoted or parenthesized title at `start`, or `undefined`. */
function readTitle(
    text: string,
    start: number,
    state: LinkTargetStateType,
): { title: string; next: number } | undefined {
    const opener = text.charAt(start);
    const closer = opener === "(" ? ")" : opener;
    if (opener !== '"' && opener !== "'" && opener !== "(") return undefined;
    if (start >= (state.unclosedTitles.get(opener) ?? text.length)) {
        return undefined;
    }

    let index = start + 1;
    while (index < text.length) {
        const character = text.charAt(index);
        if (isEscape(text, index)) {
            index += 2;
            continue;
        }
        if (character === closer) {
            return { title: text.slice(start + 1, index), next: index + 1 };
        }
        // CommonMark: a title in parentheses cannot hold an unescaped `(`.
        if (opener === "(" && character === "(") return undefined;
        index += 1;
    }

    state.unclosedTitles.set(opener, start);

    return undefined;
}

/** Whether a backslash at `index` escapes the character after it. */
function isEscape(text: string, index: number): boolean {
    return (
        text.charAt(index) === "\\" &&
        isAsciiPunctuation(text.charAt(index + 1))
    );
}

/** Offset of the next line when only spaces and tabs are left on this one. */
function readLineEnd(text: string, start: number): number | undefined {
    let index = start;
    while (text.charAt(index) === " " || text.charAt(index) === "\t") {
        index += 1;
    }

    if (index === text.length) return index;

    return text.charAt(index) === "\n" ? index + 1 : undefined;
}
