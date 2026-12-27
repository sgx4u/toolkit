import { describe, expect, it } from "vitest";
import { estimateTokenCount } from "../estimate-token-count/estimate-token-count.js";
import { chunkMarkdown } from "./chunk-markdown.js";

const countWords = (text: string): number =>
    text.trim().split(/\s+/).filter(Boolean).length;

describe("chunkMarkdown", () => {
    describe("the call", () => {
        it("takes the bare document and uses every default", () => {
            const markdown = "# Title\n\nHello world.";

            expect(chunkMarkdown(markdown)).toEqual([
                {
                    text: markdown,
                    start: 0,
                    end: 21,
                    tokenCount: estimateTokenCount(markdown),
                    headingPath: ["Title"],
                },
            ]);
        });

        it("takes one arguments object", () => {
            expect(
                chunkMarkdown({
                    markdown: "# Title\n\nHello world.",
                    maxTokens: 10,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "# Title\n\nHello world.",
                    start: 0,
                    end: 21,
                    tokenCount: 4,
                    headingPath: ["Title"],
                },
            ]);
        });

        it("gives [] for an empty document", () => {
            expect(chunkMarkdown("")).toEqual([]);
        });

        it("gives [] for a document of only whitespace", () => {
            expect(chunkMarkdown(" \n\n\t\n  ")).toEqual([]);
        });

        it("does not change a frozen arguments object", () => {
            const input = Object.freeze({
                markdown: "# A\n\none two.\n\n## B\n\nthree four.",
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunkMarkdown(input)).toEqual(chunkMarkdown({ ...input }));
            expect(input.markdown).toBe(
                "# A\n\none two.\n\n## B\n\nthree four.",
            );
        });

        it("reads \\r\\n line breaks", () => {
            expect(
                chunkMarkdown({
                    markdown:
                        "# Title\r\n\r\nOne two.\r\n\r\n## Sub\r\n\r\nThree four.",
                    maxTokens: 4,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "# Title\r\n\r\nOne two.",
                    start: 0,
                    end: 19,
                    tokenCount: 4,
                    headingPath: ["Title"],
                },
                {
                    text: "## Sub\r\n\r\nThree four.",
                    start: 23,
                    end: 44,
                    tokenCount: 4,
                    headingPath: ["Title", "Sub"],
                },
            ]);
        });
    });

    describe("where a chunk starts", () => {
        it("cuts before a heading rather than after it", () => {
            expect(
                chunkMarkdown({
                    markdown: "One two three.\n\n# Next\n\nFour five.",
                    maxTokens: 5,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "One two three.",
                    start: 0,
                    end: 14,
                    tokenCount: 3,
                    headingPath: [],
                },
                {
                    text: "# Next\n\nFour five.",
                    start: 16,
                    end: 34,
                    tokenCount: 4,
                    headingPath: ["Next"],
                },
            ]);
        });

        it("prefers a higher-level heading to a later lower-level one", () => {
            const first = "aaaa bbbb cccc dddd eeee ffff gggg hhhh.";
            const rest = "## High\n\ng h\n\n### Low\n\ne f\n\ni j k l m n o p.";
            const chunks = chunkMarkdown({
                markdown: `${first}\n\n${rest}`,
                maxTokens: 16,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([first, rest]);
            expect(chunks[1]!.headingPath).toEqual(["High"]);
        });

        it("cuts a paragraph that does not fit at sentences", () => {
            expect(
                chunkMarkdown({
                    markdown: "One two three. Four five six. Seven eight nine.",
                    maxTokens: 6,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "One two three. Four five six.",
                    start: 0,
                    end: 29,
                    tokenCount: 6,
                    headingPath: [],
                },
                {
                    text: "Seven eight nine.",
                    start: 30,
                    end: 47,
                    tokenCount: 3,
                    headingPath: [],
                },
            ]);
        });

        it("cuts a heading that does not fit alone at words", () => {
            const chunks = chunkMarkdown({
                markdown: "# one two three four five six",
                maxTokens: 3,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "# one two",
                "three four five",
                "six",
            ]);
            expect(chunks.map((chunk) => chunk.headingPath)).toEqual([
                ["one two three four five six"],
                ["one two three four five six"],
                ["one two three four five six"],
            ]);
        });

        it("repeats the end of the chunk before it between ordinary chunks", () => {
            expect(
                chunkMarkdown({
                    markdown: "One two. Three four. Five six.",
                    maxTokens: 4,
                    overlapTokens: 2,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "One two. Three four.",
                    start: 0,
                    end: 20,
                    tokenCount: 4,
                    headingPath: [],
                },
                {
                    text: "Three four. Five six.",
                    start: 9,
                    end: 30,
                    tokenCount: 4,
                    headingPath: [],
                },
            ]);
        });

        it("repeats nothing with overlapTokens 0", () => {
            const chunks = chunkMarkdown({
                markdown: "One two. Three four. Five six.",
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "One two. Three four.",
                "Five six.",
            ]);
        });
    });

    describe("headingPath", () => {
        it("follows nested headings and a return to a shallower one", () => {
            const chunks = chunkMarkdown({
                markdown: [
                    "intro text",
                    "# A\n\na1",
                    "## B\n\nb1",
                    "### C\n\nc1",
                    "## E\n\ne1",
                    "# D\n\nd1",
                ].join("\n\n"),
                maxTokens: 3,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "intro text",
                "# A\n\na1",
                "## B\n\nb1",
                "### C\n\nc1",
                "## E\n\ne1",
                "# D\n\nd1",
            ]);
            expect(chunks.map((chunk) => chunk.headingPath)).toEqual([
                [],
                ["A"],
                ["A", "B"],
                ["A", "B", "C"],
                ["A", "E"],
                ["D"],
            ]);
        });

        it("gives a chunk cut from the middle of a block the path of its block", () => {
            const chunks = chunkMarkdown({
                markdown: "# Head\n\nOne two. Three four. Five six.",
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "# Head\n\nOne two.",
                "Three four. Five six.",
            ]);
            expect(chunks.map((chunk) => chunk.headingPath)).toEqual([
                ["Head"],
                ["Head"],
            ]);
        });

        it("reads underlined headings", () => {
            expect(
                chunkMarkdown({
                    markdown: "Title\n=====\n\nbody\n\nSub\n---\n\nmore",
                    maxTokens: 3,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "Title\n=====\n\nbody",
                    start: 0,
                    end: 17,
                    tokenCount: 3,
                    headingPath: ["Title"],
                },
                {
                    text: "Sub\n---\n\nmore",
                    start: 19,
                    end: 32,
                    tokenCount: 3,
                    headingPath: ["Title", "Sub"],
                },
            ]);
        });
    });

    describe("fences", () => {
        it("keeps a fence that fits whole although a cut inside it would fill the chunk better", () => {
            const chunks = chunkMarkdown({
                markdown: "Intro words here.\n\n```\na b c\n```\n\nTail words.",
                maxTokens: 6,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks).toEqual([
                {
                    text: "Intro words here.",
                    start: 0,
                    end: 17,
                    tokenCount: 3,
                    headingPath: [],
                },
                {
                    text: "```\na b c\n```",
                    start: 19,
                    end: 32,
                    tokenCount: 5,
                    headingPath: [],
                },
                {
                    text: "Tail words.",
                    start: 34,
                    end: 45,
                    tokenCount: 2,
                    headingPath: [],
                },
            ]);
        });

        it.each([
            ["fence", "```\nl1 a\n```", 5],
            ["table", "| a | b |\n| - | - |\n| 1 | 2 |", 15],
        ])(
            "leaves a heading alone before a %s that fits whole but not beside it",
            (_kind, block, maxTokens) => {
                const chunks = chunkMarkdown({
                    markdown: `# Code\n\n${block}`,
                    maxTokens,
                    overlapTokens: 0,
                    countTokens: countWords,
                });

                expect(chunks.map((chunk) => chunk.text)).toEqual([
                    "# Code",
                    block,
                ]);
            },
        );

        it("splits a fence that does not fit on lines, each part a complete fence", () => {
            expect(
                chunkMarkdown({
                    markdown:
                        "Before text.\n\n```ts\nl1 a\nl2 b\nl3 c\n```\n\nAfter text.",
                    maxTokens: 6,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "Before text.",
                    start: 0,
                    end: 12,
                    tokenCount: 2,
                    headingPath: [],
                },
                {
                    text: "```ts\nl1 a\nl2 b\n```",
                    start: 20,
                    end: 29,
                    tokenCount: 6,
                    headingPath: [],
                },
                {
                    text: "```ts\nl3 c\n```",
                    start: 30,
                    end: 34,
                    tokenCount: 4,
                    headingPath: [],
                },
                {
                    text: "After text.",
                    start: 40,
                    end: 51,
                    tokenCount: 2,
                    headingPath: [],
                },
            ]);
        });

        it("closes every part of an unclosed fence with its own marker", () => {
            expect(
                chunkMarkdown({
                    markdown: "~~~py\nl1 a\nl2 b\nl3 c",
                    maxTokens: 6,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "~~~py\nl1 a\nl2 b\n~~~",
                    start: 6,
                    end: 15,
                    tokenCount: 6,
                    headingPath: [],
                },
                {
                    text: "~~~py\nl3 c\n~~~",
                    start: 16,
                    end: 20,
                    tokenCount: 4,
                    headingPath: [],
                },
            ]);
        });

        it("splits a fence with \\r\\n line breaks", () => {
            expect(
                chunkMarkdown({
                    markdown: "```\r\na b\r\nc d\r\n```",
                    maxTokens: 4,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "```\r\na b\n```",
                    start: 5,
                    end: 8,
                    tokenCount: 4,
                    headingPath: [],
                },
                {
                    text: "```\r\nc d\n```",
                    start: 10,
                    end: 13,
                    tokenCount: 4,
                    headingPath: [],
                },
            ]);
        });

        it("gives a split fence the path of its heading", () => {
            const chunks = chunkMarkdown({
                markdown: "# Code\n\n```\nl1 a\nl2 b\n```",
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "# Code",
                "```\nl1 a\n```",
                "```\nl2 b\n```",
            ]);
            expect(chunks.map((chunk) => chunk.headingPath)).toEqual([
                ["Code"],
                ["Code"],
                ["Code"],
            ]);
        });

        it("cuts a fence that does not fit and has no lines like text", () => {
            const markdown = "```a b c\n```";
            const chunks = chunkMarkdown({
                markdown,
                maxTokens: 2,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "```a b",
                "c\n```",
            ]);
            for (const chunk of chunks) {
                expect(chunk.text).toBe(markdown.slice(chunk.start, chunk.end));
            }
        });

        it("cuts a fence like text when its opening and closing lines alone reach the limit", () => {
            const markdown = "```\na\n```";
            const chunks = chunkMarkdown({
                markdown,
                maxTokens: 2,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "```\na",
                "```",
            ]);
        });

        it("cuts a table like text when its header rows alone reach the limit", () => {
            const chunks = chunkMarkdown({
                markdown: "a | b\n--- | ---\n1 | 2",
                maxTokens: 6,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "a | b\n--- | ---",
                "1 | 2",
            ]);
        });

        it("keeps a table that fits whole when it follows text without a blank line", () => {
            const chunks = chunkMarkdown({
                markdown:
                    "Intro paragraph.\n| a | b |\n| --- | --- |\n| 1 | 2 |",
                maxTokens: 16,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "Intro paragraph.",
                "| a | b |\n| --- | --- |\n| 1 | 2 |",
            ]);
        });

        it("keeps the blank lines of a fence that is split", () => {
            const markdown =
                "```js\n\nconst alpha = 1;\n\nconst beta = 2;\nconst gamma = 3;\n\n```";
            const chunks = chunkMarkdown({
                markdown,
                maxTokens: 40,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            });
            const bodies = chunks.map((chunk) =>
                chunk.text.slice("```js\n".length, -"\n```".length),
            );

            expect(bodies.join("\n")).toBe(
                "\nconst alpha = 1;\n\nconst beta = 2;\nconst gamma = 3;\n",
            );
            for (const chunk of chunks) {
                expect(chunk.tokenCount).toBeLessThanOrEqual(40);
                expect(chunk.text.startsWith("```js\n")).toBe(true);
                expect(chunk.text.endsWith("\n```")).toBe(true);
            }
        });

        it("cuts inside a line of a fence only when that line does not fit", () => {
            const chunks = chunkMarkdown({
                markdown: "```\nabcdefghijklmnop\n```",
                maxTokens: 12,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "```\nabcd\n```",
                "```\nefgh\n```",
                "```\nijkl\n```",
                "```\nmnop\n```",
            ]);
        });

        it.each([
            [
                "a fence",
                "```js\nconst alpha = 1;\nconst beta = 2;\nconst gamma = 3;\nconst delta = 4;\n```",
            ],
            [
                "a table",
                "| name | value |\n| --- | --- |\n| alpha | 1 |\n| beta | 2 |\n| gamma | 3 |",
            ],
        ])(
            "starts a chunk at the heading before %s that is split",
            (_kind, block) => {
                const chunks = chunkMarkdown({
                    markdown: `Intro words here now.\n\n## Code\n\n${block}`,
                    maxTokens: 12,
                    overlapTokens: 0,
                    countTokens: countWords,
                });

                expect(chunks[0]).toMatchObject({
                    text: "Intro words here now.",
                    headingPath: [],
                });
                expect(chunks[1]).toMatchObject({
                    text: "## Code",
                    headingPath: ["Code"],
                });
                expect(chunks.length).toBeGreaterThan(3);
                for (const chunk of chunks.slice(2)) {
                    expect(chunk.headingPath).toEqual(["Code"]);
                }
            },
        );

        it("leaves no whitespace at the end of a part of a split table", () => {
            const chunks = chunkMarkdown({
                markdown:
                    "| h1 | h2 |  \n| --- | --- |  \n| a | b |  \n| c | d |  ",
                maxTokens: 16,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "| h1 | h2 |  \n| --- | --- |  \n| a | b |",
                "| h1 | h2 |  \n| --- | --- |  \n| c | d |",
            ]);
            expect(chunks.map((chunk) => [chunk.start, chunk.end])).toEqual([
                [30, 39],
                [42, 51],
            ]);
        });

        it("leaves no whitespace at the end of a table row that is cut inside", () => {
            const chunks = chunkMarkdown({
                markdown: "a | b\n--- | ---\n1 | 2 | 3 | 4 | 5",
                maxTokens: 8,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.length).toBeGreaterThan(1);
            for (const chunk of chunks) {
                expect(chunk.text).toBe(chunk.text.trimEnd());
                expect(chunk.tokenCount).toBeLessThanOrEqual(8);
            }
        });

        it("keeps a heading that follows another heading with its own text", () => {
            const chunks = chunkMarkdown({
                markdown: "# Title\n\n## Section\n\nHello world from the body.",
                maxTokens: 6,
                overlapTokens: 0,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "# Title",
                "## Section\n\nHello",
                "world from the body.",
            ]);
            expect(chunks.map((chunk) => chunk.headingPath)).toEqual([
                ["Title"],
                ["Title", "Section"],
                ["Title", "Section"],
            ]);
        });

        it("ends a chunk before the last of several headings in a row", () => {
            const chunks = chunkMarkdown({
                markdown: "# A\n\n## B\n\n### C\n\nOne two three four.",
                maxTokens: 6,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "# A\n\n## B",
                "### C\n\nOne two three four.",
            ]);
        });

        it.each([
            ["a fence", "```\n👨‍👩‍👧‍👦\n```", 12],
            ["a table", "| a |\n| - |\n| 👨‍👩‍👧‍👦 |", 12],
        ])(
            "cuts %s like text when one character does not fit beside its wrapper",
            (_kind, markdown, maxTokens) => {
                const chunks = chunkMarkdown({
                    markdown,
                    maxTokens,
                    overlapTokens: 0,
                });

                expect(chunks.length).toBeGreaterThan(1);
                // Every character that is not whitespace is in a chunk, in order.
                expect(
                    chunks
                        .map((chunk) => chunk.text)
                        .join("")
                        .replace(/\s/g, ""),
                ).toBe(markdown.replace(/\s/g, ""));
                for (const chunk of chunks) {
                    expect(chunk.tokenCount).toBeLessThanOrEqual(maxTokens);
                    expect(chunk.text).toBe(
                        markdown.slice(chunk.start, chunk.end),
                    );
                }
            },
        );

        it("keeps a heading with its text when the chunk repeats the text before it", () => {
            const words = (count: number, word: string): string =>
                Array.from({ length: count }, () => word).join(" ");
            const intro = `${words(99, "intro")} end.`;
            const body = `${words(699, "body")} end.`;
            const chunks = chunkMarkdown({
                markdown: `${intro}\n\n# Heading\n\n${body}`,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                intro,
                `# Heading\n\n${body}`,
            ]);
            expect(chunks.map((chunk) => chunk.headingPath)).toEqual([
                [],
                ["Heading"],
            ]);
        });

        it("reads a heading mark with no title as a heading", () => {
            const chunks = chunkMarkdown({
                markdown: "#\n\nHello world.",
                maxTokens: 20,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.headingPath)).toEqual([[""]]);
        });

        it("keeps a heading with the start of a text block that fits alone but not beside it", () => {
            const chunks = chunkMarkdown({
                markdown:
                    "Intro one two.\n\n## Section\n\nOne two three. Four five six seven eight.",
                maxTokens: 7,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "Intro one two.",
                "## Section\n\nOne two three.",
                "Four five six seven eight.",
            ]);
        });

        it("keeps a heading with the start of one long word under the default limit", () => {
            const chunks = chunkMarkdown(`# Title\n\n${"a".repeat(3200)}`);

            expect(chunks).toHaveLength(2);
            expect(chunks[0]!.text.startsWith("# Title\n\naaa")).toBe(true);
            expect(chunks[0]!.tokenCount).toBe(800);
            expect(chunks[1]!.headingPath).toEqual(["Title"]);
        });

        it("cuts the text after a heading as usual when the heading leaves no room", () => {
            const chunks = chunkMarkdown({
                markdown: "# One two three four\n\nFive six seven eight nine.",
                maxTokens: 5,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "# One two three four",
                "Five six seven eight nine.",
            ]);
        });

        it("gives every chunk its own heading path", () => {
            const chunks = chunkMarkdown({
                markdown: "# A\n\nOne two.\n\nThree four.",
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            });
            chunks[0]!.headingPath.push("changed");

            expect(chunks[1]!.headingPath).toEqual(["A"]);
        });

        it("reads a fence indented by four spaces as text", () => {
            const markdown =
                "- item one\n\n    ```js\n    a b c\n    ```\n\nafter";
            const chunks = chunkMarkdown({
                markdown,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "- item one",
                "    ```js\n    a b c",
                "    ```\n\nafter",
            ]);
            for (const chunk of chunks) {
                expect(chunk.text).toBe(markdown.slice(chunk.start, chunk.end));
                expect(chunk.headingPath).toEqual([]);
            }
        });
    });

    describe("tables", () => {
        it("splits a table that does not fit on rows, each part with the header and separator", () => {
            expect(
                chunkMarkdown({
                    markdown:
                        "| h1 | h2 |\n| --- | --- |\n| a | b |\n| c | d |\n| e | f |",
                    maxTokens: 15,
                    overlapTokens: 0,
                    countTokens: countWords,
                }),
            ).toEqual([
                {
                    text: "| h1 | h2 |\n| --- | --- |\n| a | b |",
                    start: 26,
                    end: 35,
                    tokenCount: 15,
                    headingPath: [],
                },
                {
                    text: "| h1 | h2 |\n| --- | --- |\n| c | d |",
                    start: 36,
                    end: 45,
                    tokenCount: 15,
                    headingPath: [],
                },
                {
                    text: "| h1 | h2 |\n| --- | --- |\n| e | f |",
                    start: 46,
                    end: 55,
                    tokenCount: 15,
                    headingPath: [],
                },
            ]);
        });

        it("keeps a table that fits whole", () => {
            const markdown = "a | b\n--- | ---\n1 | 2";

            expect(
                chunkMarkdown({
                    markdown,
                    maxTokens: 9,
                    overlapTokens: 0,
                    countTokens: countWords,
                }).map((chunk) => chunk.text),
            ).toEqual([markdown]);
        });
    });

    describe("overlap around a split fence", () => {
        it("repeats between ordinary chunks and never into or out of the fence parts", () => {
            const chunks = chunkMarkdown({
                markdown: [
                    "One two. Three four. Five six.",
                    "```\nl1 a\nl2 b\nl3 c\n```",
                    "Seven eight. Nine ten. Eleven twelve.",
                ].join("\n\n"),
                maxTokens: 4,
                overlapTokens: 2,
                countTokens: countWords,
            });

            expect(chunks.map((chunk) => chunk.text)).toEqual([
                "One two. Three four.",
                "Three four. Five six.",
                "```\nl1 a\n```",
                "```\nl2 b\n```",
                "```\nl3 c\n```",
                "Seven eight. Nine ten.",
                "Nine ten. Eleven twelve.",
            ]);
        });
    });

    describe("every chunk", () => {
        it("counts its own text and stays within maxTokens in a longer mixed document", () => {
            const markdown = [
                "# Guide",
                "Intro sentence one. Intro sentence two. Intro sentence three. Intro sentence four.",
                "## Code",
                "```js\nconst a = 1;\nconst b = 2;\nconst c = 3;\nconst d = 4;\nconst e = 5;\n```",
                "## Data",
                "key | value\n--- | ---\na | 1\nb | 2\nc | 3\nd | 4",
                "Closing words go here. And more words follow after that.",
            ].join("\n\n");
            const chunks = chunkMarkdown({
                markdown,
                maxTokens: 12,
                overlapTokens: 3,
                countTokens: countWords,
            });

            expect(chunks.length).toBeGreaterThan(6);
            for (const chunk of chunks) {
                expect(chunk.tokenCount).toBeLessThanOrEqual(12);
                expect(chunk.tokenCount).toBe(countWords(chunk.text));
            }
            expect(
                chunks.filter((chunk) => chunk.text.startsWith("```js")),
            ).toHaveLength(3);
            expect(
                chunks.filter((chunk) => chunk.text.startsWith("key | value")),
            ).toHaveLength(2);
        });
    });

    describe("errors", () => {
        it("throws when maxTokens is not a positive integer", () => {
            expect(() =>
                chunkMarkdown({ markdown: "a", maxTokens: 0 }),
            ).toThrow(
                new RangeError(
                    "chunkMarkdown: maxTokens must be a positive integer, received 0",
                ),
            );
        });

        it("throws when overlapTokens is not below maxTokens", () => {
            expect(() =>
                chunkMarkdown({
                    markdown: "a",
                    maxTokens: 5,
                    overlapTokens: 5,
                }),
            ).toThrow(
                new RangeError(
                    "chunkMarkdown: overlapTokens must be a non-negative integer below maxTokens, received 5",
                ),
            );
        });

        it("throws when one character alone counts more than maxTokens", () => {
            expect(() =>
                chunkMarkdown({
                    markdown: "ab",
                    maxTokens: 1,
                    overlapTokens: 0,
                    countTokens: (text) => text.length * 2,
                }),
            ).toThrow(
                new RangeError(
                    "chunkMarkdown: maxTokens must be at least the token count of one character, received 1",
                ),
            );
        });

        it("throws the engine's RangeError for an invalid locale", () => {
            expect(() =>
                chunkMarkdown({
                    markdown: "One two three four.",
                    maxTokens: 2,
                    overlapTokens: 0,
                    countTokens: countWords,
                    locale: "not a locale!",
                }),
            ).toThrow(RangeError);
        });
    });

    it("splits a paragraph of very many lines", () => {
        const markdown = "A line of a log.\n".repeat(130_000);

        expect(
            chunkMarkdown({ markdown, maxTokens: 100, overlapTokens: 0 })
                .length,
        ).toBeGreaterThan(1);
    }, 30_000);

    it("reads a line that starts with inline code in three backticks as text", () => {
        const markdown = [
            "# One",
            "",
            "```npm i left-pad``` installs it.",
            "",
            "# Two",
            "",
            "More text here.",
        ].join("\n");
        const chunks = chunkMarkdown({
            markdown,
            maxTokens: 45,
            overlapTokens: 0,
            countTokens: (text) => text.length,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            "# One\n\n```npm i left-pad``` installs it.",
            "# Two\n\nMore text here.",
        ]);
    });

    it("reads dashes under a list item or a quote as a rule", () => {
        for (const line of ["- only item here", "1. first", "> quoted line"]) {
            const chunks = chunkMarkdown({
                markdown: `# Guide\n\n${line}\n---\n\nbody text goes here`,
                maxTokens: 4,
                overlapTokens: 0,
                countTokens: (text) => text.split(/\s+/).length,
            });

            for (const { headingPath } of chunks) {
                expect(headingPath).toEqual(["Guide"]);
            }
        }
    });

    it("keeps all the text of a document with lone \\r line breaks", () => {
        expect(
            chunkMarkdown("# Title\rBody one.\r\rBody two.").map(
                (chunk) => chunk.text,
            ),
        ).toEqual(["# Title\rBody one.\r\rBody two."]);
        expect(
            chunkMarkdown({
                markdown: "```\ra\rb\r```",
                maxTokens: 9,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            }).map((chunk) => chunk.text),
        ).toEqual(["```\ra\n```", "```\rb\n```"]);
    });

    it("keeps text beside the last of several headings in a row", () => {
        const split = (markdown: string): string[] =>
            chunkMarkdown({
                markdown,
                maxTokens: 40,
                overlapTokens: 0,
                countTokens: (text) => text.length,
            }).map((chunk) => chunk.text);
        const body = "Run the installer. Then restart it.";

        expect(split(`## Alpha release\n\n## Beta release\n\n${body}`)).toEqual(
            [
                "## Alpha release",
                "## Beta release\n\nRun the installer.",
                "Then restart it.",
            ],
        );
        expect(split(`## 3.0.0\n\n## 2.0.0\n\n## 1.0.0\n\n${body}`)).toEqual([
            "## 3.0.0\n\n## 2.0.0",
            "## 1.0.0\n\nRun the installer.",
            "Then restart it.",
        ]);
    });

    it("ends a table at a heading that holds a bar", () => {
        const chunks = chunkMarkdown({
            markdown:
                "| a |\n| - |\n| 1 |\n## `string | number`\n\nbody one two three four five six",
            maxTokens: 12,
            overlapTokens: 0,
            countTokens: (text) =>
                text.trim().split(/\s+/).filter(Boolean).length,
        });
        expect(chunks.at(-1)).toMatchObject({
            headingPath: ["`string | number`"],
        });
        expect(chunks[0]!.text).toBe("| a |\n| - |\n| 1 |");
    });

    it.each(["- ```sh", "1. ```sh", "* ~~~"])(
        "keeps the headings after a list item that opens a fence with %s",
        (opening) => {
            const indent = " ".repeat(opening.indexOf(" ") + 1);
            const close = opening.includes("~") ? "~~~" : "```";
            const markdown = `# Guide\n\n${opening}\n${indent}# install\n\n${indent}npm i\n${indent}${close}\n\n## Usage\n\nCall the function now.\n\n## API\n\nIt returns a value always.`;
            const chunks = chunkMarkdown({
                markdown,
                maxTokens: 9,
                overlapTokens: 0,
                countTokens: (text) => text.trim().split(/\s+/).length,
            });

            expect(chunks.map(({ text }) => text).join("")).not.toContain(
                `${close}\n## `,
            );
            expect(chunks.at(-1)?.headingPath).toEqual(["Guide", "API"]);
            expect(chunks.map(({ headingPath }) => headingPath)).toContainEqual(
                ["Guide", "Usage"],
            );
            expect(
                chunks.map(({ headingPath }) => headingPath),
            ).not.toContainEqual(["install"]);
        },
    );

    it("ends a fence in a list item where the item ends", () => {
        const chunks = chunkMarkdown({
            markdown: "- ```sh\n  npm i\n\n# Next\n\nSome text to read here.",
            maxTokens: 6,
            overlapTokens: 0,
            countTokens: (text) => text.trim().split(/\s+/).length,
        });

        expect(chunks.at(-1)?.headingPath).toEqual(["Next"]);
    });

    it("reads a heading after a byte order mark", () => {
        const chunks = chunkMarkdown({
            markdown:
                "\uFEFF# Title\n\nIntro text here.\n\n## Sub\n\nBody text goes here.",
            maxTokens: 6,
            overlapTokens: 0,
            countTokens: (text) => text.trim().split(/\s+/).length,
        });

        expect(chunks.map(({ headingPath }) => headingPath)).toEqual([
            ["Title"],
            ["Title", "Sub"],
        ]);
    });
});
