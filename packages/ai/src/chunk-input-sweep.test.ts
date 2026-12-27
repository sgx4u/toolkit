import { describe, expect, it } from "vitest";
import * as chunkTopic from "./topics/chunk.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and with
 * the awkward values its types allow. A call may return, or throw the
 * package's own `RangeError` (`<functionName>: ...`). Anything else fails: an
 * engine error, or a changed input, because every argument is frozen.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const markdown = [
    "# Guide",
    "",
    "One two three. Four five six.",
    "",
    "```js",
    "const first = 1;",
    "const second = 2;",
    "```",
    "",
    "| name | value |",
    "| ---- | ----- |",
    "| a    | 1     |",
    "| b    | 2     |",
    "",
    "## Setup",
    "",
    "Seven eight nine ten.",
].join("\n");

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    batchByTokens: {
        items: ["alpha", "beta", "gamma"],
        maxTokens: 12,
        toText: (item: string) => item,
        maxItems: 2,
    },
    chunkBySimilarity: {
        segments: [
            { text: "One two three.", embedding: [1, 0] },
            { text: "Four five six.", embedding: [0.9, 0.1] },
        ],
        threshold: 0.5,
        maxTokens: 12,
        separator: " ",
    },
    chunkCode: {
        code: "function a() {\n    return 1;\n}\n\nfunction b() {\n    return 2;\n}",
        maxTokens: 12,
        overlapTokens: 3,
    },
    chunkDiff: {
        diff: "--- a/x.ts\n+++ b/x.ts\n@@ -1,2 +1,2 @@\n-one\n+two\n three\n",
        maxTokens: 40,
    },
    chunkHtml: {
        html: "<p>One two three.</p><p>Four five six.</p>",
        maxTokens: 12,
        overlapTokens: 3,
    },
    chunkJson: {
        value: { a: 1, b: [true, "two"], c: null },
        maxTokens: 12,
    },
    chunkTable: {
        rows: [
            ["name", "n"],
            ["a", "1"],
            ["b", "2"],
        ],
        maxTokens: 12,
        overlapTokens: 3,
    },
    chunkSegments: {
        segments: [{ text: "One two three." }, { text: "Four five six." }],
        maxTokens: 12,
        overlapTokens: 3,
    },
    chunkTranscript: {
        transcript:
            "1\n00:00:00,000 --> 00:00:01,000\nHello there.\n\n2\n00:00:01,000 --> 00:00:02,000\nNext cue.",
        maxTokens: 12,
        overlapTokens: 3,
    },
    chunkMarkdown: { markdown, maxTokens: 12, overlapTokens: 3 },
    chunkMessages: {
        messages: [
            { role: "user", content: "One two three." },
            { role: "assistant", content: "Four five six." },
        ],
        maxTokens: 12,
        overlapMessages: 1,
        overheadTokens: 1,
    },
    chunkText: {
        text: "One two three. Four five six.\n\nSeven eight nine ten.",
        maxTokens: 8,
        overlapTokens: 2,
    },
    expandChunk: {
        text: "One two three. Four five six.",
        start: 0,
        end: 14,
        maxTokens: 12,
    },
    mergeChunks: {
        chunks: [
            { text: "One two three.", start: 0, end: 14 },
            { text: "Four five six.", start: 15, end: 29 },
        ],
        text: "One two three. Four five six.",
    },
    selectDiverseChunks: {
        items: [
            { text: "alpha", embedding: [1, 0] },
            { text: "beta", embedding: [0, 1] },
        ],
        queryEmbedding: [1, 0],
        limit: 2,
        relevanceWeight: 0.5,
    },
    selectWithinTokenBudget: {
        items: ["alpha", "beta", "gamma"],
        maxTokens: 12,
        toText: (item: string) => item,
    },
    truncateDiffToTokens: {
        diff: "--- a/x.ts\n+++ b/x.ts\n@@ -1,2 +1,2 @@\n-one\n+two\n three\n",
        maxTokens: 12,
    },
    truncateJsonToTokens: {
        value: { a: 1, b: [true, "two"], c: null },
        maxTokens: 12,
    },
    truncateMarkdownToTokens: { markdown, maxTokens: 30 },
    truncateMessagesToTokens: {
        messages: [
            { role: "system", content: "Be brief." },
            { role: "user", content: "One two three." },
            { role: "assistant", content: "Four five six." },
        ],
        maxTokens: 12,
        overheadTokens: 1,
    },
    truncateTextToTokens: {
        text: "One two three. Four five six.\n\nSeven eight nine ten.",
        maxTokens: 12,
    },
};

/**
 * Sizes a caller passes by mistake: zero, a negative, a fraction, one, and a
 * size far above the text.
 */
const awkwardNumbers = [0, -1, 1.5, 1, 1_000_000, Number.NaN];

/** Lists a caller passes by mistake: an empty one. */
const awkwardArrays = [[]];

/**
 * Arguments that reach the fields an ordinary argument cannot hold together
 * with the ones it has.
 */
const otherArguments: Record<string, unknown[]> = {
    truncateTextToTokens: ["end", "both"].map((keep) => ({
        text: "One two three. Four five six.\n\nSeven eight nine ten.",
        maxTokens: 12,
        keep,
    })),
    chunkBySimilarity: [
        {
            segments: [
                { text: "One two three.", embedding: [1, 0] },
                { text: "Four five six.", embedding: [0, 1] },
            ],
            percentile: 50,
        },
    ],
};

/** Text a caller passes by mistake: empty, only whitespace, and one character. */
const awkwardStrings = ["", " \n\n ", "a"];

/** Fields the sweep also leaves out, because every function that takes them has a default. */
const optionalFields = ["overlapTokens", "overlapMessages"];

/** The functions that also take their text alone, as the whole argument. */
const bareTextFunctions = [
    "chunkCode",
    "chunkDiff",
    "chunkHtml",
    "chunkMarkdown",
    "chunkText",
];

const functionNames = Object.entries(chunkTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own RangeError",
        (name) => {
            const call = (
                chunkTopic as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            const usualArguments = [
                ordinaryArguments[name],
                ...(otherArguments[name] ?? []),
            ];
            for (const argument of usualArguments.flatMap((usual) =>
                listArguments(usual, bareTextFunctions.includes(name)),
            )) {
                let thrown: unknown;
                try {
                    call(argument);
                } catch (error) {
                    thrown = error;
                }

                if (thrown === undefined) continue;
                expect(thrown, describeCall(name, argument)).toBeInstanceOf(
                    RangeError,
                );
                expect(
                    (thrown as RangeError).message,
                    describeCall(name, argument),
                ).toMatch(new RegExp(`^${name}: `));
            }
        },
    );
});

/**
 * Lists the ordinary argument and its awkward forms: a string replaced by every
 * awkward string, a number or a list likewise, and each field of an arguments
 * object replaced by every awkward value of its kind, or left out when it is
 * optional. Every value is frozen, so a function that changes its input throws
 * a `TypeError` and fails the sweep.
 */
function listArguments(ordinary: unknown, takesBareText: boolean): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary)];
    if (typeof ordinary === "object" && ordinary !== null) {
        // A function that takes a bare text is called with it too.
        if (takesBareText) {
            if ("text" in ordinary) variants.push(ordinary.text);
            if ("code" in ordinary) variants.push(ordinary.code);
            if ("diff" in ordinary) variants.push(ordinary.diff);
            if ("html" in ordinary) variants.push(ordinary.html);
            if ("markdown" in ordinary) variants.push(ordinary.markdown);
        }
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
            if (optionalFields.includes(field)) {
                variants.push({ ...ordinary, [field]: undefined });
            }
        }
    }

    return variants.map(freezeDeeply);
}

/** Freezes a value and everything it holds. */
function freezeDeeply<ValueType>(value: ValueType): ValueType {
    if (typeof value === "object" && value !== null) {
        Object.values(value).forEach(freezeDeeply);
        Object.freeze(value);
    }

    return value;
}

/** The awkward forms of one value: none for a value that is not a string, a number or a list. */
function listAwkwardValues(value: unknown): unknown[] {
    if (typeof value === "string") return awkwardStrings;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return awkwardArrays;

    return [];
}

/** Names a call in a failure message. */
function describeCall(name: string, argument: unknown): string {
    return `${name}(${JSON.stringify(argument)})`;
}
