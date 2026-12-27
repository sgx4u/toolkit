import { describe, expect, it } from "vitest";
import type { PromptUserMessageType } from "../types/prompt-message.type.js";
import { toOpenAiResponsesInput } from "./to-openai-responses-input.js";

describe("toOpenAiResponsesInput", () => {
    it("writes instructions, calls and results", () => {
        expect(
            toOpenAiResponsesInput([
                { role: "system", content: "Be brief." },
                {
                    role: "system",
                    content: [{ type: "text", text: "Use tools." }],
                },
                { role: "user", content: "Weather in Pune?" },
                {
                    role: "assistant",
                    content: [
                        { type: "text", text: "Let me " },
                        { type: "text", text: "look." },
                        {
                            type: "toolCall",
                            id: "c1",
                            name: "weather",
                            arguments: { city: "Pune" },
                        },
                        {
                            type: "toolCall",
                            id: "c2",
                            name: "time",
                            arguments: '{"a":1}',
                        },
                    ],
                },
                { role: "tool", toolCallId: "c1", content: "31" },
                { role: "system", content: "The user left." },
                { role: "assistant", content: "31 °C" },
            ]),
        ).toEqual({
            instructions: "Be brief.\n\nUse tools.",
            input: [
                { role: "user", content: "Weather in Pune?" },
                { role: "assistant", content: "Let me look." },
                {
                    type: "function_call",
                    call_id: "c1",
                    name: "weather",
                    arguments: '{"city":"Pune"}',
                },
                {
                    type: "function_call",
                    call_id: "c2",
                    name: "time",
                    arguments: '{"a":1}',
                },
                { type: "function_call_output", call_id: "c1", output: "31" },
                { role: "system", content: "The user left." },
                { role: "assistant", content: "31 °C" },
            ],
        });
    });

    it("writes images, files and recordings", () => {
        const content: PromptUserMessageType["content"] = [
            { type: "text", text: "See" },
            { type: "image", url: "https://example.com/a.png" },
            { type: "image", data: "AA==", mediaType: "image/png" },
            { type: "file", data: "AA==", mediaType: "application/pdf" },
            {
                type: "file",
                data: "AA==",
                mediaType: "application/pdf",
                name: "bill.pdf",
            },
            { type: "file", url: "https://example.com/a.pdf" },
            { type: "file", data: "AA==", mediaType: "audio/wav" },
        ];
        const written = [
            { type: "input_text", text: "See" },
            {
                type: "input_image",
                image_url: "https://example.com/a.png",
                detail: "auto",
            },
            {
                type: "input_image",
                image_url: "data:image/png;base64,AA==",
                detail: "auto",
            },
            {
                type: "input_file",
                filename: "file.pdf",
                file_data: "data:application/pdf;base64,AA==",
            },
            {
                type: "input_file",
                filename: "bill.pdf",
                file_data: "data:application/pdf;base64,AA==",
            },
            { type: "input_file", file_url: "https://example.com/a.pdf" },
            { type: "input_audio", audio_url: "data:audio/wav;base64,AA==" },
        ];
        expect(
            toOpenAiResponsesInput([
                { role: "user", content },
                { role: "tool", toolCallId: "c", content },
            ]),
        ).toEqual({
            input: [
                { role: "user", content: written },
                {
                    type: "function_call_output",
                    call_id: "c",
                    output: written,
                },
            ],
        });
    });

    it("sends provider items back where they were", () => {
        const reasoning = { type: "reasoning", id: "r1", summary: [] };
        expect(
            toOpenAiResponsesInput([
                {
                    role: "assistant",
                    content: [
                        {
                            type: "provider",
                            provider: "openai-responses",
                            value: reasoning,
                        },
                        { type: "text", text: "Hi" },
                    ],
                    providerFields: {
                        "openai-responses": { phase: "final_answer" },
                        "openai-chat": { name: "x" },
                    },
                },
            ]).input,
        ).toEqual([
            reasoning,
            { role: "assistant", content: "Hi", phase: "final_answer" },
        ]);
    });

    it("keeps a system message with fields of its own in the list", () => {
        expect(
            toOpenAiResponsesInput([
                {
                    role: "system",
                    content: "A",
                    providerFields: {
                        "openai-responses": { role: "developer" },
                    },
                },
            ]),
        ).toEqual({ input: [{ role: "developer", content: "A" }] });
    });

    it("gives an empty list for no messages", () => {
        expect(toOpenAiResponsesInput([])).toEqual({ input: [] });
        expect(
            toOpenAiResponsesInput([{ role: "assistant", content: "" }]),
        ).toEqual({ input: [] });
    });

    it("refuses what has no place", () => {
        expect(() =>
            toOpenAiResponsesInput([
                {
                    role: "assistant",
                    content: [
                        { type: "reasoning", provider: "gemini", text: "a" },
                    ],
                },
            ]),
        ).toThrow("received a gemini reasoning part in a assistant message");
        expect(() =>
            toOpenAiResponsesInput([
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
        ).toThrow(RangeError);
        expect(() =>
            toOpenAiResponsesInput([
                { role: "tool", toolCallId: undefined, content: "a" },
            ]),
        ).toThrow("toOpenAiResponsesInput: id of a tool call");
    });

    it("keeps the provider fields of a text part", () => {
        const providerFields = {
            "openai-responses": {
                prompt_cache_breakpoint: { mode: "explicit" },
            },
        };
        const kept = providerFields["openai-responses"];
        const content = [
            { type: "text" as const, text: "S", providerFields },
            { type: "text" as const, text: "T" },
        ];
        expect(
            toOpenAiResponsesInput([
                { role: "system", content },
                { role: "assistant", content },
            ]),
        ).toEqual({
            input: [
                {
                    role: "system",
                    content: [
                        { type: "input_text", text: "S", ...kept },
                        { type: "input_text", text: "T" },
                    ],
                },
                {
                    role: "assistant",
                    content: [{ type: "output_text", text: "S", ...kept }],
                },
                { role: "assistant", content: "T" },
            ],
        });
    });

    it("refuses fields of an assistant message without text", () => {
        expect(() =>
            toOpenAiResponsesInput([
                {
                    role: "assistant",
                    content: [
                        {
                            type: "toolCall",
                            id: "1",
                            name: "find",
                            arguments: {},
                        },
                    ],
                    providerFields: { "openai-responses": { phase: "x" } },
                },
            ]),
        ).toThrow(RangeError);
    });
});

describe("toOpenAiResponsesInput with a named file", () => {
    it("keeps the name of a file given by URL", () => {
        const url = "https://example.com/y.pdf";

        expect(
            toOpenAiResponsesInput([
                {
                    role: "user",
                    content: [{ type: "file", url, name: "Q3 report.pdf" }],
                },
            ]).input,
        ).toEqual([
            {
                role: "user",
                content: [
                    {
                        type: "input_file",
                        file_url: url,
                        filename: "Q3 report.pdf",
                    },
                ],
            },
        ]);
    });
});

describe("toOpenAiResponsesInput with a custom tool", () => {
    it("writes the custom item types", () => {
        expect(
            toOpenAiResponsesInput([
                {
                    role: "assistant",
                    content: [
                        {
                            type: "toolCall",
                            id: "2",
                            name: "sh",
                            arguments: "ls -l",
                            providerFields: {
                                "openai-chat": { type: "custom" },
                            },
                        },
                    ],
                },
                { role: "tool", toolCallId: "2", content: "x" },
            ]).input,
        ).toEqual([
            {
                type: "custom_tool_call",
                call_id: "2",
                name: "sh",
                input: "ls -l",
            },
            { type: "custom_tool_call_output", call_id: "2", output: "x" },
        ]);
    });

    it("refuses audio given by URL", () => {
        expect(() =>
            toOpenAiResponsesInput([
                {
                    role: "user",
                    content: [
                        {
                            type: "file",
                            url: "https://example.com/a.mp3",
                            mediaType: "audio/mpeg",
                        },
                    ],
                },
            ]),
        ).toThrow(RangeError);
    });
});
