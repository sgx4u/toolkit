import {
    readAutolink,
    readCodeSpan,
    readHtmlInline,
} from "./inline-tokens.util.js";
import type { SearchesType } from "./inline-tokens.util.js";
import { readLinkReference } from "./link-label.util.js";
import type { LinkReferencesType } from "./link-label.util.js";
import { createLinkTargetState, readLinkTarget } from "./link-target.util.js";
import type { LinkTargetType } from "./link-target.util.js";

/** A link or an image in the text of one block. */
export type InlineLinkType<Definition> = {
    isImage: boolean;
    /** Index of its `[` or `![`. */
    start: number;
    /** Index of its text. */
    textStart: number;
    /** Index of the `]` after its text. */
    close: number;
    /** Index after it. */
    next: number;
    /** How many levels of links and images its text holds. */
    depth: number;
    /** Where it goes: the address after it, or what its label names. */
    target: LinkTargetType | { definition: Definition };
};

/** An address between `<` and `>` in the text of one block. */
export type InlineAutolinkType = {
    start: number;
    next: number;
    url: string;
    text: string;
};

/**
 * The links, images and autolinks in the text of one block, each kind in the
 * order they end. A link holds no other link, so the innermost one counts. A
 * bracket in code, HTML or an autolink, or after a `\`, is text.
 *
 * @example
 * findInlineLinks("[a](b)", new Map(), new Map()).links[0]?.next // 6
 */
export function findInlineLinks<Definition>(
    text: string,
    references: LinkReferencesType<Definition>,
    lastCodeFences: ReadonlyMap<number, number>,
): { links: InlineLinkType<Definition>[]; autolinks: InlineAutolinkType[] } {
    const links: InlineLinkType<Definition>[] = [];
    const autolinks: InlineAutolinkType[] = [];
    const targets = createLinkTargetState(text);
    const searches: SearchesType = new Map();
    const openers: { start: number; isImage: boolean; depth: number }[] = [];
    // The `[` below this depth stand before a link, so they cannot be one.
    let endedBelow = 0;
    let index = 0;
    while (index < text.length) {
        const character = text.charAt(index);
        if (character === "`") {
            index = readCodeSpan(text, index, lastCodeFences).end;
            continue;
        }
        if (character === "<") {
            const autolink = readAutolink(text, index);
            if (autolink !== undefined) {
                autolinks.push({ start: index, ...autolink });
            }

            index =
                autolink?.next ??
                readHtmlInline(text, index, searches) ??
                index + 1;
            continue;
        }

        const isImage = text.startsWith("![", index);
        if (character === "[" || isImage) {
            endedBelow = Math.min(endedBelow, openers.length);
            openers.push({ start: index, isImage, depth: 0 });
            index += isImage ? 2 : 1;
            continue;
        }

        const opener = character === "]" ? openers.pop() : undefined;
        if (opener === undefined) {
            index += character === "\\" ? 2 : 1;
            continue;
        }

        endedBelow = Math.min(endedBelow, openers.length + 1);
        const textStart = opener.start + (opener.isImage ? 2 : 1);
        const target =
            opener.isImage || openers.length >= endedBelow
                ? (readLinkTarget(text, index + 1, targets) ??
                  readLinkReference(text, textStart, index, references))
                : undefined;
        const outer = openers.at(-1);
        if (outer !== undefined) {
            const depth = opener.depth + (target === undefined ? 0 : 1);
            outer.depth = Math.max(outer.depth, depth);
        }
        if (target === undefined) {
            index += 1;
            continue;
        }

        links.push({
            ...opener,
            textStart,
            close: index,
            next: target.next,
            target,
        });
        if (!opener.isImage) endedBelow = openers.length;
        index = target.next;
    }

    return { links, autolinks };
}
