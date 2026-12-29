import { unspacedWordExpression } from "../constants/unspaced-word.constant.js";
import { findEmailSpans } from "./email-address.util.js";
import { findWebRuns } from "./web-address.util.js";
import type { WebRunType } from "./web-address.util.js";

const tagCharacterExpression = /^[\p{L}\p{M}\p{N}_]$/u;
const leadingMarkExpression = /^\p{M}/u;
const hashtagBlockerExpression = /[\p{Script=Latin}\p{N}_&]\p{M}*$/u;
// The `+` is needed: V8 misses a character above U+FFFF in a class right before
// `$`.
const mentionBlockerExpression = /[\p{L}\p{M}\p{N}_.+-]+$/u;
const domainRestExpression = /^[.-][\p{L}\p{N}]/u;

/** What an address found in text is. */
export type AddressKindType = "url" | "email" | "mention" | "hashtag";

/** A half-open span of one address, in UTF-16 code units. */
export type AddressType = {
    /** What the address is. */
    kind: AddressKindType;
    /** Index of the first code unit. */
    start: number;
    /** Index after the last code unit. */
    end: number;
};

/** A span that no hashtag or mention reaches into. */
type SpanType = { start: number; end: number };

/**
 * Finds the addresses of the given kinds, in order and without overlap.
 *
 * One scan decides for every kind, whatever `kinds` asks for: a web address
 * comes first, then an email address outside it, then hashtags and mentions
 * outside both. So `#install` in a URL is never a hashtag.
 *
 * @example
 * findAddresses("@ada a@b.co", ["mention"]) // [{ kind: "mention", start: 0, end: 4 }]
 */
export function findAddresses(
    text: string,
    kinds: readonly AddressKindType[],
): AddressType[] {
    const runs = findWebRuns(text);
    const emails = findEmailsOutside(text, runs);
    const tags =
        kinds.includes("mention") || kinds.includes("hashtag")
            ? findTags(text, mergeSpans(runs, emails))
            : [];
    const all: AddressType[] = tags;
    for (const run of runs) {
        if (run.isAddress) {
            all.push({ kind: "url", start: run.start, end: run.end });
        }
    }
    for (const email of emails) all.push({ kind: "email", ...email });

    return all
        .filter((address) => kinds.includes(address.kind))
        .sort((first, second) => first.start - second.start);
}

/** The email addresses that do not touch a web run. */
function findEmailsOutside(
    text: string,
    runs: readonly WebRunType[],
): SpanType[] {
    let next = 0;

    return findEmailSpans(text).filter((email) => {
        while ((runs[next]?.end ?? Infinity) <= email.start) next += 1;

        return (runs[next]?.start ?? Infinity) >= email.end;
    });
}

/** Both lists of spans, in order. */
function mergeSpans(
    first: readonly SpanType[],
    second: readonly SpanType[],
): SpanType[] {
    return [...first, ...second].sort(
        (left, right) => left.start - right.start,
    );
}

/** The hashtags and mentions outside the claimed spans. */
function findTags(text: string, claimed: readonly SpanType[]): AddressType[] {
    const tags: AddressType[] = [];
    let next = 0;
    let index = 0;
    while (index < text.length) {
        const span = claimed[next];
        if (span !== undefined && index >= span.start) {
            index = Math.max(index, span.end);
            next += 1;
            continue;
        }

        const kind = readTagKind(text, index, tags.at(-1));
        if (kind === undefined) {
            index += 1;
            continue;
        }

        const end = findTagEnd(text, index + 1, span?.start ?? text.length);
        if (end > index + 1) tags.push({ kind, start: index, end });
        index = end;
    }

    return tags;
}

/**
 * The kind of tag whose sign is at `index`. A second `#` starts no hashtag.
 * Neither does a `#` after a Latin word, a number, `_` or `&`, unless that
 * ends another hashtag, as in `#one#two`. An `@` after a word starts no
 * mention, unless the word is Chinese, Japanese or Korean and no domain follows.
 */
function readTagKind(
    text: string,
    index: number,
    previous: AddressType | undefined,
): "hashtag" | "mention" | undefined {
    const sign = text.charAt(index);
    const before = text.slice(Math.max(0, index - 2), index);
    if (sign === "#") {
        const isChained =
            previous?.kind === "hashtag" && previous.end === index;
        const isBlocked =
            before.endsWith("#") ||
            (!isChained && hashtagBlockerExpression.test(before));

        return isBlocked ? undefined : "hashtag";
    }
    if (sign !== "@") return undefined;

    const isBlocked =
        mentionBlockerExpression.test(before) &&
        (!unspacedWordExpression.test(before) || startsDomain(text, index + 1));

    return isBlocked ? undefined : "mention";
}

/** Whether the name at `start` goes on as a domain does, as in `a.com`. */
function startsDomain(text: string, start: number): boolean {
    const end = findTagEnd(text, start, text.length);

    return domainRestExpression.test(text.slice(end, end + 3));
}

/**
 * Index after the letters, marks, digits and underscores from `start`. A mark
 * at `start` belongs to the sign before it, as in the keycap emoji `#️⃣`, and
 * starts no tag.
 */
function findTagEnd(text: string, start: number, limit: number): number {
    if (leadingMarkExpression.test(text.slice(start, start + 2))) return start;

    let end = start;
    while (end < limit) {
        const character = String.fromCodePoint(text.codePointAt(end) as number);
        if (tagCharacterExpression.test(character)) end += character.length;
        else if (end > start && joinsTag(text, end, limit)) end += 1;
        else break;
    }

    return end;
}

/**
 * Whether the character at `index` is a zero-width joiner or non-joiner
 * inside a word, as Persian and Sinhala write them.
 */
function joinsTag(text: string, index: number, limit: number): boolean {
    const joiner = text.charAt(index);
    if (joiner !== "\u200c" && joiner !== "\u200d") return false;
    if (index + 1 >= limit) return false;
    const next = String.fromCodePoint(text.codePointAt(index + 1) as number);

    return tagCharacterExpression.test(next);
}
