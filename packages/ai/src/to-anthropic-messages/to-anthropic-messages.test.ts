import { describe, expect, it } from "vitest";
import { toAnthropicMessages } from "./to-anthropic-messages.js";

const call = {
    type: "toolCall",
    id: "c1",
    name: "add",
    arguments: '{"a":1}',
} as const;

describe("toAnthropicMessages", () => {
    it("moves the system text and merges turns with results first", () => {
        expect(
            toAnthropicMessages([
                { role: "system", content: "A" },
                { role: "user", content: "1+2?" },
                {
                    role: "assistant",
                    content: [
                        {
                            type: "reasoning",
                            provider: "anthropic",
                            text: "",
                            signature: "s",
                        },
                        call,
                    ],
                },
                { role: "user", content: "and?" },
                { role: "tool", toolCallId: "c1", content: "", isError: true },
                { role: "system", content: "B" },
                { role: "user", content: "" },
            ]),
        ).toEqual({
            system: [
                { type: "text", text: "A" },
                { type: "text", text: "B" },
            ],
            messages: [
                { role: "user", content: "1+2?" },
                {
                    role: "assistant",
                    content: [
                        { type: "thinking", thinking: "", signature: "s" },
                        {
                            type: "tool_use",
                            id: "c1",
                            name: "add",
                            input: { a: 1 },
                        },
                    ],
                },
                {
                    role: "user",
                    content: [
                        {
                            type: "tool_result",
                            tool_use_id: "c1",
                            content: "Error",
                            is_error: true,
                        },
                        { type: "text", text: "and?" },
                    ],
                },
            ],
        });
    });

    it("converts images and documents", () => {
        expect(
            toAnthropicMessages([
                {
                    role: "user",
                    content: [
                        { type: "image", url: "u" },
                        { type: "image", data: "AA", mediaType: "image/png" },
                        {
                            type: "file",
                            url: "d",
                            name: "Report",
                        },
                        {
                            type: "file",
                            data: "aGk=",
                            mediaType: "text/plain",
                        },
                    ],
                },
            ]).messages[0]!.content,
        ).toEqual([
            { type: "image", source: { type: "url", url: "u" } },
            {
                type: "image",
                source: {
                    type: "base64",
                    media_type: "image/png",
                    data: "AA",
                },
            },
            {
                type: "document",
                source: { type: "url", url: "d" },
                title: "Report",
            },
            {
                type: "document",
                source: {
                    type: "text",
                    media_type: "text/plain",
                    data: "hi",
                },
            },
        ]);
    });

    it("throws for what it cannot hold", () => {
        expect(() =>
            toAnthropicMessages([
                {
                    role: "user",
                    content: [
                        { type: "file", data: "AA", mediaType: "audio/wav" },
                    ],
                },
            ]),
        ).toThrow(RangeError);
        expect(() =>
            toAnthropicMessages([
                {
                    role: "assistant",
                    content: [{ ...call, arguments: "not json" }],
                },
            ]),
        ).toThrow("arguments of a tool call must be an object");
        expect(() =>
            toAnthropicMessages([
                {
                    role: "assistant",
                    content: [{ ...call, id: undefined }],
                },
            ]),
        ).toThrow(RangeError);
    });

    it("gives no system field for an empty list", () => {
        expect(toAnthropicMessages([])).toEqual({ messages: [] });
    });
});

describe("toAnthropicMessages with empty text in a tool result", () => {
    it("leaves the empty block out", () => {
        const [message] = toAnthropicMessages([
            {
                role: "tool",
                toolCallId: "c1",
                content: [{ type: "text", text: "" }],
            },
        ]).messages;

        expect(message!.content).toEqual([
            { type: "tool_result", tool_use_id: "c1" },
        ]);
    });
});

describe("toAnthropicMessages with empty texts", () => {
    const empty = [
        { type: "text" as const, text: "", thoughtSignature: "sig" },
        {
            type: "text" as const,
            text: "",
            providerFields: { gemini: { a: 1 } },
        },
    ];
    const hello = { type: "text" as const, text: "Hello" };

    it("leaves them out of messages, system and tool results", () => {
        expect(
            toAnthropicMessages([
                { role: "system", content: [hello, ...empty] },
                { role: "assistant", content: [hello, ...empty] },
                { role: "tool", toolCallId: "1", content: [...empty] },
            ]),
        ).toEqual({
            system: [hello],
            messages: [
                { role: "assistant", content: [hello] },
                {
                    role: "user",
                    content: [{ type: "tool_result", tool_use_id: "1" }],
                },
            ],
        });
    });

    it("leaves out texts that are only whitespace", () => {
        expect(
            toAnthropicMessages([
                { role: "system", content: " \n" },
                { role: "user", content: "Hi" },
                {
                    role: "assistant",
                    content: [
                        { type: "text", text: "\n\n" },
                        { type: "toolCall", id: "1", name: "f", arguments: {} },
                    ],
                },
                { role: "tool", toolCallId: "1", content: "\n" },
                { role: "assistant", content: "\n\n" },
            ]),
        ).toEqual({
            messages: [
                { role: "user", content: "Hi" },
                {
                    role: "assistant",
                    content: [
                        { type: "tool_use", id: "1", name: "f", input: {} },
                    ],
                },
                {
                    role: "user",
                    content: [{ type: "tool_result", tool_use_id: "1" }],
                },
            ],
        });
    });
});

describe("toAnthropicMessages with an empty error result", () => {
    it.each(["", "  ", []])("writes content for %j", (content) => {
        const { messages } = toAnthropicMessages([
            { role: "tool", toolCallId: "c1", content, isError: true },
        ]);

        expect(messages[0]!.content).toEqual([
            {
                type: "tool_result",
                tool_use_id: "c1",
                content: "Error",
                is_error: true,
            },
        ]);
    });
});

describe("toAnthropicMessages with files and neighbours", () => {
    it("writes a Base64 PDF as a document", () => {
        const [message] = toAnthropicMessages([
            {
                role: "user",
                content: [
                    { type: "file", data: "AA", mediaType: "application/pdf" },
                ],
            },
        ]).messages;

        expect(message!.content).toEqual([
            {
                type: "document",
                source: {
                    type: "base64",
                    media_type: "application/pdf",
                    data: "AA",
                },
            },
        ]);
    });

    it("merges two texts of one role", () => {
        expect(
            toAnthropicMessages([
                { role: "user", content: "a" },
                { role: "user", content: "b" },
            ]).messages,
        ).toEqual([
            {
                role: "user",
                content: [
                    { type: "text", text: "a" },
                    { type: "text", text: "b" },
                ],
            },
        ]);
    });

    it.each([
        { type: "file", data: "!", mediaType: "text/plain" },
        { type: "file", url: "u", mediaType: "text/plain" },
        { type: "reasoning", provider: "gemini", text: "t" },
    ] as const)("throws for %j", (part) => {
        expect(() =>
            toAnthropicMessages([{ role: "user", content: [part as never] }]),
        ).toThrow(RangeError);
    });
});
