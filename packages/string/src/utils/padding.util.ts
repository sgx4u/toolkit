import { maximumGeneratedLength } from "../constants/limits.constant.js";
import type {
    PaddingUnitType,
    StringUnitType,
} from "../types/string-unit.type.js";
import { toCount } from "./count.util.js";
import {
    measureDisplayWidth,
    splitDisplayPieces,
} from "./display-width.util.js";
import { splitIntoUnits } from "./units.util.js";

/** Where the original text sits after padding. */
export type PadAlignType = "start" | "end" | "center";

/**
 * Pads `text` out to `maximumLength` units.
 *
 * A string that is already long enough is returned unchanged. An empty
 * `padString` leaves `text` unchanged. The padding is at most
 * `maximumGeneratedLength` code units, and `text` is never cut.
 */
export function padToLength(
    text: string,
    maximumLength: number,
    padString: string,
    align: PadAlignType,
    unit: PaddingUnitType,
): string {
    const target = toCount(maximumLength);
    if (unit === "column") return padToWidth(text, target, padString, align);

    const units = splitIntoUnits(text, unit);
    if (units.length >= target) return text;

    const deficit = target - units.length;
    const padding = repeatPad(padString, deficit, unit);
    if (align === "end") return text + padding;
    if (align === "start") return padding + text;

    const paddingUnits = splitIntoUnits(padding, unit);
    const startCount = Math.floor(paddingUnits.length / 2);

    return (
        paddingUnits.slice(0, startCount).join("") +
        text +
        paddingUnits.slice(startCount).join("")
    );
}

/** Pads `text` out to `width` columns of a fixed-width font. */
function padToWidth(
    text: string,
    width: number,
    padString: string,
    align: PadAlignType,
): string {
    const deficit = width - measureDisplayWidth(text);
    if (deficit <= 0) return text;

    let startWidth = 0;
    if (align === "start") startWidth = deficit;
    if (align === "center") startWidth = Math.floor(deficit / 2);
    // Two sides share the limit.
    const limit =
        align === "center"
            ? maximumGeneratedLength / 2
            : maximumGeneratedLength;

    return (
        repeatToWidth(padString, startWidth, limit) +
        text +
        repeatToWidth(padString, deficit - startWidth, limit)
    );
}

/**
 * Repeats `padString` over at most `width` columns and `limit` code units, in
 * whole pieces.
 */
function repeatToWidth(
    padString: string,
    width: number,
    limit: number,
): string {
    const padWidth = measureDisplayWidth(padString);
    if (padWidth === 0) return "";

    const room = Math.floor(limit / padString.length);
    const copies = Math.floor(width / padWidth);
    let padding = padString.repeat(Math.min(copies, room));
    let left = width % padWidth;
    if (left === 0 || copies >= room) return padding;

    for (const piece of splitDisplayPieces(padString)) {
        left -= piece.width;
        // The codes after the cut stay, so a style that starts also ends.
        if (piece.isEscape || left >= 0) padding += piece.text;
    }

    return padding;
}

/**
 * Repeats `padString` until it covers `count` units, then slices it.
 *
 * The result is at most `maximumGeneratedLength` code units and ends on a
 * whole unit, so the limit splits no character.
 */
export function repeatPad(
    padString: string,
    count: number,
    unit: StringUnitType,
): string {
    const padUnits = splitIntoUnits(padString, unit);
    if (padUnits.length === 0) return "";

    const copies = Math.floor(count / padUnits.length);
    const room = Math.floor(maximumGeneratedLength / padString.length);
    let padding = padString.repeat(Math.min(copies, room));
    const tail =
        copies > room ? padUnits : padUnits.slice(0, count % padUnits.length);
    for (const padUnit of tail) {
        if (padding.length + padUnit.length > maximumGeneratedLength) break;
        padding += padUnit;
    }

    return padding;
}
