import { describe, expect, it } from "vitest";
import { readLlmResponse } from "./read-llm-response.js";
import type { LlmProviderType } from "../types/llm-provider.type.js";
import type { LlmSourceType } from "./read-llm-response.type.js";

const read = (provider: LlmProviderType, response: unknown) =>
    readLlmResponse({ response, provider });
const weather = {
    name: "get_weather",
    arguments: { city: "Pune" },
    isValidArguments: true,
};

describe("readLlmResponse", () => {
    it.each([
        ["computer_call", { actions: [] }],
        ["local_shell_call", { action: { type: "exec" } }],
        ["shell_call", { action: {}, environment: { type: "local" } }],
        ["apply_patch_call", { operation: { type: "delete_file" } }],
        ["tool_search_call", { execution: "client", arguments: {} }],
        ["video_read_call", { execution: "client", video_id: "v" }],
        ["video_metadata_call", { execution: "client" }],
    ])("lists a %s the app runs", (type, fields) => {
        const item = { type, id: "i1", call_id: "c1", status: "completed" };
        const reply = read("openai", {
            status: "completed",
            output: [{ ...item, ...fields }],
        });
        expect(reply?.toolCalls).toEqual([
            {
                id: "c1",
                name: type,
                arguments: fields,
                isValidArguments: true,
            },
        ]);
        expect(reply?.finishReason).toBe("toolCalls");
    });

    it("lists an MCP approval request under its own id", () => {
        const fields = { server_label: "s", name: "n", arguments: "{}" };
        const output = [{ type: "mcp_approval_request", id: "a1", ...fields }];
        expect(read("openai", { output })?.toolCalls).toMatchObject([
            { id: "a1", name: "mcp_approval_request", arguments: fields },
        ]);
    });

    it.each([
        { type: "shell_call", environment: { type: "container_reference" } },
        { type: "tool_search_call", execution: "server" },
    ])("leaves out a $type that OpenAI runs", (item) => {
        expect(read("openai", { output: [item] })?.toolCalls).toEqual([]);
    });

    it("reads a list of content parts and empty arguments", () => {
        const content = [
            { type: "thinking", thinking: [{ type: "text", text: "Hm." }] },
            { type: "text", text: "Hi" },
        ];
        const call = { id: "c", function: { name: "n", arguments: "" } };
        const reply = read("openai-chat", {
            choices: [{ message: { content, tool_calls: [call] } }],
        });
        expect(reply).toMatchObject({
            text: "Hi",
            reasoning: "Hm.",
            sources: [],
            citations: [],
            toolCalls: [{ arguments: {}, isValidArguments: true }],
        });
    });

    it("reads a Responses API reply", () => {
        const response = {
            object: "response",
            status: "completed",
            output: [
                {
                    type: "reasoning",
                    summary: [{ type: "summary_text", text: "Think." }],
                    content: [{ type: "reasoning_text", text: "More." }],
                },
                { type: "web_search_call" },
                {
                    type: "message",
                    content: [{ type: "output_text", text: "Looking." }],
                },
                {
                    type: "function_call",
                    call_id: "c1",
                    name: "get_weather",
                    arguments: '{"city":"Pune"}',
                },
                {
                    type: "custom_tool_call",
                    call_id: "c2",
                    name: "sh",
                    input: "ls",
                },
            ],
            usage: {
                input_tokens: 100,
                input_tokens_details: {
                    cached_tokens: 60,
                    cache_write_tokens: 10,
                },
                output_tokens: 30,
                output_tokens_details: { reasoning_tokens: 12 },
            },
        };
        expect(read("openai", response)).toEqual({
            turn: response.output,
            text: "Looking.",
            reasoning: "Think.\n\nMore.",
            sources: [],
            citations: [],
            toolCalls: [
                { id: "c1", ...weather },
                {
                    id: "c2",
                    name: "sh",
                    arguments: "ls",
                    isValidArguments: true,
                },
            ],
            finishReason: "toolCalls",
            usage: {
                inputTokens: 100,
                cachedInputTokens: 60,
                cacheWriteTokens: 10,
                outputTokens: 30,
                reasoningTokens: 12,
            },
        });
    });

    it.each([
        ["incomplete", { reason: "max_output_tokens" }, "length"],
        ["incomplete", { reason: "content_filter" }, "contentFilter"],
        ["incomplete", { reason: "steered" }, "other"],
        ["failed", null, "error"],
        ["queued", null, "other"],
    ])("reads a %s response %j as %s", (status, details, expected) => {
        const response = { status, incomplete_details: details, output: [] };
        expect(read("openai", response)?.finishReason).toBe(expected);
    });

    it("counts the compaction Anthropic leaves out of the top-level usage", () => {
        const response = {
            type: "message",
            content: [],
            stop_reason: "compaction",
            usage: {
                input_tokens: 23,
                output_tokens: 10,
                iterations: [
                    {
                        type: "compaction",
                        input_tokens: 180,
                        cache_read_input_tokens: 5,
                        cache_creation_input_tokens: 2,
                        output_tokens: 35,
                    },
                    { type: "message", input_tokens: 23, output_tokens: 10 },
                    // Another model and price: not part of these counts.
                    {
                        type: "advisor_message",
                        input_tokens: 800,
                        output_tokens: 900,
                    },
                ],
            },
        };
        expect(read("anthropic", response)).toMatchObject({
            finishReason: "paused",
            usage: {
                inputTokens: 210,
                cachedInputTokens: 5,
                cacheWriteTokens: 2,
                outputTokens: 45,
            },
        });
    });

    it("reads a Responses API refusal", () => {
        const response = {
            status: "completed",
            output: [
                {
                    type: "message",
                    content: [{ type: "refusal", refusal: "No." }],
                },
            ],
        };
        expect(read("openai", response)).toMatchObject({
            text: "No.",
            finishReason: "contentFilter",
            usage: undefined,
        });
    });

    it.each<[LlmProviderType, object]>([
        [
            "openai-chat",
            {
                choices: [
                    {
                        message: {
                            tool_calls: [
                                {
                                    id: "c",
                                    function: {
                                        name: "f",
                                        arguments: { city: "Pune" },
                                    },
                                },
                            ],
                        },
                    },
                ],
            },
        ],
        [
            "openai",
            {
                output: [
                    {
                        type: "function_call",
                        call_id: "c",
                        name: "f",
                        arguments: { city: "Pune" },
                    },
                ],
            },
        ],
    ])("keeps %s arguments sent as an object", (provider, response) => {
        expect(read(provider, response)?.toolCalls).toEqual([
            {
                id: "c",
                name: "f",
                arguments: { city: "Pune" },
                isValidArguments: true,
            },
        ]);
    });

    it("reads a chat completion", () => {
        const response = {
            choices: [
                {
                    finish_reason: "tool_calls",
                    message: {
                        content: null,
                        reasoning_content: "Think.",
                        tool_calls: [
                            {
                                id: "c1",
                                type: "function",
                                function: {
                                    name: "get_weather",
                                    arguments: '{"city":"Pune"}',
                                },
                            },
                            {
                                id: "c2",
                                type: "function",
                                function: { name: "a", arguments: '{"city":' },
                            },
                            {
                                id: "c3",
                                type: "custom",
                                custom: { name: "sh", input: "ls" },
                            },
                        ],
                    },
                },
            ],
            usage: {
                prompt_tokens: 10,
                prompt_tokens_details: { cached_tokens: 4 },
                completion_tokens: 5,
            },
        };
        expect(read("openai-chat", response)).toEqual({
            turn: response.choices[0]!.message,
            text: "",
            reasoning: "Think.",
            sources: [],
            citations: [],
            toolCalls: [
                { id: "c1", ...weather },
                {
                    id: "c2",
                    name: "a",
                    arguments: '{"city":',
                    isValidArguments: false,
                },
                {
                    id: "c3",
                    name: "sh",
                    arguments: "ls",
                    isValidArguments: true,
                },
            ],
            finishReason: "toolCalls",
            usage: {
                inputTokens: 10,
                cachedInputTokens: 4,
                cacheWriteTokens: 0,
                outputTokens: 5,
                reasoningTokens: 0,
            },
        });
    });

    it.each(["reasoning_content", "reasoning"])(
        "reads the reasoning beside an empty %s",
        (empty) => {
            const message = {
                content: "Hi",
                reasoning_content: "think",
                reasoning: "think",
                [empty]: "",
            };
            const response = { choices: [{ finish_reason: "stop", message }] };
            expect(read("openai-chat", response)?.reasoning).toBe("think");
        },
    );

    it.each([
        [{ content: "Hi", reasoning: "r" }, "stop", "stop"],
        [{ content: "Hi" }, "length", "length"],
        [{ content: null, refusal: "No." }, "stop", "contentFilter"],
        [
            { function_call: { name: "a", arguments: "{}" } },
            "function_call",
            "toolCalls",
        ],
        [{ content: "Hi" }, "odd", "other"],
    ])("reads the chat message %j", (message, reason, expected) => {
        const response = { choices: [{ finish_reason: reason, message }] };
        expect(read("openai-chat", response)?.finishReason).toBe(expected);
    });

    it("reads an Anthropic message", () => {
        const response = {
            type: "message",
            content: [
                { type: "thinking", thinking: "Think." },
                { type: "redacted_thinking", data: "x" },
                { type: "text", text: "It is " },
                { type: "text", text: "sunny." },
            ],
            stop_reason: "end_turn",
            usage: {
                input_tokens: 20,
                cache_read_input_tokens: 100,
                cache_creation_input_tokens: 5,
                output_tokens: 9,
                output_tokens_details: { thinking_tokens: 3 },
            },
        };
        expect(read("anthropic", response)).toEqual({
            turn: response.content,
            text: "It is sunny.",
            reasoning: "Think.",
            sources: [],
            citations: [],
            toolCalls: [],
            finishReason: "stop",
            usage: {
                inputTokens: 125,
                cachedInputTokens: 100,
                cacheWriteTokens: 5,
                outputTokens: 9,
                reasoningTokens: 3,
            },
        });
    });

    it.each([
        ["pause_turn", "paused"],
        ["refusal", "contentFilter"],
        ["model_context_window_exceeded", "length"],
        ["server_timeout", "length"],
        ["model_length", "length"],
        ["schema_enforcement_failed", "error"],
        [null, "other"],
    ])("reads the stop reason %s as %s", (reason, expected) => {
        const response = { type: "message", content: [], stop_reason: reason };
        expect(read("anthropic", response)?.finishReason).toBe(expected);
    });

    it("reads a Gemini reply", () => {
        const response = {
            candidates: [
                {
                    finishReason: "STOP",
                    content: {
                        parts: [
                            { thought: true, text: "Think." },
                            { text: "Looking." },
                            {
                                functionCall: {
                                    name: "get_weather",
                                    args: { city: "Pune" },
                                },
                            },
                            { functionCall: { id: "f2", name: "ping" } },
                        ],
                    },
                },
            ],
            usageMetadata: {
                promptTokenCount: 50,
                toolUsePromptTokenCount: 2,
                cachedContentTokenCount: 40,
                candidatesTokenCount: 8,
                thoughtsTokenCount: 6,
            },
        };
        expect(read("gemini", response)).toEqual({
            turn: response.candidates[0]!.content.parts,
            text: "Looking.",
            reasoning: "Think.",
            sources: [],
            citations: [],
            toolCalls: [
                { id: undefined, ...weather },
                {
                    id: "f2",
                    name: "ping",
                    arguments: {},
                    isValidArguments: true,
                },
            ],
            finishReason: "toolCalls",
            usage: {
                inputTokens: 52,
                cachedInputTokens: 40,
                cacheWriteTokens: 0,
                outputTokens: 14,
                reasoningTokens: 6,
            },
        });
    });

    it("reads a blocked Gemini prompt and a candidate without content", () => {
        const blocked = { promptFeedback: { blockReason: "SAFETY" } };
        const stopped = { candidates: [{ finishReason: "MAX_TOKENS" }] };
        expect(read("gemini", blocked)?.finishReason).toBe("contentFilter");
        expect(read("gemini", stopped)?.finishReason).toBe("length");
    });

    it.each([
        ["openai", { error: {} }],
        ["openai", null],
        ["openai-chat", { choices: [] }],
        ["openai-chat", { choices: [{ delta: {} }] }],
        ["openai-chat", { choices: [{ message: { content: 4 } }] }],
        ["anthropic", { type: "error", error: {} }],
        ["anthropic", { type: "message" }],
        ["gemini", { usageMetadata: {} }],
        ["gemini", "text"],
    ] as const)("gives undefined for a %s reply of %j", (provider, value) => {
        expect(read(provider, value)).toBeUndefined();
    });

    it.each<[LlmProviderType, object]>([
        [
            "anthropic",
            {
                type: "message",
                content: [{ type: "tool_use", name: "rm", input: {} }],
                stop_reason: "max_tokens",
            },
        ],
        [
            "openai",
            {
                status: "incomplete",
                incomplete_details: { reason: "max_output_tokens" },
                output: [{ type: "function_call", name: "rm", arguments: "" }],
            },
        ],
        [
            "openai-chat",
            {
                choices: [
                    {
                        finish_reason: "length",
                        message: {
                            tool_calls: [
                                { function: { name: "rm", arguments: "" } },
                            ],
                        },
                    },
                ],
            },
        ],
    ])("marks a %s call cut off before its arguments", (provider, response) => {
        expect(read(provider, response)?.toolCalls).toMatchObject([
            { arguments: {}, isValidArguments: false },
        ]);
    });

    it("gives the turn of each provider as the reply holds it", () => {
        const content = [{ type: "thinking", thinking: "", signature: "s" }];
        const output = [{ type: "reasoning", encrypted_content: "e" }];
        const message = { content: "Hi", reasoning_content: "r" };
        const parts = [{ text: "Hi", thoughtSignature: "s" }];
        expect(read("anthropic", { type: "message", content })?.turn).toBe(
            content,
        );
        expect(read("openai", { output })?.turn).toBe(output);
        expect(read("openai-chat", { choices: [{ message }] })?.turn).toBe(
            message,
        );
        const candidates = [{ content: { parts } }];
        expect(read("gemini", { candidates })?.turn).toBe(parts);
    });
});

/** A source with the fields that are not named left undefined. */
function source(fields: Partial<LlmSourceType>): LlmSourceType {
    return {
        url: undefined,
        title: undefined,
        citedText: undefined,
        documentId: undefined,
        documentIndex: undefined,
        ...fields,
    };
}

const url = "https://example.com/pune";

describe("readLlmResponse sources", () => {
    it("reads each cited URL of Chat Completions once", () => {
        const annotation = {
            type: "url_citation",
            url_citation: { url, title: "पुणे", start_index: 0, end_index: 4 },
        };
        const message = {
            content: "Hi",
            annotations: [annotation, annotation],
        };

        expect(
            read("openai-chat", { choices: [{ message }] })?.sources,
        ).toEqual([source({ url, title: "पुणे" })]);
    });

    it("reads URL and file citations of the Responses API", () => {
        const annotations = [
            { type: "url_citation", url, title: "Pune" },
            { type: "file_citation", file_id: "f1", filename: "a.pdf" },
            { type: "file_citation", file_id: "f2", filename: "a.pdf" },
            { type: "file_path", file_id: "f3" },
            { type: "container_file_citation", file_id: "f4" },
        ];
        const output = [
            {
                type: "message",
                content: [{ type: "output_text", text: "Hi", annotations }],
            },
        ];

        expect(read("openai", { output })?.sources).toEqual([
            source({ url, title: "Pune" }),
            source({ documentId: "f1", title: "a.pdf" }),
            source({ documentId: "f2", title: "a.pdf" }),
        ]);
    });

    it("reads each kind of Anthropic citation", () => {
        const web = {
            type: "web_search_result_location",
            url,
            title: null,
            cited_text: "one",
        };
        const page = {
            type: "page_location",
            document_index: 0,
            document_title: "Report",
            file_id: null,
            cited_text: "two",
        };
        const found = {
            type: "search_result_location",
            source: "kb-7",
            title: "Guide",
            cited_text: "three",
        };
        const citations = [
            web,
            { ...web, cited_text: "again" },
            page,
            { ...page, type: "char_location", cited_text: "again" },
            { ...page, type: "content_block_location", document_index: 1 },
            found,
            { ...found, source: "HTTPS://example.com/guide" },
            { type: "unknown_location", url: "https://example.com/no" },
            { type: "web_search_result_location" },
        ];
        const content = [{ type: "text", text: "Hi", citations }];

        expect(
            read("anthropic", { type: "message", content })?.sources,
        ).toEqual([
            source({ url, citedText: "one" }),
            source({ title: "Report", citedText: "two", documentIndex: 0 }),
            source({ title: "Report", citedText: "two", documentIndex: 1 }),
            source({ documentId: "kb-7", title: "Guide", citedText: "three" }),
            source({
                url: "HTTPS://example.com/guide",
                title: "Guide",
                citedText: "three",
            }),
        ]);
    });

    it("reads the grounding chunks of Gemini", () => {
        const groundingChunks = [
            { web: { uri: url, title: "example.com" } },
            { web: { uri: url, title: "example.com" } },
            { retrievedContext: { title: "notes.txt", text: "one" } },
            { maps: { uri: "https://maps.example/p", title: "Cafe" } },
            { image: { sourceUri: "https://example.com/i", title: "Fort" } },
            {},
        ];
        const candidate = { groundingMetadata: { groundingChunks } };

        expect(read("gemini", { candidates: [candidate] })?.sources).toEqual([
            source({ url, title: "example.com" }),
            source({ title: "notes.txt", citedText: "one" }),
            source({ url: "https://maps.example/p", title: "Cafe" }),
            source({ url: "https://example.com/i", title: "Fort" }),
        ]);
    });
});

describe("readLlmResponse of a Chat Completions call without arguments", () => {
    const read = (called: object, reason = "tool_calls") =>
        readLlmResponse({
            provider: "openai-chat",
            response: {
                choices: [
                    {
                        message: {
                            tool_calls: [{ id: "c1", function: called }],
                        },
                        finish_reason: reason,
                    },
                ],
            },
        })?.toolCalls[0];

    it.each([{ name: "now", arguments: null }, { name: "now" }])(
        "reads %j as an empty object, not valid when cut off",
        (called) => {
            expect(read(called)).toMatchObject({
                arguments: {},
                isValidArguments: true,
            });
            expect(read(called, "length")?.isValidArguments).toBe(false);
        },
    );
});

describe("readLlmResponse citations", () => {
    const cited = (reply: ReturnType<typeof read>) =>
        reply?.citations.map(({ sourceIndex, start, end }) => [
            sourceIndex,
            reply.text.slice(start, end),
            start,
        ]);
    const link = { type: "url_citation", url, title: "Pune" };
    const file = { type: "file_citation", file_id: "f1", filename: "a.pdf" };
    const responses = (...content: object[]) =>
        read("openai", { output: [{ type: "message", content }] });

    it("shifts and converts the code points of the Responses API", () => {
        const reply = responses(
            { type: "output_text", text: "Hello. " },
            {
                type: "output_text",
                text: "😀 पुणे is warm.",
                annotations: [{ ...link, start_index: 2, end_index: 6 }],
            },
        );
        expect(cited(reply)).toEqual([[0, "पुणे", 10]]);
    });

    it("places a file citation where its unit cannot matter", () => {
        const reply = responses({
            type: "output_text",
            text: "Warm.😀 Dry.",
            annotations: [
                { ...file, index: 5 },
                { ...file, index: 11 },
                { ...file, index: 99 },
            ],
        });
        expect(reply?.citations).toEqual([
            { sourceIndex: 0, start: 5, end: 5 },
        ]);
    });

    it.each([
        [0, 9],
        [3, 2],
        [-1, 2],
        [undefined, 2],
    ])("leaves out the range %s to %s", (start_index, end_index) => {
        const reply = responses({
            type: "output_text",
            text: "Warm.",
            annotations: [{ ...link, start_index, end_index }],
        });
        expect(reply?.citations).toEqual([]);
        expect(reply?.sources).toHaveLength(1);
    });

    it("gives no positions for Chat Completions", () => {
        const annotations = [
            {
                type: "url_citation",
                url_citation: { url, start_index: 0, end_index: 1 },
            },
        ];
        const message = { content: "Hi", annotations };
        expect(
            read("openai-chat", { choices: [{ message }] })?.citations,
        ).toEqual([]);
    });

    it("cites the whole Anthropic block, each source once", () => {
        const web = { type: "web_search_result_location", url };
        const other = { ...web, url: "https://example.com/goa" };
        const content = [
            { type: "text", text: "So: " },
            { type: "text", text: "warm", citations: [web, other, web] },
            { type: "text", text: "", citations: [web] },
            { type: "text", text: " and dry", citations: [web] },
        ];
        const reply = read("anthropic", { type: "message", content });
        expect(cited(reply)).toEqual([
            [0, "warm", 4],
            [1, "warm", 4],
            [0, " and dry", 8],
        ]);
    });

    it("converts the bytes of a Gemini part", () => {
        const parts = [
            { thought: true, text: "Hm." },
            { text: "Hi. " },
            { text: "पुणे 😀 é." },
        ];
        const bytes = (text: string) => new TextEncoder().encode(text).length;
        const segment = (text: string, before: string) => ({
            partIndex: 2,
            startIndex: bytes(before),
            endIndex: bytes(before + text),
            text,
        });
        const groundingMetadata = {
            groundingChunks: [{}, { web: { uri: url } }],
            groundingSupports: [
                {
                    segment: segment("😀 é", "पुणे "),
                    groundingChunkIndices: [0, 1, 7],
                },
                // Starts at the part, so Gemini leaves the zero out.
                {
                    segment: { partIndex: 2, endIndex: 12 },
                    groundingChunkIndices: [1],
                },
                // Inside a character, a thought, other text and no such part.
                {
                    segment: { partIndex: 2, endIndex: 1 },
                    groundingChunkIndices: [1],
                },
                { segment: { endIndex: 3 }, groundingChunkIndices: [1] },
                {
                    segment: { partIndex: 1, endIndex: 2, text: "no" },
                    groundingChunkIndices: [1],
                },
                {
                    segment: { partIndex: 9, endIndex: 2 },
                    groundingChunkIndices: [1],
                },
            ],
        };
        const candidate = { content: { parts }, groundingMetadata };
        const reply = read("gemini", { candidates: [candidate] });
        expect(cited(reply)).toEqual([
            [0, "😀 é", 9],
            [0, "पुणे", 4],
        ]);
    });
});
