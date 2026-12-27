import { describe, expect, it } from "vitest";
import { chunkMarkdown } from "../chunk-markdown/chunk-markdown.js";
import { chunkText } from "../chunk-text/chunk-text.js";
import { mergeChunks } from "./merge-chunks.js";

const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;

describe("mergeChunks", () => {
    it("returns no span for an empty list", () => {
        expect(mergeChunks({ chunks: [] })).toEqual([]);
    });

    it("returns one chunk unchanged, with its index", () => {
        expect(
            mergeChunks({
                chunks: [{ text: "Hello world.", start: 0, end: 12 }],
                countTokens: countWords,
            }),
        ).toEqual([
            {
                text: "Hello world.",
                start: 0,
                end: 12,
                tokenCount: 2,
                indexes: [0],
            },
        ]);
    });

    it("joins overlapping chunks and keeps input indexes ascending", () => {
        expect(
            mergeChunks({
                chunks: [
                    { text: "world foo", start: 6, end: 15 },
                    { text: "hello world", start: 0, end: 11 },
                ],
                countTokens: countWords,
            }),
        ).toEqual([
            {
                text: "hello world foo",
                start: 0,
                end: 15,
                tokenCount: 3,
                indexes: [0, 1],
            },
        ]);
    });

    it("joins chunks that touch exactly", () => {
        expect(
            mergeChunks({
                chunks: [
                    { text: "abcd", start: 0, end: 4 },
                    { text: "efgh", start: 4, end: 8 },
                ],
                countTokens: (text) => text.length,
            }),
        ).toEqual([
            {
                text: "abcdefgh",
                start: 0,
                end: 8,
                tokenCount: 8,
                indexes: [0, 1],
            },
        ]);
    });

    it("does not join a gap unless the document text is only whitespace there", () => {
        const chunks = [
            { text: "One two three.", start: 0, end: 14 },
            { text: "Four five six.", start: 15, end: 29 },
        ];

        expect(
            mergeChunks({ chunks, countTokens: countWords }).map(
                (chunk) => chunk.text,
            ),
        ).toEqual(["One two three.", "Four five six."]);
        expect(
            mergeChunks({
                chunks,
                text: "One two three. Four five six.",
                countTokens: countWords,
            }),
        ).toEqual([
            {
                text: "One two three. Four five six.",
                start: 0,
                end: 29,
                tokenCount: 6,
                indexes: [0, 1],
            },
        ]);
    });

    it("keeps a non-whitespace gap even when the document is passed", () => {
        expect(
            mergeChunks({
                chunks: [
                    { text: "alpha", start: 0, end: 5 },
                    { text: "gamma", start: 7, end: 12 },
                ],
                text: "alpha, gamma",
                countTokens: countWords,
            }).map((chunk) => chunk.text),
        ).toEqual(["alpha", "gamma"]);
    });

    it("joins a contained chunk and a repeat", () => {
        expect(
            mergeChunks({
                chunks: [
                    { text: "hello world", start: 0, end: 11 },
                    { text: "world", start: 6, end: 11 },
                    { text: "hello world", start: 0, end: 11 },
                ],
                countTokens: countWords,
            }),
        ).toEqual([
            {
                text: "hello world",
                start: 0,
                end: 11,
                tokenCount: 2,
                indexes: [0, 1, 2],
            },
        ]);
    });

    it("round-trips chunkText with and without overlap", () => {
        const text = "One two three. Four five six.\n\nSeven eight nine.";
        for (const overlapTokens of [0, 3]) {
            const chunks = chunkText({
                text,
                maxTokens: 4,
                overlapTokens,
                countTokens: countWords,
            });
            const merged = mergeChunks({
                chunks,
                text,
                countTokens: countWords,
            });

            expect(merged).toHaveLength(1);
            expect(merged[0]!.text).toBe(text);
            expect(merged[0]!.start).toBe(chunks[0]!.start);
            expect(merged[0]!.end).toBe(chunks.at(-1)!.end);
        }
    });

    it("round-trips chunkMarkdown when every chunk is a document slice", () => {
        const markdown = "# Guide\n\nOne two.\n\n## Setup\n\nThree four.";
        const chunks = chunkMarkdown({
            markdown,
            maxTokens: 4,
            overlapTokens: 0,
            countTokens: countWords,
        });
        const merged = mergeChunks({
            chunks,
            text: markdown,
            countTokens: countWords,
        });

        expect(merged).toHaveLength(1);
        expect(merged[0]!.text).toBe(markdown.trim());
    });

    it("round-trips a padded document to the trimmed document", () => {
        const text =
            "\n\nOne two three. Four five six.\n\nSeven eight nine.\n\n";
        for (const overlapTokens of [0, 3]) {
            const chunks = chunkText({
                text,
                maxTokens: 4,
                overlapTokens,
                countTokens: countWords,
            });
            const merged = mergeChunks({
                chunks,
                text,
                countTokens: countWords,
            });

            expect(merged).toHaveLength(1);
            expect(merged[0]!.text).toBe(text.trim());
        }
    });

    it("matches a brute-force join on random overlapping spans", () => {
        let matched = 0;
        for (let seed = 1; seed <= 40; seed += 1) {
            const { text, chunks } = randomChunks(seed);
            const merged = mergeChunks({
                chunks,
                text,
                countTokens: countWords,
            });
            expect(merged).toEqual(bruteForce(chunks, text, countWords));
            matched += 1;
        }
        expect(matched).toBe(40);
    });

    it("joins a very long run of overlapping chunks in reasonable time", () => {
        const chunks = Array.from({ length: 50_000 }, (_, index) => ({
            text: "ab",
            start: index,
            end: index + 2,
        }));
        const started = Date.now();
        const [span] = mergeChunks({ chunks, countTokens: () => 1 });
        expect(span?.end).toBe(50_001);
        expect(span?.text).toHaveLength(50_001);
        expect(Date.now() - started).toBeLessThan(2000);
    });

    it("does not change its arguments", () => {
        const chunks = Object.freeze([
            Object.freeze({ text: "abcd", start: 0, end: 4 }),
            Object.freeze({ text: "efgh", start: 4, end: 8 }),
        ]);
        const options = Object.freeze({
            chunks,
            countTokens: (text: string) => text.length,
        });

        expect(mergeChunks(options)[0]!.text).toBe("abcdefgh");
    });
});

/** Builds overlapping chunks of a short text from a seed. */
function randomChunks(seed: number): {
    text: string;
    chunks: { text: string; start: number; end: number }[];
} {
    let state = seed >>> 0;
    const next = (): number => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state;
    };
    const text = "alpha beta gamma delta epsilon zeta eta theta";
    const chunks: { text: string; start: number; end: number }[] = [];
    const count = 2 + (next() % 5);
    for (let index = 0; index < count; index += 1) {
        const start = next() % (text.length - 2);
        const end = start + 1 + (next() % (text.length - start));
        chunks.push({ text: text.slice(start, end), start, end });
    }
    if (next() % 2 === 0) chunks.reverse();

    return { text, chunks };
}

/** Joins overlapping or whitespace-separated chunks by scanning every pair. */
function bruteForce(
    chunks: { text: string; start: number; end: number }[],
    text: string,
    countTokens: (value: string) => number,
): {
    text: string;
    start: number;
    end: number;
    tokenCount: number;
    indexes: number[];
}[] {
    const parent = chunks.map((_, index) => index);
    const find = (index: number): number =>
        parent[index] === index
            ? index
            : (parent[index] = find(parent[index]!));
    const union = (left: number, right: number): void => {
        parent[find(left)] = find(right);
    };
    for (let i = 0; i < chunks.length; i += 1) {
        for (let j = i + 1; j < chunks.length; j += 1) {
            if (joins(chunks[i]!, chunks[j]!, text)) union(i, j);
        }
    }
    const groups = new Map<number, number[]>();
    for (let index = 0; index < chunks.length; index += 1) {
        const root = find(index);
        const list = groups.get(root) ?? [];
        list.push(index);
        groups.set(root, list);
    }

    return [...groups.values()]
        .map((indexes) => {
            const start = Math.min(
                ...indexes.map((index) => chunks[index]!.start),
            );
            const end = Math.max(...indexes.map((index) => chunks[index]!.end));
            const joined = text.slice(start, end);

            return {
                text: joined,
                start,
                end,
                tokenCount: countTokens(joined),
                indexes: [...indexes].sort((a, b) => a - b),
            };
        })
        .sort(
            (left, right) => left.start - right.start || left.end - right.end,
        );
}

/** Tells whether two chunks overlap, touch, or have only whitespace between them. */
function joins(
    left: { start: number; end: number },
    right: { start: number; end: number },
    text: string,
): boolean {
    const start = Math.max(left.start, right.start);
    const end = Math.min(left.end, right.end);
    if (start < end || left.end === right.start || right.end === left.start) {
        return true;
    }
    const gapStart = Math.min(left.end, right.end);
    const gapEnd = Math.max(left.start, right.start);
    if (gapStart > gapEnd) return true;

    return text.slice(gapStart, gapEnd).trim() === "";
}
