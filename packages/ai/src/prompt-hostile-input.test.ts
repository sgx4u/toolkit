import { describe, expect, it } from "vitest";
import {
    createMcpToolResultMessage,
    escapePromptDelimiters,
    formatTranscript,
    fromOpenAiResponsesInput,
    parseChoice,
    parseCitations,
    parseTaggedOutput,
    stripReasoningBlocks,
    wrapUntrustedText,
} from "./index.js";

/** Long texts that a slow pattern would hang on. */
const hostileTexts = [
    "<".repeat(100_000),
    "< ".repeat(100_000),
    "<think".repeat(20_000),
    "<think ".repeat(20_000),
    "</think>".repeat(20_000),
    "`".repeat(100_000),
    "[1".repeat(100_000),
    "answer ".repeat(20_000),
    `answer${" *".repeat(100_000)}`,
    " ".repeat(100_000),
    "*".repeat(100_000),
];

describe("hostile input", () => {
    it.each(hostileTexts.map((text) => [text.slice(0, 12), text]))(
        "reads %j quickly",
        (_, text) => {
            const started = Date.now();
            escapePromptDelimiters(text);
            wrapUntrustedText({ text });
            parseTaggedOutput({ text, tags: ["think"] });
            stripReasoningBlocks({ text });
            parseChoice({ text, choices: ["a", "b"] });
            parseCitations({ text, documents: [] });
            createMcpToolResultMessage({
                toolCall: { id: "1", name: "f" },
                result: { content: [{ type: "text", text }] },
            });
            formatTranscript({
                messages: fromOpenAiResponsesInput({
                    input: [
                        { role: "user", content: text },
                        { role: "assistant", content: text },
                    ],
                }),
            });

            expect(Date.now() - started).toBeLessThan(5000);
        },
    );

    // Long enough that a pattern in square time takes well over the limit.
    it.each(["A) x%", "B%", "Answer: B.%", "x%B)", "I choose B%"])(
        "parseChoice stays fast on a blank run in %j",
        (shape) => {
            for (const gap of ["\n", "\n ", " ", "\n*", "_", "("]) {
                const text = `${shape.replace("%", gap.repeat(60_000))}end`;
                const started = Date.now();
                parseChoice({ text, choices: ["Paris", "London"] });

                expect(Date.now() - started).toBeLessThan(1000);
            }
        },
    );
});
