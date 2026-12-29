import { toCount } from "../utils/count.util.js";
import {
    measureDisplayWidth,
    splitDisplayPieces,
} from "../utils/display-width.util.js";
import type { DisplayPieceType } from "../utils/display-width.util.js";
import type { TruncateToDisplayWidthArgumentsType } from "./truncate-to-display-width.type.js";

/**
 * Shortens `text` so its display width is at most `maximumWidth`.
 *
 * The call takes one arguments object. Width follows `getDisplayWidth`. A
 * grapheme is never split. A grapheme wider than the budget is left off the
 * result. An ANSI escape takes no columns and is kept or dropped whole. A
 * colour, style or terminal hyperlink that starts in the part cut out is
 * started again before the text kept after the cut. When the cut removes a
 * colour or style code and one is still on at the end, a reset is added there,
 * so it does not run on. A terminal hyperlink (OSC 8) whose end is cut is
 * closed the same way. The default omission is the ellipsis. `NaN` and a
 * negative width are `0`, and a fraction is cut to a whole number. Nothing
 * throws and no input is mutated.
 *
 * @example
 * truncateToDisplayWidth({ text: "hello world", maximumWidth: 6 }) // "hello…"
 * truncateToDisplayWidth({ text: "あいう", maximumWidth: 3 }) // "あ…"
 * truncateToDisplayWidth({ text: "hi", maximumWidth: 5 }) // "hi"
 * @see {@link getDisplayWidth} Counts the columns of text.
 * @see {@link truncate} Shortens text to a unit length.
 * @see {@link truncateToBytes} Shortens text to a UTF-8 byte budget.
 */
export function truncateToDisplayWidth({
    text,
    maximumWidth,
    omission = "\u2026",
    location = "end",
}: TruncateToDisplayWidthArgumentsType): string {
    const limit = toCount(maximumWidth);
    if (measureDisplayWidth(text) <= limit) return text;

    const pieces = splitDisplayPieces(text);
    const omissionPieces = splitDisplayPieces(omission);
    const omissionWidth = totalWidth(omissionPieces);
    if (omissionWidth >= limit) {
        const kept = piecesThatFit(omissionPieces, limit);

        return closeOpenCodes(
            joinPieces(kept),
            omissionPieces.slice(kept.length),
        );
    }

    const budget = limit - omissionWidth;
    if (location === "end") {
        const kept = piecesThatFit(pieces, budget);

        return closeOpenCodes(
            joinPieces(kept) + omission,
            pieces.slice(kept.length),
        );
    }

    const head =
        location === "middle"
            ? piecesThatFit(pieces, Math.ceil(budget / 2))
            : [];
    const tail = piecesThatFit(
        pieces.slice(head.length).reverse(),
        budget - totalWidth(head),
    ).reverse();

    const dropped = pieces.slice(head.length, pieces.length - tail.length);

    return closeOpenCodes(
        joinPieces(head) +
            omission +
            reopenCodes(dropped, head.length > 0) +
            joinPieces(tail),
        dropped,
    );
}

/** Adds up the columns of `pieces`. */
function totalWidth(pieces: readonly DisplayPieceType[]): number {
    let total = 0;
    for (const piece of pieces) total += piece.width;

    return total;
}

/** Takes pieces from the start while their width stays within `budget`. */
function piecesThatFit(
    pieces: readonly DisplayPieceType[],
    budget: number,
): DisplayPieceType[] {
    let width = 0;
    let end = 0;
    for (const piece of pieces) {
        width += piece.width;
        if (width > budget) break;

        end += 1;
    }

    return pieces.slice(0, end);
}

/**
 * Ends what `result` leaves open when the code that could have ended it is
 * among the pieces that were cut out: a colour or style, and a hyperlink.
 */
function closeOpenCodes(
    result: string,
    dropped: readonly DisplayPieceType[],
): string {
    const codes = splitDisplayPieces(result)
        .filter((piece) => piece.isEscape)
        .map((piece) => piece.text);
    let closed = result;

    const style = codes
        .filter((code) => /^\[[\d;:]*m$/u.test(code.slice(1)))
        .at(-1);
    const isStyleOpen = style !== undefined && !isStyleReset(style);
    if (isStyleOpen && dropped.some(isStyleCode)) closed += "\u001B[0m";

    const link = codes.filter((code) => code.startsWith("\u001B]8;")).at(-1);
    const isLinkOpen = link !== undefined && isLinkStart(link);
    if (isLinkOpen && dropped.some(isLinkCode)) {
        closed += "\u001B]8;;\u001B\\";
    }

    return closed;
}

/** Puts `pieces` back into one string. */
function joinPieces(pieces: readonly DisplayPieceType[]): string {
    return pieces.map((piece) => piece.text).join("");
}

/**
 * The codes among the cut pieces that still apply to the text after them.
 * A code that ends a style or link matters only when text is kept before the
 * cut.
 */
function reopenCodes(
    dropped: readonly DisplayPieceType[],
    keepsHead: boolean,
): string {
    let styles: string[] = [];
    let link = "";
    for (const piece of dropped) {
        if (isStyleCode(piece)) {
            if (!isStyleReset(piece.text)) styles.push(piece.text);
            else styles = keepsHead ? [piece.text] : [];
        } else if (isLinkCode(piece)) {
            link = keepsHead || isLinkStart(piece.text) ? piece.text : "";
        }
    }

    return styles.join("") + link;
}

/** Whether a style code ends every colour and style. */
function isStyleReset(code: string): boolean {
    return /\[0?m$/u.test(code);
}

/** Whether `piece` is a code that sets or ends a colour or style. */
function isStyleCode(piece: DisplayPieceType): boolean {
    return piece.isEscape && piece.text.endsWith("m");
}

/**
 * Whether a link code starts a link. A link code is
 * `ESC ] 8 ; parameters ; address`, then BEL or ESC \, and the code that ends a
 * link has no address.
 */
function isLinkStart(code: string): boolean {
    return !["\u0007", "\u001B"].includes(code[code.indexOf(";", 4) + 1]!);
}

/** Whether `piece` is a code that starts or ends a hyperlink. */
function isLinkCode(piece: DisplayPieceType): boolean {
    return piece.isEscape && piece.text.startsWith("\u001B]8;");
}
