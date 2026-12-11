import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { chunkText, estimateTokenCount } from "../index.js";

function countWords(text: string): number {
    const trimmed = text.trim();
    if (trimmed.length === 0) return 0;
    return trimmed.split(/\s+/).length;
}

function countCodePoints(text: string): number {
    return [...text].length;
}

function measureCountTokens(countTokens: (text: string) => number) {
    let charactersCounted = 0;
    return {
        countTokens: (text: string): number => {
            charactersCounted += text.length;
            return countTokens(text);
        },
        charactersCounted: () => charactersCounted,
    };
}

function repeatedParagraphs(paragraphCount: number): string {
    return Array.from(
        { length: paragraphCount },
        (_, index) => `Paragraph number ${index} has a short sentence.\n\n`,
    ).join("");
}

describe("chunkText", () => {
    it("returns an empty list for empty or whitespace-only text", () => {
        expect(chunkText({ text: "" })).toEqual([]);
        expect(chunkText({ text: " \n\t " })).toEqual([]);
    });

    it("returns one exact slice when the text fits", () => {
        const text = "hello world";
        const chunks = chunkText({ text, maxTokens: 20, overlapTokens: 0 });
        expect(chunks).toEqual([
            {
                text,
                index: 0,
                start: 0,
                end: text.length,
                tokenCount: estimateTokenCount(text),
                headingPath: [],
            },
        ]);
    });

    it("uses estimateTokenCount when countTokens is omitted", () => {
        const chunks = chunkText({
            text: "hello",
            maxTokens: 10,
            overlapTokens: 0,
        });
        expect(chunks[0]?.tokenCount).toBe(estimateTokenCount("hello"));
    });

    it("packs sentences up to maxTokens and keeps exact slices", () => {
        const text = "One two. Three four. Five six.";
        const chunks = chunkText({
            text,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "One two. Three four. ",
            "Five six.",
        ]);
        for (const chunk of chunks) {
            expect(chunk.text).toBe(text.slice(chunk.start, chunk.end));
            expect(chunk.tokenCount).toBe(countWords(chunk.text));
            expect(chunk.tokenCount).toBeLessThanOrEqual(4);
            expect(chunk.headingPath).toEqual([]);
        }
        expect(chunks.map((chunk) => chunk.index)).toEqual([0, 1]);
        expect(chunks[0]?.end).toBe(chunks[1]?.start);
    });

    it("covers every character when overlap is zero", () => {
        const text = "Alpha beta.\n\nGamma delta.\n\nEpsilon zeta.";
        const chunks = chunkText({
            text,
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const covered = chunks.map((chunk) => chunk.text).join("");
        expect(covered).toBe(text);
        for (let index = 1; index < chunks.length; index += 1) {
            expect(chunks[index - 1]?.end).toBeLessThanOrEqual(
                chunks[index]?.start ?? 0,
            );
        }
    });

    it("overlaps on a sentence boundary and stays within both limits", () => {
        const text = "One two. Three four. Five six.";
        const chunks = chunkText({
            text,
            maxTokens: 4,
            overlapTokens: 2,
            countTokens: countWords,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "One two. Three four. ",
            "Three four. Five six.",
        ]);
        const overlappedChunk = chunks[1];
        expect(overlappedChunk?.tokenCount).toBeLessThanOrEqual(4);
        expect(countWords("Three four. ")).toBeLessThanOrEqual(2);
        expect(overlappedChunk?.text).toBe(
            text.slice(overlappedChunk?.start ?? 0, overlappedChunk?.end ?? 0),
        );
    });

    it("skips a sentence overlap that would push the next chunk over maxTokens", () => {
        const text = "Hi. One two three. Four five.";
        const chunks = chunkText({
            text,
            maxTokens: 4,
            overlapTokens: 2,
            countTokens: countWords,
        });
        expect(chunks.every((chunk) => chunk.tokenCount <= 4)).toBe(true);
        expect(chunks.at(-1)?.text.startsWith("Four")).toBe(true);
    });

    it("drops overlap when adding it would pass maxTokens", () => {
        const text = "One two three. Four five six.";
        const chunks = chunkText({
            text,
            maxTokens: 3,
            overlapTokens: 2,
            countTokens: countWords,
        });
        expect(chunks.every((chunk) => chunk.tokenCount <= 3)).toBe(true);
        expect(chunks[1]?.text.startsWith("Four")).toBe(true);
    });

    it("splits an over-long word into graphemes that do not break a surrogate pair", () => {
        const text = `short ${"x".repeat(20)} 🙂`;
        const chunks = chunkText({
            text,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countCodePoints,
        });
        const emoji = chunks.find((chunk) => chunk.text.includes("🙂"));
        expect(emoji?.text).toContain("🙂");
        expect(emoji?.text).toBe(
            text.slice(emoji?.start ?? 0, emoji?.end ?? 0),
        );
        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBeLessThanOrEqual(4);
            expect(chunk.text).toBe(text.slice(chunk.start, chunk.end));
        }
    });

    it("throws RangeError when one grapheme exceeds maxTokens", () => {
        expect(() =>
            chunkText({
                text: "👨‍👩‍👧‍👦",
                maxTokens: 1,
                overlapTokens: 0,
            }),
        ).toThrow(RangeError);
    });

    it("applies the openai preset and lets explicit sizes replace it", () => {
        const text = "One two. ".repeat(400);
        const defaultChunks = chunkText({ text, preset: "default" });
        const openAIChunks = chunkText({ text, preset: "openai" });
        expect(defaultChunks.length).toBeGreaterThan(1);
        expect(openAIChunks.length).toBeGreaterThan(1);
        expect(openAIChunks[1]?.start).toBeLessThan(
            defaultChunks[1]?.start ?? 0,
        );

        const overridden = chunkText({
            text: "One two. Three four. Five six. Seven eight.",
            preset: "openai",
            maxTokens: 8,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(overridden).toHaveLength(1);
    });

    it("accepts locale tags that Intl.Segmenter supports", () => {
        const text = "Bonjour le monde. Deuxième phrase.";
        const chunks = chunkText({
            text,
            locale: "fr",
            maxTokens: 3,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
    });

    it("does not change the options object", () => {
        const options = Object.freeze({
            text: "hello",
            maxTokens: 10,
            overlapTokens: 0,
        });
        expect(chunkText(options)[0]?.text).toBe("hello");
    });

    it("returns the same chunks for the same input", () => {
        const options = {
            text: "One two. Three four.",
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: countWords,
        };
        expect(chunkText(options)).toEqual(chunkText(options));
    });

    it("splits on carriage returns and a fractional overlap is rejected", () => {
        const text = "Alpha beta.\r\n\r\nGamma delta.";
        const chunks = chunkText({
            text,
            maxTokens: 2,
            overlapTokens: 0,
            countTokens: countWords,
        });
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        expect(() =>
            chunkText({ text: "hello", maxTokens: 10, overlapTokens: 1.5 }),
        ).toThrow(/overlapTokens/);
        expect(() =>
            chunkText({
                text: "hello",
                maxTokens: 10,
                overlapTokens: 0,
                countTokens: 4 as unknown as (value: string) => number,
            }),
        ).toThrow(/countTokens/);
        expect(() =>
            chunkText({
                text: "hello",
                maxTokens: 10,
                overlapTokens: 0,
                locale: 4 as unknown as string,
            }),
        ).toThrow(/locale/);
        expect(() => chunkText(null as unknown as { text: string })).toThrow(
            TypeError,
        );
        expect(() => estimateTokenCount(1n as unknown as string)).toThrow(/1n/);
        expect(() =>
            estimateTokenCount(Symbol("token") as unknown as string),
        ).toThrow(/Symbol/);
    });

    it("keeps every chunk inside the ceiling and on grapheme boundaries", () => {
        const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });
        fc.assert(
            fc.property(
                fc.string({ maxLength: 36 }),
                fc.integer({ min: 8, max: 24 }),
                (text, maxTokens) => {
                    const options = {
                        text,
                        maxTokens,
                        overlapTokens: 0 as const,
                        locale: "en",
                    };
                    let chunks: ReturnType<typeof chunkText>;
                    try {
                        chunks = chunkText(options);
                    } catch (error) {
                        expect(error).toBeInstanceOf(RangeError);
                        return;
                    }
                    expect(chunkText(options)).toEqual(chunks);
                    let covered = "";
                    chunks.forEach((chunk, index) => {
                        expect(chunk.index).toBe(index);
                        expect(chunk.tokenCount).toBeLessThanOrEqual(maxTokens);
                        expect(chunk.tokenCount).toBe(
                            estimateTokenCount(chunk.text),
                        );
                        expect(chunk.text).toBe(
                            text.slice(chunk.start, chunk.end),
                        );
                        expect(chunk.headingPath).toEqual([]);
                        if (index > 0) {
                            expect(chunk.start).toBeGreaterThanOrEqual(
                                chunks[index - 1]?.end ?? 0,
                            );
                        }
                        covered += chunk.text;
                    });
                    if (text.trim().length === 0) {
                        expect(chunks).toEqual([]);
                        return;
                    }
                    expect(covered).toBe(text);
                    for (const segment of graphemes.segment(text)) {
                        const segmentStart = segment.index;
                        const segmentEnd =
                            segmentStart + segment.segment.length;
                        for (const chunk of chunks) {
                            const startsInside =
                                chunk.start > segmentStart &&
                                chunk.start < segmentEnd;
                            const endsInside =
                                chunk.end > segmentStart &&
                                chunk.end < segmentEnd;
                            expect(startsInside || endsInside).toBe(false);
                        }
                    }
                },
            ),
            { seed: 20_261_130, numRuns: 30 },
        );
    });

    it("throws when sizes, the counter, or the locale are invalid", () => {
        const text = "hello";
        expect(() =>
            chunkText({ text, maxTokens: 0, overlapTokens: 0 }),
        ).toThrow(RangeError);
        expect(() =>
            chunkText({ text, maxTokens: 1.5, overlapTokens: 0 }),
        ).toThrow(/maxTokens/);
        expect(() =>
            chunkText({ text, maxTokens: 10, overlapTokens: -1 }),
        ).toThrow(/overlapTokens/);
        expect(() =>
            chunkText({ text, maxTokens: 10, overlapTokens: 10 }),
        ).toThrow(
            /expected "options.overlapTokens" to be less than "options.maxTokens"/,
        );
        expect(() =>
            chunkText({
                text,
                maxTokens: 10,
                overlapTokens: 0,
                countTokens: () => Number.NaN,
            }),
        ).toThrow(/countTokens/);
        expect(() =>
            chunkText({
                text,
                maxTokens: 10,
                overlapTokens: 0,
                countTokens: () => -1,
            }),
        ).toThrow(RangeError);
        expect(() => chunkText({ text, preset: "large" as "default" })).toThrow(
            /preset/,
        );
        expect(() =>
            chunkText({
                text,
                maxTokens: 10,
                overlapTokens: 0,
                locale: "not a locale !!!",
            }),
        ).toThrow(/locale/);
        expect(() => chunkText("hello" as unknown as { text: string })).toThrow(
            TypeError,
        );
        expect(() =>
            chunkText({
                text: 12 as unknown as string,
                maxTokens: 10,
                overlapTokens: 0,
            }),
        ).toThrow(/expected "options.text" to be a string/);
    });

    it("rejects null countTokens and locale instead of using the defaults", () => {
        expect(() =>
            chunkText({
                text: "hello",
                countTokens: null as unknown as (text: string) => number,
            }),
        ).toThrow(
            /expected "options.countTokens" to be a function, but received null/,
        );
        expect(() =>
            chunkText({
                text: "hello",
                locale: null as unknown as string,
            }),
        ).toThrow(
            /expected "options.locale" to be a string, but received null/,
        );
    });

    it("counts a near-linear amount of text when packing many short paragraphs into a few large chunks", () => {
        const text = repeatedParagraphs(1024);
        const maxTokens = Math.max(1, Math.ceil(estimateTokenCount(text) / 2));
        const measured = measureCountTokens(estimateTokenCount);
        const chunks = chunkText({
            text,
            maxTokens,
            overlapTokens: 0,
            countTokens: measured.countTokens,
        });
        expect(chunks.length).toBeGreaterThan(1);
        expect(chunks.every((chunk) => chunk.tokenCount <= maxTokens)).toBe(
            true,
        );
        expect(chunks.map((chunk) => chunk.text).join("")).toBe(text);
        // Linear packing of two half-sized groups is about a quarter of the
        // paragraph count times the document length. Bisection stays well
        // below that.
        expect(measured.charactersCounted()).toBeLessThan(text.length * 64);
    });

    it("keeps the counted text per character flat as the document grows", () => {
        const prose = (sentences: number) =>
            "The quick brown fox jumps over the lazy dog. ".repeat(sentences);
        const countedPerCharacter = (text: string) => {
            const measured = measureCountTokens(estimateTokenCount);
            chunkText({
                text,
                maxTokens: 200,
                overlapTokens: 20,
                countTokens: measured.countTokens,
            });
            return measured.charactersCounted() / text.length;
        };
        // Bisection from the middle of the document counted half of it for
        // every chunk, so this ratio grew with the document.
        const small = countedPerCharacter(prose(150));
        const large = countedPerCharacter(prose(1200));
        expect(large).toBeLessThan(small * 1.25);
    });
});

describe("chunkText edge cases", () => {
    it("drops a chunk that would hold only whitespace", () => {
        const text = `${"a".repeat(10)}${" ".repeat(200)}b`;
        const chunks = chunkText({ text, maxTokens: 10, overlapTokens: 0 });
        expect(chunks.map((chunk) => chunk.text.trim())).toEqual([
            "a".repeat(10),
            "b",
        ]);
        expect(chunks.map((chunk) => chunk.index)).toEqual([0, 1]);
        for (const chunk of chunks) {
            expect(text.slice(chunk.start, chunk.end)).toBe(chunk.text);
        }
    });

    it("counts overlap text in proportion to the overlap, not the chunk", () => {
        const text = Array.from(
            { length: 2000 },
            (_, index) => `Sentence ${index} is short.`,
        ).join(" ");
        const counted = (overlapTokens: number) => {
            const measured = measureCountTokens(estimateTokenCount);
            chunkText({
                text,
                maxTokens: 800,
                overlapTokens,
                countTokens: measured.countTokens,
            });
            return measured.charactersCounted();
        };
        // Scoring every sentence of the previous chunk counted about the
        // chunk once per sentence, many times the work without overlap.
        expect(counted(40)).toBeLessThan(counted(0) * 1.5);
    });
});
