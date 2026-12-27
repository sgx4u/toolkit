import { describe, expect, it } from "vitest";
import { collectLlmStream } from "../collect-llm-stream/collect-llm-stream.js";
import { parseLlmError } from "../parse-llm-error/parse-llm-error.js";
import { readLlmResponse } from "../read-llm-response/read-llm-response.js";
import type { LlmProviderType } from "../types/llm-provider.type.js";
import { readLlmStream } from "./read-llm-stream.js";
import type {
    LlmStreamErrorType,
    LlmStreamPartType,
    ReadLlmStreamArgumentsType,
} from "./read-llm-stream.type.js";

const stop = { choices: [{ delta: {}, finish_reason: "stop" }] };

describe("readLlmStream parts", () => {
    it("gives Chat Completions deltas, the call, the usage and the finish", async () => {
        expect(
            await read("openai-chat", [
                chat({ role: "assistant", content: "" }),
                chat({ reasoning_content: "Th" }),
                chat({ reasoning_content: "ink" }),
                chat({ content: "Hi" }),
                chat({ tool_calls: [call(0, "a", "f", "")] }),
                chat({ tool_calls: [call(0, undefined, undefined, '{"x"')] }),
                chat({ tool_calls: [call(0, undefined, undefined, ":1}")] }),
                { choices: [{ delta: {}, finish_reason: "tool_calls" }] },
                {
                    choices: [],
                    usage: { prompt_tokens: 3, completion_tokens: 4 },
                },
                "[DONE]",
            ]),
        ).toEqual([
            { type: "reasoning", text: "Th" },
            { type: "reasoning", text: "ink" },
            { type: "text", text: "Hi" },
            delta(0, "a", "f", '{"x"'),
            delta(0, "a", "f", ":1}"),
            toolCall(0, "a", "f", { x: 1 }),
            {
                type: "usage",
                usage: {
                    inputTokens: 3,
                    cachedInputTokens: 0,
                    cacheWriteTokens: 0,
                    outputTokens: 4,
                    reasoningTokens: 0,
                },
            },
            { type: "finish", finishReason: "toolCalls" },
        ]);
    });

    it("keeps apart calls of a server that reuses or leaves out the index", async () => {
        const parts = await read("openai-chat", [
            chat({ tool_calls: [call(0, "a", "f", "{}")] }),
            chat({ tool_calls: [call(0, "b", "g", '{"y"')] }),
            chat({
                tool_calls: [call(undefined, undefined, undefined, ":2}")],
            }),
            stop,
        ]);
        expect(parts.filter((part) => part.type === "toolCall")).toEqual([
            toolCall(0, "a", "f", {}),
            toolCall(1, "b", "g", { y: 2 }),
        ]);
        expect(parts.at(-1)).toEqual({
            type: "finish",
            finishReason: "toolCalls",
        });
    });

    it("reads the older function_call delta and a refusal", async () => {
        const parts = await read("openai-chat", [
            chat({ function_call: { name: "f", arguments: "" } }),
            chat({ function_call: { arguments: '{"a":1}' } }),
            { choices: [{ delta: {}, finish_reason: "function_call" }] },
        ]);
        expect(parts.at(-2)).toEqual(toolCall(0, undefined, "f", { a: 1 }));

        expect(
            (await read("openai-chat", [chat({ refusal: "No." }), stop])).at(
                -1,
            ),
        ).toEqual({ type: "finish", finishReason: "contentFilter" });
    });

    it("reads only the first choice", async () => {
        const parts = await read("openai-chat", [
            { choices: [{ index: 1, delta: { content: "B" } }] },
            { choices: [{ index: 0, delta: { content: "A" } }] },
            stop,
        ]);
        expect(parts).toEqual([
            { type: "text", text: "A" },
            { type: "finish", finishReason: "stop" },
        ]);
    });

    it("skips pings, unknown events, broken data and empty finish reasons", async () => {
        const source = [
            ": keep-alive\n\n",
            "event: ping\ndata: {}\n\n",
            "data: not json\n\n",
            "data: 4\n\n",
            'data: {"choices":[{"delta":{},"finish_reason":""}],"error":null}\n\n',
            frame(stop),
        ];
        expect(await list({ source, provider: "openai-chat" })).toEqual([
            { type: "finish", finishReason: "stop" },
        ]);
    });

    it("closes an Anthropic call left open by a strict tool", async () => {
        const parts = await read("anthropic", [
            {
                type: "content_block_start",
                index: 0,
                content_block: {
                    type: "tool_use",
                    id: "t",
                    name: "f",
                    input: {},
                },
            },
            {
                type: "content_block_delta",
                index: 0,
                delta: { type: "input_json_delta", partial_json: '{"a":1}' },
            },
            { type: "message_delta", delta: { stop_reason: "tool_use" } },
            { type: "message_stop" },
        ]);
        expect(parts.at(-2)).toEqual(toolCall(0, "t", "f", { a: 1 }));
    });

    it("marks arguments a token limit cut off as not valid", async () => {
        const parts = await read("openai-chat", [
            chat({ tool_calls: [call(0, "a", "f", '{"x":')] }),
            { choices: [{ delta: {}, finish_reason: "length" }] },
        ]);
        expect(parts.at(-2)).toMatchObject({
            toolCall: { arguments: '{"x":', isValidArguments: false },
        });
        expect(parts.at(-1)).toEqual({
            type: "finish",
            finishReason: "length",
        });
    });

    it("separates the reasoning summaries of the Responses API", async () => {
        const summary = (index: number, text: string): object => ({
            type: "response.reasoning_summary_text.delta",
            output_index: 0,
            summary_index: index,
            delta: text,
        });
        const parts = await read("openai", [
            summary(0, "A"),
            summary(0, "B"),
            summary(1, "C"),
            { type: "response.completed", response: {} },
        ]);
        expect(
            parts.map((part) => (part.type === "reasoning" ? part.text : "")),
        ).toEqual(["A", "B", "\n\nC", ""]);
    });

    it("reads custom, app and refusal items of the Responses API", async () => {
        const parts = await read("openai", [
            { type: "response.web_search_call.searching", output_index: 0 },
            {
                type: "response.output_item.added",
                output_index: 1,
                item: { type: "custom_tool_call", call_id: "c", name: "run" },
            },
            {
                type: "response.custom_tool_call_input.delta",
                output_index: 1,
                delta: "ls",
            },
            {
                type: "response.output_item.done",
                output_index: 1,
                item: {
                    type: "custom_tool_call",
                    call_id: "c",
                    name: "run",
                    input: "ls",
                },
            },
            {
                type: "response.output_item.done",
                output_index: 2,
                item: {
                    type: "apply_patch_call",
                    call_id: "p",
                    operation: { type: "delete_file" },
                },
            },
            { type: "response.refusal.delta", delta: "No." },
            { type: "response.completed", response: {} },
        ]);
        expect(parts).toEqual([
            delta(0, "c", "run", "ls"),
            toolCall(0, "c", "run", "ls"),
            toolCall(1, "p", "apply_patch_call", {
                operation: { type: "delete_file" },
            }),
            { type: "text", text: "No." },
            { type: "finish", finishReason: "contentFilter" },
        ]);
    });

    it("gives a call whose done event never came from its pieces", async () => {
        const parts = await read("openai", [
            {
                type: "response.output_item.added",
                output_index: 0,
                item: { type: "custom_tool_call", call_id: "c", name: "run" },
            },
            {
                type: "response.custom_tool_call_input.delta",
                output_index: 0,
                delta: "ls",
            },
            { type: "response.completed", response: {} },
        ]);
        expect(parts.at(-2)).toEqual(toolCall(0, "c", "run", "ls"));
    });

    it("reads an incomplete response and a blocked Gemini prompt", async () => {
        expect(
            await read("openai", [
                {
                    type: "response.incomplete",
                    response: {
                        incomplete_details: { reason: "max_output_tokens" },
                    },
                },
            ]),
        ).toEqual([{ type: "finish", finishReason: "length" }]);
        expect(
            await read("gemini", [
                { promptFeedback: { blockReason: "SAFETY" } },
            ]),
        ).toEqual([{ type: "finish", finishReason: "contentFilter" }]);
    });
});

describe("readLlmStream Chat Completions calls", () => {
    const opening = (index: number | undefined, id: string, name: string) =>
        call(index, id, name, "");
    const piece = (index: number | undefined, text: string) =>
        call(index, undefined, undefined, text);

    it.each<[string, object[][]]>([
        [
            "the right index on every piece",
            [
                [opening(0, "a", "get")],
                [piece(0, '{"id":')],
                [piece(0, "1}")],
                [opening(1, "b", "rm")],
                [piece(1, '{"path":')],
                [piece(1, '"/x"}')],
            ],
        ],
        [
            "index 0 on every call and the id on the first piece only",
            [
                [opening(0, "a", "get")],
                [piece(0, '{"id":')],
                [piece(0, "1}")],
                [opening(0, "b", "rm")],
                [piece(0, '{"path":')],
                [piece(0, '"/x"}')],
            ],
        ],
        [
            "no index at all",
            [
                [opening(undefined, "a", "get")],
                [piece(undefined, '{"id":1}')],
                [opening(undefined, "b", "rm")],
                [piece(undefined, '{"path":')],
                [piece(undefined, '"/x"}')],
            ],
        ],
        [
            "two calls in one chunk",
            [
                [
                    call(0, "a", "get", '{"id":1}'),
                    call(1, "b", "rm", '{"path":"/x"}'),
                ],
            ],
        ],
        [
            "two calls in one chunk without an index",
            [
                [
                    call(undefined, "a", "get", '{"id":1}'),
                    call(undefined, "b", "rm", '{"path":"/x"}'),
                ],
            ],
        ],
    ])("gives each call its own arguments with %s", async (_, chunks) => {
        const reply = await collectLlmStream({
            provider: "openai-chat",
            source: [
                ...chunks.map((calls) => frame(chat({ tool_calls: calls }))),
                frame(stop),
            ],
        });
        expect(reply.toolCalls).toEqual([
            {
                id: "a",
                name: "get",
                arguments: { id: 1 },
                isValidArguments: true,
            },
            {
                id: "b",
                name: "rm",
                arguments: { path: "/x" },
                isValidArguments: true,
            },
        ]);
    });
});

describe("readLlmStream calls of compatible servers", () => {
    it("keeps arguments sent as an object", async () => {
        const piece = { name: "f", arguments: { city: "Pune" } };
        const events = [
            chat({ tool_calls: [{ index: 0, id: "a", function: piece }] }),
            stop,
        ];
        expect((await read("openai-chat", events)).slice(0, 2)).toEqual([
            delta(0, "a", "f", '{"city":"Pune"}'),
            toolCall(0, "a", "f", { city: "Pune" }),
        ]);
        expect(await readTurn("openai-chat", events)).toMatchObject({
            tool_calls: [{ function: { arguments: '{"city":"Pune"}' } }],
        });
    });

    it.each<[string, object[], [string, object][]]>([
        [
            "another function, with no arguments and no index",
            [
                call(undefined, undefined, "list_files", ""),
                call(undefined, undefined, "delete_all", ""),
            ],
            [
                ["list_files", {}],
                ["delete_all", {}],
            ],
        ],
        [
            "another function, with an empty id and one index",
            [
                call(0, "", "get_weather", '{"city":"Pune"}'),
                call(0, "", "get_time", '{"zone":"IST"}'),
            ],
            [
                ["get_weather", { city: "Pune" }],
                ["get_time", { zone: "IST" }],
            ],
        ],
        [
            "the same function after complete arguments",
            [
                call(0, undefined, "get", '{"id":'),
                call(0, undefined, undefined, "1}"),
                call(0, undefined, "get", '{"id":2}'),
            ],
            [
                ["get", { id: 1 }],
                ["get", { id: 2 }],
            ],
        ],
        [
            "a name repeated in every piece of one call",
            [
                call(0, undefined, "get", '{"at":{"id":1}'),
                call(0, undefined, "get", ',"all":true'),
                call(0, undefined, "get", "}"),
                call(0, undefined, "get", ""),
            ],
            [["get", { at: { id: 1 }, all: true }]],
        ],
    ])("reads calls told apart by %s", async (_, pieces, expected) => {
        const parts = await read("openai-chat", [
            ...pieces.map((piece) => chat({ tool_calls: [piece] })),
            stop,
        ]);
        expect(parts.filter((part) => part.type === "toolCall")).toEqual(
            expected.map(([name, args], index) =>
                toolCall(index, undefined, name, args),
            ),
        );
    });

    it("keeps apart calls of one chunk with no index and no id", async () => {
        const parts = await read("openai-chat", [
            chat({
                tool_calls: [
                    call(undefined, undefined, "f", '{"a":'),
                    call(undefined, undefined, "g", '{"b":'),
                ],
            }),
            chat({
                tool_calls: [
                    call(undefined, undefined, undefined, "1}"),
                    call(undefined, undefined, undefined, "2}"),
                ],
            }),
            stop,
        ]);
        expect(parts.filter((part) => part.type === "toolCall")).toEqual([
            toolCall(0, undefined, "f", { a: 1 }),
            toolCall(1, undefined, "g", { b: 2 }),
        ]);
    });
});

describe("readLlmStream calls cut off before their arguments", () => {
    const toolUse = {
        type: "content_block_start",
        index: 0,
        content_block: { type: "tool_use", id: "t", name: "rm", input: {} },
    };
    const item = { type: "function_call", call_id: "t", name: "rm" };
    const anthropicEnd = (reason: string): object => ({
        type: "message_delta",
        delta: { stop_reason: reason },
    });

    it.each<[string, LlmProviderType, object[]]>([
        [
            "Anthropic",
            "anthropic",
            [
                toolUse,
                { type: "content_block_stop", index: 0 },
                anthropicEnd("max_tokens"),
            ],
        ],
        [
            "Anthropic with the block left open",
            "anthropic",
            [toolUse, anthropicEnd("max_tokens"), { type: "message_stop" }],
        ],
        [
            "Anthropic after a server timeout",
            "anthropic",
            [toolUse, anthropicEnd("server_timeout"), { type: "message_stop" }],
        ],
        [
            "Chat Completions",
            "openai-chat",
            [
                chat({ tool_calls: [call(0, "t", "rm", "")] }),
                { choices: [{ delta: {}, finish_reason: "length" }] },
            ],
        ],
        [
            "the Responses API",
            "openai",
            [
                { type: "response.output_item.added", item, output_index: 0 },
                {
                    type: "response.output_item.done",
                    item: { ...item, arguments: "" },
                    output_index: 0,
                },
                {
                    type: "response.incomplete",
                    response: {
                        incomplete_details: { reason: "max_output_tokens" },
                    },
                },
            ],
        ],
    ])("is not valid for %s", async (_, provider, events) => {
        const reply = await collectLlmStream({
            provider,
            source: events.map(frame),
        });
        expect(reply.toolCalls).toEqual([
            { id: "t", name: "rm", arguments: {}, isValidArguments: false },
        ]);
    });

    it("keeps a call without arguments that the reply went on after", async () => {
        const reply = await collectLlmStream({
            provider: "anthropic",
            source: [
                toolUse,
                { type: "content_block_stop", index: 0 },
                {
                    type: "content_block_start",
                    index: 1,
                    content_block: { type: "text", text: "Then" },
                },
                anthropicEnd("max_tokens"),
                { type: "message_stop" },
            ].map(frame),
        });
        expect(reply.toolCalls).toMatchObject([{ isValidArguments: true }]);
    });

    it("keeps a call that holds its input from the start as valid", async () => {
        const block = { ...toolUse.content_block, input: { a: 1 } };
        const reply = await collectLlmStream({
            provider: "anthropic",
            source: [
                { ...toolUse, content_block: block },
                { type: "content_block_stop", index: 0 },
                anthropicEnd("max_tokens"),
                { type: "message_stop" },
            ].map(frame),
        });
        expect(reply.toolCalls).toMatchObject([{ isValidArguments: true }]);
    });

    it("gives a closed call before it rejects a cut-off stream", async () => {
        const source = [toolUse, { type: "content_block_stop", index: 0 }];
        const parts: LlmStreamPartType[] = [];
        await expect(
            (async () => {
                for await (const part of readLlmStream({
                    provider: "anthropic",
                    source: source.map(frame),
                })) {
                    parts.push(part);
                }
            })(),
        ).rejects.toThrow("before the reply was complete");
        expect(parts).toEqual([toolCall(0, "t", "rm", {})]);
    });
});

describe("readLlmStream with discarded Anthropic blocks", () => {
    const block = (
        index: number,
        content: object,
        delta?: object,
        isIncomplete: boolean = false,
    ): object[] => [
        { type: "content_block_start", index, content_block: content },
        ...(delta ? [{ type: "content_block_delta", index, delta }] : []),
        {
            type: "content_block_stop",
            index,
            ...(isIncomplete && { incomplete: true }),
        },
    ];
    const text = (index: number, value: string, isIncomplete?: boolean) =>
        block(
            index,
            { type: "text", text: "" },
            { type: "text_delta", text: value },
            isIncomplete,
        );
    const thinking = (index: number, value: string, isIncomplete?: boolean) =>
        block(
            index,
            { type: "thinking", thinking: "" },
            { type: "thinking_delta", thinking: value },
            isIncomplete,
        );
    const collect = (events: object[]) =>
        collectLlmStream({
            provider: "anthropic",
            source: [...events, { type: "message_stop" }].map(frame),
        });

    it.each([
        ["no input", undefined],
        ["its input", { type: "input_json_delta", partial_json: '{"a":1}' }],
    ])("gives no call for a discarded tool block with %s", async (_, delta) => {
        const tool = { type: "tool_use", id: "t", name: "rm", input: {} };
        const events = block(0, tool, delta, true);
        const parts = await read("anthropic", [
            ...events,
            { type: "message_stop" },
        ]);
        expect(parts.map((part) => part.type)).not.toContain("toolCall");
        expect(await collect(events)).toMatchObject({
            toolCalls: [],
            turn: [],
        });
    });

    it("leaves discarded text and reasoning out of the whole reply", async () => {
        const events = [
            ...thinking(0, "Lost", true),
            ...thinking(1, "Kept"),
            ...text(2, "Yes"),
            ...thinking(3, "Gone", true),
            ...text(4, "An ind", true),
            ...thinking(5, "Also"),
            ...block(6, { type: "text", text: "start" }, undefined, true),
        ];
        expect(await collect(events)).toMatchObject({
            text: "Yes",
            reasoning: "Kept\n\nAlso",
        });
    });
});

describe("readLlmStream custom tools of Chat Completions", () => {
    it("reads a custom tool call as a whole reply does", async () => {
        const first = {
            index: 0,
            id: "c",
            type: "custom",
            custom: { name: "sql", input: "select " },
        };
        const reply = await collectLlmStream({
            provider: "openai-chat",
            source: [
                chat({ tool_calls: [first] }),
                chat({ tool_calls: [{ index: 0, custom: { input: "1" } }] }),
                stop,
            ].map(frame),
        });
        expect(reply.toolCalls).toEqual([
            {
                id: "c",
                name: "sql",
                arguments: "select 1",
                isValidArguments: true,
            },
        ]);
        expect(reply.turn).toMatchObject({
            tool_calls: [
                {
                    id: "c",
                    type: "custom",
                    custom: { name: "sql", input: "select 1" },
                },
            ],
        });
    });
});

describe("readLlmStream turn", () => {
    const start = (index: number, block: object): object => ({
        type: "content_block_start",
        index,
        content_block: block,
    });
    const next = (index: number, value: object): object => ({
        type: "content_block_delta",
        index,
        delta: value,
    });
    const close = (index: number): object => ({
        type: "content_block_stop",
        index,
    });

    it("gives the Anthropic content blocks with signatures", async () => {
        expect(
            await readTurn("anthropic", [
                start(0, { type: "thinking", thinking: "", signature: "" }),
                next(0, { type: "thinking_delta", thinking: "Hm" }),
                next(0, { type: "thinking_delta", thinking: "m." }),
                next(0, { type: "signature_delta", signature: "sig" }),
                close(0),
                start(1, { type: "redacted_thinking", data: "x" }),
                close(1),
                start(2, { type: "text", text: "" }),
                next(2, { type: "citations_delta", citation: { n: 1 } }),
                next(2, { type: "text_delta", text: "Hi" }),
                close(2),
                start(3, { type: "text", text: "lost" }),
                { ...close(3), incomplete: true },
                start(4, { type: "tool_use", id: "t", name: "f", input: {} }),
                next(4, { type: "input_json_delta", partial_json: '{"a":1}' }),
                close(4),
                { type: "message_stop" },
            ]),
        ).toEqual([
            { type: "thinking", thinking: "Hmm.", signature: "sig" },
            { type: "redacted_thinking", data: "x" },
            { type: "text", text: "Hi", citations: [{ n: 1 }] },
            { type: "tool_use", id: "t", name: "f", input: { a: 1 } },
        ]);
    });

    it("keeps the Anthropic compaction block of a whole reply", async () => {
        const block = {
            type: "compaction",
            content: "Summary.",
            encrypted_content: "e",
        };
        const whole = readLlmResponse({
            response: { type: "message", content: [block] },
            provider: "anthropic",
        });
        const turn = await readTurn("anthropic", [
            start(0, { type: "compaction", content: null }),
            next(0, {
                type: "compaction_delta",
                content: "Summary.",
                encrypted_content: "e",
            }),
            close(0),
            { type: "message_stop" },
        ]);
        expect(turn).toEqual([block]);
        expect(turn).toEqual(whole?.turn);
    });

    it("keeps every Gemini part and its thoughtSignature", async () => {
        const chunk = (parts: object[], finishReason?: string): object => ({
            candidates: [{ content: { parts }, finishReason }],
        });
        const functionCall = { name: "f", args: {} };
        expect(
            await readTurn("gemini", [
                chunk([{ text: "A" }]),
                chunk([{ functionCall, thoughtSignature: "s" }]),
                chunk([{ text: "" }]),
                chunk([{ text: "", thoughtSignature: "t" }], "STOP"),
            ]),
        ).toEqual([
            { text: "A" },
            { functionCall, thoughtSignature: "s" },
            { text: "", thoughtSignature: "t" },
        ]);
    });

    it("gives the output items of the Responses API", async () => {
        const output = [
            { type: "reasoning", id: "r", encrypted_content: "e" },
            { type: "function_call", call_id: "c", name: "f", arguments: "{}" },
        ];
        expect(
            await readTurn("openai", [
                { type: "response.completed", response: { output } },
            ]),
        ).toEqual(output);
    });

    it("builds the assistant message of Chat Completions", async () => {
        const extra = { google: { thought_signature: "s" } };
        expect(
            await readTurn("openai-chat", [
                chat({ role: "assistant", reasoning: "Th" }),
                chat({ reasoning: "ink", refusal: "No." }),
                chat({
                    tool_calls: [
                        {
                            index: 0,
                            id: "a",
                            type: "function",
                            extra_content: extra,
                            function: { name: "f", arguments: "{}" },
                        },
                    ],
                }),
                chat({ function_call: { name: "old", arguments: "{}" } }),
                "[DONE]",
            ]),
        ).toEqual({
            role: "assistant",
            content: null,
            refusal: "No.",
            reasoning: "Think",
            tool_calls: [
                {
                    id: "a",
                    type: "function",
                    function: { name: "f", arguments: "{}" },
                    extra_content: extra,
                },
            ],
            function_call: { name: "old", arguments: "{}" },
        });
    });

    it.each<[string, LlmProviderType, object[]]>([
        [
            "an Anthropic delta of an unknown kind",
            "anthropic",
            [
                start(0, { type: "made_up" }),
                next(0, { type: "made_up_delta", content: "x" }),
                { type: "message_stop" },
            ],
        ],
        [
            "a content list",
            "openai-chat",
            [chat({ content: [{ type: "text", text: "Hi" }] }), stop],
        ],
        [
            "reasoning details",
            "openai-chat",
            [chat({ reasoning_details: [{}] }), stop],
        ],
        [
            "a Gemini reply with no parts",
            "gemini",
            [{ candidates: [{ finishReason: "STOP" }] }],
        ],
    ])("gives no turn for %s", async (_, provider, events) => {
        expect(await readTurn(provider, events)).toBeUndefined();
    });
});

describe("readLlmStream errors", () => {
    it.each<[string, LlmProviderType, string | object, string]>([
        [
            "Anthropic",
            "anthropic",
            {
                type: "error",
                error: { type: "overloaded_error", message: "Overloaded" },
            },
            "overloaded",
        ],
        [
            "Chat Completions",
            "openai-chat",
            { error: { message: "Boom", type: "server_error" } },
            "serverError",
        ],
        [
            "a compatible server with a number code",
            "openai-chat",
            { error: { message: "Boom", code: 429 } },
            "rateLimit",
        ],
        [
            "a Responses error event",
            "openai",
            { type: "error", code: "server_error", message: "Boom" },
            "serverError",
        ],
        [
            "a failed response",
            "openai",
            {
                type: "response.failed",
                response: {
                    error: { code: "rate_limit_exceeded", message: "Boom" },
                },
            },
            "rateLimit",
        ],
        [
            "Gemini",
            "gemini",
            { error: { code: 503, status: "UNAVAILABLE", message: "Boom" } },
            "overloaded",
        ],
    ])(
        "rejects on an error of %s that parseLlmError reads",
        async (_, provider, event, kind) => {
            const error = await fail({ source: [frame(event)], provider });
            expect(error.name).toBe("LlmStreamError");
            expect(error.isCutOff).toBe(false);
            expect(error.message).toContain("the provider sent an error: ");
            expect(parseLlmError(error)?.kind).toBe(kind);
        },
    );

    it("reads an error event and a text error", async () => {
        const source = ['event: error\ndata: {"message":"Boom"}\n\n'];
        const error = await fail({ source, provider: "openai-chat" });
        expect(error.message).toBe(
            "readLlmStream: the provider sent an error: Boom",
        );
        const text = await fail({
            source: [frame({ error: "Down" })],
            provider: "openai-chat",
        });
        expect(text.message).toContain("Down");
        const bare = await fail({
            source: [frame({ type: "error" })],
            provider: "anthropic",
        });
        expect(bare.message).toContain("no message");
    });

    it.each<[LlmProviderType, object[]]>([
        ["openai", [{ type: "response.output_text.delta", delta: "Hi" }]],
        ["openai-chat", [chat({ content: "Hi" })]],
        [
            "anthropic",
            [
                {
                    type: "content_block_start",
                    index: 0,
                    content_block: { type: "tool_use", id: "t", name: "f" },
                },
            ],
        ],
        ["gemini", [{ candidates: [{ content: { parts: [{ text: "H" }] } }] }]],
    ])("reports a cut-off %s stream", async (provider, events) => {
        const parts: LlmStreamPartType[] = [];
        const promise = (async () => {
            const source = events.map(frame);
            for await (const part of readLlmStream({ source, provider })) {
                parts.push(part);
            }
        })();
        await expect(promise).rejects.toMatchObject({
            name: "LlmStreamError",
            isCutOff: true,
            error: undefined,
        });
        expect(parts.map((part) => part.type)).not.toContain("toolCall");
        expect(parts.map((part) => part.type)).not.toContain("finish");
        expect(parseLlmError(await promise.catch((error) => error))).toBe(
            undefined,
        );
    });

    it("gives the usage that had arrived before it rejects", async () => {
        const parts: LlmStreamPartType[] = [];
        await expect(
            (async () => {
                const source = [
                    frame({
                        type: "message_start",
                        message: { usage: { input_tokens: 5 } },
                    }),
                ];
                for await (const part of readLlmStream({
                    source,
                    provider: "anthropic",
                })) {
                    parts.push(part);
                }
            })(),
        ).rejects.toThrow("before the reply was complete");
        expect(parts).toMatchObject([{ usage: { inputTokens: 5 } }]);
    });

    it("gives a closed call and the usage before an error of the source", async () => {
        const thrown = new TypeError("terminated");
        const source = (async function* (): AsyncGenerator<string> {
            yield frame({
                type: "message_start",
                message: { usage: { input_tokens: 5 } },
            });
            yield frame({
                type: "content_block_start",
                index: 0,
                content_block: {
                    type: "tool_use",
                    id: "a",
                    name: "f",
                    input: {},
                },
            });
            yield frame({ type: "content_block_stop", index: 0 });
            throw thrown;
        })();
        const parts: LlmStreamPartType[] = [];
        await expect(
            (async () => {
                for await (const part of readLlmStream({
                    source,
                    provider: "anthropic",
                })) {
                    parts.push(part);
                }
            })(),
        ).rejects.toBe(thrown);
        expect(parts).toMatchObject([
            { type: "toolCall", toolCall: { id: "a", name: "f" } },
            { type: "usage", usage: { inputTokens: 5 } },
        ]);
    });

    it("gives nothing more after an abort", async () => {
        const controller = new AbortController();
        const source = [
            frame({
                type: "message_start",
                message: { usage: { input_tokens: 5 } },
            }),
            frame({
                type: "content_block_start",
                index: 0,
                content_block: { type: "text", text: "Hi" },
            }),
        ];
        const parts: LlmStreamPartType[] = [];
        await expect(
            (async () => {
                for await (const part of readLlmStream({
                    source,
                    provider: "anthropic",
                    signal: controller.signal,
                })) {
                    parts.push(part);
                    controller.abort(new Error("stopped"));
                }
            })(),
        ).rejects.toThrow("stopped");
        expect(parts).toEqual([{ type: "text", text: "Hi" }]);
    });

    it.each([1, 2, 3])(
        "gives nothing after an abort at part %i of one event",
        async (last) => {
            const controller = new AbortController();
            const source = [
                frame({
                    candidates: [
                        {
                            content: {
                                parts: [
                                    { text: "a" },
                                    { functionCall: { name: "delete" } },
                                ],
                            },
                            finishReason: "STOP",
                        },
                    ],
                    usageMetadata: { promptTokenCount: 1 },
                }),
            ];
            const parts: LlmStreamPartType[] = [];
            await expect(
                (async () => {
                    for await (const part of readLlmStream({
                        source,
                        provider: "gemini",
                        signal: controller.signal,
                    })) {
                        parts.push(part);
                        if (parts.length === last) {
                            controller.abort(new Error("stopped"));
                        }
                    }
                })(),
            ).rejects.toThrow("stopped");
            expect(parts).toHaveLength(last);
        },
    );

    it("rejects Gemini arguments that are streamed in pieces", async () => {
        const source = [
            frame({
                candidates: [
                    {
                        content: {
                            parts: [
                                {
                                    functionCall: {
                                        name: "f",
                                        willContinue: true,
                                    },
                                },
                            ],
                        },
                    },
                ],
            }),
        ];
        await expect(
            fail({ source, provider: "gemini" }),
        ).resolves.toMatchObject({
            isCutOff: false,
            message: expect.stringContaining("streamed"),
        });
    });

    it("leaves a RangeError of the source as it is", async () => {
        const thrown = new RangeError("mine");
        const source = (async function* (): AsyncGenerator<string> {
            yield frame(chat({ content: "Hi" }));
            throw thrown;
        })();
        await expect(list({ source, provider: "openai-chat" })).rejects.toBe(
            thrown,
        );
    });

    it("leaves a failed request and an abort to their own errors", async () => {
        const response = new Response('{"error":{"type":"x"}}', {
            status: 429,
        });
        await expect(
            list({ source: response, provider: "openai" }),
        ).rejects.toMatchObject({
            name: "ServerSentEventResponseError",
            message:
                "readLlmStream: response must have a 2xx status, received 429",
            stack: expect.stringContaining("readLlmStream:"),
            status: 429,
            response,
        });
        await expect(
            list({
                source: [frame(stop)],
                provider: "openai-chat",
                signal: AbortSignal.abort(new Error("stopped")),
            }),
        ).rejects.toThrow("stopped");
        await expect(
            list({
                source: [frame(stop)],
                provider: "openai-chat",
                maximumEventSize: 1,
            }),
        ).rejects.toThrow(RangeError);
        await expect(
            list({
                source: [frame(stop)],
                provider: "openai-chat",
                maximumEventSize: 1,
            }),
        ).rejects.toThrow("readLlmStream:");
    });
});

describe("readLlmStream source", () => {
    it("reads a response", async () => {
        const response = new Response(frame(stop), {
            headers: { "content-type": "text/event-stream" },
        });
        expect(
            await list({ source: response, provider: "openai-chat" }),
        ).toEqual([{ type: "finish", finishReason: "stop" }]);
    });

    it.each([
        ["the caller leaves the loop", frame(chat({ content: "Hi" }))],
        ["the end marker arrives", "data: [DONE]\n\n"],
    ])("cancels the source when %s", async (_, first) => {
        let isCancelled = false;
        const source = new ReadableStream<string>({
            start(controller) {
                controller.enqueue(first);
            },
            cancel() {
                isCancelled = true;
            },
        });
        for await (const part of readLlmStream({
            source,
            provider: "openai-chat",
        })) {
            expect(part).toBeDefined();
            break;
        }
        expect(isCancelled).toBe(true);
    });
});

/** The turn of a stream of these events. */
async function readTurn(
    provider: LlmProviderType,
    events: (string | object)[],
): Promise<unknown> {
    const source = events.map(frame);

    return (await collectLlmStream({ provider, source })).turn;
}

describe("readLlmStream of an empty error field", () => {
    it("reads a chunk whose error is empty text", async () => {
        const chunk = {
            error: "",
            choices: [{ delta: { content: "Hi" }, finish_reason: "stop" }],
        };
        const source = [`data: ${JSON.stringify(chunk)}\n\n`];
        const reply = await collectLlmStream({
            source,
            provider: "openai-chat",
        });
        expect(reply.text).toBe("Hi");
    });
});

/** A server-sent event that holds a value as JSON, or a text as it is. */
function frame(value: string | object): string {
    const data = typeof value === "string" ? value : JSON.stringify(value);

    return `data: ${data}\n\n`;
}

/** Every part of a stream, without the turn, which other tests read. */
async function list(
    stream: ReadLlmStreamArgumentsType,
): Promise<LlmStreamPartType[]> {
    const parts: LlmStreamPartType[] = [];
    for await (const part of readLlmStream(stream)) {
        parts.push(
            part.type === "finish"
                ? ({
                      type: part.type,
                      finishReason: part.finishReason,
                  } as LlmStreamPartType)
                : part,
        );
    }

    return parts;
}

/** Every part of a stream of these events. */
async function read(
    provider: LlmProviderType,
    events: (string | object)[],
): Promise<LlmStreamPartType[]> {
    return list({ provider, source: events.map(frame) });
}

/** The error a stream rejects with. */
async function fail(
    stream: ReadLlmStreamArgumentsType,
): Promise<LlmStreamErrorType> {
    return list(stream).then(
        () => {
            throw new Error("expected a rejection");
        },
        (error: LlmStreamErrorType) => error,
    );
}

/** A Chat Completions chunk. */
function chat(value: object): object {
    return { choices: [{ index: 0, delta: value, finish_reason: null }] };
}

/** A tool call piece of Chat Completions. */
function call(
    index: number | undefined,
    id: string | undefined,
    name: string | undefined,
    text: string,
): object {
    return { index, id, function: { name, arguments: text } };
}

/** A `toolCallDelta` part. */
function delta(
    index: number,
    id: string,
    name: string,
    argumentsText: string,
): LlmStreamPartType {
    return { type: "toolCallDelta", index, id, name, argumentsText };
}

/** A `toolCall` part with valid arguments. */
function toolCall(
    index: number,
    id: string | undefined,
    name: string,
    value: unknown,
): LlmStreamPartType {
    return {
        type: "toolCall",
        index,
        toolCall: { id, name, arguments: value, isValidArguments: true },
    };
}

describe("readLlmStream sources", () => {
    const url = "https://example.com/pune";
    const fields = {
        url,
        title: "Pune",
        citedText: undefined,
        documentId: undefined,
        documentIndex: undefined,
    };
    const listSources = async (
        provider: LlmProviderType,
        events: object[],
    ): Promise<unknown[]> => {
        const source = events.map(
            (event) => `data: ${JSON.stringify(event)}\n\n`,
        );
        const reply = await collectLlmStream({ source, provider });
        return reply.sources;
    };

    it("gives a source of the Responses API once", async () => {
        const annotation = { type: "url_citation", url, title: "Pune" };
        const content = [
            { type: "output_text", annotations: [annotation, annotation] },
        ];

        expect(
            await listSources("openai", [
                { type: "response.output_text.annotation.added", annotation },
                {
                    type: "response.output_item.done",
                    item: { type: "message", content },
                },
                { type: "response.completed", response: {} },
            ]),
        ).toEqual([fields]);
    });

    it("reads annotations a Chat Completions server streams", async () => {
        const annotations = [
            { type: "url_citation", url_citation: { url, title: "Pune" } },
        ];
        const chunk = { choices: [{ delta: { annotations } }] };

        expect(
            await listSources("openai-chat", [
                chunk,
                chunk,
                { choices: [{ delta: {}, finish_reason: "stop" }] },
            ]),
        ).toEqual([fields]);
    });

    it("gives the grounding of Gemini once when chunks repeat it", async () => {
        const groundingMetadata = {
            groundingChunks: [{ web: { uri: url, title: "Pune" } }],
        };
        const chunk = { candidates: [{ groundingMetadata }] };

        expect(
            await listSources("gemini", [
                chunk,
                { candidates: [{ groundingMetadata, finishReason: "STOP" }] },
            ]),
        ).toEqual([fields]);
    });

    const citation = {
        type: "web_search_result_location",
        url,
        title: "Pune",
    };
    const block = (index: number, stop: object): object[] => [
        {
            type: "content_block_start",
            index,
            content_block: { type: "text", text: "", citations: [] },
        },
        {
            type: "content_block_delta",
            index,
            delta: { type: "citations_delta", citation },
        },
        { type: "content_block_stop", index, ...stop },
    ];

    it("gives a cited source of Anthropic once", async () => {
        const events = [
            ...block(0, {}),
            ...block(1, {}),
            { type: "message_stop" },
        ];

        expect(await listSources("anthropic", events)).toEqual([fields]);
    });

    it.each([
        [[{ incomplete: true }], []],
        [[{ incomplete: true }, {}], [fields]],
        [[{}, { incomplete: true }], [fields]],
    ])("leaves out a discarded citation (%o)", async (stops, expected) => {
        const events = [
            ...stops.flatMap((stop, index) => block(index, stop)),
            { type: "message_stop" },
        ];

        expect(await listSources("anthropic", events)).toEqual(expected);
    });
});

describe("readLlmStream citations", () => {
    const url = "https://example.com/pune";
    const events = (...list: object[]) =>
        list.map((event) => `data: ${JSON.stringify(event)}\n\n`);
    const collect = (provider: LlmProviderType, list: object[]) =>
        collectLlmStream({ provider, source: events(...list) });
    const web = { type: "web_search_result_location", url };
    const start = (index: number, block: object) => ({
        type: "content_block_start",
        index,
        content_block: block,
    });
    const delta = (index: number, sent: object) => ({
        type: "content_block_delta",
        index,
        delta: sent,
    });
    const stop = (index: number, extra: object = {}) => ({
        type: "content_block_stop",
        index,
        ...extra,
    });

    it("cites an Anthropic block and leaves a discarded one out", async () => {
        const gone = { ...web, url: "https://example.com/gone" };
        const list = [
            start(0, { type: "text", text: "" }),
            delta(0, { type: "citations_delta", citation: gone }),
            delta(0, { type: "text_delta", text: "Wrong. " }),
            stop(0, { incomplete: true }),
            start(1, { type: "text", text: "" }),
            delta(1, { type: "citations_delta", citation: web }),
            delta(1, { type: "text_delta", text: "Warm." }),
            stop(1),
            { type: "message_stop" },
        ];
        const parts = [];
        for await (const part of readLlmStream({
            provider: "anthropic",
            source: events(...list),
        })) {
            parts.push(part);
        }
        expect(parts.filter(({ type }) => type === "citation")).toEqual([
            { type: "citation", sourceIndex: 1, start: 7, end: 12 },
        ]);
        const reply = await collect("anthropic", list);
        expect(reply.text).toBe("Warm.");
        expect(reply.sources.map((source) => source.url)).toEqual([url]);
        expect(reply.citations).toEqual([{ sourceIndex: 0, start: 0, end: 5 }]);
    });

    it("shifts the citations of a Responses API message", async () => {
        const annotation = {
            type: "url_citation",
            url,
            start_index: 2,
            end_index: 6,
        };
        const item = (text: string) => ({
            type: "message",
            content: [{ type: "output_text", text, annotations: [annotation] }],
        });
        const text = (output_index: number, sent: string) => ({
            type: "response.output_text.delta",
            output_index,
            delta: sent,
        });
        const done = (output_index: number, sent: object) => ({
            type: "response.output_item.done",
            output_index,
            item: sent,
        });
        const reply = await collect("openai", [
            text(0, "Hello. "),
            text(1, "😀 warm"),
            { type: "response.output_text.annotation.added", annotation },
            done(1, item("😀 warm")),
            // Text that was never streamed.
            done(2, item("😀 cold")),
            text(3, "a"),
            done(3, item("😀 cold")),
            { type: "response.completed", response: { output: [] } },
        ]);
        expect(reply.citations).toEqual([
            { sourceIndex: 0, start: 10, end: 14 },
        ]);
        expect(reply.text.slice(10, 14)).toBe("warm");
    });

    it("places Gemini citations that arrive after their text", async () => {
        const chunk = (text: string, extra: object = {}) => ({
            candidates: [{ content: { parts: [{ text }] }, ...extra }],
        });
        const support = (segment: object, index: number) => ({
            segment,
            groundingChunkIndices: [index],
        });
        const reply = await collect("gemini", [
            chunk("Pune é ", {
                groundingMetadata: { groundingChunks: [{ web: { uri: url } }] },
            }),
            chunk("is warm.", {
                finishReason: "STOP",
                groundingMetadata: {
                    groundingChunks: [{ web: { uri: `${url}/2` } }],
                    groundingSupports: [
                        support(
                            {
                                partIndex: 1,
                                startIndex: 8,
                                endIndex: 16,
                                text: "is warm.",
                            },
                            1,
                        ),
                        // No text to check the place against.
                        support({ endIndex: 4 }, 0),
                        support({ endIndex: 4, text: "warm" }, 0),
                    ],
                },
            }),
        ]);
        expect(reply.citations).toEqual([
            { sourceIndex: 1, start: 7, end: 15 },
        ]);
        expect(reply.text.slice(7, 15)).toBe("is warm.");
    });
});
