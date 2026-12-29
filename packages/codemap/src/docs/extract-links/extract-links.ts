import path from "node:path";
import { lineNumberAt } from "../../utils/line-number.util.js";
import { maskComments } from "../../utils/mask-code.util.js";
import type { PageLinkType } from "./extract-links.type.js";

/**
 * Finds the local links of a page: Markdown links and images, reference
 * definitions such as `[guide]: ./GUIDE.md`, and the `href` and `src` of HTML.
 */
export function extractLinks(maskedText: string): PageLinkType[] {
    const text = maskComments(maskedText);

    const matches = text.matchAll(
        // An address may hold pairs of parentheses, such as app/(shop)/page.tsx.
        // After it comes at most a title, then `)`: `x[name](the event)` is prose.
        // A `](` after an odd number of backslashes is escaped. A definition
        // is `[label]: address`, the address on the same or the next line, then at
        // most a title; `[^1]:` is a footnote.
        // An `href` or `src` must follow a space, not be the end of `data-src`.
        /(?<=(?:^|[^\\])(?:\\\\)*)\]\(\s*(?:<([^<>\n]*)>|((?:[^\s()]|\([^\s()]*\))+))(?=\s*\)|\s+(?:"[^"]*"|'[^']*'|\([^()]*\))\s*\))|^ {0,3}\[(?!\^)[^\]\n]+\]:[ \t]*(?:\r?\n[ \t]*)?(?:<([^<>\n]*)>|([^\s<>]+))(?:[ \t]+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?[ \t]*\r?$|(?<=\s)(?:href|src)=(?:"([^"]*)"|'([^']*)')/gmu,
    );

    return [...matches].flatMap((match) => {
        const target = match.slice(1).find((group) => group !== undefined);

        return target === undefined ||
            /^(?:[a-z][a-z0-9+.-]*:|\/\/)/iu.test(target)
            ? []
            : [{ target, line: lineNumberAt(text, match.index) }];
    });
}

/**
 * Splits a link into the file it points to, relative to the docs folder, and its
 * anchor. A link that starts with `/` is read from the repository root.
 */
export function resolveLink(options: {
    target: string;
    /** The page the link is on, relative to the docs folder. */
    docPath: string;
    /** The docs folder, relative to the repository root. */
    docsPath: string;
}): { path: string; anchor: string | undefined } {
    const { target, docPath, docsPath } = options;
    const [address = "", anchor] = target.split("#", 2);
    const file = decode(address.replace(/\?.*$/u, ""));

    return {
        path:
            file === ""
                ? docPath
                : file.startsWith("/")
                  ? path.posix.relative(`/${docsPath}`, file) || "."
                  : path.posix.join(path.posix.dirname(docPath), file),
        anchor: anchor === undefined ? undefined : decode(anchor),
    };
}

/** Lists the files a piece of a page links, each once, in page order. */
export function listLinkedFiles(options: {
    maskedText: string;
    docPath: string;
    docsPath: string;
}): string[] {
    const { maskedText, docPath, docsPath } = options;

    return [
        ...new Set(
            extractLinks(maskedText)
                .map(
                    ({ target }) =>
                        resolveLink({ target, docPath, docsPath }).path,
                )
                .filter((file) => file !== docPath),
        ),
    ];
}

/** Undoes percent-encoding. */
function decode(text: string): string {
    try {
        return decodeURIComponent(text);
    } catch {
        // A % that starts no escape stands for itself.
        return text;
    }
}
