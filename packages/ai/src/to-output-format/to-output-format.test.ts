import { describe, expect, it } from "vitest";
import { toOutputFormat } from "./to-output-format.js";

const schema = {
    type: "object",
    properties: { city: { type: "string" }, note: { type: "string" } },
    required: ["city"],
};

const strictSchema = {
    type: "object",
    properties: {
        city: { type: "string" },
        note: { type: ["string", "null"] },
    },
    required: ["city", "note"],
    additionalProperties: false,
};

describe("toOutputFormat", () => {
    it("writes the two shapes of OpenAI", () => {
        const input = { name: "place", description: "A place.", schema };
        expect(toOutputFormat({ ...input, provider: "openai" }).format).toEqual(
            {
                type: "json_schema",
                name: "place",
                description: "A place.",
                schema: strictSchema,
                strict: true,
            },
        );
        expect(
            toOutputFormat({ ...input, provider: "openai-chat" }).format,
        ).toEqual({
            type: "json_schema",
            json_schema: {
                name: "place",
                description: "A place.",
                schema: strictSchema,
                strict: true,
            },
        });
    });

    it("sends OpenAI the schema as it is without strict", () => {
        expect(
            toOutputFormat({
                name: "place",
                schema,
                provider: "openai",
                strict: false,
            }),
        ).toEqual({
            format: {
                type: "json_schema",
                name: "place",
                schema,
                strict: false,
            },
            warnings: [],
        });
    });

    it("writes the shapes of Anthropic and Gemini, always held", () => {
        for (const strict of [true, false]) {
            expect(
                toOutputFormat({
                    name: "p",
                    schema,
                    provider: "anthropic",
                    strict,
                }).format,
            ).toEqual({
                type: "json_schema",
                schema: { ...schema, additionalProperties: false },
            });
        }
        expect(
            toOutputFormat({ name: "p", schema, provider: "gemini" }).format,
        ).toEqual({
            responseMimeType: "application/json",
            responseJsonSchema: schema,
        });
    });

    it("takes an array as the whole answer of Gemini only", () => {
        const list = { type: "array", items: { type: "string" } };
        const input = { name: "list", schema: list };
        expect(
            toOutputFormat({ ...input, provider: "gemini" }).warnings,
        ).toEqual([]);
        expect(
            toOutputFormat({ ...input, provider: "openai" }).warnings,
        ).toMatchObject([{ path: "", keyword: "type" }]);
        expect(
            toOutputFormat({
                name: "text",
                schema: { type: "string" },
                provider: "gemini",
            }).warnings,
        ).toMatchObject([{ path: "", keyword: "type" }]);
    });

    it("warns about a name that OpenAI does not accept", () => {
        const input = { name: "a place", schema };
        const { warnings } = toOutputFormat({ ...input, provider: "openai" });
        expect(warnings.at(-1)).toMatchObject({ keyword: "name" });
        expect(
            toOutputFormat({ ...input, provider: "gemini" }).warnings,
        ).toEqual([]);
    });

    it("gives no format for a schema that cannot be read", () => {
        const looped: Record<string, unknown> = { type: "object" };
        looped["properties"] = { self: looped };
        const result = toOutputFormat({
            name: "p",
            schema: looped,
            provider: "openai",
        });
        expect(result.format).toBeUndefined();
        expect(result.warnings).toHaveLength(1);
    });
});
