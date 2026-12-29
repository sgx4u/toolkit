import type { SubtitleCueType } from "../types/subtitle-cue.type.js";
import type { FormatSubtitlesArgumentsType } from "./format-subtitles.type.js";

/**
 * Writes cues as SRT or WebVTT text.
 *
 * SRT cues are numbered from 1, and `speaker`, `id` and `settings` are not
 * written. In WebVTT the text is escaped and all three are written, the speaker
 * as `<v Name>`. `speakers` is not written, because the text of such a cue does
 * not say who speaks which part. A blank line inside a text would end the cue, so it is
 * removed. A cue with no text, or with a time that is negative or not a finite
 * number, is left out, and other times are rounded to a millisecond. An `id`
 * that would break its cue, one with `-->` or one that starts a `NOTE`, `STYLE`
 * or `REGION` block, is left out. Lines end with `\n`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * formatSubtitles({ cues: [{ start: 1000, end: 2500, text: "Hello." }], format: "srt" })
 * // "1\n00:00:01,000 --> 00:00:02,500\nHello.\n"
 * formatSubtitles({ cues: [{ start: 0, end: 1000, text: "a < b" }], format: "vtt" })
 * // "WEBVTT\n\n00:00:00.000 --> 00:00:01.000\na &lt; b\n"
 * @see {@link parseSubtitles} Reads SRT and WebVTT.
 */
export function formatSubtitles({
    cues,
    format,
}: FormatSubtitlesArgumentsType): string {
    const blocks: string[] = [];
    for (const cue of cues) {
        if (!isTime(cue.start) || !isTime(cue.end)) continue;

        const text = cue.text
            .replaceAll(/\r\n?/g, "\n")
            .replaceAll(/\n(?:[ \t]*\n)+/g, "\n")
            .trim();
        if (text === "") continue;

        blocks.push(
            format === "srt"
                ? `${blocks.length + 1}\n${writeTimes(cue, ",")}\n${text}`
                : writeWebVttCue(cue, text),
        );
    }

    const body = blocks.length === 0 ? "" : `${blocks.join("\n\n")}\n`;
    if (format === "srt") return body;

    return body === "" ? "WEBVTT\n" : `WEBVTT\n\n${body}`;
}

/** Whether a time can be written. */
function isTime(milliseconds: number): boolean {
    return Number.isFinite(milliseconds) && milliseconds >= 0;
}

/** The line with both times of a cue. */
function writeTimes(cue: SubtitleCueType, mark: "," | "."): string {
    return `${writeTimestamp(cue.start, mark)} --> ${writeTimestamp(cue.end, mark)}`;
}

/** A time as `hours:minutes:seconds` and milliseconds after `mark`. */
function writeTimestamp(time: number, mark: string): string {
    const rounded = Math.round(time);
    const [hours, minutes, seconds] = [
        Math.floor(rounded / 3_600_000),
        Math.floor(rounded / 60_000) % 60,
        Math.floor(rounded / 1000) % 60,
    ].map((part) => String(part).padStart(2, "0"));

    return `${hours}:${minutes}:${seconds}${mark}${String(rounded % 1000).padStart(3, "0")}`;
}

/** One WebVTT cue with its id and settings. */
function writeWebVttCue(cue: SubtitleCueType, text: string): string {
    const id = writeLine(cue.id);
    const settings = writeLine(cue.settings);
    const isIdKept =
        id !== "" &&
        !id.includes("-->") &&
        !/^(?:NOTE|STYLE|REGION)(?:\s|$)/.test(id);
    const times = writeTimes(cue, ".");
    const speaker = escapeMarkup(writeLine(cue.speaker));
    const voice = speaker === "" ? "" : `<v ${speaker}>`;

    return [
        ...(isIdKept ? [id] : []),
        settings === "" ? times : `${times} ${settings}`,
        `${voice}${escapeMarkup(text)}`,
    ].join("\n");
}

/** A value on one line. */
function writeLine(value: string | undefined): string {
    return (value ?? "").replaceAll(/[\r\n]+/g, " ").trim();
}

/** Escapes the characters that start a tag or a reference. */
function escapeMarkup(text: string): string {
    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}
