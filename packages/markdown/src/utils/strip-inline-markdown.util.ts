import { bareAddressSource } from "./address.util.js";
import {
    findLastCodeFences,
    readAutolink,
    readCodeSpan,
    readEntity,
    readHtmlInline,
} from "./inline-tokens.util.js";
import type { SearchesType } from "./inline-tokens.util.js";
import { findInlineLinks } from "./inline-links.util.js";
import type { LinkReferencesType } from "./link-label.util.js";
import { isAsciiPunctuation } from "./markdown-block.util.js";

/** A run of one emphasis marker, such as `**`. */
export type DelimiterRunType = {
    /** Whether the run can end emphasis. */
    canClose: boolean;
    /** Whether the run can start emphasis. */
    canOpen: boolean;
    /** Index after the run. */
    end: number;
    /** Markers that are not paired yet. */
    left: number;
    /** Markers in the run. */
    length: number;
    /** `*`, `_` or `~`. */
    marker: string;
    /** Position of the run in the output parts. */
    part: number;
};

/** An emphasis of Markdown. */
export type InlineStyleType = "bold" | "italic" | "strike";

/** What stands around the text of a link in another markup. */
export type InlineLinkMarksType = {
    /** What comes before the text. */
    open: string;
    /** What comes after the text. */
    close: string;
    /** What comes after `open` in place of `close` when there is no text. */
    empty: string;
};

/** How `stripInlineMarkdown` writes another markup. */
export type InlineOutputType = {
    /** Writes text so that the markup shows it. */
    text: (text: string) => string;
    /** Writes a code span. */
    code: (content: string) => string;
    /** Writes an HTML tag or comment. */
    html: (html: string) => string;
    /** The mark on each side of an emphasis, or `undefined` for none. */
    style: (style: InlineStyleType) => string | undefined;
    /** The marks of a link to `address`, both as written in the source. */
    link: (address: string, label: string) => InlineLinkMarksType;
};

/** A link whose text is being read. */
type OpenLinkType = {
    /** Index of its `]`. */
    close: number;
    /** Index after the link. */
    next: number;
    /** How many emphasis runs were open before it. */
    runs: number;
    /** Position of its first text in the output parts. */
    start: number;
    written: InlineLinkMarksType | undefined;
};

/** The emphasis tags around the output parts. */
type InlineTagsType = {
    /** The tags after each part. */
    opening: Map<number, Set<string>>;
    /** The tags before each part. */
    closing: Map<number, Set<string>>;
    /** The pairs that carry each tag, in the order found. */
    pairs: Map<string, { open: number; close: number }[]>;
};

const whitespaceExpression = /^\s?$/u;
const punctuationExpression = /[\p{P}\p{S}]/u;

const bareAddressExpression = /* @__PURE__ */ new RegExp(
    bareAddressSource,
    "iuy",
);

/**
 * Removes the inline markers of one paragraph: emphasis, strikethrough, code,
 * links, images and backslash escapes. `references` holds the address of each
 * label that the document defines. With `dropHtml`, HTML tags outside code are
 * removed too and character references are decoded; without it, both stay as
 * they are. An image leaves its alternative text, or nothing with
 * `dropImages`.
 *
 * With `output`, the text is written in another markup: `output` writes each
 * piece of text, code, HTML, emphasis and link, character references are
 * decoded, and an image inside a link, or a link inside an image, keeps its
 * text only.
 *
 * In a bare `http`, `https` or `www.` address, `*`, `_` and `~` are text, as
 * GitHub reads them.
 *
 * The text is read once from left to right. An emphasis marker is paired by
 * the CommonMark rules, and a link closes the emphasis that starts in it.
 *
 * @example
 * stripInlineMarkdown("**a *b*** [c](d)", new Map()) // "a b c"
 */
export function stripInlineMarkdown(
    text: string,
    references: LinkReferencesType<string>,
    {
        dropHtml = false,
        dropImages = false,
        output,
    }: {
        dropHtml?: boolean;
        dropImages?: boolean;
        output?: InlineOutputType;
    } = {},
): string {
    const parts: string[] = [];
    const openRuns: DelimiterRunType[] = [];
    const openLinks: OpenLinkType[] = [];
    const tags: InlineTagsType = {
        opening: new Map(),
        closing: new Map(),
        pairs: new Map(),
    };
    const write = output?.text ?? ((literal: string): string => literal);
    const isDecoded = dropHtml || output !== undefined;
    const failedSearches = new Map<string, number>();
    const lastCodeFences = findLastCodeFences(text);
    const { links } = findInlineLinks(text, references, lastCodeFences);
    const linkAt = new Map(links.map((link) => [link.start, link]));
    const searches: SearchesType = new Map();

    let index = 0;
    /** The index after the last bare address. */
    let addressEnd = 0;
    while (index < text.length) {
        if (index >= addressEnd) {
            const address = matchAt(bareAddressExpression, text, index);
            if (address !== null) addressEnd = index + address[0].length;
        }

        const link = openLinks.at(-1);
        if (link?.close === index) {
            if (link.written !== undefined) {
                closeLink(parts, link.start, link.written);
            }

            openRuns.length = link.runs;
            openLinks.pop();
            index = link.next;
            continue;
        }

        const character = text.charAt(index);
        if (character === "\\" && isAsciiPunctuation(text.charAt(index + 1))) {
            parts.push(write(text.charAt(index + 1)));
            index += 2;
            continue;
        }
        // A backslash before a line break is a hard break, not text.
        if (character === "\\" && text.charAt(index + 1) === "\n") {
            index += 1;
            continue;
        }
        if (character === "`") {
            const { content, end } = readCodeSpan(text, index, lastCodeFences);
            if (content !== undefined && output) {
                parts.push(output.code(content));
            } else {
                // Backticks that nothing closes are text.
                parts.push(write(content ?? text.slice(index, end)));
            }

            index = end;
            continue;
        }

        const reference =
            isDecoded && character === "&"
                ? readEntity(text, index)
                : undefined;
        if (reference !== undefined) {
            parts.push(write(reference.value));
            index = reference.next;
            continue;
        }
        if (character === "<") {
            const autolink = readAutolink(text, index);
            const end = autolink?.next ?? readHtmlInline(text, index, searches);
            const written = text.slice(index, end ?? index + 1);
            if (autolink !== undefined && output && openLinks.length === 0) {
                const link = output.link(autolink.url, autolink.text);
                parts.push(link.open, write(autolink.text), link.close);
            } else if (autolink !== undefined) {
                parts.push(write(autolink.text));
            } else if (end === undefined) {
                parts.push(write(written));
            } else if (output !== undefined) {
                const html = output.html(written);
                parts.push(html === "\n" && openLinks.length > 0 ? " " : html);
            } else if (!dropHtml) {
                parts.push(written);
            }

            index += written.length;
            continue;
        }

        const found = linkAt.get(index);
        if (found !== undefined) {
            const { isImage, textStart, close, next, target } = found;
            if (isImage && dropImages) {
                index = next;
                continue;
            }

            const written =
                openLinks.length === 0
                    ? output?.link(
                          "address" in target
                              ? target.address
                              : target.definition,
                          text.slice(textStart, close),
                      )
                    : undefined;
            if (written !== undefined) parts.push(written.open);
            openLinks.push({
                close,
                next,
                runs: openRuns.length,
                start: parts.length,
                written,
            });
            index = textStart;
            continue;
        }

        const isMarker =
            character === "*" || character === "_" || character === "~";
        if (isMarker && index >= addressEnd) {
            const run = readRun(text, index, parts.length);
            parts.push("");
            closeRuns({
                run,
                openRuns,
                firstRun: openLinks.at(-1)?.runs ?? 0,
                parts,
                failedSearches,
                write,
                tags,
                output,
            });
            index = run.end;
            continue;
        }

        // A chat app may not read a link whose text has a line break.
        const isSoftBreak = character === "\n" && output !== undefined;
        parts.push(
            write(isSoftBreak && openLinks.length > 0 ? " " : character),
        );
        index += 1;
    }

    return output ? joinTagged(parts, tags) : parts.join("");
}

/** The match of a sticky `expression` at `index` of `text`. */
function matchAt(
    expression: RegExp,
    text: string,
    index: number,
): RegExpExecArray | null {
    expression.lastIndex = index;

    return expression.exec(text);
}

/**
 * Ends a link whose text starts at part `start`. A link without text gets
 * the text that `empty` gives.
 */
function closeLink(
    parts: string[],
    start: number,
    { close, empty }: { close: string; empty: string },
): void {
    let index = start;
    while (index < parts.length && parts[index] === "") index += 1;
    parts.push(index === parts.length ? empty : close);
}

/**
 * Pairs `run` with the open runs before it, and writes to `parts` the markers
 * that stay. `failedSearches` keeps where a search found nothing, so that no
 * run is looked at twice for the same kind of closing run. A search in the
 * text of a link looks back to `firstRun` only, and is kept apart. With `output`,
 * each pair is noted in `tags`.
 */
function closeRuns({
    run,
    openRuns,
    firstRun,
    parts,
    failedSearches,
    write,
    tags,
    output,
}: {
    run: DelimiterRunType;
    openRuns: DelimiterRunType[];
    firstRun: number;
    parts: string[];
    failedSearches: Map<string, number>;
    write: (literal: string) => string;
    tags: InlineTagsType;
    output: InlineOutputType | undefined;
}): void {
    const kind = `${run.marker}${String(run.canOpen)}${String(
        run.marker === "~" ? Math.min(run.length, 3) : run.length % 3,
    )}${String(firstRun)}`;
    while (run.canClose && run.left > 0) {
        const oldest = failedSearches.get(kind) ?? -1;
        let position = openRuns.length - 1;
        while (
            position >= firstRun &&
            openRuns[position]!.part > oldest &&
            !canPair(openRuns[position]!, run)
        ) {
            position -= 1;
        }

        const opener = openRuns[position];
        if (
            opener === undefined ||
            position < firstRun ||
            opener.part <= oldest
        ) {
            failedSearches.set(kind, run.part - 1);
            break;
        }

        // Two runs of `~` pair only when both have the same one or two.
        const used = Math.min(2, opener.left, run.left);
        opener.left -= used;
        run.left -= used;
        parts[opener.part] = write(opener.marker).repeat(opener.left);
        const style: InlineStyleType =
            run.marker === "~" ? "strike" : used === 2 ? "bold" : "italic";
        const tag = output?.style(style);
        if (tag !== undefined) {
            addTags(tags, { tag, open: opener.part, close: run.part });
        }

        openRuns.length = opener.left > 0 ? position + 1 : position;
    }

    parts[run.part] = write(run.marker).repeat(run.left);
    if (run.canOpen && run.left > 0) openRuns.push(run);
}

/**
 * The parts with the emphasis tags before and after each. A style that ends
 * where it starts again is written as one, since Telegram reads the `__` of
 * two italics as an underline.
 */
function joinTagged(
    parts: readonly string[],
    { opening, closing }: InlineTagsType,
): string {
    const written: string[] = [];
    /** The closing tags that end `written`. */
    let ended: string[] = [];
    /** The opening tags that end `written`. */
    let started: string[] = [];
    /** The tags that are open, the outermost first. */
    const active: string[] = [];
    const close = (tag: string): void => {
        active.splice(active.lastIndexOf(tag), 1);
        // A style around nothing, such as around a comment, is left out.
        if (started.at(-1) === tag) {
            started.pop();
            written.pop();
        } else {
            written.push(tag);
            ended.push(tag);
            started = [];
        }
    };
    const open = (tag: string): void => {
        active.push(tag);
        if (ended.at(-1) === tag) {
            ended.pop();
            written.pop();
        } else {
            written.push(tag);
            started.push(tag);
            ended = [];
        }
    };
    const add = (part: string): void => {
        written.push(part);
        ended = [];
        started = [];
    };
    for (const [index, part] of parts.entries()) {
        for (const tag of closing.get(index) ?? []) close(tag);
        if (part === "\n") {
            // No chat app reads a mark over a line break: close and reopen.
            const reopened = [...active];
            for (const tag of [...reopened].reverse()) close(tag);
            add(part);
            for (const tag of reopened) open(tag);
        } else if (part !== "") add(part);

        // The pairs were found from the inside out.
        for (const tag of [...(opening.get(index) ?? [])].reverse()) open(tag);
    }

    return written.join("");
}

/**
 * Reads the run of one marker at `index` and what it may do.
 *
 * @example
 * readRun("**a", 0, 0).canOpen // true
 */
export function readRun(
    text: string,
    index: number,
    part: number,
): DelimiterRunType {
    const marker = text.charAt(index);
    let end = index;
    while (text.charAt(end) === marker) end += 1;

    const before = readCharacterBefore(text, index);
    const after = String.fromCodePoint(text.codePointAt(end) ?? 32);
    const isAfterSpace = whitespaceExpression.test(before);
    const isBeforeSpace = whitespaceExpression.test(after);
    const isAfterPunctuation = punctuationExpression.test(before);
    const isBeforePunctuation = punctuationExpression.test(after);
    const opens =
        !isBeforeSpace &&
        (!isBeforePunctuation || isAfterSpace || isAfterPunctuation);
    const closes =
        !isAfterSpace &&
        (!isAfterPunctuation || isBeforeSpace || isBeforePunctuation);
    const isWordInner = marker === "_" && opens && closes;

    return {
        marker,
        length: end - index,
        left: end - index,
        end,
        part,
        canOpen: opens && (!isWordInner || isAfterPunctuation),
        canClose: closes && (!isWordInner || isBeforePunctuation),
    };
}

/** The whole character that ends at `index`, or `""` at the start. */
function readCharacterBefore(text: string, index: number): string {
    const code = text.charCodeAt(index - 1);
    const isLowSurrogate = code >= 0xdc00 && code <= 0xdfff;

    return text.slice(Math.max(0, index - (isLowSurrogate ? 2 : 1)), index);
}

/**
 * Puts `tag` around the parts from `open` to `close`, and takes the same tag
 * off the pairs inside, since a chat app cannot nest a style in itself.
 */
function addTags(
    { opening, closing, pairs }: InlineTagsType,
    { tag, open, close }: { tag: string; open: number; close: number },
): void {
    const same = pairs.get(tag) ?? [];
    pairs.set(tag, same);
    while ((same.at(-1)?.open ?? -1) >= open) {
        const inner = same.pop()!;
        opening.get(inner.open)!.delete(tag);
        closing.get(inner.close)!.delete(tag);
    }

    same.push({ open, close });
    opening.set(open, (opening.get(open) ?? new Set()).add(tag));
    closing.set(close, (closing.get(close) ?? new Set()).add(tag));
}

/**
 * Whether `opener` and `closer` can enclose emphasis or strikethrough.
 *
 * @example
 * canPair(readRun("*a*", 0, 0), readRun("*a*", 2, 1)) // true
 */
export function canPair(
    opener: DelimiterRunType,
    closer: DelimiterRunType,
): boolean {
    if (opener.marker !== closer.marker) return false;
    if (closer.marker === "~") {
        return opener.length === closer.length && closer.length <= 2;
    }
    if (!opener.canClose && !closer.canOpen) return true;

    return (
        (opener.length + closer.length) % 3 !== 0 ||
        (opener.length % 3 === 0 && closer.length % 3 === 0)
    );
}
