import { describe, expect, it } from "vitest";
import { fromAnthropicMessages } from "../from-anthropic-messages/from-anthropic-messages.js";
import { fromOpenAiMessages } from "../from-openai-messages/from-openai-messages.js";
import { fromOpenAiResponsesInput } from "../from-openai-responses-input/from-openai-responses-input.js";
import type { PromptMessageType } from "../types/prompt-message.type.js";
import { countMessageTokens } from "./count-message-tokens.js";

const countCharacters = (text: string) => text.length;

describe("countMessageTokens", () => {
    it("counts every kind of part", () => {
        expect(
            countMessageTokens({
                countTokens: countCharacters,
                messageOverheadTokens: 0,
                countMediaTokens: () => 100,
                messages: [
                    { role: "user", content: "ab" },
                    {
                        role: "assistant",
                        content: [
                            {
                                type: "reasoning",
                                provider: "gemini",
                                text: "abc",
                            },
                            {
                                type: "toolCall",
                                id: "1",
                                name: "f",
                                arguments: {},
                            },
                            {
                                type: "toolCall",
                                id: "2",
                                name: "g",
                                arguments: "x",
                            },
                            {
                                type: "provider",
                                provider: "anthropic",
                                value: {},
                            },
                        ],
                    },
                    {
                        role: "user",
                        content: [{ type: "image", url: "u" }],
                    },
                ],
            }),
        ).toBe(2 + 3 + 4 + 3 + 2 + 100);
    });

    it("uses the estimate and an overhead of 4", () => {
        expect(
            countMessageTokens({
                messages: [{ role: "user", content: "abcdefgh" }],
            }),
        ).toBe(6);
        expect(
            countMessageTokens({
                messages: [
                    { role: "user", content: [{ type: "file", url: "u" }] },
                ],
            }),
        ).toBe(1604);
    });

    it("throws for a bad overhead", () => {
        expect(() =>
            countMessageTokens({ messages: [], messageOverheadTokens: -1 }),
        ).toThrow(
            "countMessageTokens: messageOverheadTokens must be a non-negative integer, received -1",
        );
    });

    it("counts a generated image as media", () => {
        expect(
            countMessageTokens({
                messages: [
                    {
                        role: "assistant",
                        content: [
                            {
                                type: "provider",
                                provider: "openai-responses",
                                value: {
                                    type: "image_generation_call",
                                    result: "iVBOR".repeat(1000),
                                },
                            },
                        ],
                    },
                ],
                countMediaTokens: () => 10,
            }),
        ).toBe(14);
    });

    it.each<[string, PromptMessageType[]]>([
        [
            "chat image data",
            fromOpenAiMessages([
                {
                    role: "user",
                    content: [
                        {
                            type: "image_url",
                            image_url: { url: "data:image/png;base64,AAAA" },
                        },
                    ],
                },
            ]),
        ],
        [
            "chat image URL",
            fromOpenAiMessages([
                {
                    role: "user",
                    content: [
                        {
                            type: "image_url",
                            image_url: { url: "https://x.test/a.png" },
                        },
                    ],
                },
            ]),
        ],
        [
            "chat file data URL",
            fromOpenAiMessages([
                {
                    role: "user",
                    content: [
                        {
                            type: "file",
                            file: {
                                file_data: "data:application/pdf;base64,AAAA",
                            },
                        },
                    ],
                },
            ]),
        ],
        [
            "chat file plain Base64",
            fromOpenAiMessages([
                {
                    role: "user",
                    content: [{ type: "file", file: { file_data: "AAAA" } }],
                },
            ]),
        ],
        [
            "chat file id",
            fromOpenAiMessages([
                {
                    role: "user",
                    content: [{ type: "file", file: { file_id: "f1" } }],
                },
            ]),
        ],
        [
            "chat audio wav",
            fromOpenAiMessages([
                {
                    role: "user",
                    content: [
                        {
                            type: "input_audio",
                            input_audio: { data: "AAAA", format: "wav" },
                        },
                    ],
                },
            ]),
        ],
        [
            "chat audio ogg",
            fromOpenAiMessages([
                {
                    role: "user",
                    content: [
                        {
                            type: "input_audio",
                            input_audio: { data: "AAAA", format: "ogg" },
                        },
                    ],
                },
            ]),
        ],
        [
            "chat file id in a tool result",
            fromOpenAiMessages([
                {
                    role: "tool",
                    tool_call_id: "1",
                    content: [{ type: "file", file: { file_id: "f1" } }],
                },
            ]),
        ],
        [
            "chat audio of a reply by id",
            fromOpenAiMessages([
                { role: "assistant", content: null, audio: { id: "a1" } },
            ]),
        ],
        [
            "responses image data",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "input_image",
                                image_url: "data:image/png;base64,AAAA",
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "responses image URL",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "input_image",
                                image_url: "https://x.test/a.png",
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "responses image id",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [{ type: "input_image", file_id: "f1" }],
                    },
                ],
            }),
        ],
        [
            "responses file data",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "input_file",
                                file_data: "data:application/pdf;base64,AAAA",
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "responses file plain Base64",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [{ type: "input_file", file_data: "AAAA" }],
                    },
                ],
            }),
        ],
        [
            "responses file URL",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "input_file",
                                file_url: "https://x.test/a.pdf",
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "responses file id",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [{ type: "input_file", file_id: "f1" }],
                    },
                ],
            }),
        ],
        [
            "responses audio data",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "input_audio",
                                audio_url: "data:audio/wav;base64,AAAA",
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "responses audio URL",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "input_audio",
                                audio_url: "https://x.test/a.wav",
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "responses audio id",
            fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [{ type: "input_audio", file_id: "f1" }],
                    },
                ],
            }),
        ],
        [
            "responses image id in a function result",
            fromOpenAiResponsesInput({
                input: [
                    {
                        type: "function_call_output",
                        call_id: "1",
                        output: [{ type: "input_image", file_id: "f1" }],
                    },
                ],
            }),
        ],
        [
            "responses image in a custom tool result",
            fromOpenAiResponsesInput({
                input: [
                    {
                        type: "custom_tool_call_output",
                        call_id: "1",
                        output: [
                            {
                                type: "input_image",
                                image_url: "data:image/png;base64,AAAA",
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "responses screenshot data",
            fromOpenAiResponsesInput({
                input: [
                    {
                        type: "computer_call_output",
                        call_id: "1",
                        output: {
                            type: "computer_screenshot",
                            image_url: "data:image/png;base64,AAAA",
                        },
                    },
                ],
            }),
        ],
        [
            "responses screenshot id",
            fromOpenAiResponsesInput({
                input: [
                    {
                        type: "computer_call_output",
                        call_id: "1",
                        output: { type: "computer_screenshot", file_id: "f1" },
                    },
                ],
            }),
        ],
        [
            "responses generated image",
            fromOpenAiResponsesInput({
                input: [
                    { type: "image_generation_call", id: "1", result: "AAAA" },
                ],
            }),
        ],
        [
            "responses code interpreter image",
            fromOpenAiResponsesInput({
                input: [
                    {
                        type: "code_interpreter_call",
                        id: "1",
                        outputs: [
                            { type: "image", url: "https://x.test/a.png" },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic image data",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "image",
                                source: {
                                    type: "base64",
                                    media_type: "image/png",
                                    data: "AAAA",
                                },
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic image data in a tool result",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "tool_result",
                                tool_use_id: "1",
                                content: [
                                    {
                                        type: "image",
                                        source: {
                                            type: "base64",
                                            media_type: "image/png",
                                            data: "AAAA",
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic document data",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "document",
                                source: {
                                    type: "base64",
                                    media_type: "application/pdf",
                                    data: "AAAA",
                                },
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic document data in a tool result",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "tool_result",
                                tool_use_id: "1",
                                content: [
                                    {
                                        type: "document",
                                        source: {
                                            type: "base64",
                                            media_type: "application/pdf",
                                            data: "AAAA",
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic image URL",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "image",
                                source: {
                                    type: "url",
                                    url: "https://x.test/a.png",
                                },
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic image URL in a tool result",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "tool_result",
                                tool_use_id: "1",
                                content: [
                                    {
                                        type: "image",
                                        source: {
                                            type: "url",
                                            url: "https://x.test/a.png",
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic document URL",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "document",
                                source: {
                                    type: "url",
                                    url: "https://x.test/a.png",
                                },
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic document URL in a tool result",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "tool_result",
                                tool_use_id: "1",
                                content: [
                                    {
                                        type: "document",
                                        source: {
                                            type: "url",
                                            url: "https://x.test/a.png",
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic image id",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "image",
                                source: { type: "file", file_id: "f1" },
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic image id in a tool result",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "tool_result",
                                tool_use_id: "1",
                                content: [
                                    {
                                        type: "image",
                                        source: { type: "file", file_id: "f1" },
                                    },
                                ],
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic document id",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "document",
                                source: { type: "file", file_id: "f1" },
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic document id in a tool result",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "tool_result",
                                tool_use_id: "1",
                                content: [
                                    {
                                        type: "document",
                                        source: { type: "file", file_id: "f1" },
                                    },
                                ],
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic document of blocks",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "document",
                                source: {
                                    type: "content",
                                    content: [
                                        {
                                            type: "image",
                                            source: {
                                                type: "file",
                                                file_id: "f1",
                                            },
                                        },
                                    ],
                                },
                            },
                        ],
                    },
                ],
            }),
        ],
        [
            "anthropic container upload",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "user",
                        content: [{ type: "container_upload", file_id: "f1" }],
                    },
                ],
            }),
        ],
        [
            "anthropic fetched PDF",
            fromAnthropicMessages({
                messages: [
                    {
                        role: "assistant",
                        content: [
                            {
                                type: "web_fetch_tool_result",
                                tool_use_id: "1",
                                content: {
                                    type: "web_fetch_result",
                                    url: "https://x.test/a.pdf",
                                    content: {
                                        type: "document",
                                        source: {
                                            type: "base64",
                                            media_type: "application/pdf",
                                            data: "AAAA",
                                        },
                                    },
                                },
                            },
                        ],
                    },
                ],
            }),
        ],
    ])("counts one media item: %s", (name, messages) => {
        const media: unknown[] = [];
        countMessageTokens({
            messages,
            countMediaTokens: (part) => media.push(part),
        });

        expect(media).toHaveLength(1);
        expect(media[0]).toHaveProperty(
            "type",
            expect.stringMatching(/^(image|file)$/),
        );
    });

    it("counts a plain text document in a provider part as text", () => {
        expect(
            countMessageTokens({
                countMediaTokens: () => 9999,
                messages: fromAnthropicMessages({
                    messages: [
                        {
                            role: "assistant",
                            content: [
                                {
                                    type: "web_fetch_tool_result",
                                    content: {
                                        type: "document",
                                        source: { type: "text", data: "hi" },
                                    },
                                },
                            ],
                        },
                    ],
                }),
            }),
        ).toBeLessThan(100);
    });
});

describe("countMessageTokens with a plain text document", () => {
    it("counts its text, and other files as media", () => {
        const messages = fromAnthropicMessages({
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "document",
                            source: {
                                type: "text",
                                media_type: "text/plain",
                                data: "é".repeat(9000),
                            },
                        },
                    ],
                },
            ],
        });
        const count = (list: PromptMessageType[]) =>
            countMessageTokens({
                messages: list,
                countTokens: countCharacters,
                countMediaTokens: () => 7,
                messageOverheadTokens: 0,
            });

        expect(count(messages)).toBe(9000);
        expect(
            count([
                {
                    role: "user",
                    content: [
                        { type: "file", data: "//4=", mediaType: "text/plain" },
                        {
                            type: "file",
                            url: "https://a.test/a.txt",
                            mediaType: "text/plain",
                        },
                    ],
                },
            ]),
        ).toBe(14);
    });
});
