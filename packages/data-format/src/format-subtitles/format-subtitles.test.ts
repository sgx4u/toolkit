import { describe, expect, it } from "vitest";
import { parseSubtitles } from "../parse-subtitles/parse-subtitles.js";
import { formatSubtitles } from "./format-subtitles.js";

describe("formatSubtitles", () => {
    const cues = [
        {
            start: 3_723_004,
            end: 3_724_000.4,
            text: "Tom & <Jerry>\r\n\r\nrun",
            id: "a",
            settings: "line:0",
        },
    ];

    it("writes SRT", () => {
        expect(formatSubtitles({ cues, format: "srt" })).toBe(
            "1\n01:02:03,004 --> 01:02:04,000\nTom & <Jerry>\nrun\n",
        );
    });

    it("writes WebVTT that reads back", () => {
        const text = formatSubtitles({ cues, format: "vtt" });

        expect(text).toBe(
            "WEBVTT\n\na\n01:02:03.004 --> 01:02:04.000 line:0\nTom &amp; &lt;Jerry&gt;\nrun\n",
        );
        expect(parseSubtitles(text)).toEqual([
            { ...cues[0], end: 3_724_000, text: "Tom & <Jerry>\nrun" },
        ]);
    });

    it("leaves out what the formats cannot hold", () => {
        const bad = [
            { start: -1, end: 1, text: "a" },
            { start: 0, end: Number.NaN, text: "a" },
            { start: 0, end: 1, text: " " },
        ];

        expect(formatSubtitles({ cues: bad, format: "srt" })).toBe("");
        expect(formatSubtitles({ cues: bad, format: "vtt" })).toBe("WEBVTT\n");
        for (const id of ["a --> b", "NOTE x", "\n"]) {
            const [cue] = parseSubtitles(
                formatSubtitles({
                    cues: [{ start: 0, end: 1, text: "a", id }],
                    format: "vtt",
                }),
            );
            expect(cue).toEqual({ start: 0, end: 1, text: "a" });
        }
    });

    it("writes the speaker in WebVTT only", () => {
        const cues = [{ start: 0, end: 1, text: "a", speaker: "A > B\n& C" }];
        const text = formatSubtitles({ cues, format: "vtt" });

        expect(text).toContain("\n<v A &gt; B &amp; C>a\n");
        expect(parseSubtitles(text)[0]?.speaker).toBe("A > B & C");
        expect(formatSubtitles({ cues, format: "srt" })).toContain("\na\n");
    });
});
