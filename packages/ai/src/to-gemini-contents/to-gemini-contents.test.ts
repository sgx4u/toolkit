import { describe, expect, it } from "vitest";
import { toGeminiContents } from "./to-gemini-contents.js";

describe("toGeminiContents", () => {
    it("converts a chat with parallel calls", () => {
        expect(
            toGeminiContents([
                { role: "system", content: "S" },
                { role: "user", content: "go" },
                {
                    role: "assistant",
                    content: [
                        {
                            type: "reasoning",
                            provider: "gemini",
                            text: "t",
                            signature: "r",
                        },
                        {
                            type: "toolCall",
                            id: "1",
                            name: "a",
                            arguments: {},
                            thoughtSignature: "sig",
                        },
                        {
                            type: "toolCall",
                            id: undefined,
                            name: "b",
                            arguments: '{"x":1}',
                        },
                    ],
                },
                { role: "tool", toolCallId: "1", content: '{"ok":true}' },
                {
                    role: "tool",
                    toolCallId: undefined,
                    name: "b",
                    content: "boom",
                    isError: true,
                },
            ]),
        ).toEqual({
            systemInstruction: { parts: [{ text: "S" }] },
            contents: [
                { role: "user", parts: [{ text: "go" }] },
                {
                    role: "model",
                    parts: [
                        { text: "t", thought: true, thoughtSignature: "r" },
                        {
                            functionCall: { id: "1", name: "a", args: {} },
                            thoughtSignature: "sig",
                        },
                        { functionCall: { name: "b", args: { x: 1 } } },
                    ],
                },
                {
                    role: "user",
                    parts: [
                        {
                            functionResponse: {
                                id: "1",
                                name: "a",
                                response: { ok: true },
                            },
                        },
                        {
                            functionResponse: {
                                name: "b",
                                response: { error: "boom" },
                            },
                        },
                    ],
                },
            ],
        });
    });

    it("converts media, in a message and in a result", () => {
        const request = toGeminiContents([
            {
                role: "user",
                content: [
                    { type: "image", url: "u" },
                    {
                        type: "file",
                        data: "AA",
                        mediaType: "application/pdf",
                        name: "a.pdf",
                    },
                ],
            },
            {
                role: "tool",
                toolCallId: "1",
                name: "shot",
                content: [
                    { type: "text", text: "3" },
                    { type: "image", url: "v", mediaType: "image/png" },
                ],
            },
        ]);

        expect(request.contents[0]!.parts).toEqual([
            { fileData: { fileUri: "u" } },
            { inlineData: { mimeType: "application/pdf", data: "AA" } },
            {
                functionResponse: {
                    id: "1",
                    name: "shot",
                    response: { result: "3" },
                    parts: [
                        {
                            fileData: {
                                mimeType: "image/png",
                                fileUri: "v",
                            },
                        },
                    ],
                },
            },
        ]);
    });

    it("throws for what it cannot hold", () => {
        expect(() =>
            toGeminiContents([{ role: "tool", toolCallId: "9", content: "" }]),
        ).toThrow("name of a tool result must be given");
        expect(() =>
            toGeminiContents([
                {
                    role: "user",
                    content: [
                        {
                            type: "provider",
                            provider: "anthropic",
                            value: {},
                        },
                    ],
                },
            ]),
        ).toThrow("anthropic provider part");
    });
});

describe("toGeminiContents with a large integer in a result", () => {
    it("keeps the result as text", () => {
        const content = '{"id":1234567890123456789}';
        const { contents } = toGeminiContents([
            { role: "tool", toolCallId: "c1", name: "f", content },
        ]);

        expect(contents[0]!.parts[0]).toMatchObject({
            functionResponse: { response: { result: content } },
        });
    });
});

describe("toGeminiContents with an empty text", () => {
    it("leaves out one that only carries another provider's fields", () => {
        expect(
            toGeminiContents([
                {
                    role: "user",
                    content: [
                        { type: "text", text: "Hi" },
                        {
                            type: "text",
                            text: "",
                            providerFields: { anthropic: { a: 1 } },
                        },
                    ],
                },
            ]),
        ).toEqual({ contents: [{ role: "user", parts: [{ text: "Hi" }] }] });
    });
});

describe("toGeminiContents with parts and names of its own", () => {
    it("writes a Gemini part as it is and a thought without a signature", () => {
        const value = { executableCode: { code: "1" } };

        expect(
            toGeminiContents([
                {
                    role: "assistant",
                    content: [
                        { type: "reasoning", provider: "gemini", text: "t" },
                        { type: "provider", provider: "gemini", value },
                    ],
                },
            ]).contents,
        ).toEqual([
            { role: "model", parts: [{ text: "t", thought: true }, value] },
        ]);
    });

    it("throws for a result with no name and no call", () => {
        expect(() =>
            toGeminiContents([
                { role: "tool", toolCallId: undefined, content: "x" },
            ]),
        ).toThrow("name of a tool result must be given");
    });
});
