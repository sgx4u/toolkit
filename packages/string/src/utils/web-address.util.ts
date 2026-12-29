import { topLevelLabelExpression } from "../constants/domain.constant.js";

const asciiHostExpression = /^[ -~]*$/u;
const droppedHostCharacterExpression =
    /%|(?!\u200c|\u200d)\p{Default_Ignorable_Code_Point}/u;
const portTailExpression = /:([^\]:]*)$/u;
const portShapeExpression = /^(?:0|[1-9]\d*)$/u;
const endingPunctuationExpression = /[。，！？；：、]/u;
const addressTriggerExpression = /:\/\/|www\./giu;
// Letters, digits and the marks a domain name holds, emoji domains included.
const labelCharacters = /* @__PURE__ */ (() =>
    String.raw`\p{L}\p{M}\p{N}\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}_%\u00b7\u30fb\uff0e\uff61\u200c\u200d-`)();
// What ends a host. Two dots do, as in `a.com...and`.
const hostEndExpression = /* @__PURE__ */ (() =>
    new RegExp(String.raw`\.\.|[^.${labelCharacters}]`, "gu"))();
// What ends a label: a dot, or what ends a host.
const labelEndExpression = /* @__PURE__ */ (() =>
    new RegExp(`[^${labelCharacters}]`, "gu"))();
const portExpression = /(?::\d+)?/y;
// Bounded, so a long run without spaces is still read in linear time.
const credentialsExpression = /[\p{L}\p{M}\p{N}._~%!$&'()*+,;=:-]{0,256}@/uy;
// A top-level domain written in ASCII from end to end.
const asciiEndingExpression = /^(?:xn--[a-z0-9-]+|[a-z]{2,})$/iu;
// Endings common enough to end a host even when a later label is in ASCII.
const commonEndingExpression = /^(?:com|net|org|edu|gov)$/iu;
// A top-level domain in ASCII that a letter or sign of another script follows.
const gluedTopLevelExpression =
    /^(?:xn--[a-z0-9-]+|[a-z]{2,})(?=[^\0-\x7f])(?![\p{Script=Latin}\p{M}])/iu;
// The `+` is needed: V8 misses a character above U+FFFF in a class right before
// `$`.
const joinedToWordExpression = /[\p{Script=Latin}\p{M}\p{N}_.@/-]+$/u;
const trailingPunctuationExpression = /[.,;:!?…'‘’“”«»‹›]/u;
const bracketPairs = [
    "()",
    "[]",
    "（）",
    "【】",
    "「」",
    "『』",
    "〈〉",
    "《》",
];

/** The most full reads of marked `www.` addresses in one unbroken run. */
const maximumMarkedReads = 4;

/** What reading one address told. */
type ReadAddressType = { end: number; isAddress: boolean; bodyEnd: number };

/**
 * What the last marked `www.` address that its marks did not close told
 * about the run it is in.
 */
type UnclosedRunType = {
    /** Index after the body that was read. */
    until: number;
    /** Where the address ended, when it was one. */
    end: number | undefined;
    /** How many addresses of this body were read. */
    reads: number;
};

/**
 * What one run of host characters gives every host that starts in it. The
 * indexes are in the whole text.
 */
type HostRunType = {
    /** Index after the last host character. */
    until: number;
    /** `until`, without an `http` or `https` that starts the next address. */
    end: number;
    /** `end`, without the `-`, `_` and `.` before it. */
    trimmedEnd: number;
    /** Where a host that no ending cuts short ends. */
    domainEnd: number;
    /** Whether the last label is a top-level domain written in ASCII. */
    isAsciiEnded: boolean;
};

/** A stretch of text that is written like a web address. */
export type WebRunType = {
    /** Index of the first code unit. */
    start: number;
    /** Index after the last code unit. */
    end: number;
    /** Whether it is a web address. Otherwise nothing inside it is read. */
    isAddress: boolean;
};

/**
 * Finds the stretches of `text` that are written like a web address, in
 * order and without overlap.
 *
 * An `http://`, `https://` or `www.` address that passes the URL rules has
 * `isAddress`. Any other run that holds `://`, such as
 * `ftp://ada@example.com` or `http://localhost`, is returned without it, so
 * that no address, hashtag or mention is read inside it.
 *
 * @example
 * findWebRuns("see www.a.com.") // [{ start: 4, end: 13, isAddress: true }]
 */
export function findWebRuns(text: string): WebRunType[] {
    const runs: WebRunType[] = [];
    const trigger = new RegExp(addressTriggerExpression);
    const countOpenBraces = createBraceCounter(text);
    const findHostEnd = createHostFinder(text);
    // A refused `www.` run is not read again from a `www.` inside it.
    let refusedUntil = 0;
    const unclosed: UnclosedRunType = { until: 0, end: undefined, reads: 0 };
    let match = trigger.exec(text);
    while (match !== null) {
        const at = match.index;
        if (match[0] === "://") {
            const run = readSchemeRun({
                text,
                at,
                countOpenBraces,
                findHostEnd,
            });
            runs.push(run.run);
            trigger.lastIndex = run.bodyEnd;
        } else if (at >= refusedUntil) {
            const found = readBareAddress({
                text,
                at,
                unclosed,
                countOpenBraces,
                findHostEnd,
            });
            if (found?.isAddress === true) {
                runs.push({ start: at, end: found.end, isAddress: true });
                trigger.lastIndex = found.bodyEnd;
            } else if (found !== undefined) {
                refusedUntil = found.bodyEnd;
            }
        }

        match = trigger.exec(text);
    }

    return runs;
}

/**
 * Gives a function that counts the `{` still open before an index. The
 * indexes it is asked for only grow, so the text is read once.
 */
function createBraceCounter(text: string): (index: number) => number {
    let cursor = 0;
    let depth = 0;

    return (index) => {
        for (; cursor < index; cursor += 1) {
            const character = text.charAt(cursor);
            if (character === "{") depth += 1;
            else if (character === "}" && depth > 0) depth -= 1;
        }

        return depth;
    };
}

/**
 * Gives a function that finds the index after the host and port at a host
 * start: the first character that cannot continue them. A hyphen or
 * underscore at the end is left out, and so is text of another script after
 * an ASCII top-level domain.
 *
 * Many `www.` can start in one run of host characters, so the run is read
 * once. The host starts it is asked for only grow.
 */
function createHostFinder(text: string): (hostStart: number) => number {
    let run: HostRunType | undefined;

    return (hostStart) => {
        if (run === undefined || hostStart >= run.until) {
            run = readHostRun(text, hostStart);
        }

        const length = measureDomain(text, hostStart, run);
        if (length < run.end) return length;

        portExpression.lastIndex = length;
        portExpression.exec(text);

        return portExpression.lastIndex;
    };
}

/** The run around the `://` at `at`, and where the scan goes on. */
function readSchemeRun({
    text,
    at,
    countOpenBraces,
    findHostEnd,
}: {
    text: string;
    at: number;
    countOpenBraces: (index: number) => number;
    findHostEnd: (hostStart: number) => number;
}): { run: WebRunType; bodyEnd: number } {
    const start = findProtocolStart(text, at);
    if (start === undefined) {
        const bodyEnd = findBodyEnd(text, at);

        return { run: { start: at, end: bodyEnd, isAddress: false }, bodyEnd };
    }

    const { end, isAddress, bodyEnd } = readAddress({
        text,
        start,
        hostStart: at + 3,
        matches: matchesUrl,
        openBraces: countOpenBraces(start),
        findHostEnd,
    });

    return { run: { start, end, isAddress }, bodyEnd };
}

/**
 * Reads the `www.` address at `at`. The result is `undefined` when it
 * continues a word. Marks around the whole address, as in `__www.a.com__`,
 * continue none.
 *
 * Many marked addresses that no marks close can share one long run. To stay
 * linear, a later one is read only when its closing marks are where the
 * last one ended, and only a few times.
 */
function readBareAddress({
    text,
    at,
    unclosed,
    countOpenBraces,
    findHostEnd,
}: {
    text: string;
    at: number;
    unclosed: UnclosedRunType;
    countOpenBraces: (index: number) => number;
    findHostEnd: (hostStart: number) => number;
}): ReadAddressType | undefined {
    const read = (): ReadAddressType =>
        readAddress({
            text,
            start: at,
            hostStart: at,
            matches: matchesBareWebAddress,
            openBraces: countOpenBraces(at),
            findHostEnd,
        });
    if (!isJoinedToWord(text, at)) return read();
    const marksStart = findOpeningMarks(text, at);
    if (isJoinedToWord(text, marksStart)) return undefined;

    const closing = text.slice(marksStart, at).split("").reverse().join("");
    const isKnown = at < unclosed.until;
    if (isKnown && !mayClose(text, closing, unclosed)) return undefined;
    const found = read();
    if (text.startsWith(closing, found.end)) return found;

    unclosed.reads = isKnown ? unclosed.reads + 1 : 1;
    unclosed.until = found.bodyEnd;
    unclosed.end = found.isAddress ? found.end : undefined;

    return undefined;
}

/**
 * Whether `address`, which starts with `www.`, is a web address once
 * `https://` is put before it. It has a name between `www` and the top-level
 * label, so `www.com` is refused.
 */
function matchesBareWebAddress(address: string): boolean {
    const host = address.split(/[/?#]/u, 1)[0] as string;

    return host.split(".").length >= 3 && matchesUrl(`https://${address}`);
}

/** Whether the `www.` at `at` continues a word, a host or a path. */
function isJoinedToWord(text: string, at: number): boolean {
    return joinedToWordExpression.test(text.slice(Math.max(0, at - 2), at));
}

/**
 * Where the run of `*`, `_` and `~~` that ends at `start` begins, as
 * Markdown writes bold, italic and struck text.
 */
function findOpeningMarks(text: string, start: number): number {
    let index = start;
    while (index > 0) {
        const last = text.charAt(index - 1);
        if (last === "*" || last === "_") index -= 1;
        else if (last === "~" && text.charAt(index - 2) === "~") index -= 2;
        else break;
    }

    return index;
}

/** Whether another marked address of an unclosed run is worth reading. */
function mayClose(
    text: string,
    closing: string,
    { end, reads }: UnclosedRunType,
): boolean {
    if (reads >= maximumMarkedReads) return false;
    if (end === undefined) return true;

    return (
        text.startsWith(closing, end) ||
        text.startsWith(closing, end - closing.length)
    );
}

/** Where the `http` or `https` before the `://` at `at` starts. */
function findProtocolStart(text: string, at: number): number | undefined {
    if (text.slice(Math.max(0, at - 5), at).toLowerCase() === "https") {
        return at - 5;
    }
    if (text.slice(Math.max(0, at - 4), at).toLowerCase() === "http") {
        return at - 4;
    }

    return undefined;
}

/**
 * Reads the address that starts at `start` and whose host starts at
 * `hostStart`. A refused one covers its whole body.
 */
function readAddress({
    text,
    start,
    hostStart,
    matches,
    openBraces,
    findHostEnd,
}: {
    text: string;
    start: number;
    hostStart: number;
    matches: (address: string) => boolean;
    openBraces: number;
    findHostEnd: (hostStart: number) => number;
}): ReadAddressType {
    const hostEnd = findHostEnd(hostStart);
    const bodyEnd = goesPastHost(text, hostStart, hostEnd)
        ? findBodyEnd(text, start)
        : hostEnd;
    const address = withoutClosingMarks({
        text,
        start,
        address: withoutTrailingPunctuation(
            text.slice(start, bodyEnd),
            openBraces,
        ),
        openBraces,
    });
    if (matches(address)) {
        return { end: start + address.length, isAddress: true, bodyEnd };
    }

    const refusedEnd = findBodyEnd(text, start);

    return { end: refusedEnd, isAddress: false, bodyEnd: refusedEnd };
}

/**
 * The run of host characters at `from`. The `http` or `https` of an address
 * that follows at once is not part of the host.
 */
function readHostRun(text: string, from: number): HostRunType {
    const until = findNext(hostEndExpression, text, from);
    let host = text.slice(from, until);
    if (text.startsWith("://", until)) host = host.replace(/https?$/iu, "");

    const end = from + host.length;
    let trimmedEnd = end;
    while (trimmedEnd > from && "-_.".includes(text.charAt(trimmedEnd - 1))) {
        trimmedEnd -= 1;
    }

    const tail = text.slice(trimmedEnd, end);
    const lastLabel = text.slice(from, trimmedEnd).split(".").at(-1) as string;

    return {
        until,
        end,
        trimmedEnd,
        domainEnd: tail.includes("-") || tail.includes("_") ? trimmedEnd : end,
        isAsciiEnded: asciiEndingExpression.test(lastLabel),
    };
}

/** Index of the first match at or after `from`, or the end of the text. */
function findNext(expression: RegExp, text: string, from: number): number {
    expression.lastIndex = from;

    return expression.exec(text)?.index ?? text.length;
}

/**
 * Index after the domain that starts at `hostStart` in the run.
 *
 * Other scripts written right after an ending such as `.com` are not part of
 * it, even when more dots follow. A label such as `abc中文` stays in a name
 * that ends in ASCII, as in `www.abc中文.com`. Labels are read only as far as
 * the ending that cuts the host short.
 */
function measureDomain(
    text: string,
    hostStart: number,
    { trimmedEnd, domainEnd, isAsciiEnded }: HostRunType,
): number {
    let labelStart = hostStart;
    while (labelStart < trimmedEnd) {
        const labelEnd = findNext(labelEndExpression, text, labelStart);
        const label = text.slice(labelStart, Math.min(labelEnd, trimmedEnd));
        const ending = gluedTopLevelExpression.exec(label)?.[0];
        const isEnd =
            labelStart > hostStart &&
            ending !== undefined &&
            (!isAsciiEnded || commonEndingExpression.test(ending));
        if (isEnd) return labelStart + ending.length;
        labelStart += label.length + 1;
    }

    return domainEnd;
}

/**
 * Whether the address goes on after its host and port: with a path, a query
 * or a fragment, or because what was read is the credentials, which are
 * refused as a whole. A domain with a dot that a comma or semicolon follows is
 * not read as credentials, so the address of `https://a.com,ada@b.com` ends
 * before the comma.
 */
function goesPastHost(
    text: string,
    hostStart: number,
    hostEnd: number,
): boolean {
    const next = text.charAt(hostEnd);
    if (next === "/" || next === "?" || next === "#") return true;
    const isListed = next === "," || next === ";";
    if (isListed && text.slice(hostStart, hostEnd).includes(".")) return false;
    credentialsExpression.lastIndex = hostStart;

    return credentialsExpression.test(text);
}

/**
 * Index after the body of the address that starts at `start`. A closing
 * bracket that the address did not open ends it, so the `](` of a Markdown
 * link is not part of it.
 */
function findBodyEnd(text: string, start: number): number {
    const openCounts = new Map<string, number>();
    let end = start;
    for (; end < text.length && isUrlBodyCharacter(text, end); end += 1) {
        const character = text.charAt(end);
        const pair = bracketPairs.find((each) => each.includes(character));
        if (pair === undefined) continue;

        const count = openCounts.get(pair) ?? 0;
        const isOpening = pair.startsWith(character);
        if (!isOpening && count === 0) break;
        openCounts.set(pair, isOpening ? count + 1 : count - 1);
    }

    return end;
}

/** Whether the character at `index` may continue a URL body. */
function isUrlBodyCharacter(text: string, index: number): boolean {
    const character = text.charAt(index);
    if (
        (character === "," || character === ";") &&
        startsAddress(text, index + 1)
    ) {
        return false;
    }

    if (character === "\u200c" || character === "\u200d") return true;

    const code = text.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
        const next = text.charCodeAt(index + 1);
        if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
        const previous = text.charCodeAt(index - 1);
        if (!(previous >= 0xd800 && previous <= 0xdbff)) return false;
    }

    if (/\s/u.test(character)) return false;
    if (/[\p{Cc}\p{Cf}]/u.test(character)) return false;
    if ('\\<>"`'.includes(character)) return false;
    if (endingPunctuationExpression.test(character)) return false;

    return true;
}

/** Whether `http://`, `https://` or `www.` starts at `index`. */
function startsAddress(text: string, index: number): boolean {
    return /^(?:https?:\/\/|www\.)/iu.test(text.slice(index, index + 8));
}

/**
 * Removes from the end of `address` the marks that close the ones right
 * before it, and then the punctuation they held.
 */
function withoutClosingMarks({
    text,
    start,
    address,
    openBraces,
}: {
    text: string;
    start: number;
    address: string;
    openBraces: number;
}): string {
    const marks = text.slice(findOpeningMarks(text, start), start);
    const closing = marks.split("").reverse().join("");
    if (closing === "" || !address.endsWith(closing)) return address;

    return withoutTrailingPunctuation(
        address.slice(0, -closing.length),
        openBraces,
    );
}

/**
 * Removes sentence marks, quotes and unmatched closing braces. A `}` is
 * removed only when it closes one of the `openBraces` before the address.
 */
function withoutTrailingPunctuation(
    candidate: string,
    openBraces: number,
): string {
    let surplusBraces = Math.min(
        countUnmatched(candidate, "{", "}"),
        openBraces,
    );
    let end = candidate.length;
    for (; end > 0; end -= 1) {
        const last = candidate.charAt(end - 1);
        if (last === "}" && surplusBraces > 0) surplusBraces -= 1;
        else if (!trailingPunctuationExpression.test(last)) break;
    }

    return candidate.slice(0, end);
}

/** How many more `close` than `open` characters `text` has. */
function countUnmatched(text: string, open: string, close: string): number {
    return text.split(close).length - text.split(open).length;
}

/**
 * Whether `text`, which starts with `http://` or `https://`, is a complete URL,
 * written as it should be, whose host is a domain name with a top-level label.
 * A URL with credentials, an IP host or `localhost` is refused.
 *
 * It holds no whitespace, control, backslash or lone surrogate, because the
 * scan stops at each of those.
 *
 * @example
 * matchesUrl("https://example.com/path") // true
 * matchesUrl("https://localhost") // false
 */
function matchesUrl(text: string): boolean {
    const authorityStart = text.indexOf("://") + 3;
    const authority = text.slice(authorityStart).split(/[/?#]/u, 1)[0]!;
    if (authority.includes("@")) return false;
    if (!URL.canParse(text)) return false;

    const { hostname } = new URL(text);

    return isHostAsWritten(authority, hostname) && isDomainName(hostname);
}

/**
 * Whether the parser kept the host and port of `authority` as they stand.
 * Case and punycode do not count, because both are the same host.
 */
function isHostAsWritten(authority: string, hostname: string): boolean {
    const port = portTailExpression.exec(authority)?.[1];
    if (port !== undefined && !portShapeExpression.test(port)) return false;

    const host =
        port === undefined ? authority : authority.slice(0, -port.length - 1);
    if (asciiHostExpression.test(host)) return host.toLowerCase() === hostname;

    return !droppedHostCharacterExpression.test(host);
}

/**
 * Whether `hostname`, which the parser wrote in its ASCII form, is a name with a
 * dot and a top-level label, within the lengths DNS allows. An IP address and
 * `localhost` are not. A trailing dot does not count.
 */
function isDomainName(hostname: string): boolean {
    const name = hostname.endsWith(".") ? hostname.slice(0, -1) : hostname;
    const labels = name.split(".");

    return (
        name.length <= 253 &&
        labels.length >= 2 &&
        labels.every((label) => label.length >= 1 && label.length <= 63) &&
        topLevelLabelExpression.test(labels.at(-1)!)
    );
}
