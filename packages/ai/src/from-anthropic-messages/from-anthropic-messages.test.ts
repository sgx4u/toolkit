import { describe, expect, it } from "vitest";
import { toAnthropicMessages } from "../to-anthropic-messages/to-anthropic-messages.js";
import { fromAnthropicMessages } from "./from-anthropic-messages.js";

const request = {
    system: [{ type: "text", text: "S", cache_control: { type: "ephemeral" } }],
    messages: [
        {
            role: "user",
            content: [
                { type: "text", text: "Look" },
                {
                    type: "image",
                    source: {
                        type: "base64",
                        media_type: "image/png",
                        data: "AA",
                    },
                },
                { type: "image", source: { type: "file", file_id: "f" } },
                {
                    type: "document",
                    source: { type: "url", url: "u" },
                    title: "T",
                    citations: { enabled: true },
                },
                {
                    type: "document",
                    source: {
                        type: "text",
                        media_type: "text/plain",
                        data: "héllo",
                    },
                },
            ],
        },
        {
            role: "assistant",
            content: [
                { type: "thinking", thinking: "t", signature: "s" },
                { type: "redacted_thinking", data: "x" },
                { type: "tool_use", id: "1", name: "add", input: { a: 1 } },
            ],
        },
        {
            role: "user",
            content: [
                {
                    type: "tool_result",
                    tool_use_id: "1",
                    content: [{ type: "text", text: "3" }],
                    is_error: true,
                    cache_control: { type: "ephemeral" },
                },
                { type: "text", text: "and?" },
            ],
        },
        { role: "assistant", content: "Done." },
    ],
};

describe("fromAnthropicMessages", () => {
    it("loses nothing on the way back", () => {
        expect(toAnthropicMessages(fromAnthropicMessages(request))).toEqual(
            request,
        );
    });

    it("splits tool results out and names them", () => {
        const messages = fromAnthropicMessages(request);

        expect(messages.map((message) => message.role)).toEqual([
            "system",
            "user",
            "assistant",
            "tool",
            "user",
            "assistant",
        ]);
        expect(messages[3]).toMatchObject({ name: "add", isError: true });
    });

    it("reads an empty result and an empty list", () => {
        expect(
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [{ type: "tool_result", tool_use_id: "1" }],
                    },
                    { role: "assistant", content: [] },
                ],
            }),
        ).toEqual([
            { role: "tool", toolCallId: "1", content: "" },
            { role: "assistant", content: [] },
        ]);
    });

    it.each([
        [{ role: "tool", content: "" }],
        [{ role: "user", content: 1 }],
        [{ role: "user", content: [{}] }],
        [{ role: "user", content: [{ type: "tool_result" }] }],
        [
            {
                role: "user",
                content: [
                    { type: "tool_result", tool_use_id: "1", content: 1 },
                ],
            },
        ],
    ])("throws for %j", (message) => {
        expect(() => fromAnthropicMessages({ messages: [message] })).toThrow(
            RangeError,
        );
    });
});

describe("fromAnthropicMessages with wrong outer input", () => {
    it("reads a null system as absent", () => {
        expect(
            fromAnthropicMessages({ system: null, messages: [] } as never),
        ).toEqual([]);
    });

    it.each([
        undefined,
        null,
        [],
        "text",
        {},
        { messages: {} },
        { messages: null },
        { system: 5, messages: [] },
        { system: {}, messages: [] },
    ])("throws a RangeError for %j", (input) => {
        expect(() => fromAnthropicMessages(input as never)).toThrow(RangeError);
    });
});

describe("fromAnthropicMessages with an is_error that is no boolean", () => {
    it("keeps it", () => {
        const [message] = fromAnthropicMessages({
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "tool_result",
                            tool_use_id: "1",
                            content: "x",
                            is_error: "true",
                        },
                    ],
                },
            ],
        });

        expect(message).toMatchObject({
            providerFields: { anthropic: { is_error: "true" } },
        });
    });
});

describe("fromAnthropicMessages with a text system", () => {
    it("reads it as a system message", () => {
        expect(
            fromAnthropicMessages({
                system: "Be brief.",
                messages: [{ role: "user", content: "Hi" }],
            }),
        ).toEqual([
            { role: "system", content: "Be brief." },
            { role: "user", content: "Hi" },
        ]);
    });
});
