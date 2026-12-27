import { describe, expect, it } from "vitest";
import { countTokens } from "../count-tokens/count-tokens.js";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { truncateTextToTokens } from "./truncate-text-to-tokens.js";

const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;
const countCharacters = (text: string): number => text.length;
const cut = (): string => "[cut]";

describe("truncateTextToTokens", () => {
    it("returns a text that fits unchanged", () => {
        const text = "One two.\n\nThree four.\n";

        expect(
            truncateTextToTokens({
                text,
                maxTokens: 4,
                countTokens: countWords,
            }),
        ).toEqual({ text, truncated: false, tokenCount: 4 });
    });

    it("drops only the whitespace at the end when the rest fits, without a marker", () => {
        expect(
            truncateTextToTokens({
                text: "Hello world\n\n",
                maxTokens: 11,
                countTokens: countCharacters,
            }),
        ).toEqual({ text: "Hello world", truncated: true, tokenCount: 11 });
    });

    it("keeps the whole paragraphs that fit with the marker", () => {
        expect(
            truncateTextToTokens({
                text: "A b c.\n\nD e f.\n\nG h i.",
                maxTokens: 7,
                countTokens: countWords,
                marker: cut,
            }),
        ).toEqual({
            text: "A b c.\n\nD e f.\n\n[cut]",
            truncated: true,
            tokenCount: 7,
        });
    });

    it.each([
        [
            "a heading line",
            "# Not a heading\n\nOne two three.\n\nFour five six. Seven eight.",
            8,
            "# Not a heading\n\nOne two three.\n\n[cut]",
        ],
        [
            "a code fence",
            "```\nalpha beta\ngamma delta\n```",
            5,
            "```\nalpha beta\ngamma\n\n[cut]",
        ],
        [
            "a table",
            "| a | b |\n| - | - |\n| 1 | 2 |",
            11,
            "| a | b |\n| - | - |\n\n[cut]",
        ],
    ])(
        "cuts %s as plain text, without reading Markdown",
        (_kind, text, maxTokens, expected) => {
            expect(
                truncateTextToTokens({
                    text,
                    maxTokens,
                    countTokens: countWords,
                    marker: cut,
                }).text,
            ).toBe(expected);
        },
    );

    it("keeps whole lines of the paragraph that does not fit", () => {
        expect(
            truncateTextToTokens({
                text: "A b.\n\nC d\ne f\ng h",
                maxTokens: 7,
                countTokens: countWords,
                marker: cut,
            }).text,
        ).toBe("A b.\n\nC d\ne f\n\n[cut]");
    });

    it("keeps whole sentences of the line that does not fit", () => {
        expect(
            truncateTextToTokens({
                text: "A b. C d. E f.",
                maxTokens: 5,
                countTokens: countWords,
                marker: cut,
            }).text,
        ).toBe("A b. C d.\n\n[cut]");
    });

    it("keeps whole words of the sentence that does not fit", () => {
        expect(
            truncateTextToTokens({
                text: "Alpha beta gamma delta epsilon.",
                maxTokens: 4,
                countTokens: countWords,
                marker: cut,
            }).text,
        ).toBe("Alpha beta gamma\n\n[cut]");
    });

    it("does not cut inside a word that follows a kept word", () => {
        expect(
            truncateTextToTokens({
                text: "Alpha beta gamma",
                maxTokens: 15,
                countTokens: countCharacters,
                marker: cut,
            }),
        ).toEqual({ text: "Alpha\n\n[cut]", truncated: true, tokenCount: 12 });
    });

    it("cuts inside the first word when it does not fit whole", () => {
        expect(
            truncateTextToTokens({
                text: "abcdefghijklmnop",
                maxTokens: 10,
                countTokens: countCharacters,
                marker: cut,
            }),
        ).toEqual({ text: "abc\n\n[cut]", truncated: true, tokenCount: 10 });
    });

    it("returns the marker alone when no character fits beside it", () => {
        expect(
            truncateTextToTokens({
                text: "abcdefghijklmnop",
                maxTokens: 5,
                countTokens: countCharacters,
                marker: cut,
            }),
        ).toEqual({ text: "[cut]", truncated: true, tokenCount: 5 });
    });

    it("adds nothing when the marker is empty", () => {
        expect(
            truncateTextToTokens({
                text: "One two three four",
                maxTokens: 2,
                countTokens: countWords,
                marker: () => "",
            }),
        ).toEqual({ text: "One two", truncated: true, tokenCount: 2 });
    });

    it("gives the marker the tokens that were left out", () => {
        const seen: number[] = [];
        const result = truncateTextToTokens({
            text: "One two three four five",
            maxTokens: 3,
            countTokens: countWords,
            marker: ({ tokens }) => {
                seen.push(tokens);

                return "[cut]";
            },
        });

        expect(result.text).toBe("One two\n\n[cut]");
        expect(seen.at(-1)).toBe(3);
    });

    it("writes the default marker with the omitted token count", () => {
        const text = `${"word ".repeat(200)}end`;
        const result = truncateTextToTokens({ text, maxTokens: 50 });

        expect(result.truncated).toBe(true);
        expect(result.text).toMatch(/\n\n\[truncated: ~\d+ tokens omitted\]$/);
        expect(result.tokenCount).toBe(estimateTokenCount(result.text));
        expect(result.tokenCount).toBeLessThanOrEqual(50);
    });

    it("keeps the whitespace at the start of the kept part", () => {
        expect(
            truncateTextToTokens({
                text: "  One two three",
                maxTokens: 2,
                countTokens: countWords,
                marker: cut,
            }).text,
        ).toBe("  One\n\n[cut]");
    });

    it("cuts a text without spaces between words by the words of its language", () => {
        const result = truncateTextToTokens({
            text: "今日は天気がいいですね。明日も晴れるでしょう。",
            maxTokens: 16,
            countTokens: countCharacters,
            locale: "ja",
            marker: () => "…",
        });

        expect(result.text).toBe("今日は天気がいいですね。\n\n…");
        expect(result.tokenCount).toBe(15);
    });

    it("stays within the limit for many sizes", () => {
        const text =
            "First paragraph, with two sentences. Here is the second.\n\nSecond paragraph\non two lines.\n\nThird.";
        for (let maxTokens = 11; maxTokens <= 40; maxTokens += 1) {
            const result = truncateTextToTokens({ text, maxTokens });

            expect(result.tokenCount).toBe(estimateTokenCount(result.text));
            expect(result.tokenCount).toBeLessThanOrEqual(maxTokens);
            expect(result.truncated).toBe(result.text !== text);
        }
    });

    it("does not change its arguments", () => {
        const options = Object.freeze({
            text: "One two three four",
            maxTokens: 3,
            countTokens: countWords,
            marker: cut,
        });

        expect(truncateTextToTokens(options).text).toBe("One two\n\n[cut]");
    });

    it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws when maxTokens is %s",
        (maxTokens) => {
            expect(() =>
                truncateTextToTokens({ text: "One two", maxTokens }),
            ).toThrow(
                new RangeError(
                    `truncateTextToTokens: maxTokens must be a positive integer, received ${maxTokens}`,
                ),
            );
        },
    );

    it("throws when the marker alone is above the limit", () => {
        expect(() =>
            truncateTextToTokens({
                text: "One two three four five",
                maxTokens: 1,
                countTokens: countWords,
                marker: () => "left out",
            }),
        ).toThrow(
            new RangeError(
                "truncateTextToTokens: maxTokens must be at least the token count of the marker, received 1",
            ),
        );
    });

    it("throws the engine's error for a locale it does not accept, when a line is cut into sentences", () => {
        expect(() =>
            truncateTextToTokens({
                text: "One two. Three four.",
                maxTokens: 3,
                countTokens: countWords,
                locale: "not a locale",
                marker: cut,
            }),
        ).toThrow(RangeError);
    });

    it("keeps the limit with a real tokenizer, for every size", () => {
        const text =
            "Internationalization is hard. Interoperability is harder.";
        for (
            let maxTokens = 1;
            maxTokens <= countTokens(text);
            maxTokens += 1
        ) {
            const result = truncateTextToTokens({
                text,
                maxTokens,
                countTokens,
                marker: () => "",
            });

            expect(result.text.length).toBeGreaterThan(0);
            expect(text.startsWith(result.text)).toBe(true);
            expect(countTokens(result.text)).toBeLessThanOrEqual(maxTokens);
        }
    });

    it("keeps the end and puts the marker first", () => {
        expect(
            truncateTextToTokens({
                text: "One two.\n\nThree four. Five six.",
                maxTokens: 3,
                countTokens: countWords,
                marker: cut,
                keep: "end",
            }),
        ).toEqual({
            text: "[cut]\n\nFive six.",
            truncated: true,
            tokenCount: 3,
        });
    });

    it("keeps whole words of a kept end and does not cut inside a word that precedes a kept word", () => {
        expect(
            truncateTextToTokens({
                text: "Alpha beta gamma",
                maxTokens: 15,
                countTokens: countCharacters,
                marker: cut,
                keep: "end",
            }).text,
        ).toBe("[cut]\n\ngamma");
    });

    it("cuts inside the last word when it does not fit whole", () => {
        expect(
            truncateTextToTokens({
                text: "abcdefghijklmnop",
                maxTokens: 10,
                countTokens: countCharacters,
                marker: cut,
                keep: "end",
            }),
        ).toEqual({ text: "[cut]\n\nnop", truncated: true, tokenCount: 10 });
    });

    it("keeps a start and an end with the marker between them", () => {
        const result = truncateTextToTokens({
            text: "One two three four five six seven eight nine ten.",
            maxTokens: 8,
            countTokens: countWords,
            marker: cut,
            keep: "both",
        });

        expect(result.truncated).toBe(true);
        expect(result.tokenCount).toBeLessThanOrEqual(8);
        expect(result.text).toContain("[cut]");
        expect(result.text.startsWith("One")).toBe(true);
        expect(result.text.endsWith("ten.")).toBe(true);
        const [start, , end] = result.text.split("\n\n");
        expect(start).toBeDefined();
        expect(end).toBeDefined();
        expect(
            "One two three four five six seven eight nine ten.".includes(
                start!,
            ),
        ).toBe(true);
        expect(
            "One two three four five six seven eight nine ten.".endsWith(end!),
        ).toBe(true);
        expect(start!.length + end!.length).toBeLessThan(
            "One two three four five six seven eight nine ten.".length,
        );
    });

    it("returns the marker alone with keep both when no character fits beside it", () => {
        expect(
            truncateTextToTokens({
                text: "abcdefghijklmnop",
                maxTokens: 5,
                countTokens: countCharacters,
                marker: cut,
                keep: "both",
            }),
        ).toEqual({ text: "[cut]", truncated: true, tokenCount: 5 });
    });

    it("leaves text out, not only whitespace, between the two parts", () => {
        const text = `one${"\n".repeat(30)}two${" ".repeat(30)}`;
        const result = truncateTextToTokens({
            text,
            maxTokens: 12,
            countTokens: (value) => value.length,
            marker: () => "[m]",
            keep: "both",
        });
        expect(result.text).toBe("one\n\n[m]\n\nwo");
        expect(
            truncateTextToTokens({
                text,
                maxTokens: 40,
                countTokens: (value) => value.length,
                keep: "both",
            }).text,
        ).toBe(text.trim());
    });

    it("cuts no word while a whole one fits", () => {
        const text = "alpha beta gamma delta epsilon zeta\n";
        const call = { text, marker: () => "[cut]" } as const;
        expect(
            truncateTextToTokens({
                text: "Hello world\n\n",
                maxTokens: 12,
                countTokens: (value) => value.length,
                marker: () => "[cut]",
                keep: "end",
            }).text,
        ).toBe("Hello world");
        const words = new Set(["", "[cut]", ...text.trim().split(" ")]);
        for (let maxTokens = 12; maxTokens < 36; maxTokens += 1) {
            const result = truncateTextToTokens({
                ...call,
                maxTokens,
                countTokens: (value) => value.length,
                keep: "end",
            });
            const kept = result.text.split(/\s+/);
            expect(kept.filter((word) => !words.has(word))).toEqual([]);
        }
    });

    it("cuts the long word of one end in place of leaving that end out", () => {
        const call = {
            maxTokens: 30,
            countTokens: countCharacters,
            marker: cut,
            keep: "both",
        } as const;
        const long = "x".repeat(50);

        expect(
            truncateTextToTokens({ ...call, text: `one two three ${long}` })
                .text,
        ).toBe(`one two\n\n[cut]\n\n${"x".repeat(14)}`);
        expect(
            truncateTextToTokens({ ...call, text: `${long} one two three` })
                .text,
        ).toBe(`${"x".repeat(12)}\n\n[cut]\n\ntwo three`);
    });

    it("never overlaps the kept start and end", () => {
        const text = "Alpha beta gamma delta epsilon zeta eta theta.";
        const result = truncateTextToTokens({
            text,
            maxTokens: 7,
            countTokens: countWords,
            marker: cut,
            keep: "both",
        });
        const parts = result.text.split("\n\n");
        if (parts.length === 3) {
            const start = parts[0]!;
            const end = parts[2]!;
            expect(text.startsWith(start)).toBe(true);
            expect(text.endsWith(end)).toBe(true);
            expect(text.indexOf(start) + start.length).toBeLessThanOrEqual(
                text.lastIndexOf(end),
            );
        }
        expect(result.tokenCount).toBeLessThanOrEqual(7);
    });

    it("drops only the whitespace at the start when the rest fits with keep end", () => {
        expect(
            truncateTextToTokens({
                text: "\n\nHello world",
                maxTokens: 11,
                countTokens: countCharacters,
                keep: "end",
            }),
        ).toEqual({ text: "Hello world", truncated: true, tokenCount: 11 });
    });

    it("returns a text that fits unchanged for every keep mode", () => {
        const text = "One two.";
        for (const keep of ["start", "end", "both"] as const) {
            expect(
                truncateTextToTokens({
                    text,
                    maxTokens: 4,
                    countTokens: countWords,
                    keep,
                }),
            ).toEqual({ text, truncated: false, tokenCount: 2 });
        }
    });

    it("stays within the limit for every keep mode and many sizes", () => {
        const text =
            "First paragraph, with two sentences. Here is the second.\n\nSecond paragraph\non two lines.\n\nThird.";
        for (const keep of ["start", "end", "both"] as const) {
            for (let maxTokens = 11; maxTokens <= 40; maxTokens += 1) {
                const result = truncateTextToTokens({ text, maxTokens, keep });

                expect(result.tokenCount).toBe(estimateTokenCount(result.text));
                expect(result.tokenCount).toBeLessThanOrEqual(maxTokens);
            }
        }
    });

    it("counts few times for a long text", () => {
        let calls = 0;
        truncateTextToTokens({
            text: "A line of a log file.\n".repeat(20_000),
            maxTokens: 5000,
            countTokens: (text) => {
                calls += 1;

                return text.length / 4;
            },
        });

        expect(calls).toBeLessThan(200);
    });
});
