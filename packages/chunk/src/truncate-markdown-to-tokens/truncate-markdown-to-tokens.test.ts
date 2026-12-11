import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { estimateTokenCount, truncateMarkdownToTokens } from "../index.js";
import { parseMarkdownBlocks } from "../utils/parse-markdown-blocks.util.js";
import { createTextSegmenters } from "../utils/text-segmenters.util.js";
import {
    buildStops,
    selectStop,
    type TruncationStopType,
} from "./truncate-markdown-to-tokens.js";

function countWords(text: string): number {
    const trimmed = text.trim();
    if (trimmed.length === 0) return 0;
    return trimmed.split(/\s+/).length;
}

function countCodePoints(text: string): number {
    return [...text].length;
}

describe("truncateMarkdownToTokens", () => {
    it("stays within the budget and keeps a prefix except for a re-closed fence", () => {
        fc.assert(
            fc.property(
                fc.string({ maxLength: 48 }),
                fc.integer({ min: 8, max: 30 }),
                (markdown, maxTokens) => {
                    const frozen = Object.freeze({
                        markdown,
                        maxTokens,
                        marker: null,
                    });
                    const result = truncateMarkdownToTokens(frozen);
                    expect(result.estimatedTokens).toBeLessThanOrEqual(
                        maxTokens,
                    );
                    expect(result.estimatedTokens).toBe(
                        estimateTokenCount(result.markdown),
                    );
                    expect(truncateMarkdownToTokens(frozen)).toEqual(result);
                    if (!result.truncated) {
                        expect(result.markdown).toBe(markdown);
                        expect(result.omittedBlocks).toBe(0);
                        return;
                    }
                    const withoutCloser = result.markdown.replace(
                        /\n?(?:`{3,}|~{3,})[ \t]*\n?$/,
                        "",
                    );
                    expect(
                        markdown.startsWith(result.markdown) ||
                            markdown.startsWith(withoutCloser),
                    ).toBe(true);
                    const lastLine =
                        result.markdown
                            .split(/\r\n|\n|\r/)
                            .filter((line) => line.trim().length > 0)
                            .at(-1) ?? "";
                    expect(/^#{1,6}(?:[ \t]|$)/.test(lastLine)).toBe(false);
                },
            ),
            { seed: 20_261_130, numRuns: 25 },
        );
    });

    it("returns the input unchanged when it fits", () => {
        const markdown = "# Title\n\nShort paragraph.\n";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 100,
            countTokens: countWords,
        });
        expect(result).toEqual({
            markdown,
            truncated: false,
            omittedBlocks: 0,
            estimatedTokens: countWords(markdown),
        });
    });

    it("returns empty markdown unchanged", () => {
        const result = truncateMarkdownToTokens({
            markdown: "",
            maxTokens: 10,
        });
        expect(result.truncated).toBe(false);
        expect(result.markdown).toBe("");
        expect(result.estimatedTokens).toBe(0);
    });

    it("keeps a prefix and appends the default marker", () => {
        const markdown = [
            "Alpha beta gamma.",
            "",
            "Delta epsilon zeta.",
            "",
            "Eta theta iota.",
            "",
            "Kappa lambda mu.",
            "",
            "Nu xi omicron.",
            "",
        ].join("\n");
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 12,
            countTokens: countWords,
        });
        expect(result.truncated).toBe(true);
        expect(result.markdown.startsWith("Alpha beta gamma.")).toBe(true);
        expect(result.markdown).toContain("<!-- truncated:");
        expect(result.markdown).toContain("omitted -->");
        expect(result.omittedBlocks).toBeGreaterThan(0);
        expect(result.estimatedTokens).toBeLessThanOrEqual(12);
        expect(result.estimatedTokens).toBe(countWords(result.markdown));
        expect(result.markdown.includes("Nu xi")).toBe(false);
    });

    it("omits the marker when marker is null", () => {
        const markdown = "Alpha beta gamma.\n\nDelta epsilon zeta.\n";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 4,
            countTokens: countWords,
            marker: null,
        });
        expect(result.truncated).toBe(true);
        expect(result.markdown).toBe("Alpha beta gamma.\n\n");
        expect(markdown.startsWith(result.markdown)).toBe(true);
        expect(result.estimatedTokens).toBeLessThanOrEqual(4);
    });

    it("uses a custom marker and counts its tokens", () => {
        const markdown = "Alpha beta gamma.\n\nDelta epsilon zeta.\n";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 4,
            countTokens: countWords,
            marker: (omitted) => `...${omitted.blocks}`,
        });
        expect(result.markdown).toBe(
            `Alpha beta gamma.\n\n...${result.omittedBlocks}`,
        );
        expect(result.estimatedTokens).toBeLessThanOrEqual(4);
    });

    it("splits the first overflowing paragraph on a sentence boundary and stops", () => {
        const markdown = "One two. Three four. Five six.\n\nLater paragraph.\n";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 4,
            countTokens: countWords,
            marker: null,
        });
        expect(result.markdown).toBe("One two. Three four. ");
        expect(result.markdown.includes("Later")).toBe(false);
        expect(result.omittedBlocks).toBeGreaterThan(0);
    });

    it("drops a trailing heading that would have no content", () => {
        const markdown = "Hello there.\n\n# Next\n\nThis does not fit here.\n";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 2,
            countTokens: countWords,
            marker: null,
        });
        expect(result.markdown).toBe("Hello there.\n\n");
        expect(result.markdown.includes("# Next")).toBe(false);
    });

    it("keeps a table prefix with its header when one body row fits", () => {
        const markdown = [
            "| h |",
            "| --- |",
            "| a |",
            "| b |",
            "| c |",
            "",
        ].join("\n");
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 22,
            countTokens: countCodePoints,
            marker: null,
        });
        expect(result).toMatchObject({
            markdown: "| h |\n| --- |\n| a |\n",
            truncated: true,
        });
        expect(markdown.startsWith(result.markdown)).toBe(true);
        expect(result.estimatedTokens).toBeLessThanOrEqual(22);
    });

    it("recloses a code fence and keeps at least the minimum code lines", () => {
        const markdown = [
            "```js",
            "one",
            "two",
            "three",
            "four",
            "five",
            "```",
            "",
        ].join("\n");
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 26,
            countTokens: countCodePoints,
            minimumCodeLines: 3,
            marker: null,
        });
        expect(result.markdown).toBe("```js\none\ntwo\nthree\n```\n");
        expect(result.truncated).toBe(true);
        const withoutCloser = result.markdown.replace(/\n```\n$/, "");
        expect(markdown.startsWith(withoutCloser)).toBe(true);
        expect(result.estimatedTokens).toBeLessThanOrEqual(26);
    });

    it("drops a fence when three code lines do not fit", () => {
        const markdown = "Before.\n\n```js\none\ntwo\nthree\nfour\n```\n";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: countCodePoints("Before.\n\n") + 2,
            countTokens: countCodePoints,
            minimumCodeLines: 3,
            marker: null,
        });
        expect(result.markdown.startsWith("Before.")).toBe(true);
        expect(result.markdown.includes("```")).toBe(false);
    });

    it("returns only the marker when nothing else fits", () => {
        const result = truncateMarkdownToTokens({
            markdown: "Hello there friend.\n",
            maxTokens: 2,
            countTokens: countWords,
            marker: () => "…",
        });
        expect(result.markdown).toBe("…");
        expect(result.truncated).toBe(true);
        expect(result.estimatedTokens).toBe(1);
    });

    it("uses estimateTokenCount by default", () => {
        const markdown = "hello";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 10,
        });
        expect(result.estimatedTokens).toBe(estimateTokenCount(markdown));
        expect(result.truncated).toBe(false);
    });

    it("trims whitespace with no blocks down to the budget", () => {
        const markdown = " ".repeat(40);
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 4,
            marker: null,
        });
        expect(result.truncated).toBe(true);
        expect(markdown.startsWith(result.markdown)).toBe(true);
        expect(result.estimatedTokens).toBeLessThanOrEqual(4);
        expect(result.markdown.length).toBeGreaterThan(0);
    });

    it("splits a blockquote and a list item on a sentence, and drops a short fence", () => {
        const quoted = truncateMarkdownToTokens({
            markdown: "> One two. Three four. Five six.\n",
            maxTokens: 4,
            countTokens: countWords,
            marker: null,
        });
        expect(quoted.markdown.startsWith("> One two.")).toBe(true);
        expect(quoted.markdown.includes("Five")).toBe(false);
        expect(quoted.estimatedTokens).toBeLessThanOrEqual(4);

        const list = truncateMarkdownToTokens({
            markdown: "- One two. Three four. Five six.\n",
            maxTokens: 4,
            countTokens: countWords,
            marker: null,
        });
        expect(list.markdown.startsWith("- One two.")).toBe(true);
        expect(list.estimatedTokens).toBeLessThanOrEqual(4);

        const shortFence = truncateMarkdownToTokens({
            markdown: `\`\`\`\n${"word ".repeat(30)}\n\`\`\`\n`,
            maxTokens: 8,
            countTokens: countWords,
            minimumCodeLines: 3,
            marker: null,
        });
        expect(shortFence.markdown.includes("```")).toBe(false);
        expect(shortFence.estimatedTokens).toBeLessThanOrEqual(8);
    });

    it("puts the marker on its own line and skips an unclosed fence tail", () => {
        const prose = truncateMarkdownToTokens({
            markdown: "Alpha beta. Gamma delta epsilon.",
            maxTokens: 4,
            countTokens: countWords,
            marker: () => "END",
        });
        expect(prose.markdown.startsWith("Alpha beta.")).toBe(true);
        expect(prose.markdown.endsWith("\nEND")).toBe(true);
        expect(prose.estimatedTokens).toBeLessThanOrEqual(4);

        const fence = truncateMarkdownToTokens({
            markdown: "```js\none\ntwo\nthree\n" + "x".repeat(30),
            maxTokens: 40,
            countTokens: countCodePoints,
            minimumCodeLines: 3,
            marker: null,
        });
        expect(fence.truncated).toBe(true);
        expect(fence.markdown.startsWith("```js\n")).toBe(true);
        expect(fence.estimatedTokens).toBeLessThanOrEqual(40);
    });

    it("rejects a marker that is not a function", () => {
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "Hello there.\n",
                maxTokens: 10,
                marker: "note" as unknown as () => string,
            }),
        ).toThrow(/marker/);
        expect(() =>
            truncateMarkdownToTokens(
                null as unknown as { markdown: string; maxTokens: number },
            ),
        ).toThrow(TypeError);
    });

    it("throws when the budget, the marker, or the counter is invalid", () => {
        expect(() =>
            truncateMarkdownToTokens({ markdown: "hi", maxTokens: 0 }),
        ).toThrow(/maxTokens/);
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "hi",
                maxTokens: 10,
                minimumCodeLines: 0,
            }),
        ).toThrow(/minimumCodeLines/);
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "hi",
                maxTokens: 10,
                minimumCodeLines: null as unknown as number,
            }),
        ).toThrow(
            /expected "options.minimumCodeLines" to be a positive integer, but received null/,
        );
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "hi",
                maxTokens: 10,
                countTokens: "nope" as unknown as (text: string) => number,
            }),
        ).toThrow(/countTokens/);
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "Hello there.\n\nMore text here.\n",
                maxTokens: 4,
                countTokens: countWords,
                marker: () => 12 as unknown as string,
            }),
        ).toThrow(/expected "options.marker" to return a string/);
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "Hello there.\n\nMore text here.\n",
                maxTokens: 1,
                countTokens: countWords,
            }),
        ).toThrow(
            /expected "options.marker" to fit within "options.maxTokens"/,
        );
        expect(() =>
            truncateMarkdownToTokens({
                markdown: 4 as unknown as string,
                maxTokens: 10,
            }),
        ).toThrow(/expected "options.markdown" to be a string/);
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "hi",
                maxTokens: 10,
                locale: 4 as unknown as string,
            }),
        ).toThrow(/locale/);
        expect(() =>
            truncateMarkdownToTokens({
                markdown: "hi",
                maxTokens: 10,
                locale: "not a locale !!!",
            }),
        ).toThrow(/locale/);
    });

    it("defaults locale to en and splits Greek questions only with the el locale", () => {
        const markdown = "Πώς είσαι; Καλά είμαι.\n\nNext paragraph here.\n";
        const options = {
            markdown,
            maxTokens: 3,
            countTokens: countWords,
            marker: null,
        };
        const english = truncateMarkdownToTokens(options);
        const explicitEnglish = truncateMarkdownToTokens({
            ...options,
            locale: "en",
        });
        const greek = truncateMarkdownToTokens({
            ...options,
            locale: "el",
        });
        expect(explicitEnglish).toEqual(english);
        expect(greek.truncated).toBe(true);
        expect(greek.markdown).toBe("Πώς είσαι; ");
        expect(english.markdown).not.toBe(greek.markdown);
    });

    it("closes a cut fence with the document's own line break", () => {
        const markdown =
            "```js\r\nconst a = 1;\r\nconst b = 2;\r\nconst c = 3;\r\n```\r\n";
        const result = truncateMarkdownToTokens({
            markdown,
            maxTokens: 40,
            countTokens: (text) => text.length,
            marker: null,
            minimumCodeLines: 1,
        });
        expect(result.markdown).toBe(
            "```js\r\nconst a = 1;\r\nconst b = 2;\r\n```\r\n",
        );
    });

    it("prefers the source slice when a rebuilt stop ends at the same offset", () => {
        const markdown = "Hello.\n";
        const result = selectStop({
            stops: [
                {
                    sourceEnd: 6,
                    body: "Hello.",
                    reconstructed: false,
                },
                {
                    sourceEnd: 6,
                    body: "Hello.\n```\n",
                    reconstructed: true,
                },
            ],
            blocks: [],
            markdown,
            maxTokens: 20,
            countTokens: countCodePoints,
            marker: null,
        });
        expect(result.markdown).toBe("Hello.");
        expect(result.estimatedTokens).toBe(6);

        const kept = selectStop({
            stops: [
                {
                    sourceEnd: 6,
                    body: "Hello.\n```\n",
                    reconstructed: true,
                },
                {
                    sourceEnd: 6,
                    body: "Hello.",
                    reconstructed: false,
                },
            ],
            blocks: [],
            markdown,
            maxTokens: 20,
            countTokens: countCodePoints,
            marker: null,
        });
        expect(kept.markdown).toBe("Hello.");
    });
});

describe("truncateMarkdownToTokens cost", () => {
    const fillerSentence = "The quick brown fox jumps over the lazy dog.";

    const largeDocuments = [
        {
            scenario: "paragraph and list pairs",
            markdown: Array.from(
                { length: 1500 },
                (_, index) =>
                    `${fillerSentence} Second sentence ${index}.\n\n- item ${index}\n- other ${index}\n`,
            ).join("\n"),
        },
        {
            scenario: "one long code fence",
            markdown: `\`\`\`\n${Array.from({ length: 3000 }, (_, index) => `line ${index}`).join("\n")}\n\`\`\`\n`,
        },
        {
            scenario: "one long table",
            markdown: `| Name | Price |\n| --- | --- |\n${Array.from({ length: 3000 }, (_, index) => `| Item ${index} | ${index} |`).join("\n")}\n`,
        },
        {
            scenario: "one long paragraph of sentences",
            markdown: `${Array.from({ length: 3000 }, (_, index) => `Sentence ${index}.`).join(" ")}\n`,
        },
        {
            scenario: "many headings",
            markdown: Array.from(
                { length: 3000 },
                (_, index) => `# Heading ${index}\n\nText ${index}.\n`,
            ).join("\n"),
        },
    ];

    it.each(largeDocuments)(
        "counts about a constant number of document lengths for $scenario",
        ({ markdown }) => {
            let callCount = 0;
            let countedCharacterCount = 0;
            const result = truncateMarkdownToTokens({
                markdown,
                maxTokens: 100,
                countTokens: (text) => {
                    callCount += 1;
                    countedCharacterCount += text.length;
                    return estimateTokenCount(text);
                },
            });

            expect(result.truncated).toBe(true);
            expect(result.estimatedTokens).toBeLessThanOrEqual(100);
            // Checking every cut point counted the document once per cut
            // point: more than 1000 document lengths for each document here.
            expect(callCount).toBeLessThan(120);
            expect(countedCharacterCount).toBeLessThan(40 * markdown.length);
        },
    );
});

describe("truncateMarkdownToTokens against checking every cut point", () => {
    const fragments = [
        "# Heading\n\n",
        "## Sub heading\n",
        "First sentence. Second sentence here! Third?\n\n",
        "Word ",
        "\n\n",
        "- item one\n- item two. More item text.\n",
        "1. first\n2. second\n",
        "> quoted words. And more.\n\n",
        "```js\nconst a = 1;\nconst b = 2;\nconst c = 3;\nconst d = 4;\n```\n\n",
        "```\nunclosed code\nstill code\nmore code\nlast code",
        "| a | b |\n| - | - |\n| 1 | 2 |\n| 3 | 4 |\n| 5 | 6 |\n\n",
        "x",
        "é",
        "\u{1F600}",
        "\r\n",
    ];

    const markdownArbitrary = fc
        .array(fc.constantFrom(...fragments), { minLength: 1, maxLength: 24 })
        .map((parts) => parts.join(""));

    const countWordsAndSymbols = (text: string): number =>
        text.split(/\s+/).filter((word) => word.length > 0).length;

    const counters = [
        { scenario: "the default estimate", countTokens: estimateTokenCount },
        { scenario: "a word count", countTokens: countWordsAndSymbols },
        { scenario: "code points", countTokens: countCodePoints },
    ];

    const markers = [
        {
            scenario: "the default marker",
            marker: (omitted: { blocks: number; tokens: number }) =>
                `<!-- truncated: ${omitted.blocks} blocks, ~${omitted.tokens} tokens omitted -->`,
        },
        {
            scenario: "a marker that shrinks as less is omitted",
            marker: (omitted: { blocks: number; tokens: number }) =>
                "…".repeat(Math.min(omitted.blocks, 6)),
        },
        { scenario: "no marker", marker: null },
    ];

    it.each(
        counters.flatMap((counter) =>
            markers.map((marker) => ({
                scenario: `${counter.scenario} with ${marker.scenario}`,
                countTokens: counter.countTokens,
                marker: marker.marker,
            })),
        ),
    )(
        "picks the same cut as scoring every stop with $scenario",
        ({ countTokens, marker }) => {
            fc.assert(
                fc.property(
                    markdownArbitrary,
                    fc.integer({ min: 1, max: 80 }),
                    fc.integer({ min: 1, max: 3 }),
                    (markdown, maxTokens, minimumCodeLines) => {
                        const blocks = parseMarkdownBlocks(markdown);
                        const stops = buildStops(
                            markdown,
                            blocks,
                            minimumCodeLines,
                            createTextSegmenters("en").sentence,
                        );
                        const selection = {
                            stops,
                            blocks,
                            markdown,
                            maxTokens,
                            countTokens,
                            marker,
                        };
                        expect(
                            attempt(() => {
                                const {
                                    markdown,
                                    omittedBlocks,
                                    estimatedTokens,
                                } = selectStop(selection);
                                return {
                                    markdown,
                                    omittedBlocks,
                                    estimatedTokens,
                                };
                            }),
                        ).toEqual(
                            attempt(() =>
                                selectStopByScoringEveryStop(selection),
                            ),
                        );
                    },
                ),
                { seed: 20_261_130, numRuns: 300 },
            );
        },
    );

    it("never exceeds the budget when countTokens shrinks as text grows", () => {
        const wobblingCount = (text: string): number => text.length % 9;

        fc.assert(
            fc.property(
                markdownArbitrary,
                fc.integer({ min: 1, max: 12 }),
                (markdown, maxTokens) => {
                    const outcome = attempt(() =>
                        truncateMarkdownToTokens({
                            markdown,
                            maxTokens,
                            countTokens: wobblingCount,
                            marker: null,
                        }),
                    );
                    if ("errorName" in outcome) {
                        expect(outcome.errorName).toBe("RangeError");
                        return;
                    }
                    expect(outcome.value.estimatedTokens).toBeLessThanOrEqual(
                        maxTokens,
                    );
                    expect(wobblingCount(outcome.value.markdown)).toBe(
                        outcome.value.estimatedTokens,
                    );
                },
            ),
            { seed: 20_261_130, numRuns: 200 },
        );
    });
});

function attempt<Value>(
    action: () => Value,
): { value: Value } | { errorName: string } {
    try {
        return { value: action() };
    } catch (error) {
        return { errorName: (error as Error).name };
    }
}

/**
 * The selection as it was before it used a bisection: every stop is scored
 * with the document-wide token counts and the longest one that fits wins.
 */
function selectStopByScoringEveryStop(selection: {
    stops: readonly TruncationStopType[];
    blocks: ReturnType<typeof parseMarkdownBlocks>;
    markdown: string;
    maxTokens: number;
    countTokens: (text: string) => number;
    marker: ((omitted: { blocks: number; tokens: number }) => string) | null;
}): { markdown: string; omittedBlocks: number; estimatedTokens: number } {
    const { stops, blocks, markdown, maxTokens, countTokens, marker } =
        selection;
    let best:
        | (TruncationStopType & {
              combined: string;
              omittedBlocks: number;
              estimatedTokens: number;
          })
        | undefined;

    for (const stop of stops) {
        const includedBlocks = blocks.filter(
            (block) => block.end <= stop.sourceEnd,
        );
        const lastIncluded = includedBlocks.at(-1);
        const endsOnHeading =
            stop.sourceEnd > 0 &&
            stop.sourceEnd < markdown.length &&
            lastIncluded?.kind === "heading" &&
            lastIncluded.end === stop.sourceEnd;
        if (endsOnHeading) continue;

        const omittedBlocks = blocks.length - includedBlocks.length;
        const markerText =
            marker === null || stop.body === markdown
                ? ""
                : marker({
                      blocks: omittedBlocks,
                      tokens: countTokens(markdown.slice(stop.sourceEnd)),
                  });
        const combined =
            markerText.length === 0
                ? stop.body
                : stop.body.length === 0
                  ? markerText
                  : stop.body.endsWith("\n")
                    ? `${stop.body}${markerText}`
                    : `${stop.body}\n${markerText}`;
        const estimatedTokens = countTokens(combined);
        if (estimatedTokens > maxTokens) continue;

        const isLonger = best === undefined || stop.sourceEnd > best.sourceEnd;
        const replacesReconstructedTie =
            best !== undefined &&
            stop.sourceEnd === best.sourceEnd &&
            !stop.reconstructed &&
            best.reconstructed;
        if (isLonger || replacesReconstructedTie) {
            best = { ...stop, combined, omittedBlocks, estimatedTokens };
        }
    }

    if (best === undefined) throw new RangeError("no stop fits");
    return {
        markdown: best.combined,
        omittedBlocks: best.omittedBlocks,
        estimatedTokens: best.estimatedTokens,
    };
}

describe("truncateMarkdownToTokens fences in lists and quotes", () => {
    const listFence =
        "- item:\n\n  ```js\n  a(1). b(2). c(3). d(4). e(5). f(6). g(7). h(8).\n  more(); stuff(); here();\n  last();\n  ```\n\n  after the fence.\n";

    it("never leaves a fence inside a list item open", () => {
        for (let maxTokens = 1; maxTokens < 40; maxTokens += 1) {
            const { markdown } = truncateMarkdownToTokens({
                markdown: listFence,
                maxTokens,
                marker: null,
                minimumCodeLines: 1,
            });
            const fenceLines = markdown
                .split("\n")
                .filter((line) => /^\s*```/.test(line)).length;
            expect(fenceLines % 2).toBe(0);
        }
    });

    it("recloses a cut fence in a list item at the item's indent", () => {
        expect(
            truncateMarkdownToTokens({
                markdown: listFence,
                maxTokens: 15,
                marker: null,
                minimumCodeLines: 1,
                countTokens: countWords,
            }).markdown,
        ).toBe(
            "- item:\n\n  ```js\n  a(1). b(2). c(3). d(4). e(5). f(6). g(7). h(8).\n  more(); stuff(); here();\n  ```\n",
        );
    });

    it("can stop right after a whole fence in a list item", () => {
        expect(
            truncateMarkdownToTokens({
                markdown: listFence,
                maxTokens: 18,
                marker: null,
                countTokens: countWords,
            }).markdown,
        ).toBe(listFence.slice(0, listFence.indexOf("  ```\n\n") + 7));
    });

    it("recloses a cut fence in a blockquote with the quote marker", () => {
        expect(
            truncateMarkdownToTokens({
                markdown: "> ```\n> one\n> two\n> three\n> ```\n",
                maxTokens: 8,
                marker: null,
                minimumCodeLines: 1,
                countTokens: countWords,
            }).markdown,
        ).toBe("> ```\n> one\n> two\n> ```\n");
    });

    it.each([
        [
            "a quote in a list item",
            "- item:\n\n  > ```\n  > one\n  > two\n  > three\n  > ```\n",
        ],
        ["a nested quote", "> > ```\n> > one\n> > two\n> > three\n> > ```\n"],
        [
            "a tab-indented list item",
            "- item:\n\n\t```\n\tone\n\ttwo\n\tthree\n\t```\n",
        ],
    ])("never leaves a fence in %s open", (_scenario, markdown) => {
        for (let maxTokens = 1; maxTokens < 30; maxTokens += 1) {
            const result = truncateMarkdownToTokens({
                markdown,
                maxTokens,
                marker: null,
                minimumCodeLines: 1,
                countTokens: countWords,
            });
            const fenceLines = result.markdown
                .split("\n")
                .filter((line) => /^[\s>]*```/.test(line)).length;
            expect(fenceLines % 2).toBe(0);
        }
    });

    it("recloses a cut fence in a nested quote with both quote markers", () => {
        expect(
            truncateMarkdownToTokens({
                markdown: "> > ```\n> > one\n> > two\n> > three\n> > ```\n",
                maxTokens: 12,
                marker: null,
                minimumCodeLines: 1,
                countTokens: countWords,
            }).markdown,
        ).toBe("> > ```\n> > one\n> > two\n> > ```\n");
    });
});
