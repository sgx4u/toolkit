import { describe, expect, it } from "vitest";
import { repairToolCalls } from "../repair-tool-calls/repair-tool-calls.js";
import { toGeminiContents } from "../to-gemini-contents/to-gemini-contents.js";
import { toOpenAiResponsesInput } from "../to-openai-responses-input/to-openai-responses-input.js";
import { fromOpenAiResponsesInput } from "./from-openai-responses-input.js";

/** A turn of a tool loop, with the output items as a reply holds them. */
const input = [
    { role: "user", content: "Weather in Pune and Delhi?" },
    { type: "reasoning", id: "rs_1", summary: [], encrypted_content: "x" },
    {
        type: "message",
        id: "msg_1",
        status: "completed",
        role: "assistant",
        phase: "commentary",
        content: [{ type: "output_text", text: "Checking.", annotations: [] }],
    },
    {
        type: "function_call",
        id: "fc_1",
        status: "completed",
        call_id: "c1",
        name: "weather",
        arguments: '{"city":"Pune"}',
    },
    {
        type: "function_call",
        call_id: "c2",
        name: "weather",
        arguments: '{"city":"Delhi"}',
    },
    { type: "function_call_output", call_id: "c1", output: "31" },
    { type: "function_call_output", call_id: "c2", output: "28" },
    {
        type: "message",
        id: "msg_2",
        status: "completed",
        role: "assistant",
        phase: "final_answer",
        content: [
            {
                type: "output_text",
                text: "31 and 28. ",
                annotations: [
                    { type: "url_citation", url: "https://example.com" },
                ],
            },
            { type: "output_text", text: "Warm.", annotations: [] },
        ],
    },
];

/** The list read back and written again. */
function roundTrip(request: Parameters<typeof fromOpenAiResponsesInput>[0]) {
    return toOpenAiResponsesInput(fromOpenAiResponsesInput(request));
}

describe("fromOpenAiResponsesInput", () => {
    it("groups a reply into one assistant message", () => {
        const messages = fromOpenAiResponsesInput({ input });

        expect(messages.map(({ role }) => role)).toEqual([
            "user",
            "assistant",
            "tool",
            "tool",
            "assistant",
        ]);
        expect(messages[1]!.content).toMatchObject([
            { type: "provider", value: { id: "rs_1" } },
            { type: "text", text: "Checking." },
            { type: "toolCall", id: "c1", arguments: { city: "Pune" } },
            { type: "toolCall", id: "c2" },
        ]);
        expect(messages[2]).toEqual({
            role: "tool",
            toolCallId: "c1",
            name: "weather",
            content: "31",
        });
    });

    it("loses nothing on a round trip", () => {
        expect(roundTrip({ instructions: "Be brief.", input })).toEqual({
            instructions: "Be brief.",
            input,
        });
        expect(
            roundTrip({
                input: JSON.parse(JSON.stringify(input)) as object[],
            }),
        ).toEqual({ input });
    });

    it("keeps the pairs of a tool loop through repairToolCalls", () => {
        const messages = fromOpenAiResponsesInput({ input });

        expect(repairToolCalls({ messages })).toEqual(messages);
        const portable = messages.map((message) =>
            message.role === "assistant" && typeof message.content !== "string"
                ? {
                      ...message,
                      content: message.content.filter(
                          ({ type }) => type !== "provider",
                      ),
                  }
                : message,
        );
        expect(toGeminiContents(portable).contents).toHaveLength(4);
    });

    it("keeps neighbouring assistant messages apart", () => {
        const request = {
            input: [
                { role: "assistant", content: "a" },
                { role: "assistant", content: "b" },
                { type: "message", role: "assistant", content: "c" },
                { role: "assistant", content: "d" },
            ],
        };

        expect(roundTrip(request)).toEqual(request);
        expect(
            fromOpenAiResponsesInput({
                input: [{ role: "assistant", content: "a" }],
            }),
        ).toEqual([{ role: "assistant", content: "a" }]);
    });

    it("reads instructions, a string input and input messages", () => {
        expect(
            fromOpenAiResponsesInput({ instructions: null, input: "Hi" }),
        ).toEqual([{ role: "user", content: "Hi" }]);
        const request = {
            input: [
                { role: "developer", content: "Be brief." },
                {
                    type: "message",
                    role: "system",
                    content: [
                        { type: "input_text", text: "S" },
                        {
                            type: "input_image",
                            image_url: "https://example.com/a.png",
                        },
                    ],
                },
                { role: "user", content: "Hi" },
            ],
        };

        expect(roundTrip(request)).toEqual(request);
    });

    it("reads images, files and recordings and keeps files by id", () => {
        const content = [
            { type: "input_text", text: "See" },
            {
                type: "input_image",
                image_url: "https://example.com/a.png",
                detail: "auto",
            },
            {
                type: "input_image",
                image_url: "data:image/png;base64,AA==",
                detail: "high",
            },
            { type: "input_image", file_id: "f1", detail: "auto" },
            {
                type: "input_file",
                filename: "bill.pdf",
                file_data: "data:application/pdf;base64,AA==",
            },
            {
                type: "input_file",
                filename: "a.pdf",
                file_url: "https://example.com/a.pdf",
            },
            { type: "input_file", file_id: "f2" },
            { type: "input_file", file_data: "AA==" },
            { type: "input_file", file_data: "data:audio/wav;base64,AA==" },
            { type: "input_audio", audio_url: "data:audio/wav;base64,AA==" },
            { type: "input_audio", file_id: "f3" },
        ];
        const request = {
            input: [
                { role: "user", content },
                { type: "function_call_output", call_id: "c", output: content },
            ],
        };
        const [user] = fromOpenAiResponsesInput(request);

        expect(
            (user!.content as { type: string }[]).map(({ type }) => type),
        ).toEqual([
            "text",
            "image",
            "image",
            "provider",
            "file",
            "file",
            "provider",
            "provider",
            "provider",
            "file",
            "provider",
        ]);
        expect(roundTrip(request)).toEqual(request);
    });

    it("keeps unknown items and refusals as they are", () => {
        const request = {
            input: [
                { id: "ref_1" },
                { type: "item_reference", id: "ref_2" },
                { type: "web_search_call", id: "ws_1", status: "completed" },
                {
                    type: "custom_tool_call",
                    call_id: "k",
                    name: "run",
                    input: "ls",
                },
                { type: "custom_tool_call_output", call_id: "k", output: "a" },
                {
                    type: "message",
                    id: "msg_3",
                    status: "completed",
                    role: "assistant",
                    content: [{ type: "refusal", refusal: "No." }],
                },
                { role: "assistant", content: [] },
            ],
        };
        const [message] = fromOpenAiResponsesInput(request);

        expect(
            (message!.content as { type: string }[]).every(
                ({ type }) => type === "provider",
            ),
        ).toBe(true);
        expect(roundTrip(request)).toEqual(request);
    });

    it("keeps arguments that are not exact JSON as text", () => {
        for (const text of ["{oops", '{"id":12345678901234567890}']) {
            const call = {
                type: "function_call",
                call_id: "c",
                name: "f",
                arguments: text,
            };

            expect(roundTrip({ input: [call] })).toEqual({ input: [call] });
        }
    });

    it("refuses what does not have the shape", () => {
        const bad: unknown[] = [
            null,
            {},
            { input: 1 },
            { input: [], instructions: [] },
            { input: [null] },
            { input: [{}] },
            { input: [{ role: "tool", content: "a" }] },
            { input: [{ role: "user" }] },
            { input: [{ role: "assistant", content: 1 }] },
            { input: [{ role: "user", content: [{ type: "input_text" }] }] },
            { input: [{ type: "function_call", call_id: "c", name: "f" }] },
            { input: [{ type: "function_call_output", output: "a" }] },
            { input: [{ type: "function_call_output", call_id: "c" }] },
        ];
        for (const request of bad) {
            expect(() => fromOpenAiResponsesInput(request as never)).toThrow(
                /^fromOpenAiResponsesInput: /,
            );
        }
    });

    it.each([undefined, "redacted.pdf"])(
        "writes the name of a file by URL as edited to %j",
        (name) => {
            const file = { type: "input_file", file_url: "https://x/a.pdf" };
            const [message] = fromOpenAiResponsesInput({
                input: [
                    {
                        role: "user",
                        content: [{ ...file, filename: "john.pdf" }],
                    },
                ],
            });
            const [part] = message!.content as unknown as [{ name?: string }];
            if (name === undefined) delete part.name;
            else part.name = name;

            expect(toOpenAiResponsesInput([message!]).input).toEqual([
                {
                    role: "user",
                    content: [
                        name === undefined ? file : { ...file, filename: name },
                    ],
                },
            ]);
        },
    );

    it("keeps the name of a recording as a field, not as a name", () => {
        const request = {
            input: [
                {
                    role: "user",
                    content: [
                        {
                            type: "input_audio",
                            audio_url: "data:audio/wav;base64,AA==",
                            filename: "a.wav",
                        },
                    ],
                },
            ],
        };
        const [message] = fromOpenAiResponsesInput(request);

        expect(message!.content).toEqual([
            expect.not.objectContaining({ name: "a.wav" }),
        ]);
        expect(toOpenAiResponsesInput([message!])).toEqual(request);
    });

    it.each(["user", "assistant"] as const)(
        "does not send a developer message changed to %s as developer",
        (role) => {
            const [message] = fromOpenAiResponsesInput({
                input: [{ role: "developer", content: "A" }],
            });

            expect(
                toOpenAiResponsesInput([{ ...message!, role } as never]).input,
            ).toEqual([{ role, content: "A" }]);
        },
    );
});
