import { describe, expect, it } from "vitest";
import { extractJson } from "../extract-json/extract-json.js";
import { repairJson } from "../repair-json/repair-json.js";
import { parseLlmJson } from "./parse-llm-json.js";

describe("parseLlmJson", () => {
    it("marks a reply cut off inside a fenced text as incomplete", async () => {
        const text = '{"answer": "Run:\n```\n[1, 2]\n';

        await expect(parseLlmJson(text)).resolves.toEqual({
            success: true,
            value: { answer: "Run:\n```\n[1, 2]\n" },
            complete: false,
        });
    });

    const schema = {
        "~standard": {
            version: 1 as const,
            vendor: "test",
            validate: (value: unknown) =>
                typeof (value as { amount?: unknown }).amount === "number"
                    ? { value: value as { amount: number } }
                    : {
                          issues: [
                              { message: "Required", path: ["amount"] },
                              { message: "Bad", path: [{ key: "x" }] },
                              { message: "Wrong" },
                          ],
                      },
        },
    };

    it("reads a reply", async () => {
        expect(await parseLlmJson('Here: {"amount": 2}')).toEqual({
            success: true,
            value: { amount: 2 },
            complete: true,
        });
        expect(await parseLlmJson("Sorry")).toEqual({
            success: false,
            reason: "No JSON value could be read from the text.",
        });
    });

    it("checks the value with a schema", async () => {
        expect(
            await parseLlmJson({ text: "{amount: 2}", validate: schema }),
        ).toEqual({ success: true, value: { amount: 2 }, complete: true });
        expect(await parseLlmJson({ text: "{}", validate: schema })).toEqual({
            success: false,
            reason: "amount: Required; x: Bad; Wrong",
        });
    });

    it("resolves when the schema throws", async () => {
        const result = await parseLlmJson({
            text: "{}",
            validate: {
                "~standard": {
                    version: 1,
                    vendor: "test",
                    validate: () => {
                        throw new Error("boom");
                    },
                },
            },
        });

        expect(result.success).toBe(false);
    });
});

describe("parseLlmJson with a cut-off number or a quote in prose", () => {
    it.each([
        ['{"amount": 12', {}],
        ["[1, 23", [1]],
        ['Here: {"a": [1, 2', { a: [1] }],
        ['{"a": 12 ', { a: 12 }],
        ['{"a": 12\n', { a: 12 }],
        ['Here: {"a": 12\n', { a: 12 }],
        ["```json\n[1, 2\n```", [1, 2]],
        ["12", 12],
        ['{"a": true', { a: true }],
        ['Music from the [’90s] is back. {"a": 1}', { a: 1 }],
        ['The set {\'a, b} is small. {"a": 1}', { a: 1 }],
        ['Note: ["a" is required]. {"a": 1}', { a: 1 }],
    ])("reads %j", async (text, value) => {
        await expect(parseLlmJson(text)).resolves.toMatchObject({ value });
    });
});

it("reads a reply that opens a quote and never closes it as cut off", async () => {
    await expect(parseLlmJson('"Sorry, I cannot help.')).resolves.toEqual({
        success: true,
        value: "Sorry, I cannot help.",
        complete: false,
    });
});

it.each([
    '{"scores: [90, 85, 72]}',
    '{"ids: [[1, 2], [3, 4]]}',
    '{"usage: {prompt: 12, total: 40}}',
    "{'ids: [1, 2]}",
    'Here: {"ids: [1, 2]}',
    '```json\n{"ids: [1, 2]}\n```',
])(
    "takes no value out of the key with no closing quote in %j",
    async (text) => {
        expect(extractJson(text)).toBeUndefined();
        expect(repairJson(text)).toBeUndefined();
        await expect(parseLlmJson(text)).resolves.toMatchObject({
            success: false,
        });
    },
);

it("still finds the value after a quote in braces of the prose", () => {
    expect(extractJson('Say {"note: this} and [1, 2]')).toBe("[1, 2]");
    expect(extractJson('Say {"this} then: [1, 2]')).toBe("[1, 2]");
});

it.each(["", " \n", "tru", "```json\n```"])(
    "has no value for %j",
    async (text) => {
        await expect(parseLlmJson(text)).resolves.toEqual({
            success: false,
            reason: "No JSON value could be read from the text.",
        });
    },
);

it("skips a byte order mark at the start", async () => {
    await expect(parseLlmJson('\ufeff{"a": 1}')).resolves.toEqual({
        success: true,
        value: { a: 1 },
        complete: true,
    });
});
