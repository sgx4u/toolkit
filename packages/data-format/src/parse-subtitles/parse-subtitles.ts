import type { SubtitleCueType } from "../types/subtitle-cue.type.js";

/** A cue with its text as written, with tags and references. */
type WrittenCueType = Omit<SubtitleCueType, "text"> & { payload: string };

const timestampPattern =
    /^\s*(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})\s*-->\s*(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})/;

/**
 * Reads the cues of SRT or WebVTT subtitle text.
 *
 * Times are in milliseconds. Hours may be missing, the milliseconds may use a
 * comma or a dot, lines may end with CRLF or CR, and a leading BOM is ignored.
 * A cue ends at the times of the next one, with or without a blank line before
 * them, and the number of the next cue is no part of the text. In SRT the text
 * after a blank line belongs to the cue above it. In WebVTT a blank line ends
 * the cue, and a line of only spaces does so only when a new cue or block
 * follows. The `WEBVTT` header, the `NOTE`, `STYLE` and `REGION` blocks of
 * WebVTT, and a cue without text are skipped. Formatting tags such as `<i>` and
 * `{\an8}` and timestamp tags such as `<00:01.500>` are removed, so styles are
 * not kept, and `<br>` becomes a line break. The name in `<v Name>` is the
 * `speaker` of the cue, and a cue with more than one voice has `speakers`
 * instead. `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&apos;`, `&nbsp;`, `&lrm;`,
 * `&rlm;` and numeric references such as `&#39;` or `&#x2019;` are decoded,
 * `&nbsp;` to a plain space. Text that is not subtitles gives `[]`. Nothing
 * throws.
 *
 * @returns The cues in the order of the text.
 * @example
 * parseSubtitles("1\n00:00:01,000 --> 00:00:02,500\n<i>Hello.</i>")
 * // [{ start: 1000, end: 2500, text: "Hello.", id: "1" }]
 * parseSubtitles("WEBVTT\n\n00:01.000 --> 00:02.000 align:start\nHi")
 * // [{ start: 1000, end: 2000, text: "Hi", settings: "align:start" }]
 * @see {@link formatSubtitles} Writes cues as SRT or WebVTT.
 */
export function parseSubtitles(text: string): SubtitleCueType[] {
    const cues: SubtitleCueType[] = [];
    for (const { payload, ...cue } of readCues(text)) {
        const cueText = readCueText(payload);
        if (cueText === "") continue;

        cues.push({ ...cue, text: cueText, ...readSpeakers(payload) });
    }

    return cues;
}

/** The cues as written, also those without text. */
function readCues(text: string): WrittenCueType[] {
    const cues: WrittenCueType[] = [];
    // The blocks, with what separates each from the next one between them.
    const parts = text
        .replace(/^\uFEFF/, "")
        .replaceAll(/\r\n?/g, "\n")
        .split(/\n((?:[ \t]*\n)+)/);
    const isWebVtt = parts[0]!.startsWith("WEBVTT");

    for (let index = 0; index < parts.length; index += 2) {
        const lines = parts[index]!.replace(/^(?:[ \t]*\n)+/, "").split("\n");
        // SRT has no such blocks, so there the word starts a line of a cue.
        if (isWebVtt && /^(?:NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0]!)) {
            continue;
        }

        // The line before the times, when there is one, is the cue's id.
        const timeLine = timestampPattern.test(lines[0]!) ? 0 : 1;
        const match = timestampPattern.exec(lines[timeLine] ?? "");
        if (match !== null) {
            const id = timeLine === 1 ? lines[0] : undefined;
            cues.push(createCue(match, id));
            addLines(cues, lines.slice(timeLine + 1));
            continue;
        }

        // The subtitles YouTube makes start with a line that holds one space.
        const isOpen =
            !isWebVtt || /^(?:[ \t]+\n)+$/.test(parts[index - 1] ?? "");
        if (cues.length === 0 || !isOpen) continue;

        // The number of the next cue, with an empty line under it.
        const isNumber =
            lines.length === 1 &&
            isNextNumber(lines[0]!, cues.at(-1)!) &&
            timestampPattern.test(parts[index + 2] ?? "");
        if (!isNumber) addLines(cues, lines);
    }

    return cues;
}

/**
 * Adds lines to the last cue. A line of times starts a new cue, and the line
 * above it that holds the number of that cue becomes its id.
 */
function addLines(cues: WrittenCueType[], lines: readonly string[]): void {
    let id: string | undefined;
    for (const [index, line] of lines.entries()) {
        const cue = cues.at(-1)!;
        const match = timestampPattern.exec(line);
        if (match !== null) {
            cues.push(createCue(match, id));
            id = undefined;
        } else if (
            isNextNumber(line, cue) &&
            timestampPattern.test(lines[index + 1] ?? "")
        ) {
            id = line;
        } else {
            cue.payload += cue.payload === "" ? line : `\n${line}`;
        }
    }
}

/** Whether `line` is the number SRT writes above the cue after `cue`. */
function isNextNumber(line: string, cue: WrittenCueType): boolean {
    return cue.id !== undefined && Number(line) === Number(cue.id) + 1;
}

/** Makes a cue without text from a match of the line of times. */
function createCue(
    match: RegExpExecArray,
    idLine: string | undefined,
): WrittenCueType {
    const id = idLine?.trim() ?? "";
    const settings = match.input.slice(match[0].length).trim();

    return {
        start: readTimestamp(match.slice(1, 5)),
        end: readTimestamp(match.slice(5, 9)),
        ...(id !== "" && { id }),
        ...(settings !== "" && { settings }),
        payload: "",
    };
}

/** Hours, minutes, seconds and milliseconds as milliseconds. */
function readTimestamp(parts: (string | undefined)[]): number {
    const [hours, minutes, seconds, milliseconds] = parts.map((part) =>
        Number(part ?? 0),
    ) as [number, number, number, number];

    return ((hours * 60 + minutes) * 60 + seconds) * 1000 + milliseconds;
}

/** The name in the voice tags of a cue, or the names when there are several. */
function readSpeakers(
    payload: string,
): Pick<SubtitleCueType, "speaker" | "speakers"> {
    const tags = payload.matchAll(/<v(?:\.[^\s<>]*)?\s([^<>]*)>/gi);
    const names = new Set(
        Array.from(tags, ([, name = ""]) => decodeReferences(name).trim()),
    );
    names.delete("");
    const [speaker] = names;
    if (speaker === undefined) return {};

    return names.size === 1 ? { speaker } : { speakers: [...names] };
}

/** The text of a cue without tags, with its character references decoded. */
function readCueText(payload: string): string {
    // Only the tags the two formats have are removed, so "a < b" keeps its text.
    const text = payload
        .replaceAll(/<br\s*\/?>/gi, "\n")
        .replaceAll(
            /<\/?(?:c|i|b|u|v|s|ruby|rt|lang|font)(?:[.\s][^<>]*)?>/gi,
            "",
        )
        .replaceAll(/<(?:\d+:)?\d{2}:\d{2}\.\d{3}>/g, "")
        .replaceAll(/\{\\[^{}]*\}/g, "");

    return decodeReferences(text).trim();
}

/** The named character references subtitles use. */
const namedReferences: Record<string, string> = {
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    lrm: "\u200E",
    rlm: "\u200F",
    amp: "&",
};

/** Decodes numeric references and the named ones above, each once. */
function decodeReferences(text: string): string {
    return text.replaceAll(
        /&(?:#(\d+)|#[xX]([\dA-Fa-f]+)|(lt|gt|quot|apos|nbsp|lrm|rlm|amp));/g,
        (reference, decimal?: string, hex?: string, name?: string) => {
            if (name !== undefined) return namedReferences[name]!;
            const code = Number.parseInt(decimal ?? hex!, decimal ? 10 : 16);
            const isCharacter =
                code > 0 &&
                code <= 0x10ffff &&
                (code < 0xd800 || code > 0xdfff);

            return isCharacter ? String.fromCodePoint(code) : reference;
        },
    );
}
