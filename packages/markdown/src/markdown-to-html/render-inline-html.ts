import { getUrlScheme } from "@sgx4u/html";
import { linkAddressSource } from "../utils/address.util.js";
import type { ExpansionBudgetType } from "../utils/expansion-budget.util.js";
import { readLinkReference } from "../utils/link-label.util.js";
import {
    createLinkTargetState,
    readLinkTarget,
} from "../utils/link-target.util.js";
import type { LinkTargetStateType } from "../utils/link-target.util.js";
import {
    decodeMarkdown,
    findLastCodeFences,
    readAutolink,
    readCodeSpan,
    readEntity,
    readHtmlInline,
} from "../utils/inline-tokens.util.js";
import type { SearchesType } from "../utils/inline-tokens.util.js";
import { isAsciiPunctuation } from "../utils/markdown-block.util.js";
import { canPair, readRun } from "../utils/strip-inline-markdown.util.js";
import type { DelimiterRunType } from "../utils/strip-inline-markdown.util.js";

/** Images nested deeper than this in one another are text. */
const maximumImageNesting = 32;

const bareAddressExpression = /* @__PURE__ */ new RegExp(
    linkAddressSource,
    "iuy",
);

/** An address with punctuation right after the `//`, which GitHub does not link. */
const emptyAddressExpression = /* @__PURE__ */ new RegExp(
    "https?://\\p{P}",
    "iuy",
);

/** The separator that `htmlToMarkdown` writes. */
const emptyComment = "<!---->";

/** Each `<br>` tag without attributes. */
const breakExpression = /<br\s*\/?>/gi;

/**
 * A bare email address. The lookbehind lets one start only where a run of its
 * characters starts, so no run is read twice.
 */
const emailExpression =
    /(?<=(?:^|[^\w.+-])_*)[a-z\d][\w.+-]*@[\w-]+(?:\.[a-z\d][\w-]*)+/iy;

/** What a link definition gives a reference link, ready to write. */
export type HtmlReferenceType = {
    /** The `href` or `title` attributes, each with a space before it. */
    address: string | undefined;
    title: string;
    /** Whether a link has used it. */
    isUsed: boolean;
};

/** What every paragraph of one document is written with. */
export type InlineHtmlContextType = {
    /** The definitions by their normalized label. */
    references: ReadonlyMap<string, HtmlReferenceType>;
    /** The limit on what a definition that is used again adds. */
    budget: ExpansionBudgetType;
    allowHtml: boolean;
    keepLineBreaks: boolean;
};

/** A piece of the output. */
type PartType = {
    html: string;
    /** What the piece gives the alternative text of an image around it. */
    alt: string;
    /** The tags around what is left of a marker run. */
    before: string;
    after: string;
    /** The run of markers the piece is, when it is one. */
    run?: DelimiterRunType;
    /** Whether it is a link made of a bare address; `alt` is as written. */
    isBare?: boolean;
};

/** A marker run that may still pair, in a list so that removing one is cheap. */
type DelimiterType = {
    run: DelimiterRunType;
    previous: DelimiterType | undefined;
    next: DelimiterType | undefined;
};

/** A `[` or `![` that a `]` may close. */
type BracketType = {
    isImage: boolean;
    /** Position of its piece in the output. */
    part: number;
    /** Index of the text after it. */
    start: number;
    /** The last delimiter before it. */
    delimiter: DelimiterType | undefined;
    /** How deep the images in it nest. */
    nested: number;
};

/** The paragraph as it is read. */
type InlineStateType = {
    text: string;
    context: InlineHtmlContextType;
    parts: PartType[];
    /** Text that is not yet a piece of the output. */
    buffer: string;
    first: DelimiterType | undefined;
    last: DelimiterType | undefined;
    /** Whether a `_` that can open emphasis was read. */
    hasUnderscoreOpener: boolean;
    brackets: BracketType[];
    /** The `[` below this depth stand before a link, so they cannot be one. */
    endedBelow: number;
    lastCodeFences: Map<number, number>;
    targets: LinkTargetStateType;
    searches: SearchesType;
};

/** Where a link or an image goes. */
type TargetType = {
    address: string | undefined;
    title: string;
    /** Index after the link. */
    next: number;
};

/**
 * Writes the inline content of one paragraph, heading or cell as HTML, by the
 * CommonMark delimiter algorithm, with strikethrough and bare addresses as on
 * GitHub. The text is read once from left to right.
 *
 * @example
 * renderInlineHtml("*a*", {
 *     references: new Map(),
 *     budget: createExpansionBudget(3),
 *     allowHtml: false,
 *     keepLineBreaks: false,
 * }) // "<em>a</em>"
 */
export function renderInlineHtml(
    text: string,
    context: InlineHtmlContextType,
): string {
    const state: InlineStateType = {
        text,
        context,
        parts: [],
        buffer: "",
        first: undefined,
        last: undefined,
        hasUnderscoreOpener: false,
        brackets: [],
        endedBelow: 0,
        lastCodeFences: findLastCodeFences(text),
        targets: createLinkTargetState(text),
        searches: new Map(),
    };
    let index = 0;
    while (index < text.length) index = readToken(state, index);
    flushText(state);
    pairDelimiters(state, undefined);

    return state.parts.map(writePart).join("");
}

/**
 * Text with `&`, `<`, `>` and `"` escaped, as CommonMark writes them. A `'`
 * stays, since every attribute is written between `"`.
 *
 * @example
 * escapeHtmlContent(`<a "b">`) // "&lt;a &quot;b&quot;&gt;"
 */
export function escapeHtmlContent(text: string): string {
    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

/**
 * The attribute that holds `url`, percent-encoded and escaped, or `undefined`
 * for an address that can run code.
 *
 * @example
 * writeAddressAttribute("href", "/a b") // ' href="/a%20b"'
 * writeAddressAttribute("href", "JavaScript:alert(1)") // undefined
 */
export function writeAddressAttribute(
    name: "href" | "src",
    url: string,
): string | undefined {
    if (isRunnableAddress(url)) return undefined;
    const encoded = url
        .replace(/\p{Surrogate}/gu, "\uFFFD")
        .replace(
            /%(?![\da-f]{2})|[^\w;/?:@&=+$,.!~*'()#%-]+/gi,
            encodeURIComponent,
        );

    return ` ${name}="${escapeHtmlContent(encoded)}"`;
}

/**
 * The `title` attribute, or nothing without a title.
 *
 * @example
 * writeTitleAttribute("a") // ' title="a"'
 */
export function writeTitleAttribute(title: string | undefined): string {
    if (title === undefined || title === "") return "";

    return ` title="${escapeHtmlContent(title)}"`;
}

/** Reads what starts at `index` and returns the index after it. */
function readToken(state: InlineStateType, index: number): number {
    const { text } = state;
    const character = text.charAt(index);
    switch (character) {
        case "\n":
            addBreak(state, index);

            return index + 1;
        case "\\":
            return readEscape(state, index);
        case "`":
            return addCodeSpan(state, index);
        case "*":
        case "_":
        case "~":
            return readDelimiters(state, index);
        case "[":
            openBracket(state, index, false);

            return index + 1;
        case "]":
            return closeBracket(state, index);
        case "<":
            return readAngle(state, index);
    }

    if (character === "!" && text.charAt(index + 1) === "[") {
        openBracket(state, index, true);

        return index + 2;
    }
    if (character === "&") {
        const reference = readEntity(text, index);
        if (reference !== undefined) {
            state.buffer += reference.value;

            return reference.next;
        }
    }

    const end = readBareLink(state, index);
    if (end !== undefined) return end;
    state.buffer += character;

    return index + 1;
}

/** Turns the text read so far into a piece of the output. */
function flushText(state: InlineStateType): void {
    if (state.buffer === "") return;
    addPart(state, escapeHtmlContent(state.buffer), state.buffer);
    state.buffer = "";
}

/** Adds a piece of the output. */
function addPart(state: InlineStateType, html: string, alt: string): PartType {
    const part: PartType = { html, alt, before: "", after: "" };
    state.parts.push(part);

    return part;
}

/** A line break, hard after two spaces or with `keepLineBreaks`. */
function addBreak(state: InlineStateType, index: number): void {
    const { text, context } = state;
    let end = state.buffer.length;
    while (" \t".includes(state.buffer.charAt(end - 1) || "x")) end -= 1;
    state.buffer = state.buffer.slice(0, end);
    flushText(state);
    const isHard =
        context.keepLineBreaks ||
        (text.charAt(index - 1) === " " && text.charAt(index - 2) === " ");
    addPart(state, isHard ? "<br />\n" : "\n", "\n");
}

/** A backslash, which escapes punctuation and breaks a line. */
function readEscape(state: InlineStateType, index: number): number {
    const next = state.text.charAt(index + 1);
    if (next === "\n") {
        flushText(state);
        addPart(state, "<br />\n", "\n");

        return index + 2;
    }
    if (!isAsciiPunctuation(next)) {
        state.buffer += "\\";

        return index + 1;
    }

    state.buffer += next;

    return index + 2;
}

/** A code span, or backticks that nothing closes. */
function addCodeSpan(state: InlineStateType, index: number): number {
    const { text } = state;
    const { content, end } = readCodeSpan(text, index, state.lastCodeFences);
    if (content === undefined) {
        state.buffer += text.slice(index, end);
    } else {
        flushText(state);
        addPart(state, `<code>${escapeHtmlContent(content)}</code>`, content);
    }

    return end;
}

/** A run of `*`, `_` or `~`. */
function readDelimiters(state: InlineStateType, index: number): number {
    flushText(state);
    const run = readRun(state.text, index, state.parts.length);
    addPart(state, "", "").run = run;
    if (!run.canOpen && !run.canClose) return run.end;
    if (run.canOpen && run.marker === "_") state.hasUnderscoreOpener = true;
    const delimiter: DelimiterType = {
        run,
        previous: state.last,
        next: undefined,
    };
    if (state.last === undefined) state.first = delimiter;
    else state.last.next = delimiter;

    state.last = delimiter;

    return run.end;
}

/** Notes a `[` or `![`. */
function openBracket(
    state: InlineStateType,
    index: number,
    isImage: boolean,
): void {
    flushText(state);
    const marker = isImage ? "![" : "[";
    state.endedBelow = Math.min(state.endedBelow, state.brackets.length);
    state.brackets.push({
        isImage,
        part: state.parts.length,
        start: index + marker.length,
        delimiter: state.last,
        nested: 0,
    });
    addPart(state, marker, marker);
}

/** Makes the link or image that the `]` at `index` closes, if it is one. */
function closeBracket(state: InlineStateType, index: number): number {
    const bracket = state.brackets.pop();
    state.endedBelow = Math.min(state.endedBelow, state.brackets.length + 1);
    const isEnded =
        bracket !== undefined &&
        !bracket.isImage &&
        state.brackets.length < state.endedBelow;
    const target =
        bracket === undefined ||
        isEnded ||
        bracket.nested >= maximumImageNesting
            ? undefined
            : readTarget(state, bracket, index);
    const outer = state.brackets.at(-1);
    if (bracket !== undefined && outer !== undefined) {
        const depth = bracket.nested + (bracket.isImage ? 1 : 0);
        outer.nested = Math.max(outer.nested, depth);
    }
    if (bracket === undefined || target === undefined) {
        state.buffer += "]";

        return index + 1;
    }

    flushText(state);
    pairDelimiters(state, bracket.delimiter);
    if (bracket.isImage) writeImage(state, bracket, target);
    else writeLink(state, bracket, target);

    return target.next;
}

/** The target of an inline or reference link whose text ends at `close`. */
function readTarget(
    state: InlineStateType,
    { isImage, start }: BracketType,
    close: number,
): TargetType | undefined {
    const { text, context } = state;
    const read = readLinkTarget(text, close + 1, state.targets);
    if (read !== undefined) {
        const { address, title, next } = read;

        return {
            address: writeAddressAttribute(
                isImage ? "src" : "href",
                decodeMarkdown(address),
            ),
            title: writeTitleAttribute(title && decodeMarkdown(title)),
            next,
        };
    }

    const found = readLinkReference(text, start, close, context.references);
    if (found === undefined) return undefined;
    const { definition: reference, next } = found;
    const { address, title } = reference;
    const size = (address?.length ?? 0) + title.length;
    if (reference.isUsed && !context.budget.take(size)) return undefined;
    reference.isUsed = true;
    // The definition holds `href`, which an image writes as `src`.
    const source = isImage ? address?.replace(" href=", " src=") : address;

    return { address: source, title, next };
}

/** Writes the pieces from a `![` on as one image. */
function writeImage(
    state: InlineStateType,
    { part }: BracketType,
    { address = "", title }: TargetType,
): void {
    const alt = state.parts
        .splice(part)
        .slice(1)
        .map(readAsText)
        .map((piece) =>
            piece.run ? piece.run.marker.repeat(piece.run.left) : piece.alt,
        )
        .join("");
    const html = `<img${address} alt="${escapeHtmlContent(alt)}"${title} />`;
    addPart(state, html, alt);
}

/** Puts a link around the pieces from a `[` on. */
function writeLink(
    state: InlineStateType,
    { part }: BracketType,
    { address = "", title }: TargetType,
): void {
    const opener = state.parts[part]!;
    opener.html = `<a${address}${title}>`;
    opener.alt = "";
    for (let index = part + 1; index < state.parts.length; index += 1) {
        readAsText(state.parts[index]!);
    }

    addPart(state, "</a>", "");
    state.endedBelow = state.brackets.length;
}

/**
 * Makes a bare address ordinary text, with its escapes and character
 * references read, as it is in the text of a link or an image.
 */
function readAsText(piece: PartType): PartType {
    if (!piece.isBare) return piece;
    piece.isBare = false;
    piece.alt = decodeMarkdown(piece.alt);
    piece.html = escapeHtmlContent(piece.alt);

    return piece;
}

/** An autolink, HTML or a `<` that is text. */
function readAngle(state: InlineStateType, index: number): number {
    const { text, context } = state;
    const autolink = readAutolink(text, index);
    if (autolink !== undefined) {
        addLink(state, autolink.url, autolink.text);

        return autolink.next;
    }

    const end = readHtmlInline(text, index, state.searches);
    if (end === undefined) {
        state.buffer += "<";

        return index + 1;
    }

    const html = text.slice(index, end);
    flushText(state);
    if (context.allowHtml) addPart(state, html, "");
    else {
        addPart(
            state,
            showHtml(html, context.keepLineBreaks),
            html.replaceAll(emptyComment, "").replace(breakExpression, "\n"),
        );
    }

    return end;
}

/**
 * HTML of the document as text, apart from the two pieces that
 * `htmlToMarkdown` writes: a `<br>` breaks the line and `<!---->` is left out.
 *
 * @example
 * showHtml("<b>a<br>b", false) // "&lt;b&gt;a<br />b"
 */
export function showHtml(html: string, keepLineBreaks: boolean): string {
    return html
        .replaceAll(emptyComment, "")
        .split(breakExpression)
        .map((text) => showText(text, keepLineBreaks))
        .join("<br />");
}

/**
 * Text that keeps what it holds, escaped, with its line breaks as `<br />`
 * when they are kept.
 *
 * @example
 * showText("<a\nb>", true) // "&lt;a<br />\nb&gt;"
 */
function showText(text: string, keepLineBreaks: boolean): string {
    const escaped = escapeHtmlContent(text);

    return keepLineBreaks ? escaped.replaceAll("\n", "<br />\n") : escaped;
}

/** Writes a link to `url` with the text `label`. */
function addLink(state: InlineStateType, url: string, label: string): PartType {
    flushText(state);
    const address = writeAddressAttribute("href", url) ?? "";
    const html = `<a${address}>${escapeHtmlContent(label)}</a>`;

    return addPart(state, html, label);
}

/** Links the bare web or email address at `index`, and returns its end. */
function readBareLink(
    state: InlineStateType,
    index: number,
): number | undefined {
    const { text } = state;
    const address = readBareAddress(text, index, state.brackets.length > 0);
    if (address !== undefined) {
        const url = /^w/i.test(address) ? `http://${address}` : address;
        addLink(state, url, address).isBare = true;

        return index + address.length;
    }

    emailExpression.lastIndex = index;
    let email = emailExpression.exec(text)?.[0];
    // The `_` at the end closes the emphasis around the address.
    if (state.hasUnderscoreOpener) email = email?.replace(/(?<!_)_+$/, "");
    // As on GitHub, one ends in a letter, so `pkg@1.2.3` is text.
    if (email === undefined || !/[a-z]$/i.test(email)) return undefined;
    addLink(state, `mailto:${email}`, email).isBare = true;

    return index + email.length;
}

/**
 * The bare `http`, `https` or `www.` address at `index`, without the
 * punctuation, unpaired `)` and character reference that GitHub leaves out. A
 * `\` that escapes a square bracket, or after a `[` any punctuation, stays out.
 */
function readBareAddress(
    text: string,
    index: number,
    isInBrackets: boolean,
): string | undefined {
    if (!"hHwW".includes(text.charAt(index))) return undefined;
    // Before the search below, which reads to the end of the run.
    emptyAddressExpression.lastIndex = index;
    if (emptyAddressExpression.test(text)) return undefined;
    bareAddressExpression.lastIndex = index;
    const match = bareAddressExpression.exec(text)?.[0];
    if (match === undefined) return undefined;

    let open = 0;
    for (const character of match) {
        if (character === "(") open += 1;
        if (character === ")") open -= 1;
    }

    let end = match.length;
    for (;;) {
        const last = match.charAt(end - 1);
        if (".,:!?*_~'\"".includes(last)) end -= 1;
        else if (last === ")" && open < 0) {
            open += 1;
            end -= 1;
        } else if (last === ";") {
            // Only the name is read back, so a run of `;` stays linear.
            let start = end - 1;
            while (/[a-z\d]/i.test(match.charAt(start - 1))) start -= 1;
            // In a label the text is read on, so a number is left out too.
            if (isInBrackets && match.charAt(start - 1) === "#") start -= 1;
            const isReference =
                start < end - 1 && match.charAt(start - 1) === "&";
            end = isReference ? start - 1 : end - 1;
        } else break;
    }

    let slashes = 0;
    while (match.charAt(end - 1 - slashes) === "\\") slashes += 1;
    const next = text.charAt(index + end);
    const isEscape =
        next === "[" ||
        next === "]" ||
        (isInBrackets && isAsciiPunctuation(next));
    if (slashes % 2 === 1 && isEscape) end -= 1;
    const address = match.slice(0, end);

    return /^(?:https?:\/\/|www\.)./i.test(address) ? address : undefined;
}

/**
 * Pairs the marker runs after `bottom`, the last one that stays out, and then
 * forgets them. This is the delimiter algorithm of CommonMark.
 */
function pairDelimiters(
    state: InlineStateType,
    bottom: DelimiterType | undefined,
): void {
    const lowest = bottom?.run.part ?? -1;
    // For each kind of closing run, where a search for its opener found
    // nothing, so that no run is looked at twice.
    const failed = new Map<string, number>();
    let closer = bottom === undefined ? state.first : bottom.next;
    while (closer !== undefined) {
        const { run } = closer;
        if (!run.canClose) {
            closer = closer.next;
            continue;
        }

        const length = run.marker === "~" ? run.length : run.length % 3;
        const kind = `${run.marker}${String(run.canOpen)}${String(length)}`;
        const floor = Math.max(lowest, failed.get(kind) ?? -1);
        let opener = closer.previous;
        while (
            opener !== undefined &&
            opener.run.part > floor &&
            !(opener.run.canOpen && canPair(opener.run, run))
        ) {
            opener = opener.previous;
        }

        if (opener === undefined || opener.run.part <= floor) {
            failed.set(kind, closer.previous?.run.part ?? -1);
            if (!run.canOpen) removeDelimiter(state, closer);
            closer = closer.next;
            continue;
        }

        wrapRuns(state.parts, opener.run, run);
        while (closer.previous !== opener) {
            removeDelimiter(state, closer.previous!);
        }

        if (opener.run.left === 0) removeDelimiter(state, opener);
        if (run.left === 0) {
            removeDelimiter(state, closer);
            closer = closer.next;
        }
    }

    state.last = bottom;
    if (bottom === undefined) state.first = undefined;
    else bottom.next = undefined;
}

/** Takes a delimiter out of the list; its `next` stays readable. */
function removeDelimiter(
    state: InlineStateType,
    { previous, next }: DelimiterType,
): void {
    if (previous === undefined) state.first = next;
    else previous.next = next;
    if (next === undefined) state.last = previous;
    else next.previous = previous;
}

/** Uses markers of both runs for one emphasis or strikethrough. */
function wrapRuns(
    parts: PartType[],
    opener: DelimiterRunType,
    closer: DelimiterRunType,
): void {
    // Two runs of `~` pair only when both have the same one or two.
    const used = Math.min(2, opener.left, closer.left);
    const tag = closer.marker === "~" ? "del" : used === 2 ? "strong" : "em";
    opener.left -= used;
    closer.left -= used;
    // A later pair is around the earlier ones.
    const start = parts[opener.part]!;
    const end = parts[closer.part]!;
    start.after = `<${tag}>${start.after}`;
    end.before = `${end.before}</${tag}>`;
}

/** The HTML of one piece. */
function writePart({ html, before, after, run }: PartType): string {
    const content = run ? run.marker.repeat(run.left) : html;

    return `${before}${content}${after}`;
}

/** Whether a browser may run code for the address. */
function isRunnableAddress(url: string): boolean {
    const scheme = getUrlScheme(url);
    if (scheme === "data") {
        const address = url.replaceAll(/[\t\n\r]/g, "");

        // Controls and spaces before the scheme are skipped as well.
        return !/^[^a-z]*data:image\/(?:png|gif|jpeg|webp|avif|bmp)[;,]/i.test(
            address,
        );
    }

    return (
        scheme === "javascript" || scheme === "vbscript" || scheme === "file"
    );
}
