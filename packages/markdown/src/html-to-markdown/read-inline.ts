import { getUrlScheme } from "@sgx4u/html";
import type { HtmlElementNodeType, HtmlNodeType } from "@sgx4u/html";
import {
    addressPunctuation,
    encodeUnpairedParentheses,
    textAddressSource,
} from "../utils/address.util.js";
import type { RenderContextType } from "./render-context.js";

/** Elements that start a block of their own. */
export const blockElements: ReadonlySet<string> = /* @__PURE__ */ (() =>
    new Set(
        "address article aside blockquote body caption center details dialog div dl dt dd fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hr html li main menu nav ol p pre section summary table tbody td tfoot th thead tr ul".split(
            " ",
        ),
    ))();

/** Characters that `baseUrl` may add to an address without being counted. */
const freeBaseLength = 200;

/** The bit of each mark in `InlinePieceType.marks`. */
export const boldMark = 1;
export const italicMark = 2;
export const strikeMark = 4;

/** The mark of an element. */
const elementMarks: ReadonlyMap<string, number> = new Map([
    ["strong", boldMark],
    ["b", boldMark],
    ["em", italicMark],
    ["i", italicMark],
    ["del", strikeMark],
    ["s", strikeMark],
    ["strike", strikeMark],
]);

const codeElements: ReadonlySet<string> = new Set([
    "code",
    "kbd",
    "samp",
    "tt",
]);

/** One `a` element. `target` is its address and title, ready to write. */
export type InlineLinkType = { target: string };

/** A part of a line that is all in the same marks and link. */
export type InlinePieceType = {
    /** `text` and `code` hold text as read, `image` holds Markdown. */
    kind: "text" | "code" | "image" | "space" | "break";
    text: string;
    marks: number;
    link: InlineLinkType | undefined;
};

/** What the elements around a node give it. */
type SurroundingsType = Pick<InlinePieceType, "marks" | "link">;

/**
 * The content of nodes as one list of pieces. A run of spaces and line breaks
 * is one space, or its breaks alone; it is in a mark or a link only when both
 * sides are, and it is dropped at either end. With `isOneLine` a line break is
 * a space. Neighbouring text, and neighbouring code, with the same marks and
 * link are one piece, since `**a****b**` is not two bold words.
 */
export function readInlinePieces(
    nodes: HtmlNodeType[],
    context: RenderContextType,
    isOneLine = false,
): InlinePieceType[] {
    const pieces: InlinePieceType[] = [];
    collectPieces(nodes, context, { marks: 0, link: undefined }, pieces);
    const tidied: InlinePieceType[] = [];
    let breaks = 0;
    let hasGap = false;
    for (const piece of pieces) {
        if (piece.kind === "space" || piece.kind === "break") {
            hasGap = true;
            if (piece.kind === "break" && !isOneLine) breaks += 1;
            continue;
        }

        const previous = tidied.at(-1);
        if (hasGap && previous !== undefined) {
            const gap: InlinePieceType = {
                kind: breaks > 0 ? "break" : "space",
                text: " ",
                marks: previous.marks & piece.marks,
                link: previous.link === piece.link ? piece.link : undefined,
            };
            for (let i = 0; i < Math.max(1, breaks); i += 1) tidied.push(gap);
        }

        const isJoined =
            !hasGap &&
            previous !== undefined &&
            piece.kind !== "image" &&
            previous.kind === piece.kind &&
            previous.marks === piece.marks &&
            previous.link === piece.link;
        if (isJoined) previous.text += piece.text;
        else tidied.push(piece);

        hasGap = false;
        breaks = 0;
    }

    return tidied;
}

/** Adds the pieces of `nodes` to `pieces`. */
function collectPieces(
    nodes: HtmlNodeType[],
    context: RenderContextType,
    around: SurroundingsType,
    pieces: InlinePieceType[],
): void {
    for (const node of nodes) {
        if (node.type === "text") {
            collectText(node.text, around, pieces);
            continue;
        }
        if (node.type !== "element") continue;
        const { name, children } = node;
        if (context.ignoredTags.has(name)) continue;
        if (name === "br") {
            pieces.push({ kind: "break", text: "", ...around });
        } else if (name === "img") {
            collectImage(node, context, around, pieces);
        } else if (codeElements.has(name)) {
            collectCode(children, context, around, pieces);
        } else if (name === "a") {
            const link = readLink(node, context) ?? around.link;
            collectPieces(children, context, { ...around, link }, pieces);
        } else {
            const marks = around.marks | (elementMarks.get(name) ?? 0);
            // A block that ends up in a line, such as in a cell, is set apart.
            const isBlock = blockElements.has(name);
            if (isBlock) pieces.push({ kind: "space", text: " ", ...around });
            collectPieces(children, context, { ...around, marks }, pieces);
            if (isBlock) pieces.push({ kind: "space", text: " ", ...around });
        }
    }
}

/** Adds text as words and the spaces between them. */
function collectText(
    text: string,
    around: SurroundingsType,
    pieces: InlinePieceType[],
): void {
    for (const part of text.split(/([\t\n\f\r ]+)/)) {
        if (part === "") continue;
        // A part that is only non-breaking spaces would leave a line empty.
        const kind = part.trim() === "" ? "space" : "text";
        pieces.push({ kind, text: part, ...around });
    }
}

/** Adds the code of an element, with the links inside it. */
function collectCode(
    nodes: HtmlNodeType[],
    context: RenderContextType,
    around: SurroundingsType,
    pieces: InlinePieceType[],
): void {
    for (const node of nodes) {
        if (node.type === "element") {
            if (context.ignoredTags.has(node.name)) continue;
            if (node.name === "br") {
                pieces.push({ kind: "break", text: "", ...around });
                continue;
            }
            if (node.name === "img") {
                collectImage(node, context, around, pieces);
                continue;
            }

            const link =
                node.name === "a"
                    ? (readLink(node, context) ?? around.link)
                    : around.link;
            collectCode(node.children, context, { ...around, link }, pieces);
            continue;
        }
        if (node.type !== "text") continue;
        const text = node.text.replaceAll(/[\t\n\f\r ]+/g, " ");
        const code = text.slice(
            text.startsWith(" ") ? 1 : 0,
            text.endsWith(" ") && text.length > 1 ? -1 : text.length,
        );
        if (text.startsWith(" ")) {
            pieces.push({ kind: "space", text: " ", ...around });
        }
        if (code !== "") pieces.push({ kind: "code", text: code, ...around });
        if (text.endsWith(" ")) {
            pieces.push({ kind: "space", text: " ", ...around });
        }
    }
}

/** Adds an image, or its alternative text. */
function collectImage(
    element: HtmlElementNodeType,
    context: RenderContextType,
    around: SurroundingsType,
    pieces: InlinePieceType[],
): void {
    if (!context.includeImages) return;
    const alt = (element.attributes.alt ?? "").replaceAll(/\s+/g, " ");
    const url = readUrl(element.attributes.src, context);
    if (url === undefined) {
        collectText(alt, around, pieces);
        return;
    }

    const text = `![${escapeText(alt, alt.split("~", 3).length > 2)}](${url}${writeTitle(element)})`;
    pieces.push({ kind: "image", text, ...around });
}

/** The link of an `a` element, or `undefined` when its address is left out. */
function readLink(
    element: HtmlElementNodeType,
    context: RenderContextType,
): InlineLinkType | undefined {
    const url = readUrl(element.attributes.href, context);

    return url === undefined
        ? undefined
        : { target: `${url}${writeTitle(element)}` };
}

/**
 * The address ready for a link, resolved against the base, or `undefined`
 * when it is empty or could run script or hold data.
 */
function readUrl(
    value: string | undefined,
    context: RenderContextType,
): string | undefined {
    let url = value?.trim() ?? "";
    const scheme = getUrlScheme(url) ?? "";
    if (url === "" || /^(?:javascript|vbscript|data)$/.test(scheme)) {
        return undefined;
    }

    try {
        if (context.baseUrl !== undefined) {
            const full = new URL(url, context.baseUrl).href;
            const added = full.length - url.length - freeBaseLength;
            // A very long base over very many links stops being written.
            if (context.budget.take(Math.max(0, added))) url = full;
        }
    } catch {
        // An address that `URL` rejects stays as written.
    }

    return writeDestination(url);
}

/** An address ready to stand between the `(` and `)` of a link. */
function writeDestination(url: string): string {
    const encoded = url.replaceAll(/[\s<>\\`]/g, (character) =>
        encodeURIComponent(character),
    );

    // Markdown decodes a character reference, which could name a scheme.
    return encodeUnpairedParentheses(encoded).replaceAll(
        /&(?=#?[a-z\d]+;)/gi,
        "&amp;",
    );
}

/** The title part of a link or an image. */
function writeTitle(element: HtmlElementNodeType): string {
    const title = (element.attributes.title ?? "").replaceAll(/\s+/g, " ");

    return title === ""
        ? ""
        : ` "${title.replaceAll(/["\\`]|&(?=#?[a-z\d]+;)/gi, "\\$&")}"`;
}

/**
 * The characters `escapeText` puts a `\` before: a `\` that would escape, the
 * start of code, a label, a tag or a character reference, `*`, `_`, and `~` in
 * a pair.
 */
const escapeExpression =
    /\\(?=[!-/:-@[-`{-~\s]|$)|[`[\]]|<(?=[a-z/!?]|$|[^\s<>@]*@)|&(?=#?[a-z0-9]+;)|~(?=~)|(?<=~)~|(?<! )\*|\*(?! )|(?<![\p{L}\p{N}])_(?! )|(?<! )_(?![\p{L}\p{N}])/giu;

/** The same with every `~`, for text that holds more than one. */
const pairedEscapeExpression = /* @__PURE__ */ (() =>
    new RegExp(`~|${escapeExpression.source}`, escapeExpression.flags))();

const spaceExpression = /\s/g;

/** Where an address starts that GitHub links, before its `.` or `:`. */
export const addressStartExpression: RegExp =
    /(?<![a-z\d])www(?=\.)|(?<![a-z])(?:https?|ftp)(?=:\/\/)/gi;

/** A character outside ASCII, which GitHub takes into a `www.` address. */
const foreignExpression = /[^\0-\x7f]/g;

/**
 * Escapes only what could be read as Markdown where it stands, so
 * `snake_case`, `2 * 3` and `(a)` stay. A single `~` is escaped with
 * `isTildePaired`, when another one could pair with it. Line starts are
 * escaped later.
 */
export function escapeText(text: string, isTildePaired = false): string {
    return text.replaceAll(
        isTildePaired ? pairedEscapeExpression : escapeExpression,
        "\\$&",
    );
}

/**
 * `escapeText` for text in which no address is written as a link. A `<` that
 * may run into what follows is escaped too, and so is the `.` or `:` of an
 * address start when an escaped `<`, `[`, `]`, `*`, `~`, `\` or backtick comes later
 * in its unbroken run, or when the run may go on into what follows: GitHub
 * could link the run up to that character, taking the `\` in and so freeing it.
 */
export function escapePlainText(
    text: string,
    isTildePaired: boolean,
    isFollowed: boolean,
): string {
    let escaped = escapeText(text, isTildePaired);
    // What follows may complete an email autolink, as in `<=` before `@a>`.
    if (isFollowed) {
        escaped = escaped.replace(/(?<!\\)<(?=[^\s<>@\\]*$)/, "\\<");
    }

    return escaped.replaceAll(/\S+/g, (run: string, offset: number) => {
        const isOpen = isFollowed && offset + run.length === escaped.length;

        const end = isOpen
            ? run.length
            : (/^\S*\\[<[\]`*~\\]/.exec(run)?.[0].length ?? 0);

        return run.replaceAll(addressStartExpression, (start, at: number) =>
            at < end ? `${start}\\` : start,
        );
    });
}

/**
 * An `http` or `https` address, a `www.` one, or an email address. An email
 * starts only where its run of characters does, which keeps the scan linear.
 */
const bareAddressExpression = /* @__PURE__ */ (() =>
    new RegExp(
        `${textAddressSource}|${/(?<![\w.+%&'*~-])[\w.+%&'*~-]+@(?:[a-z\d]+(?:-+[a-z\d]+)*\.)+[a-z]{2,}(?![\w-])/.source}`,
        "giu",
    ))();

/** Punctuation that ends a sentence or a mark and not an address. */
const trailingExpression = /* @__PURE__ */ (() =>
    new RegExp(`^[${addressPunctuation}*~]$`))();

/**
 * Escapes text that is not in a link, and writes each bare address so that it
 * links to itself: `<…>` around an `http`, `https` or email address, and a
 * link for a `www.` address that would need an escape or take in what is
 * written after it. With `isFollowed`, something other than a space stands
 * behind the text.
 */
export function writeText(
    text: string,
    isTildePaired: boolean,
    isFollowed: boolean,
): string {
    let written = "";
    let copied = 0;
    // Of the unbroken run read last: where it ends, its last escape and its
    // last character outside ASCII.
    let runEnd = -1;
    let lastEscape = -1;
    let lastForeign = -1;
    for (const match of text.matchAll(bareAddressExpression)) {
        const address = trimAddress(match[0]);
        const isWeb = /^https?:/i.test(address);
        const isWww = !isWeb && /^www\./i.test(address);
        // Marks in front of an email are not part of it.
        const lead = isWeb || isWww ? 0 : /^['*~]*/.exec(address)![0].length;
        const found = address.slice(lead);
        const start = match.index + lead;
        // Trimming can cut a match to less than an address, as `www.)` to `www`.
        const isEmail = !isWeb && !isWww;
        if (
            /^https?:\/\/$/i.test(found) ||
            (isEmail && (!found.includes("@") || found.startsWith("@")))
        ) {
            continue;
        }

        const escaped = escapeText(found, isTildePaired);
        const end = start + found.length;
        if (isWww && escaped === found) {
            // A bare address reaches to the next space, over any escape. Each
            // run is read once, however many addresses it holds.
            if (end > runEnd) {
                spaceExpression.lastIndex = end;
                runEnd = spaceExpression.exec(text)?.index ?? text.length;
                const rest = text.slice(start, runEnd);
                lastEscape = -1;
                for (const { index } of rest.matchAll(
                    isTildePaired ? pairedEscapeExpression : escapeExpression,
                )) {
                    lastEscape = start + index;
                }

                lastForeign = -1;
                for (const { index } of rest.matchAll(foreignExpression)) {
                    lastForeign = start + index;
                }
            }

            // A `~` after it is escaped later, at the edge of struck text.
            const isOpen =
                (isFollowed && runEnd === text.length) ||
                text.charAt(end) === "~";
            if (lastEscape < start && lastForeign < end && !isOpen) continue;
        }

        const between = escapePlainText(
            text.slice(copied, start),
            isTildePaired,
            false,
        );
        // `!` in front of a link would make it an image.
        written +=
            isWww && between.endsWith("!")
                ? `${between.slice(0, -1)}\\!`
                : between;
        written += isWww
            ? `[${escaped}](http://${writeDestination(found)})`
            : `<${found}>`;
        copied = end;
    }

    const rest = text.slice(copied);

    return written + escapePlainText(rest, isTildePaired, isFollowed);
}

/**
 * The address without the punctuation after it, and without a `)` or `]`
 * that has no partner inside it.
 */
function trimAddress(address: string): string {
    const open = { ")": 0, "]": 0 };
    for (const character of address) {
        if (character === "(") open[")"] -= 1;
        else if (character === "[") open["]"] -= 1;
        else if (character === ")" || character === "]") open[character] += 1;
    }

    let end = address.length;
    for (; end > 0; end -= 1) {
        const last = address.charAt(end - 1);
        if ((last === ")" || last === "]") && open[last] > 0) open[last] -= 1;
        else if (!trailingExpression.test(last)) break;
    }

    return address.slice(0, end);
}
