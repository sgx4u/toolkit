import { describe, expect, it } from "vitest";
import { chunkTranscript } from "./chunk-transcript.js";

const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;

const srt = [
    "1",
    "00:00:00,000 --> 00:00:01,000",
    "Hello there.",
    "",
    "2",
    "00:00:01,000 --> 00:00:02,500",
    "Next cue.",
    "",
    "3",
    "00:00:02,500 --> 00:00:04,000",
    "Last cue here.",
].join("\n");

describe("chunkTranscript", () => {
    it("returns a transcript that fits as one chunk", () => {
        const chunks = chunkTranscript({
            transcript: srt,
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks).toHaveLength(1);
        expect(chunks[0]!.start).toBe(0);
        expect(chunks[0]!.end).toBe(4000);
        expect(chunks[0]!.text).toContain("Hello there.");
    });

    it("splits on cue boundaries", () => {
        const chunks = chunkTranscript({
            transcript: srt,
            maxTokens: 3,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "Hello there.",
            "Next cue.",
            "Last cue here.",
        ]);
        expect(chunks[1]!.start).toBe(1000);
        expect(chunks[1]!.end).toBe(2500);
    });

    it("reads WebVTT speakers, tags, BOM, CRLF and NOTE blocks", () => {
        const transcript =
            "\uFEFFWEBVTT\r\n\r\nNOTE skip me\r\n\r\n00:00:00.000 --> 00:00:01.000 align:start\r\n<v Ada>Hello <b>there</b>\r\n\r\n00:00:01.000 --> 00:00:02.000\r\n<v Bob>Hi\r\n";
        const chunks = chunkTranscript({
            transcript,
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks).toHaveLength(1);
        expect(chunks[0]!.text).toBe("Hello there\nHi");
        expect(chunks[0]!.speakers).toEqual(["Ada", "Bob"]);
        expect(chunks[0]!.end).toBe(2000);
    });

    it("does not treat a Name prefix as a speaker", () => {
        const chunks = chunkTranscript({
            transcript:
                "1\n00:00:00,000 --> 00:00:01,000\nNote: this is not a speaker.\n",
            maxTokens: 20,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks[0]!.speakers).toEqual([]);
        expect(chunks[0]!.text).toBe("Note: this is not a speaker.");
    });

    it("repeats whole cues when overlapTokens allows it", () => {
        const chunks = chunkTranscript({
            transcript:
                "1\n00:00:00,000 --> 00:00:01,000\nOne two three.\n\n2\n00:00:01,000 --> 00:00:02,000\nFour.\n\n3\n00:00:02,000 --> 00:00:03,000\nFive six three.\n",
            maxTokens: 4,
            overlapTokens: 1,
            countTokens: countWords,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "One two three.\nFour.",
            "Four.\nFive six three.",
        ]);
        expect(chunks[1]!.start).toBe(1000);
    });

    it("splits a cue that does not fit and keeps its times", () => {
        const chunks = chunkTranscript({
            transcript:
                "1\n00:00:01,000 --> 00:00:05,000\nOne two three four five six.\n",
            maxTokens: 3,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.start).toBe(1000);
            expect(chunk.end).toBe(5000);
            expect(chunk.tokenCount).toBeLessThanOrEqual(3);
        }
    });

    it("returns [] for text with no cues", () => {
        expect(
            chunkTranscript({
                transcript: "WEBVTT\n\nNOTE nothing\n",
                maxTokens: 10,
            }),
        ).toEqual([]);
    });

    it("throws when one character of a long cue does not fit", () => {
        expect(() =>
            chunkTranscript({
                transcript:
                    "1\n00:00:00,000 --> 00:00:01,000\nHello there friend.\n",
                maxTokens: 1,
                overlapTokens: 0,
                countTokens: (text) => (text.length === 0 ? 0 : 2),
            }),
        ).toThrow(
            new RangeError(
                "chunkTranscript: maxTokens must be at least the token count of one character, received 1",
            ),
        );
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() =>
            chunkTranscript({ transcript: srt, maxTokens: 0 }),
        ).toThrow(
            new RangeError(
                "chunkTranscript: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("keeps every cue text in order when there is no overlap", () => {
        const chunks = chunkTranscript({
            transcript: srt,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const joined = chunks.map((chunk) => chunk.text).join("\n");

        expect(joined).toContain("Hello there.");
        expect(joined).toContain("Next cue.");
        expect(joined).toContain("Last cue here.");
        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBeLessThanOrEqual(4);
        }
    });

    it("keeps angle brackets that are not tags, and decodes character references once", () => {
        const [chunk] = chunkTranscript({
            transcript:
                "00:02.000 --> 00:03.000\n<v.loud Ann &amp; Bo>If a < b and <i>c</i> > d &amp;lt;</v>",
        });

        expect(chunk!.text).toBe("If a < b and c > d &lt;");
        expect(chunk!.speakers).toEqual(["Ann & Bo"]);
    });

    it("reads a cue whose separator line holds spaces", () => {
        const chunks = chunkTranscript({
            transcript:
                "1\n00:00:01,000 --> 00:00:02,000\none\n  \n2\n00:00:03,000 --> 00:00:04,000\ntwo",
        });

        expect(chunks).toMatchObject([
            { text: "one\ntwo", start: 1000, end: 4000 },
        ]);
    });

    it("reads a long unfinished voice tag in linear time", () => {
        const startedAt = performance.now();
        chunkTranscript({
            transcript: `00:01.000 --> 00:02.000\n<v${".a".repeat(50_000)}`,
            maxTokens: 1_000_000,
        });

        expect(performance.now() - startedAt).toBeLessThan(1000);
    });

    it("decodes quotes and apostrophes", () => {
        const [chunk] = chunkTranscript({
            transcript:
                "00:00.000 --> 00:01.000\n&quot;It&#39;s Ann&apos;s&quot;",
        });

        expect(chunk!.text).toBe("\"It's Ann's\"");
    });

    it("keeps the text after a line of spaces inside a cue", () => {
        expect(
            chunkTranscript({
                transcript:
                    "WEBVTT\n\n00:00:00.000 --> 00:00:02.000\n \nhello everyone\n\n00:00:02.000 --> 00:00:04.000\none\n \ntwo\n \n00:00:04.000 --> 00:00:05.000\n \n\nNOTE no\n",
            }),
        ).toMatchObject([
            { text: "hello everyone\none\ntwo", start: 0, end: 4000 },
        ]);
    });

    it("decodes numeric references", () => {
        expect(
            chunkTranscript({
                transcript:
                    "00:00:00.000 --> 00:00:02.000\nit&#x27;s &#8217; &#39; &#0; &#xD800; &#x110000;",
            })[0]!.text,
        ).toBe("it's \u2019 ' &#0; &#xD800; &#x110000;");
    });

    it("repeats whole sentences of a cue that was split", () => {
        const chunks = chunkTranscript({
            transcript:
                "00:00:00,000 --> 00:00:01,000\nAa bb. Cc dd. Ee ff. Gg hh.\n\n00:00:01,000 --> 00:00:02,000\nIi jj.",
            maxTokens: 5,
            overlapTokens: 2,
            countTokens: (value) => value.trim().split(/\s+/).length,
        });

        expect(chunks.map(({ text }) => text)).toEqual([
            "Aa bb. Cc dd.",
            "Cc dd. Ee ff.",
            "Ee ff. Gg hh.",
            "Gg hh.\nIi jj.",
        ]);
    });
});

describe("chunkTranscript cues without a blank line", () => {
    it("ends a cue at the next line of timestamps", () => {
        const chunks = chunkTranscript({
            transcript:
                "WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nhello\n00:00:03.000 --> 00:00:04.000\nworld\n",
            maxTokens: 1,
            overlapTokens: 0,
            countTokens: (text) => text.split(/\s+/).filter(Boolean).length,
        });

        expect(chunks).toMatchObject([
            { text: "hello", start: 1000, end: 2000 },
            { text: "world", start: 3000, end: 4000 },
        ]);
    });
});

describe("chunkTranscript SRT cues without a blank line", () => {
    const read = (transcript: string): string[] =>
        chunkTranscript({
            transcript,
            maxTokens: 1,
            overlapTokens: 0,
            countTokens: countWords,
        }).map(({ text }) => text);

    it("leaves the number of the next cue out of the text", () => {
        expect(
            read(
                "1\n00:00:00,000 --> 00:00:01,000\nHello.\n2\n00:00:01,000 --> 00:00:02,000\nBye.\n3\n00:00:02,000 --> 00:00:03,000\nYes.",
            ),
        ).toEqual(["Hello.", "Bye.", "Yes."]);
    });

    it("keeps a line of digits that is not the next cue number", () => {
        expect(
            read(
                "1\n00:00:00,000 --> 00:00:01,000\n1984\n00:00:01,000 --> 00:00:02,000\nBye.",
            ),
        ).toEqual(["1984", "Bye."]);
    });

    it("keeps a line of digits after a cue without a number", () => {
        expect(
            read("00:00.000 --> 00:01.000\n1\n00:01.000 --> 00:02.000\nBye."),
        ).toEqual(["1", "Bye."]);
    });

    it("keeps the text after an empty line inside an SRT cue", () => {
        const chunks = chunkTranscript({
            transcript:
                "1\n00:00:00,000 --> 00:00:01,000\nHello\n\nworld\n\n2\n\n00:00:01,000 --> 00:00:02,000\nNext",
            maxTokens: 100,
        });

        expect(chunks[0]!.text).toContain("Hello\nworld");
        expect(chunks[0]!.text).not.toContain("2");
    });

    it("keeps the next cue that follows that text without an empty line", () => {
        const chunks = chunkTranscript({
            transcript:
                "1\n00:00:00,000 --> 00:00:01,000\nHello\n\nworld\n2\n00:00:01,000 --> 00:00:02,000\nNext",
            maxTokens: 100,
        });

        expect(chunks[0]).toMatchObject({ start: 0, end: 2000 });
        expect(chunks[0]!.text).toContain("world");
        expect(chunks[0]!.text).not.toContain("-->");
    });

    it("ends a WebVTT cue at an empty line", () => {
        const chunks = chunkTranscript({
            transcript: "WEBVTT\n\n00:00.000 --> 00:01.000\nHello\n\nstray",
            maxTokens: 100,
        });

        expect(chunks[0]!.text).toBe("Hello");
    });
});

describe("chunkTranscript with SRT text that starts like a WebVTT block", () => {
    it.each(["NOTE", "STYLE", "REGION"])(
        "keeps the line after an empty line that starts with %s",
        (word) => {
            const [chunk] = chunkTranscript({
                transcript: `1\n00:00:00,000 --> 00:00:01,000\nRead the\n\n${word} on the door.`,
            });

            expect(chunk!.text).toContain(`${word} on the door.`);
        },
    );
});

describe("chunkTranscript with a locale the engine does not accept", () => {
    it("throws a RangeError when a text has to be cut", () => {
        expect(() =>
            chunkTranscript({
                transcript:
                    "00:00:00,000 --> 00:00:01,000\none two three four five six",
                maxTokens: 8,
                overlapTokens: 0,
                locale: "not a tag",
                countTokens: (text) => text.length,
            }),
        ).toThrow(RangeError);
    });
});
