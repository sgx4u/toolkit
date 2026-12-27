import { describe, expect, it } from "vitest";
import * as promptTopic from "./topics/prompt.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may return, or throw the
 * `RangeError` it documents, which starts with the function name. Any other
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

const messages = [
    { role: "system", content: "Hello" },
    { role: "user", content: [{ type: "text", text: "Hello" }] },
    {
        role: "assistant",
        content: [{ type: "toolCall", id: "1", name: "f", arguments: "{}" }],
    },
    { role: "tool", toolCallId: "1", name: "f", content: "Hello" },
];

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    toOpenAiResponsesInput: [{ role: "user", content: "Hi" }],
    allocateTokenBudget: { maxTokens: 10, sections: { a: { tokens: 5 } } },
    checkMessages: messages,
    clearOldToolResults: {
        messages,
        keepLast: 1,
        placeholder: "Hello",
        keepTools: ["f"],
    },
    compactMessages: { messages, maxTokens: 100, summarize: () => "s" },
    countMessageTokens: { messages, messageOverheadTokens: 1 },
    createMcpToolResultMessage: {
        toolCall: { id: "1", name: "f" },
        result: { content: [{ type: "text", text: "Hello" }] },
    },
    createTaggedOutputStream: { tags: ["answer"] },
    createToolResultMessage: {
        toolCall: { id: "1", name: "f" },
        result: "Hello",
    },
    escapePromptDelimiters: "Hello",
    formatChoices: ["Hello"],
    formatDocuments: [{ content: "Hello", title: "Hello" }],
    formatFewShotExamples: [{ input: "Hello", output: "Hello" }],
    formatPrompt: { template: "Hi {{name}}", values: { name: "Ada" } },
    fromAnthropicMessages: {
        messages: [{ role: "user", content: "Hello" }],
    },
    fromOpenAiMessages: [{ role: "user", content: "Hello" }],
    formatTranscript: { messages },
    fromOpenAiResponsesInput: {
        instructions: "Hello",
        input: [{ role: "user", content: "Hello" }],
    },
    getTemplateVariables: "Hello {{name}}",
    normalizeMessages: messages,
    parseChoice: { text: "A", choices: ["Hello"] },
    parseCitations: { text: "Hello [1]", documents: [{ content: "Hello" }] },
    parseTaggedOutput: { text: "<a>Hello</a>", tags: ["a"] },
    repairToolCalls: { messages, missingResult: "Hello" },
    stripReasoningBlocks: { text: "<think>a</think>Hello" },
    toAnthropicMessages: messages,
    toGeminiContents: messages,
    toOpenAiMessages: messages,
    wrapUntrustedText: { text: "Hello", tag: "a" },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "__proto__",
    "</a><a>",
    "{{constructor}}",
    "<".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "\r\n",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];

const functionNames = Object.entries(promptTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns or throws its own error",
        async (name) => {
            const call = (
                promptTopic as unknown as Record<
                    string,
                    (argument: unknown) => unknown
                >
            )[name]!;

            for (const argument of listArguments(ordinaryArguments[name])) {
                try {
                    await call(argument);
                } catch (error) {
                    expect(error).toBeInstanceOf(RangeError);
                    expect((error as Error).message).toContain(`${name}: `);
                }
            }
        },
    );
});

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary];
    if (typeof ordinary === "string") variants.push(...awkwardTexts);
    if (Array.isArray(ordinary)) variants.push([]);
    else if (typeof ordinary === "object" && ordinary !== null) {
        for (const [field, value] of Object.entries(ordinary)) {
            const awkward =
                typeof value === "string"
                    ? awkwardTexts
                    : typeof value === "number"
                      ? awkwardNumbers
                      : Array.isArray(value)
                        ? [[]]
                        : [];
            for (const other of awkward) {
                variants.push({ ...ordinary, [field]: other });
            }
        }
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
