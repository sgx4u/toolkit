import { describe, expect, it } from "vitest";
import * as llmTopic from "./topics/llm.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too. A stream
 * reader may only finish, or reject with the error for a bad stream, for its
 * signal or for its `maximumEventSize`.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    calculateLlmCost: {
        usage: {
            inputTokens: 100,
            cachedInputTokens: 40,
            cacheWriteTokens: 10,
            outputTokens: 20,
            reasoningTokens: 5,
        },
        prices: { input: 2, output: 8, cachedInput: 0.5, cacheWrite: 2.5 },
    },
    toOutputFormat: {
        name: "a",
        schema: { type: "object" },
        provider: "openai",
    },
    collectLlmStream: {
        source: ['data: {"choices":[{"finish_reason":"stop"}]}\n\n'],
        provider: "openai-chat",
        signal: new AbortController().signal,
        maximumEventSize: 100_000,
    },
    readLlmStream: {
        source: ['data: {"type":"message_stop"}\n\n'],
        provider: "anthropic",
        signal: new AbortController().signal,
        maximumEventSize: 100_000,
    },
    getGeminiRetryDelay: {
        error: {
            details: [
                {
                    "@type": "type.googleapis.com/google.rpc.RetryInfo",
                    retryDelay: "14s",
                },
            ],
        },
    },
    parseLlmError: '{"error":{"message":"no","type":"server_error"}}',
    readLlmResponse: {
        response: {
            choices: [{ finish_reason: "stop", message: { content: "Hi" } }],
        },
        provider: "openai-chat",
    },
    restoreToolArguments: {
        schema: { type: "object", properties: { city: { type: "string" } } },
        arguments: { city: null },
    },
    toToolChoice: {
        choice: { name: "getWeather" },
        isParallelAllowed: false,
        provider: "gemini",
    },
    toTool: {
        name: "getWeather",
        description: "Reads the weather.",
        strict: true,
        schema: { type: "object", properties: { city: { type: "string" } } },
        provider: "openai",
    },
    toToolSchema: {
        io: "input",
        schema: { type: "object", properties: { city: { type: "string" } } },
        provider: "anthropic",
    },
};

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\uD800",
    "\uDC00a",
    "__proto__",
    "x".repeat(10_000),
    "👨‍👩‍👧‍👦",
    "e\u0301",
    "\r\n",
];
const awkwardNumbers = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER,
];
const awkwardLocale = "en_US";

/** Awkward forms of the fields that carry data from outside. */
const awkwardData: Record<string, unknown[]> = {
    signal: [undefined, AbortSignal.abort()],
    io: ["output"],
    strict: [false],
    choice: ["auto", "none", "required", { name: "" }],
    isParallelAllowed: [undefined, true],
    source: [
        [],
        [""],
        ["x".repeat(10_000)],
        ["data: null\n\n"],
        ["data: [DONE]\n\n"],
        ['data: {"choices":[{"delta":{"tool_calls":[null,4]}}]}\n\n'],
        ['data: {"type":"content_block_delta","delta":4}\n\ndata: [DONE]\n\n'],
        ['data: {"candidates":[null]}\n\n', new Uint8Array([0xff])],
    ],
    response: [
        undefined,
        null,
        4,
        "x",
        [],
        {},
        { choices: [null] },
        { choices: [{ message: { content: [null, 4], tool_calls: {} } }] },
        { output: [null, { type: "shell_call", environment: 4 }] },
        { type: "message", content: [null, { type: "tool_use" }] },
        { candidates: [{ content: { parts: [null, { functionCall: 4 }] } }] },
        { choices: [{ message: { annotations: [null, { type: 4 }] } }] },
        { type: "message", content: [{ type: "text", citations: [null, 4] }] },
        { candidates: [{ groundingMetadata: { groundingChunks: [null, 4] } }] },
    ],
    arguments: [undefined, null, 4, "x", [], [null], { city: [{}] }],
    schema: [
        {},
        { $ref: "#" },
        { $ref: "#/__proto__" },
        { $ref: "#missing", $anchor: 4 },
        { allOf: [null, true, false] },
        { allOf: [{ $ref: "#" }, { type: 4 }] },
        { type: "object", properties: null, required: "a" },
        { anyOf: [null], items: 4, enum: "a" },
    ],
};

const bareStringFunctions = new Set<string>();

const functionNames = Object.entries(llmTopic)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns", async (name) => {
        const call = (
            llmTopic as unknown as Record<
                string,
                (...arguments_: unknown[]) => unknown
            >
        )[name]!;

        for (const argument of listArguments(name, ordinaryArguments[name])) {
            await expect(run(call, argument)).resolves.toBeUndefined();
        }
    });
});

/** Calls an export and reads its stream to the end, when it gives one. */
async function run(
    call: (...arguments_: unknown[]) => unknown,
    argument: unknown,
): Promise<void> {
    try {
        const result = call(argument);
        if (
            typeof result === "object" &&
            result !== null &&
            Symbol.asyncIterator in result
        ) {
            for await (const part of result as AsyncIterable<unknown>) {
                expect(part).toBeDefined();
            }
        } else {
            await result;
        }
    } catch (error) {
        const { name, message } = error as Error;
        const isDocumented =
            name === "LlmStreamError" ||
            name === "AbortError" ||
            (name === "RangeError" &&
                /maximumEventSize|an event must be at most/.test(message));
        if (!isDocumented) throw error;
    }
}

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    const variants: unknown[] = [ordinary, ...listAwkwardValues(ordinary, "")];
    if (
        typeof ordinary === "object" &&
        ordinary !== null &&
        !Array.isArray(ordinary)
    ) {
        for (const [field, value] of Object.entries(ordinary)) {
            for (const awkward of listAwkwardValues(value, field)) {
                variants.push({ ...ordinary, [field]: awkward });
            }
        }
        variants.push({ ...ordinary, locale: awkwardLocale });
    }
    if (typeof ordinary === "string" || bareStringFunctions.has(name)) {
        variants.push(...awkwardTexts);
    }
    if (typeof ordinary === "number") {
        variants.push(...awkwardNumbers);
    }
    if (Array.isArray(ordinary)) {
        variants.push([], [""], ["\uD800"], ["x".repeat(10_000)]);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    if (field === "locale") return [awkwardLocale, "", "en_US"];
    if (field === "provider") return [];
    if (Object.hasOwn(awkwardData, field)) return awkwardData[field]!;
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    // A typed array cannot be frozen, and a frozen signal takes no listener.
    const isLeftOpen =
        ArrayBuffer.isView(value) || value instanceof AbortSignal;
    if (Object.isFrozen(value) || isLeftOpen) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
