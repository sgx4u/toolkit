import { describe, expect, it } from "vitest";
import { toOpenAiMessages } from "../to-openai-messages/to-openai-messages.js";
import { fromOpenAiMessages } from "./from-openai-messages.js";

const request = [
    { role: "developer", content: "Be brief." },
    {
        role: "user",
        name: "ann",
        content: [
            { type: "text", text: "Look" },
            {
                type: "image_url",
                image_url: {
                    url: "data:image/png;base64,AA",
                    detail: "low",
                },
            },
            { type: "image_url", image_url: { url: "https://x.test/a" } },
            { type: "input_audio", input_audio: { data: "AA", format: "wav" } },
            {
                type: "file",
                file: {
                    filename: "a.pdf",
                    file_data: "data:application/pdf;base64,AA",
                },
            },
            { type: "file", file: { file_id: "file-1" } },
        ],
    },
    {
        role: "assistant",
        content: null,
        tool_calls: [
            {
                id: "1",
                type: "function",
                function: { name: "add", arguments: '{"a":1}' },
            },
            { id: "2", type: "custom", custom: { name: "sh", input: "ls" } },
        ],
    },
    { role: "tool", tool_call_id: "1", content: "3" },
    { role: "tool", tool_call_id: "2", content: "x" },
    { role: "assistant", content: "Done." },
];

describe("fromOpenAiMessages", () => {
    it("loses nothing on the way back", () => {
        expect(toOpenAiMessages(fromOpenAiMessages(request))).toEqual(request);
    });

    it("reads calls, names and data URLs", () => {
        const messages = fromOpenAiMessages(request);

        expect(messages[0]).toMatchObject({ role: "system" });
        expect(messages[2]!.content).toEqual([
            { type: "toolCall", id: "1", name: "add", arguments: { a: 1 } },
            {
                type: "toolCall",
                id: "2",
                name: "sh",
                arguments: "ls",
                providerFields: { "openai-chat": { type: "custom" } },
            },
        ]);
        expect(messages[3]).toMatchObject({ name: "add", toolCallId: "1" });
    });

    it("reads a reply of the SDK", () => {
        expect(
            fromOpenAiMessages([
                {
                    role: "assistant",
                    content: "Hi",
                    refusal: null,
                    annotations: [],
                },
            ]),
        ).toEqual([{ role: "assistant", content: "Hi" }]);
        expect(
            fromOpenAiMessages([
                { role: "assistant", content: null, refusal: "No." },
            ])[0]!.content,
        ).toEqual([
            {
                type: "provider",
                provider: "openai-chat",
                value: { type: "refusal", refusal: "No." },
            },
        ]);
    });

    it("keeps arguments that are not JSON as text", () => {
        const [message] = fromOpenAiMessages([
            {
                role: "assistant",
                tool_calls: [
                    { id: "1", function: { name: "f", arguments: "{" } },
                    { id: "2", function: { name: "f", arguments: "" } },
                ],
            },
        ]);

        expect(message!.content).toMatchObject([
            { arguments: "{" },
            { arguments: {} },
        ]);
    });

    it.each([
        [{ role: "function", content: "" }],
        [{ role: "user", content: 1 }],
        [{ role: "tool", content: "" }],
        [{ role: "assistant", function_call: {} }],
        [{ role: "assistant", tool_calls: 1 }],
        ["hello"],
    ])("throws for %j", (message) => {
        expect(() => fromOpenAiMessages([message as object])).toThrow(
            RangeError,
        );
    });
});

describe("fromOpenAiMessages with wrong outer input", () => {
    it.each([undefined, null, {}, "text", { messages: [] }])(
        "throws a RangeError for %j",
        (input) => {
            expect(() => fromOpenAiMessages(input as never)).toThrow(
                RangeError,
            );
        },
    );
});

describe("fromOpenAiMessages with large integers", () => {
    const read = (text: string) => {
        const [message] = fromOpenAiMessages([
            {
                role: "assistant",
                tool_calls: [
                    { id: "c1", function: { name: "f", arguments: text } },
                ],
            },
        ]);

        return (message!.content as { arguments: unknown }[])[0]!.arguments;
    };

    it("keeps the JSON text when a number would change", () => {
        const text = '{"id":1234567890123456789}';

        expect(read(text)).toBe(text);
        expect(read('{"id":9007199254740991}')).toEqual({
            id: 9007199254740991,
        });
    });
});

describe("fromOpenAiMessages with what it does not know", () => {
    it.each(["ogg", undefined])("keeps audio of format %s", (format) => {
        const list = [
            {
                role: "user",
                content: [
                    {
                        type: "input_audio",
                        input_audio: { data: "AA", format },
                    },
                ],
            },
        ];
        const read = fromOpenAiMessages(list);

        expect(read[0]!.content).toMatchObject([{ type: "provider" }]);
        expect(toOpenAiMessages(read)).toEqual(list);
    });

    it("refuses a tool call of another type and reads one without", () => {
        const call = { id: "1", function: { name: "a", arguments: "{}" } };

        expect(() =>
            fromOpenAiMessages([
                { role: "assistant", tool_calls: [{ ...call, type: "mcp" }] },
            ]),
        ).toThrow("fromOpenAiMessages: tool_calls.type must be");
        expect(
            fromOpenAiMessages([{ role: "assistant", tool_calls: [call] }]),
        ).toMatchObject([{ content: [{ type: "toolCall", name: "a" }] }]);
    });
});

describe("fromOpenAiMessages with a named result and an MP3", () => {
    it("reads the name of the result and the type of the audio", () => {
        expect(
            fromOpenAiMessages([
                {
                    role: "tool",
                    tool_call_id: "1",
                    name: "add",
                    content: "3",
                },
                {
                    role: "user",
                    content: [
                        {
                            type: "input_audio",
                            input_audio: { data: "AA", format: "mp3" },
                        },
                    ],
                },
            ]),
        ).toEqual([
            { role: "tool", toolCallId: "1", name: "add", content: "3" },
            {
                role: "user",
                content: [
                    { type: "file", data: "AA", mediaType: "audio/mpeg" },
                ],
            },
        ]);
    });
});
