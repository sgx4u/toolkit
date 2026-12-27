import { describe, expect, it } from "vitest";
import { fromOpenAiMessages } from "../from-openai-messages/from-openai-messages.js";
import { toOpenAiMessages } from "./to-openai-messages.js";

describe("toOpenAiMessages", () => {
    it("converts a chat with a tool call", () => {
        expect(
            toOpenAiMessages([
                { role: "system", content: "Be brief." },
                { role: "user", content: "1+2?" },
                {
                    role: "assistant",
                    content: [
                        {
                            type: "toolCall",
                            id: "c1",
                            name: "add",
                            arguments: { a: 1 },
                        },
                    ],
                },
                {
                    role: "tool",
                    toolCallId: "c1",
                    name: "add",
                    content: "3",
                    isError: false,
                },
                { role: "assistant", content: [{ type: "text", text: "3" }] },
            ]),
        ).toEqual([
            { role: "system", content: "Be brief." },
            { role: "user", content: "1+2?" },
            {
                role: "assistant",
                content: null,
                tool_calls: [
                    {
                        id: "c1",
                        type: "function",
                        function: { name: "add", arguments: '{"a":1}' },
                    },
                ],
            },
            { role: "tool", tool_call_id: "c1", content: "3" },
            { role: "assistant", content: "3" },
        ]);
    });

    it("converts images, files and audio", () => {
        expect(
            toOpenAiMessages([
                {
                    role: "user",
                    content: [
                        { type: "image", url: "https://x.test/a.png" },
                        { type: "image", data: "AA", mediaType: "image/png" },
                        {
                            type: "file",
                            data: "AA",
                            mediaType: "application/pdf",
                        },
                        { type: "file", data: "AA", mediaType: "audio/mpeg" },
                    ],
                },
            ])[0]!.content,
        ).toEqual([
            { type: "image_url", image_url: { url: "https://x.test/a.png" } },
            {
                type: "image_url",
                image_url: { url: "data:image/png;base64,AA" },
            },
            {
                type: "file",
                file: {
                    filename: "file.pdf",
                    file_data: "data:application/pdf;base64,AA",
                },
            },
            {
                type: "input_audio",
                input_audio: { data: "AA", format: "mp3" },
            },
        ]);
    });

    it("throws for what it cannot hold", () => {
        expect(() =>
            toOpenAiMessages([
                { role: "user", content: [{ type: "file", url: "u" }] },
            ]),
        ).toThrow(
            "toOpenAiMessages: messages must hold only parts this provider takes, received a file part in a user message",
        );
        expect(() =>
            toOpenAiMessages([
                {
                    role: "assistant",
                    content: [
                        { type: "reasoning", provider: "anthropic", text: "" },
                    ],
                },
            ]),
        ).toThrow("anthropic reasoning part");
        expect(() =>
            toOpenAiMessages([
                { role: "tool", toolCallId: undefined, content: "" },
            ]),
        ).toThrow(RangeError);
    });

    it.each(["user", "assistant"] as const)(
        "does not send a developer message changed to %s as developer",
        (role) => {
            const providerFields = { "openai-chat": { role: "developer" } };

            expect(
                toOpenAiMessages([{ role, content: "A", providerFields }]),
            ).toEqual([{ role, content: "A" }]);
        },
    );
});

describe("toOpenAiMessages with the audio of a reply", () => {
    it("writes its id alone", () => {
        const audio = {
            id: "a1",
            data: "AA==",
            transcript: "Hi",
            expires_at: 1,
        };
        const messages = fromOpenAiMessages([
            { role: "assistant", content: null, audio },
        ]);

        expect(toOpenAiMessages(messages)).toEqual([
            { role: "assistant", content: "", audio: { id: "a1" } },
        ]);
    });
});

describe("toOpenAiMessages with an assistant message of no parts", () => {
    it("writes an empty text, as null needs a tool call", () => {
        expect(toOpenAiMessages([{ role: "assistant", content: [] }])).toEqual([
            { role: "assistant", content: "" },
        ]);
    });
});
