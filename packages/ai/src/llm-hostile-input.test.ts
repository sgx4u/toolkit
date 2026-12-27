import { describe, expect, it } from "vitest";
import * as llmTopic from "./topics/llm.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    `${"a.".repeat(12_500)}${" ".repeat(12_500)}${"<".repeat(12_500)}${"@".repeat(12_500)}${"(".repeat(12_500)}${")".repeat(12_500)}`,
    "[".repeat(hostileLength),
    "{".repeat(hostileLength),
    "![ ".repeat(Math.floor(hostileLength / 3)),
    "[a](".repeat(25_000),
    "[](".repeat(Math.floor(hostileLength / 3)),
];

const functionNames = Object.entries(llmTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

const streamNames = ["collectLlmStream", "readLlmStream"];
const providers = ["openai", "openai-chat", "anthropic", "gemini"] as const;

/** Each export, the stream readers once for each provider they read. */
const cases = functionNames.flatMap((name) =>
    streamNames.includes(name)
        ? providers.map((provider) => [name, provider] as const)
        : [[name, "openai-chat"] as const],
);

describe("hostile input", () => {
    it.each(cases)(
        "%s finishes a 100,000 character hostile input (%s)",
        async (name, provider) => {
            const call = (
                llmTopic as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const argument = argumentFor(name, text, provider);
                const started = performance.now();
                await run(call, argument);
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
        hostileTexts.length * timeLimitMs,
    );
});

/** Calls an export and reads its stream to the end, when it gives one. */
async function run(
    call: (...arguments_: unknown[]) => unknown,
    argument: unknown,
): Promise<void> {
    const result = call(argument);
    if (
        typeof result === "object" &&
        result !== null &&
        Symbol.asyncIterator in result
    ) {
        const parts: unknown[] = [];
        for await (const part of result as AsyncIterable<unknown>) {
            parts.push(part);
        }
        expect(parts.at(-1)).toMatchObject({ type: "finish" });
    } else {
        await result;
    }
}

/** How many small events stand before the long one. */
const eventCount = 10_000;

/** A reply of many small text events and a long one, for each provider. */
const eventsFor: Record<
    (typeof providers)[number],
    (text: string) => object[]
> = {
    openai: (text) => {
        const item = { type: "function_call", call_id: "c", name: "a" };
        return [
            ...repeat({ type: "response.output_text.delta", delta: "a" }),
            { type: "response.output_text.delta", delta: text },
            { type: "response.output_item.added", output_index: 1, item },
            {
                type: "response.function_call_arguments.delta",
                output_index: 1,
                delta: text,
            },
            {
                type: "response.output_item.done",
                output_index: 1,
                item: { ...item, arguments: text },
            },
            { type: "response.completed", response: { output: [] } },
        ];
    },
    "openai-chat": (text) => {
        const toolCall = { index: 0, function: { arguments: text } };
        const delta = { content: text, tool_calls: [toolCall] };
        return [
            ...repeat({ choices: [{ delta: { content: "a" } }] }),
            { choices: [{ delta, finish_reason: "stop" }] },
        ];
    },
    anthropic: (text) => [
        {
            type: "content_block_start",
            index: 0,
            content_block: { type: "text", text: "" },
        },
        ...repeat({
            type: "content_block_delta",
            index: 0,
            delta: { type: "text_delta", text: "a" },
        }),
        {
            type: "content_block_delta",
            index: 0,
            delta: { type: "text_delta", text },
        },
        {
            type: "content_block_start",
            index: 1,
            content_block: { type: "tool_use", id: "t", name: "a", input: {} },
        },
        {
            type: "content_block_delta",
            index: 1,
            delta: { type: "input_json_delta", partial_json: text },
        },
        { type: "content_block_stop", index: 1 },
        { type: "message_delta", delta: { stop_reason: "tool_use" } },
        { type: "message_stop" },
    ],
    gemini: (text) => {
        const parts = [{ text }, { functionCall: { name: text, args: {} } }];
        return [
            ...repeat({
                candidates: [{ content: { parts: [{ text: "a" }] } }],
            }),
            { candidates: [{ content: { parts }, finishReason: "STOP" }] },
        ];
    },
};

/** One event many times. */
function repeat(event: object): object[] {
    return Array.from({ length: eventCount }, () => event);
}

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(
    name: string,
    text: string,
    provider: (typeof providers)[number],
): unknown {
    const schema = {
        type: "string",
        pattern: text,
        properties: { [text]: { $ref: text, description: text } },
    };
    if (streamNames.includes(name)) {
        return {
            source: eventsFor[provider](text).map(
                (event) => `data: ${JSON.stringify(event)}\n\n`,
            ),
            provider,
        };
    }
    if (name === "calculateLlmCost") {
        const usage = {
            inputTokens: text.length,
            cachedInputTokens: 0,
            cacheWriteTokens: 0,
            outputTokens: text.length,
            reasoningTokens: 0,
        };
        return { usage, prices: { input: 1, output: 1 } };
    }
    if (name === "parseLlmError") return text;
    if (name === "readLlmResponse") {
        const call = { function: { name: text, arguments: text } };
        const annotations = Array.from({ length: eventCount }, (_, index) => ({
            type: "url_citation",
            url_citation: { url: `${index}`, title: text.slice(0, 100) },
        }));
        const message = { content: text, tool_calls: [call], annotations };
        return {
            response: { choices: [{ message }] },
            provider: "openai-chat",
        };
    }
    if (name === "restoreToolArguments") {
        return { schema, arguments: { [text]: null, list: [text] } };
    }
    if (name === "toToolChoice") {
        return { choice: { name: text }, provider: "anthropic" };
    }
    if (name === "toToolSchema") return { schema, provider: "anthropic" };
    if (name === "toTool" || name === "toOutputFormat") {
        return { name: text, schema, provider: "openai" };
    }

    return {
        error: {
            details: [
                {
                    "@type": "type.googleapis.com/google.rpc.RetryInfo",
                    retryDelay: text,
                },
            ],
        },
    };
}
