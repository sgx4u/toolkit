import type { RedactionRangeType } from "../types/redaction.type.js";

/**
 * Returns the part of a shape match that is a real value, if any. `before` is
 * the character in front of the match.
 */
export type ConfirmType = (
    value: string,
    before: string,
) => RedactionRangeType | undefined;

/**
 * Every confirmed match of `shape`. After a match that is not confirmed, the
 * search goes on one character later, so a value inside it is still found.
 * With `isOverlapping`, it does so after a confirmed match too. `shape` is
 * global, and `confirm` does not search with it.
 */
export function findShapes(
    text: string,
    shape: RegExp,
    confirm: ConfirmType,
    isOverlapping = false,
): RedactionRangeType[] {
    const ranges: RedactionRangeType[] = [];
    shape.lastIndex = 0;
    let match = shape.exec(text);
    while (match !== null) {
        const found = confirm(match[0], text.charAt(match.index - 1));
        if (found === undefined) {
            shape.lastIndex = match.index + 1;
        } else {
            ranges.push({
                start: match.index + found.start,
                end: match.index + found.end,
            });
            shape.lastIndex = match.index + (isOverlapping ? 1 : found.end);
        }

        match = shape.exec(text);
    }

    return ranges;
}

/** Confirms a match only as a whole. */
export function confirmWhole(
    isValid: (value: string) => boolean,
): (value: string) => RedactionRangeType | undefined {
    return (value) =>
        isValid(value) ? { start: 0, end: value.length } : undefined;
}
