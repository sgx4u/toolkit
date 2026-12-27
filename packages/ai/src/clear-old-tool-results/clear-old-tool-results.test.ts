import { describe, expect, it } from "vitest";
import { toAnthropicMessages } from "../to-anthropic-messages/to-anthropic-messages.js";
import { toGeminiContents } from "../to-gemini-contents/to-gemini-contents.js";
import { toOpenAiMessages } from "../to-openai-messages/to-openai-messages.js";
import { toOpenAiResponsesInput } from "../to-openai-responses-input/to-openai-responses-input.js";
import type { PromptMessageType } from "../types/prompt-message.type.js";
import { clearOldToolResults } from "./clear-old-tool-results.js";

const placeholder = "[Old tool result cleared]";

const messages: PromptMessageType[] = [
    { role: "user", content: "Look it up" },
    {
        role: "assistant",
        content: [
            { type: "toolCall", id: "1", name: "search", arguments: {} },
            { type: "toolCall", id: "2", name: "memory", arguments: {} },
        ],
    },
    {
        role: "tool",
        toolCallId: "1",
        content: [{ type: "image", data: "AAAA", mediaType: "image/png" }],
        isError: true,
        providerFields: { anthropic: { cache_control: { type: "ephemeral" } } },
    },
    { role: "tool", toolCallId: "2", content: "note" },
    {
        role: "assistant",
        content: [{ type: "toolCall", id: "3", name: "search", arguments: {} }],
    },
    { role: "tool", toolCallId: "3", name: "search", content: "page" },
];

/** The content of every tool message. */
function listResults(list: PromptMessageType[]): unknown[] {
    return list.flatMap((message) =>
        message.role === "tool" ? [message.content] : [],
    );
}

describe("clearOldToolResults", () => {
    it("keeps the newest results and the error mark", () => {
        const copy = structuredClone(messages);
        const result = clearOldToolResults({ messages, keepLast: 1 });

        expect(result.clearedCount).toBe(2);
        expect(listResults(result.messages)).toEqual([
            placeholder,
            placeholder,
            "page",
        ]);
        expect(result.messages[2]).toEqual({
            role: "tool",
            toolCallId: "1",
            content: placeholder,
            isError: true,
            providerFields: {
                anthropic: { cache_control: { type: "ephemeral" } },
            },
        });
        expect(result.messages[1]).toBe(messages[1]);
        expect(result.messages[5]).toBe(messages[5]);
        expect(messages).toEqual(copy);
    });

    it.each([
        [0, 3],
        [2, 1],
        [3, 0],
        [10, 0],
    ])("clears with keepLast %i", (keepLast, count) => {
        expect(clearOldToolResults({ messages, keepLast }).clearedCount).toBe(
            count,
        );
    });

    it("changes nothing on a second call", () => {
        const first = clearOldToolResults({ messages, keepLast: 0 });
        const second = clearOldToolResults({
            messages: first.messages,
            keepLast: 0,
        });

        expect(second).toEqual({ messages: first.messages, clearedCount: 0 });
    });

    it("keeps the tools of keepTools, named by their call", () => {
        const result = clearOldToolResults({
            messages,
            keepLast: 0,
            keepTools: ["memory"],
            placeholder: "-",
        });

        expect(listResults(result.messages)).toEqual(["-", "note", "-"]);
    });

    it("drops fields that would be written in place of the content", () => {
        const { messages: cleared } = clearOldToolResults({
            messages: [
                ...messages.slice(0, 2),
                {
                    role: "tool",
                    toolCallId: "1",
                    content: "secret",
                    providerFields: {
                        "openai-chat": { content: "secret" },
                        "openai-responses": { output: "secret", id: "x" },
                        anthropic: { content: "secret" },
                        gemini: {
                            functionResponse: {
                                response: { result: "secret" },
                                parts: [{ text: "secret" }],
                            },
                        },
                    },
                },
            ],
            keepLast: 0,
        });

        for (const convert of [
            toOpenAiMessages,
            toOpenAiResponsesInput,
            toAnthropicMessages,
            toGeminiContents,
        ]) {
            const written = JSON.stringify(convert(cleared));
            expect(written).not.toContain("secret");
            expect(written).toContain(placeholder);
        }
    });

    it.each([-1, 1.5, Number.NaN])("throws for keepLast %s", (keepLast) => {
        expect(() => clearOldToolResults({ messages, keepLast })).toThrow(
            `clearOldToolResults: keepLast must be a non-negative integer, received ${keepLast}`,
        );
    });
});
