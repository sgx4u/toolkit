import { topLevelLabelExpression } from "../constants/domain.constant.js";
import { unspacedWordExpression } from "../constants/unspaced-word.constant.js";
import { countUnits } from "./units.util.js";

const maximumAddressLength = 254;
const maximumLocalLength = 64;
const maximumLabelLength = 63;
const localCharacterExpression = /^[\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~.-]$/u;
// Runs joined by dots. A combining mark follows another character of its run.
const localPartExpression =
    /^[\p{L}\p{N}!#$%&'*+/=?^_`{|}~-][\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~-]*(?:\.[\p{L}\p{N}!#$%&'*+/=?^_`{|}~-][\p{L}\p{M}\p{N}!#$%&'*+/=?^_`{|}~-]*)*$/u;
const letterOrNumberExpression = /^[\p{L}\p{N}]$/u;
const domainCharacterExpression = /^[a-z0-9.-]$/i;

/** A half-open span of one email address, in UTF-16 code units. */
export type EmailSpanType = {
    /** Index of the first code unit. */
    start: number;
    /** Index after the last code unit. */
    end: number;
};

/**
 * Finds the email addresses of `text`, in order and without overlap.
 *
 * An address whose domain goes on with letters that cannot be in it, as
 * `ün.de` does after `ada@web.gr`, is left out rather than cut short.
 *
 * @example
 * findEmailSpans("a@b.co!") // [{ start: 0, end: 6 }]
 */
export function findEmailSpans(text: string): EmailSpanType[] {
    const spans: EmailSpanType[] = [];
    const findClosingMark = createClosingMarkFinder(text);
    let previousEnd = 0;
    let atIndex = text.indexOf("@");
    while (atIndex !== -1) {
        const localStart = findLocalPartStart({
            text,
            atIndex,
            minimum: previousEnd,
        });
        const end = findDomainEnd({ text, atIndex });
        const start = skipOpeningMarks({
            text,
            start: localStart,
            atIndex,
            end,
            findClosingMark,
        });
        if (matchesEmail(text.slice(start, end)) && !isCutShort(text, end)) {
            spans.push({ start, end });
        }

        previousEnd = end;
        atIndex = text.indexOf("@", end);
    }

    return spans;
}

/**
 * Gives a function that says whether a `*` or `_` closes at or after an
 * index on the same line: one that follows a visible character and that no
 * letter or number follows. The indexes it is asked for only grow, and each
 * answer is kept until they pass it, so the text is read once for each mark.
 */
function createClosingMarkFinder(
    text: string,
): (mark: string, from: number) => boolean {
    const found = new Map<string, { at: number; isClosing: boolean }>();

    return (mark, from) => {
        let last = found.get(mark);
        if (last === undefined || last.at < from) {
            last = readToClosingMark(text, mark, from);
            found.set(mark, last);
        }

        return last.isClosing;
    };
}

/**
 * Index where the local part before `atIndex` starts. A Chinese, Japanese or
 * Korean word that touches a letter or number of another script ends before it.
 */
function findLocalPartStart({
    text,
    atIndex,
    minimum,
}: {
    text: string;
    atIndex: number;
    minimum: number;
}): number {
    let start = atIndex;
    let next = "";
    while (start > minimum) {
        const character = Array.from(
            text.slice(Math.max(minimum, start - 2), start),
        ).at(-1) as string;
        if (!localCharacterExpression.test(character)) break;
        if (
            unspacedWordExpression.test(character) &&
            letterOrNumberExpression.test(next) &&
            !unspacedWordExpression.test(next)
        ) {
            break;
        }

        start -= character.length;
        next = character;
    }

    return start;
}

/**
 * Index after the domain that follows `atIndex`, without trailing dots
 * and hyphens. Two dots end it, and so do two hyphens after a top-level label
 * of letters, as text often follows an address with `...` or `--`.
 */
function findDomainEnd({
    text,
    atIndex,
}: {
    text: string;
    atIndex: number;
}): number {
    let end = atIndex + 1;
    while (domainCharacterExpression.test(text.charAt(end))) end += 1;
    const doubleDot = text.slice(atIndex + 1, end).indexOf("..");
    if (doubleDot !== -1) end = atIndex + 1 + doubleDot;
    while (end > atIndex + 1 && isDotOrHyphen(text.charAt(end - 1))) end -= 1;

    return findDashEnd(text, atIndex, end);
}

/**
 * Index after the marks that wrap or open the address rather than belong to
 * it: quotes, dots, slashes, `{`, `|`, a run of `**`, `__` or `~~`, and one
 * `*` or `_` that closes later on the same line.
 */
function skipOpeningMarks({
    text,
    start,
    atIndex,
    end,
    findClosingMark,
}: {
    text: string;
    start: number;
    atIndex: number;
    end: number;
    findClosingMark: (mark: string, from: number) => boolean;
}): number {
    let index = start;
    while (index < atIndex) {
        const character = text.charAt(index);
        if ("'`./{|".includes(character)) {
            index += 1;
            continue;
        }
        if (!"*_~".includes(character)) break;

        let next = index + 1;
        while (text.charAt(next) === character) next += 1;
        const isRun = next > index + 1;
        if (!isRun && (character === "~" || !findClosingMark(character, end))) {
            break;
        }

        index = next;
    }

    return index;
}

/** Where the next closing `mark` or the end of the line is. */
function readToClosingMark(
    text: string,
    mark: string,
    from: number,
): { at: number; isClosing: boolean } {
    let at = from;
    for (; at < text.length; at += 1) {
        const character = text.charAt(at);
        if (character === "\n" || character === "\r") break;
        if (
            character === mark &&
            !/\s/u.test(text.charAt(at - 1)) &&
            !/^[\p{L}\p{N}]/u.test(text.slice(at + 1, at + 3))
        ) {
            return { at, isClosing: true };
        }
    }

    return { at, isClosing: false };
}

/** Whether `character` is a dot or a hyphen. */
function isDotOrHyphen(character: string): boolean {
    return character === "." || character === "-";
}

/** Where the domain ends when a dash follows its top-level label. */
function findDashEnd(text: string, atIndex: number, end: number): number {
    const domain = text.slice(atIndex + 1, end);
    const labelStart = domain.lastIndexOf(".") + 1;
    const dash = domain.indexOf("--", labelStart);
    if (labelStart === 0 || dash === -1) return end;

    // `xn--` starts a punycode label.
    const label = domain.slice(labelStart, dash);
    const isEnding = /^[a-z]{2,}$/iu.test(label) && !/^xn$/iu.test(label);

    return isEnding ? atIndex + 1 + dash : end;
}

/**
 * Whether `text` is one practical email address: a dotted local part of
 * letters, numbers and atom punctuation, an `@`, and an ASCII domain that
 * ends with a top-level label. The local part is at most 64 graphemes and
 * the address at most 254, so a letter, also a decomposed one, counts once.
 *
 * @example
 * matchesEmail("ada@example.com") // true
 * matchesEmail("ada@localhost") // false
 */
function matchesEmail(text: string): boolean {
    const atIndex = text.indexOf("@");
    const localPart = text.slice(0, atIndex);
    const domain = text.slice(atIndex + 1);
    const localLength = countUnits(localPart);
    if (localLength > maximumLocalLength) return false;
    if (localLength + 1 + domain.length > maximumAddressLength) return false;

    return localPartExpression.test(localPart) && matchesDomain(domain);
}

/**
 * Whether `domain` is ASCII hostname labels joined by dots, ending with a
 * top-level label. The address limit of 254 characters keeps the domain
 * within the 253 that DNS allows.
 */
function matchesDomain(domain: string): boolean {
    const labels = domain.split(".");
    const topLevel = labels.pop()!;

    return (
        labels.length > 0 &&
        labels.every(isHostnameLabel) &&
        topLevelLabelExpression.test(topLevel)
    );
}

/**
 * Whether `label` is 1 to 63 characters with no hyphen at either end. The
 * scan that finds the domain keeps only ASCII letters, digits, dots and
 * hyphens, so the characters between the ends need no check.
 */
function isHostnameLabel(label: string): boolean {
    if (label.length === 0 || label.length > maximumLabelLength) return false;

    return !label.startsWith("-") && !label.endsWith("-");
}

/**
 * Whether the domain of an address goes on at `end`. Other scripts may
 * follow at once, as in Korean text.
 */
function isCutShort(text: string, end: number): boolean {
    return /^(?:[.-]\p{L}|[\p{Script=Latin}\p{M}])/u.test(text.slice(end));
}
