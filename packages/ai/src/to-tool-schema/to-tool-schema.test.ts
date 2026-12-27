import { describe, expect, it } from "vitest";
import * as z from "zod";
import * as mini from "zod/mini";
import { toToolSchema } from "./to-tool-schema.js";
import { resolvePointer } from "../utils/json-pointer.util.js";
import type { ToolSchemaProviderType } from "../types/tool-schema-provider.type.js";

/** Converts one property schema inside an object that requires it. */
function property(provider: ToolSchemaProviderType, schema: object): unknown {
    const result = toToolSchema({
        schema: { type: "object", properties: { a: schema }, required: ["a"] },
        provider,
    });
    return (result.schema as { properties: { a: unknown } }).properties.a;
}

describe("toToolSchema", () => {
    it("closes an OpenAI object and makes optional properties nullable", () => {
        const schema = Object.freeze({
            type: "object",
            properties: Object.freeze({ city: { type: "string" } }),
        });
        const result = toToolSchema({ schema, provider: "openai" });
        expect(result.schema).toEqual({
            type: "object",
            properties: { city: { type: ["string", "null"] } },
            additionalProperties: false,
            required: ["city"],
        });
        expect(result.warnings.map((warning) => warning.path)).toEqual([
            "/additionalProperties",
            "/properties/city/type",
        ]);
        expect(schema.properties.city).toEqual({ type: "string" });
    });

    it.each([
        [
            { type: "string", enum: ["a"] },
            { type: ["string", "null"], enum: ["a", null] },
        ],
        [{ const: "a" }, { enum: ["a", null] }],
        [
            { anyOf: [{ type: "string" }] },
            { anyOf: [{ type: "string" }, { type: "null" }] },
        ],
        [
            { $ref: "#/$defs/a" },
            { anyOf: [{ $ref: "#/$defs/a" }, { type: "null" }] },
        ],
        [{}, {}],
    ])("lets an optional OpenAI %j accept null", (input, expected) => {
        const { schema } = toToolSchema({
            schema: { properties: { a: input } },
            provider: "openai",
        });
        expect(schema).toMatchObject({
            type: "object",
            properties: { a: expected },
        });
    });

    it("sets additionalProperties false for Anthropic and keeps required", () => {
        const { schema } = toToolSchema({
            schema: {
                type: "object",
                properties: { a: { type: "string" } },
                additionalProperties: { type: "string" },
            },
            provider: "anthropic",
        });
        expect(schema).toEqual({
            type: "object",
            properties: { a: { type: "string" } },
            additionalProperties: false,
        });
    });

    it.each(["openai", "anthropic", "gemini"] as const)(
        "rewrites oneOf and nullable for %s",
        (provider) => {
            expect(property(provider, { oneOf: [{ type: "string" }] })).toEqual(
                {
                    anyOf: [{ type: "string" }],
                },
            );
            expect(
                property(provider, { type: "string", nullable: true }),
            ).toEqual({ type: ["string", "null"] });
        },
    );

    it.each([
        [
            "openai",
            { type: "string", default: "x" },
            'The default value is "x".',
        ],
        [
            "openai",
            { type: "string", format: "uri" },
            "Must use the format uri.",
        ],
        ["anthropic", { type: "string", minLength: 2 }, "Minimum length: 2."],
        ["anthropic", { type: "number", maximum: 5 }, "Must be at most 5."],
        [
            "anthropic",
            { type: "array", minItems: 2 },
            "Minimum number of items: 2.",
        ],
        [
            "anthropic",
            { type: "string", pattern: "a(?=b)" },
            "Must match the pattern a(?=b).",
        ],
        [
            "gemini",
            { type: "string", pattern: "^a" },
            "Must match the pattern ^a.",
        ],
        [
            "gemini",
            { type: "number", exclusiveMinimum: 0 },
            "Must be greater than 0.",
        ],
    ] as const)(
        "describes what %s cannot read in %j",
        (provider, input, text) => {
            expect(property(provider, input)).toMatchObject({
                description: text,
            });
        },
    );

    it.each([
        ["openai", { type: "string", pattern: "a(?=b)", minLength: 2 }],
        ["openai", { type: "string", format: "uuid" }],
        ["anthropic", { type: "string", format: "uri", pattern: "^a\\\\b" }],
        ["anthropic", { type: "string", default: "x" }],
        [
            "anthropic",
            { type: "array", minItems: 1, items: { type: "string" } },
        ],
        ["gemini", { type: "integer", minimum: 1, maximum: 3 }],
        ["gemini", { type: "string", format: "anything" }],
    ] as const)("keeps for %s the keywords of %j", (provider, input) => {
        expect(property(provider, input)).toEqual(input);
    });

    it("removes annotations and safe integer limits without a sentence", () => {
        const result = toToolSchema({
            schema: {
                $schema: "x",
                type: "integer",
                examples: [1],
                minimum: -Number.MAX_SAFE_INTEGER,
                maximum: Number.MAX_SAFE_INTEGER,
            },
            provider: "anthropic",
        });
        expect(result.schema).toEqual({ type: "integer" });
        expect(result.warnings.map((warning) => warning.action)).toEqual([
            "dropped",
            "dropped",
            "dropped",
            "warned",
        ]);
    });

    it("rewrites const to enum for Gemini only", () => {
        expect(property("gemini", { const: "a" })).toEqual({ enum: ["a"] });
        expect(property("openai", { const: "a" })).toEqual({ const: "a" });
    });

    it.each(["openai", "anthropic"] as const)(
        "removes an object const for %s",
        (provider) => {
            expect(property(provider, { const: { x: 1 } })).not.toHaveProperty(
                "const",
            );
        },
    );

    it.each(["openai", "gemini"] as const)(
        "moves definitions into $defs and isolates $ref for %s",
        (provider) => {
            const { schema } = toToolSchema({
                schema: {
                    type: "object",
                    properties: {
                        a: { $ref: "#/definitions/n", description: "d" },
                    },
                    required: ["a"],
                    definitions: { n: { type: "string" } },
                },
                provider,
            });
            expect(schema).toMatchObject({
                properties: {
                    a: { description: "d", anyOf: [{ $ref: "#/$defs/n" }] },
                },
                $defs: { n: { type: "string" } },
            });
            expect(schema).not.toHaveProperty("definitions");
        },
    );

    it("keeps definitions for Anthropic and drops an outside $ref", () => {
        const { schema } = toToolSchema({
            schema: {
                type: "object",
                properties: { a: { $ref: "https://example.com/a" } },
                definitions: { n: { type: "string" } },
            },
            provider: "anthropic",
        });
        expect(schema).toMatchObject({
            properties: { a: {} },
            definitions: { n: { type: "string" } },
        });
    });

    const tree = {
        type: "object",
        properties: { child: { $ref: "#/$defs/node" } },
        $defs: {
            node: {
                type: "object",
                properties: { next: { $ref: "#/$defs/leaf" } },
            },
            leaf: { properties: { back: { $ref: "#/$defs/node" } } },
        },
    };

    it.each([
        ["openai", true, false],
        ["anthropic", false, false],
        ["gemini", true, true],
    ] as const)("handles recursion for %s", (provider, kept, warned) => {
        const result = toToolSchema({ schema: tree, provider });
        expect(JSON.stringify(result.schema).includes("$ref")).toBe(kept);
        expect(
            result.warnings.some((warning) =>
                warning.message.includes("recursive: keep"),
            ),
        ).toBe(warned);
    });

    it("sees a reference to the root as recursive", () => {
        const { schema } = toToolSchema({
            schema: { type: "object", properties: { a: { $ref: "#" } } },
            provider: "anthropic",
        });
        expect(schema).toMatchObject({ properties: { a: {} } });
    });

    it("merges allOf where the branches agree", () => {
        const { schema } = toToolSchema({
            schema: {
                allOf: [
                    {
                        type: "object",
                        properties: { a: { type: "string" } },
                        required: ["a"],
                    },
                    {
                        type: "object",
                        properties: { b: { type: "string" } },
                        required: ["b"],
                    },
                ],
            },
            provider: "openai",
        });
        expect(schema).toMatchObject({
            type: "object",
            properties: { a: {}, b: {} },
            required: ["a", "b"],
        });
    });

    it("keeps an Anthropic allOf of one type and drops another", () => {
        const kept = {
            type: "string",
            allOf: [{ pattern: "a" }, { pattern: "b" }],
        };
        expect(property("anthropic", kept)).toEqual(kept);
        expect(
            property("anthropic", {
                allOf: [{ type: "string" }, { type: "number" }],
            }),
        ).toEqual({});
    });

    const id = { type: "string" };
    const branch = (name: string) => ({
        type: "object",
        title: name,
        properties: { id, [name]: { type: "number" } },
        required: ["id"],
    });

    it.each(["openai", "anthropic", "gemini"] as const)(
        "merges allOf branches that share a property for %s",
        (provider) => {
            const { schema } = toToolSchema({
                schema: { allOf: [branch("a"), branch("b")] },
                provider,
            });
            expect(schema).toMatchObject({
                type: "object",
                title: "a",
                properties: { id: {}, a: {}, b: {} },
            });
        },
    );

    it("copies in the base of an inherited object", () => {
        const { schema } = toToolSchema({
            schema: {
                allOf: [
                    { $ref: "#/$defs/base" },
                    { properties: { b: id }, required: ["b"] },
                ],
                $defs: { base: branch("a") },
            },
            provider: "openai",
        });
        expect(schema?.["properties"]).toMatchObject({ id: {}, a: {}, b: {} });
    });

    it("keeps both descriptions of a schema and its only allOf branch", () => {
        const schema = {
            description: "Outer.",
            allOf: [{ type: "string", description: "Inner." }],
        };
        expect(property("gemini", schema)).toEqual({
            type: "string",
            description: "Outer. Inner.",
        });
    });

    it.each([
        [{ minLength: 1 }, { minLength: 2 }, "Minimum length: 2."],
        [{ maxLength: 9 }, { maxLength: 5 }, "Maximum length: 5."],
        [
            { pattern: "a" },
            { pattern: "b" },
            "Must match the pattern a. Must match the pattern b.",
        ],
    ])("joins %j and %j", (first, second, description) => {
        const schema = {
            allOf: [
                { type: "string", ...first },
                { type: "string", ...second },
            ],
        };
        expect(property("gemini", schema)).toEqual({
            type: "string",
            description,
        });
    });

    it.each([
        [{ type: "number" }, { type: "integer" }, { type: "integer" }],
        [{ enum: ["a", "b"] }, { enum: ["b", "c"] }, { enum: ["b"] }],
        [{ enum: ["a", "b"] }, { const: "a" }, { enum: ["a"] }],
        [
            { anyOf: [{ type: "string" }] },
            { anyOf: [{ type: "number" }] },
            { anyOf: [{ type: "string" }] },
        ],
    ])("keeps what %j and %j share", (first, second, expected) => {
        expect(property("gemini", { allOf: [first, second] })).toEqual(
            expected,
        );
    });

    it("warns about values that disagree", () => {
        const { warnings } = toToolSchema({
            schema: { allOf: [{ const: 1 }, { const: 2 }] },
            provider: "gemini",
        });
        expect(warnings.map((warning) => warning.message)).toContain(
            "The allOf branches disagree on const.",
        );
    });

    const disagreements = [
        ["pattern", ["a", "b", "c", "d"], "Must match the pattern {}."],
        ["format", ["a", "b", "c", "d"], "Must use the format {}."],
        ["multipleOf", [2, 3, 5, 7], "Must be a multiple of {}."],
        ["const", [1, 2, 3, 4], undefined],
        ["type", ["string", "number", "boolean", "null"], undefined],
        ["enum", [[1], [2], [3], [4]], undefined],
    ] as const;

    it.each(
        disagreements.flatMap(([key, values, sentence]) =>
            [2, 3, 4].map(
                (count) =>
                    [key, count, values.slice(0, count), sentence] as const,
            ),
        ),
    )(
        "leaves out %s when %i branches disagree",
        (key, _count, values, sentence) => {
            const { schema, warnings } = toToolSchema({
                schema: { allOf: values.map((value) => ({ [key]: value })) },
                provider: "gemini",
            });
            const description = values
                .map((value) => sentence?.replace("{}", String(value)))
                .join(" ");

            expect(schema).toEqual(sentence ? { description } : {});
            expect(warnings.filter((one) => one.path === `/${key}`)).toEqual([
                expect.objectContaining({
                    action: sentence ? "described" : "dropped",
                }),
            ]);
        },
    );

    it.each([2, 3, 4])(
        "describes each pattern once when %i branches repeat them",
        (count) => {
            const allOf = ["a", "b", "a", "b"]
                .slice(0, count)
                .map((pattern) => ({ pattern }));

            expect(property("gemini", { allOf })).toEqual({
                description:
                    "Must match the pattern a. Must match the pattern b.",
            });
        },
    );

    it("stops copying references that combine each other", () => {
        const node = (name: string) => ({
            properties: {
                x: { $ref: `#/$defs/${name}` },
                y: { $ref: `#/$defs/${name}` },
            },
        });
        const { warnings } = toToolSchema({
            schema: {
                allOf: [{ $ref: "#/$defs/a" }, { $ref: "#/$defs/b" }],
                $defs: { a: node("a"), b: node("b") },
            },
            provider: "openai",
        });
        expect(warnings.map((warning) => warning.message)).toContain(
            "This $ref in allOf could not be copied in.",
        );
    });

    it("keeps a $ref into a property from becoming nullable", () => {
        const { schema } = toToolSchema({
            schema: {
                type: "object",
                properties: { a: id, b: { $ref: "#/properties/a" } },
                required: ["b"],
            },
            provider: "openai",
        });
        expect(schema?.["properties"]).toEqual({
            a: { type: ["string", "null"] },
            b: { type: "string" },
        });
    });

    it("writes a $ref to an $anchor as a path", () => {
        const schema = {
            type: "object",
            properties: { a: { $ref: "#node" }, b: { $ref: "#lost" } },
            required: ["a", "b"],
            $defs: { node: { $anchor: "node", type: "string" } },
        };
        expect(
            toToolSchema({ schema, provider: "openai" }).schema?.["properties"],
        ).toEqual({ a: { $ref: "#/$defs/node" }, b: {} });
    });

    it("counts only objects and arrays as levels", () => {
        let schema: object = { type: "string" };
        for (let level = 0; level < 10; level += 1) {
            schema = { type: "object", properties: { a: schema } };
        }
        const deeper = { type: "object", properties: { a: schema } };
        const keywords = (input: object): string[] =>
            toToolSchema({ schema: input, provider: "openai" }).warnings.map(
                (warning) => warning.keyword,
            );
        expect(keywords(schema)).not.toContain("nesting");
        expect(keywords(deeper)).toContain("nesting");
    });

    it.each([
        [
            "anthropic",
            { type: "string", anyOf: [{ type: "string" }] },
            ["anyOf"],
        ],
        [
            "anthropic",
            { properties: {}, anyOf: [{ type: "object" }] },
            ["additionalProperties", "properties"],
        ],
        [
            "openai",
            { type: "object", properties: {}, anyOf: [{ properties: {} }] },
            ["additionalProperties", "properties", "required", "type"],
        ],
    ] as const)("keeps one side of anyOf for %s", (provider, input, keys) => {
        expect(Object.keys(property(provider, input) as object).sort()).toEqual(
            keys,
        );
    });

    it.each(["openai", "anthropic"] as const)(
        "gives one item schema for a tuple on %s",
        (provider) => {
            const tuple = {
                type: "array",
                prefixItems: [{ type: "string" }, { type: "number" }],
            };
            expect(property(provider, tuple)).toMatchObject({
                items: { anyOf: [{ type: "string" }, { type: "number" }] },
                description:
                    "The first 2 items follow the listed schemas in order.",
            });
            expect(
                property(provider, {
                    type: "array",
                    items: [{ type: "number" }, { type: "number" }],
                }),
            ).toEqual({ type: "array", items: { type: "number" } });
        },
    );

    it.each(["openai", "anthropic"] as const)(
        "writes no empty anyOf for an empty tuple on %s",
        (provider) => {
            const result = toToolSchema({ schema: z.tuple([]), provider });
            expect(JSON.stringify(result.schema)).not.toContain("anyOf");
            expect(result.schema).not.toHaveProperty("items");
        },
    );

    it("keeps an empty tuple empty", () => {
        const tuple = { type: "array", prefixItems: [], items: false };
        expect(property("openai", tuple)).toEqual({
            type: "array",
            maxItems: 0,
        });
    });

    it.each(["openai", "openai-chat", "anthropic"] as const)(
        "gives a root enum or const no object type on %s",
        (provider) => {
            for (const schema of [{ enum: ["a"] }, { const: "a" }]) {
                const result = toToolSchema({ schema, provider });
                expect(result.schema).toEqual(schema);
                expect(result.warnings.map(({ path }) => path)).toEqual([""]);
            }
        },
    );

    it("keeps prefixItems for Gemini", () => {
        const prefixItems = [{ type: "string" }];
        expect(property("gemini", { items: prefixItems })).toEqual({
            prefixItems,
        });
        expect(property("gemini", { prefixItems })).toEqual({ prefixItems });
    });

    it("warns of a property or items with no type for OpenAI", () => {
        const schema = {
            type: "object",
            properties: {
                meta: {},
                note: { description: "Anything." },
                list: { type: "array", items: {} },
                rows: { items: { type: "string" } },
                id: { const: 1 },
                unit: { enum: ["c"] },
                any: { anyOf: [{ type: "string" }] },
                ref: { $ref: "#/$defs/name" },
            },
            $defs: { name: { type: "string" } },
        };
        const warned = (provider: "openai" | "gemini"): string[] =>
            toToolSchema({ schema, provider })
                .warnings.filter((warning) => warning.action === "warned")
                .map((warning) => warning.path);

        expect(warned("openai")).toEqual([
            "/properties/list/items/type",
            "/properties/meta/type",
            "/properties/note/type",
            "/properties/rows/type",
        ]);
        expect(warned("gemini")).toEqual([]);
    });

    it.each([
        ["openai", { type: "array" }, "items"],
        [
            "openai",
            { type: "string", enum: Array.from({ length: 1001 }, String) },
            "enum",
        ],
        [
            "openai",
            {
                type: "object",
                properties: Object.fromEntries(
                    Array.from({ length: 5001 }, (_, index) => [index, {}]),
                ),
            },
            "properties",
        ],
        [
            "anthropic",
            {
                type: "object",
                properties: Object.fromEntries(
                    Array.from({ length: 25 }, (_, index) => [index, {}]),
                ),
            },
            "required",
        ],
        [
            "anthropic",
            {
                type: "object",
                required: Array.from({ length: 17 }, (_, index) =>
                    String(index),
                ),
                properties: Object.fromEntries(
                    Array.from({ length: 17 }, (_, index) => [
                        index,
                        { type: ["string", "null"] },
                    ]),
                ),
            },
            "anyOf",
        ],
    ] as const)("warns about a limit of %s", (provider, input, keyword) => {
        const { warnings } = toToolSchema({
            schema: {
                type: "object",
                properties: { a: input },
                required: ["a"],
            },
            provider,
        });
        expect(warnings.map((warning) => warning.keyword)).toContain(keyword);
    });

    it.each(["openai", "gemini"] as const)(
        "warns past ten levels for %s",
        (provider) => {
            let schema: object = { type: "string" };
            for (let level = 0; level < 11; level += 1) {
                schema = { type: "array", items: schema };
            }
            const { warnings } = toToolSchema({ schema, provider });
            expect(warnings.map((warning) => warning.keyword)).toContain(
                "nesting",
            );
        },
    );

    it("copies an MCP schema and warns for a root that is no object", () => {
        const schema = { type: "string", minLength: 1 };
        const result = toToolSchema({ schema, provider: "mcp" });
        expect(result.schema).toEqual(schema);
        expect(result.schema).not.toBe(schema);
        expect(result.warnings).toHaveLength(1);
        expect(
            toToolSchema({ schema, provider: "mcp", io: "output" }).warnings,
        ).toEqual([]);
    });

    it("reads a Standard JSON Schema, falling back to draft-07", () => {
        const convert = ({ target }: { target: string }) => {
            if (target !== "draft-07") throw new Error("unsupported");
            return { type: "object" };
        };
        const schema = {
            "~standard": {
                jsonSchema: {
                    input: convert,
                    output: () => ({ type: "string" }),
                },
            },
        };
        expect(toToolSchema({ schema, provider: "mcp" }).schema).toEqual({
            type: "object",
        });
        expect(
            toToolSchema({ schema, provider: "mcp", io: "output" }).schema,
        ).toEqual({ type: "string" });
    });

    it("gives no schema for a cycle or a library without a converter", () => {
        const cycle: Record<string, unknown> = {};
        cycle["self"] = cycle;
        for (const schema of [cycle, { "~standard": {} }]) {
            const result = toToolSchema({ schema, provider: "openai" });
            expect(result.schema).toBeUndefined();
            expect(result.warnings).toHaveLength(1);
        }
    });

    it("cuts a schema nested past the depth limit", () => {
        let schema: object = { type: "string" };
        for (let level = 0; level < 600; level += 1) {
            schema = { type: "array", items: schema };
        }
        const { warnings } = toToolSchema({ schema, provider: "gemini" });
        expect(
            warnings.some(
                (warning) => warning.message === "Nested too deeply.",
            ),
        ).toBe(true);
    });

    it.each(["openai", "openai-chat"] as const)(
        "gives a tool without arguments an empty property list for %s",
        (provider) => {
            const { schema, warnings } = toToolSchema({
                schema: { type: "object" },
                provider,
            });
            expect(schema).toEqual({
                type: "object",
                properties: {},
                required: [],
                additionalProperties: false,
            });
            expect(warnings.at(-1)?.path).toBe("/properties");
        },
    );
});

const address = {
    type: "object",
    properties: { city: { type: "string" } },
    required: ["city"],
};

/** An object schema that requires all it lists. */
function holding(properties: Record<string, object>): object {
    return { type: "object", properties, required: Object.keys(properties) };
}

/** Schemas whose `$ref` targets a conversion moves, renames or removes. */
const referenceShapes: Readonly<Record<string, object>> = {
    "a merged allOf branch": {
        allOf: [
            holding({ home: address }),
            holding({ work: { $ref: "#/allOf/0/properties/home" } }),
        ],
    },
    "a renamed oneOf": holding({
        a: { oneOf: [address, { type: "null" }] },
        b: { $ref: "#/properties/a/oneOf/0" },
    }),
    "a dropped second oneOf": holding({
        a: { anyOf: [address], oneOf: [address] },
        b: { $ref: "#/properties/a/oneOf/0" },
    }),
    "a tuple position": holding({
        a: { type: "array", prefixItems: [address, { type: "string" }] },
        b: { $ref: "#/properties/a/prefixItems/0" },
    }),
    "a draft-07 tuple position": holding({
        a: { type: "array", items: [address, { type: "string" }] },
        b: { $ref: "#/properties/a/items/0" },
    }),
    "a removed keyword": holding({
        a: { type: "array", items: {}, contains: address },
        b: { $ref: "#/properties/a/contains" },
    }),
    "an anchor in an allOf branch": {
        allOf: [
            holding({ home: { ...address, $anchor: "address" } }),
            holding({ work: { $ref: "#address" } }),
        ],
    },
    "nested definitions": holding({
        a: { ...address, definitions: { id: { type: "string" } } },
        b: { $ref: "#/properties/a/definitions/id" },
    }),
    "definitions inside definitions": {
        ...holding({ a: { $ref: "#/definitions/x/definitions/y" } }),
        definitions: {
            x: { ...address, definitions: { y: { type: "string" } } },
        },
    },
    "a keyword no provider reads": {
        ...holding({ a: { $ref: "#/components/address" } }),
        components: { address },
    },
    "a root reference to such a keyword": {
        $ref: "#/components/address",
        components: { address },
    },
    "a schema for extra properties": holding({
        a: { type: "object", additionalProperties: address },
        b: { $ref: "#/properties/a/additionalProperties" },
    }),
    "a sibling of the reference": holding({
        a: { oneOf: [address] },
        b: { $ref: "#/properties/a/oneOf/0", description: "Work." },
    }),
    "a chain of moved targets": {
        allOf: [
            holding({ a: address }),
            holding({ b: { $ref: "#/allOf/0/properties/a" } }),
            holding({ c: { $ref: "#/allOf/1/properties/b" } }),
        ],
    },
    "a recursive schema in an allOf branch": {
        allOf: [
            holding({
                tree: {
                    type: "object",
                    properties: {
                        next: { $ref: "#/allOf/0/properties/tree" },
                    },
                },
            }),
        ],
    },
    "a recursive schema behind a removed keyword": {
        ...holding({ a: { $ref: "#/components/node" } }),
        components: {
            node: holding({ next: { $ref: "#/components/node" } }),
        },
    },
    "an escaped name": {
        ...holding({ a: { $ref: "#/$defs/List%3Cid%3E" } }),
        $defs: { "List<id>": { type: "string" } },
    },
};

/** Every local `$ref` of a schema that names no schema. */
function listBrokenReferences(value: unknown, root: unknown): string[] {
    if (typeof value !== "object" || value === null) return [];
    const reference = (value as { $ref?: unknown }).$ref;
    const isBroken =
        typeof reference === "string" &&
        typeof resolvePointer(reference, root) !== "object";

    return [
        ...(isBroken ? [reference] : []),
        ...Object.values(value).flatMap((child) =>
            listBrokenReferences(child, root),
        ),
    ];
}

describe("toToolSchema references", () => {
    const providers = [
        "openai",
        "openai-chat",
        "anthropic",
        "gemini",
        "mcp",
    ] as const;

    it.each(Object.entries(referenceShapes))(
        "leaves every $ref of %s resolving",
        (name, schema) => {
            for (const provider of providers) {
                // MCP copies the schema as it is, a missing target included.
                if (provider === "mcp") continue;
                const result = toToolSchema({ schema, provider });
                expect(
                    listBrokenReferences(result.schema, result.schema),
                    `${provider}: ${name}`,
                ).toEqual([]);
            }
        },
    );

    it("copies a moved target in, converted", () => {
        const { schema, warnings } = toToolSchema({
            schema: referenceShapes["a merged allOf branch"]!,
            provider: "anthropic",
        });
        const closed = { ...address, additionalProperties: false };
        expect(schema?.["properties"]).toEqual({ home: closed, work: closed });
        expect(warnings).toContainEqual(
            expect.objectContaining({
                path: "/properties/work/$ref",
                action: "rewritten",
            }),
        );
    });

    it("keeps a $ref that names no schema, with a warning", () => {
        const { schema, warnings } = toToolSchema({
            schema: holding({ a: { $ref: "#/$defs/missing" } }),
            provider: "anthropic",
        });
        expect(schema).toMatchObject({
            properties: { a: { $ref: "#/$defs/missing" } },
        });
        expect(warnings).toContainEqual(
            expect.objectContaining({ keyword: "$ref", action: "warned" }),
        );
    });

    it("removes a recursive $ref whose target is gone, with a warning", () => {
        const { warnings } = toToolSchema({
            schema: referenceShapes[
                "a recursive schema behind a removed keyword"
            ]!,
            provider: "gemini",
        });
        expect(warnings).toContainEqual(
            expect.objectContaining({ keyword: "$ref", action: "dropped" }),
        );
    });
});

describe("toToolSchema roots and branches", () => {
    it.each([
        {},
        { title: "Ping", description: "No arguments." },
        { $schema: "https://json-schema.org/draft/2020-12/schema" },
        { required: ["a"] },
    ])("closes the strict root %j", (schema) => {
        const closed = { type: "object", additionalProperties: false };
        for (const provider of ["openai", "openai-chat"] as const) {
            expect(toToolSchema({ schema, provider }).schema).toMatchObject({
                ...closed,
                properties: {},
                required: [],
            });
        }
        const result = toToolSchema({ schema, provider: "anthropic" });
        expect(result.schema).toMatchObject(closed);
    });

    it("keeps nullable when every typed allOf branch allows null", () => {
        const text = { type: "string", nullable: true };
        expect(
            property("gemini", { allOf: [text, { ...text, minLength: 1 }] }),
        ).toMatchObject({ type: ["string", "null"] });
        const result = toToolSchema({
            schema: { allOf: [text, { type: "string" }] },
            provider: "gemini",
        });
        expect(result.schema).toEqual({ type: "string" });
        expect(result.warnings).toContainEqual(
            expect.objectContaining({ keyword: "nullable", action: "dropped" }),
        );
    });

    it("copies in an allOf-wrapped $ref into a property for OpenAI", () => {
        const { schema } = toToolSchema({
            schema: {
                type: "object",
                properties: {
                    a: { type: "string" },
                    b: { allOf: [{ $ref: "#/properties/a" }] },
                },
                required: ["b"],
            },
            provider: "openai",
        });
        expect(schema).toMatchObject({
            properties: { b: { type: "string" } },
        });
    });

    it("warns for a recursive allOf-wrapped $ref into a property", () => {
        const { warnings } = toToolSchema({
            schema: {
                type: "object",
                properties: {
                    a: {
                        type: "object",
                        properties: {
                            next: { allOf: [{ $ref: "#/properties/a" }] },
                        },
                    },
                },
            },
            provider: "openai",
        });
        expect(warnings).toContainEqual(
            expect.objectContaining({ keyword: "$ref", action: "warned" }),
        );
    });

    it("leaves out a const that the enum beside it refuses", () => {
        const { schema, warnings } = toToolSchema({
            schema: { allOf: [{ const: "a" }, { enum: ["b"] }] },
            provider: "gemini",
        });
        expect(schema).toEqual({
            description: 'Must be "a" and one of ["b"].',
        });
        expect(warnings).toContainEqual(
            expect.objectContaining({ keyword: "enum", action: "described" }),
        );
    });
});

describe("toToolSchema keeps valid values valid in a closed object", () => {
    const number = { type: "number" };
    const branch = (name: string) => ({
        type: "object",
        properties: { [name]: number },
        required: [name],
    });
    const closed = (name: string) => ({
        ...branch(name),
        additionalProperties: false,
    });
    const union = [closed("r"), closed("w")];

    it.each(["openai", "anthropic"] as const)(
        "leaves a bare anyOf when only the %s branches list properties",
        (provider) => {
            for (const schema of [
                { type: "object", anyOf: [branch("r"), branch("w")] },
                {
                    type: "object",
                    anyOf: [
                        { properties: { r: number }, required: ["r"] },
                        { properties: { w: number }, required: ["w"] },
                    ],
                },
            ]) {
                const value = property(provider, schema);
                expect(Object.keys(value as object)).toEqual(["anyOf"]);
                expect(value).toMatchObject({
                    anyOf: union.map(({ type: _, ...rest }) => rest),
                });
            }
            expect(
                property(provider, {
                    type: ["object", "null"],
                    anyOf: [branch("r"), { type: "null" }],
                }),
            ).toEqual({ anyOf: [closed("r"), { type: "null" }] });
        },
    );

    it("drops an anyOf of required lists beside properties", () => {
        const schema = {
            type: "object",
            properties: {
                email: { type: "string" },
                phone: { type: "string" },
            },
            anyOf: [
                { type: "object", required: ["email"] },
                { type: "object", required: ["phone"] },
            ],
        };
        expect(property("openai", schema)).toEqual({
            type: "object",
            properties: {
                email: { type: ["string", "null"] },
                phone: { type: ["string", "null"] },
            },
            additionalProperties: false,
            required: ["email", "phone"],
        });
    });

    it("lists the properties of the branches beside the others", () => {
        const tagged = (tag: string, name: string) => ({
            type: "object",
            properties: { tag: { const: tag }, [name]: number },
            required: ["tag", name],
        });
        const schema = {
            allOf: [
                {
                    type: "object",
                    properties: { id: number },
                    required: ["id"],
                },
                {
                    anyOf: [tagged("a", "r"), { $ref: "#/$defs/b" }],
                },
            ],
        };
        const { schema: converted } = toToolSchema({
            schema: {
                type: "object",
                properties: { s: schema },
                required: ["s"],
                $defs: { b: tagged("b", "w") },
            },
            provider: "anthropic",
        });
        expect(converted).toMatchObject({
            properties: {
                s: {
                    properties: {
                        id: number,
                        tag: { anyOf: [{ const: "a" }, { const: "b" }] },
                        r: number,
                        w: number,
                    },
                    required: ["id", "tag"],
                    additionalProperties: false,
                },
            },
        });
    });

    it.each(["openai", "anthropic"] as const)(
        "merges a %s $ref with the properties beside it",
        (provider) => {
            const { schema } = toToolSchema({
                schema: {
                    type: "object",
                    properties: {
                        s: {
                            $ref: "#/$defs/base",
                            properties: { extra: number },
                            required: ["extra"],
                        },
                    },
                    required: ["s"],
                    $defs: { base: branch("id") },
                },
                provider,
            });
            expect(schema).toMatchObject({
                properties: {
                    s: {
                        properties: { id: number, extra: number },
                        additionalProperties: false,
                    },
                },
            });
        },
    );

    it("does not close the branches of an allOf it keeps", () => {
        const allOf = [
            { type: "object", pattern: "a" },
            { type: "object", pattern: "b" },
        ];
        expect(property("anthropic", { allOf })).toEqual({ allOf });
    });

    it("keeps a nested rule of one branch from holding for every branch", () => {
        const text = { type: "string" };
        const config = (properties: object) => ({
            type: "object",
            properties,
        });
        const value = property("anthropic", {
            type: "object",
            properties: { config: config({ name: text }) },
            anyOf: [
                {
                    properties: {
                        config: { ...config({ url: text }), required: ["url"] },
                    },
                    required: ["config"],
                },
                { properties: { other: text } },
            ],
        });
        expect(value).toMatchObject({
            properties: { config: { properties: { url: text } } },
        });
        expect(value).not.toHaveProperty("properties.config.required");
    });

    it("finishes unions beside properties that refer to each other", () => {
        const self = {
            type: "object",
            properties: {},
            anyOf: [{ $ref: "#/$defs/a" }],
        };
        const { schema } = toToolSchema({
            schema: {
                ...self,
                $defs: {
                    a: { type: "object", properties: { x: self, y: self } },
                },
            },
            provider: "openai",
        });
        expect(schema).toMatchObject({ required: ["x", "y"] });
    });

    it.each(["openai", "anthropic"] as const)(
        "lists the properties of two %s unions joined by allOf",
        (provider) => {
            const value = property(provider, {
                allOf: [
                    { anyOf: [branch("a"), branch("b")] },
                    { oneOf: [branch("c"), branch("d")] },
                ],
            });
            expect(value).toMatchObject({
                properties: { a: {}, b: {}, c: {}, d: {} },
                additionalProperties: false,
            });
            expect(value).not.toHaveProperty("anyOf");
        },
    );
});

describe("toToolSchema with OpenAPI 3.0 bounds", () => {
    it("does not describe an exclusive flag as a bound", () => {
        const { schema } = toToolSchema({
            schema: { type: "number", minimum: 5, exclusiveMinimum: true },
            provider: "gemini",
        });
        expect(JSON.stringify(schema)).not.toContain("true");
    });
});

describe("toToolSchema with Zod", () => {
    const object = z.object({ city: z.string() });
    const written = {
        type: "object",
        properties: { city: { type: "string" } },
        required: ["city"],
    };
    const convert = (schema: object) =>
        toToolSchema({ schema, provider: "gemini" }).schema;

    it("reads a Zod schema", () => {
        expect(convert(object)).toEqual(written);
    });

    it("reads a Zod mini schema through toJSONSchema only", () => {
        const schema = mini.object({ city: mini.string() });
        expect(convert(schema)).toBeUndefined();
        expect(convert(mini.toJSONSchema(schema))).toMatchObject(written);
    });

    it("keeps a property added to the toJSONSchema result", () => {
        const schema = z.toJSONSchema(object);
        schema.properties!["unit"] = { type: "string" };
        expect(convert(schema)).toHaveProperty("properties.unit");
        expect(convert({ ...schema })).toEqual(convert(schema));
    });

    it("keeps what an override of toJSONSchema wrote", () => {
        const date = z.toJSONSchema(z.object({ day: z.date() }), {
            unrepresentable: "any",
            override: ({ zodSchema, jsonSchema }) => {
                if (zodSchema._zod.def.type === "date") {
                    jsonSchema.type = "string";
                }
            },
        });
        expect(convert(date)).toHaveProperty("properties.day.type", "string");
        const described = z.toJSONSchema(object, {
            override: ({ jsonSchema }) => {
                jsonSchema.description = "Where";
            },
        });
        expect(convert(described)).toHaveProperty("description", "Where");
    });
});

describe("toToolSchema with a name in definitions and in $defs", () => {
    const text = { type: "string" };
    const number = { type: "number" };
    const schema = {
        type: "object",
        properties: {
            a: { $ref: "#/definitions/a%20b" },
            b: { $ref: "#/$defs/a b" },
        },
        required: ["a", "b"],
        definitions: { "a b": text, "a b_2": { type: "boolean" } },
        $defs: { "a b": number },
    };

    it.each(["openai", "gemini"] as const)("keeps both for %s", (provider) => {
        const { schema: converted } = toToolSchema({ schema, provider });
        expect(converted).toMatchObject({
            properties: {
                a: { $ref: "#/$defs/a b_3" },
                b: { $ref: "#/$defs/a b" },
            },
            $defs: { "a b": number, "a b_3": text },
        });
    });

    it("copies the right one for a root $ref", () => {
        const { schema: converted } = toToolSchema({
            schema: {
                $ref: "#/definitions/X",
                definitions: {
                    X: { type: "object", properties: { a: text } },
                },
                $defs: { X: number },
            },
            provider: "gemini",
        });
        expect(converted).toHaveProperty("properties.a.type", "string");
    });

    it("keeps one of two equal schemas", () => {
        const { schema: converted } = toToolSchema({
            schema: {
                type: "object",
                properties: { a: { $ref: "#/definitions/X" } },
                definitions: { X: text },
                $defs: { X: text },
            },
            provider: "gemini",
        });
        expect(converted).toHaveProperty("$defs", { X: text });
    });

    it.each(["openai", "anthropic"] as const)(
        "keeps what the branches of a union say of a listed object for %s",
        (provider) => {
            const branch = (kind: string, name: string) => ({
                properties: {
                    kind: { const: kind },
                    data: {
                        properties: { [name]: text },
                        required: [name],
                    },
                },
            });
            const { schema: converted } = toToolSchema({
                schema: {
                    type: "object",
                    properties: {
                        kind: { type: "string", enum: ["email", "sms"] },
                        data: { type: "object" },
                    },
                    required: ["kind", "data"],
                    oneOf: [branch("email", "to"), branch("sms", "phone")],
                },
                provider,
            });
            expect(converted).toHaveProperty("properties.kind.enum", [
                "email",
                "sms",
            ]);
            expect(converted).toHaveProperty(
                "properties.data.anyOf.0.properties.to",
                text,
            );
            expect(converted).toHaveProperty(
                "properties.data.anyOf.1.properties.phone",
                text,
            );
        },
    );

    it("requires a listed property that every branch requires", () => {
        const { schema: converted } = toToolSchema({
            schema: {
                type: "object",
                properties: { x: text, y: text },
                anyOf: [{ required: ["x"] }, { required: ["x", "y"] }],
            },
            provider: "anthropic",
        });
        expect(converted).toHaveProperty("required", ["x"]);
    });

    it.each(["openai", "anthropic"] as const)(
        "lists the named keys of a record for %s",
        (provider) => {
            const { schema: converted } = toToolSchema({
                schema: {
                    type: "object",
                    propertyNames: { type: "string", enum: ["a", "b"] },
                    additionalProperties: number,
                    required: ["a", "b"],
                },
                provider,
            });
            expect(converted).toEqual({
                type: "object",
                properties: { a: number, b: number },
                required: ["a", "b"],
                additionalProperties: false,
            });
        },
    );

    it("does not require a name that it cannot list", () => {
        const { schema: converted, warnings } = toToolSchema({
            schema: { type: "object", required: ["a"] },
            provider: "anthropic",
        });
        expect(converted).toHaveProperty("required", []);
        expect(warnings).toContainEqual(
            expect.objectContaining({ keyword: "required", action: "dropped" }),
        );
    });
});

describe.each(["openai", "anthropic"] as const)(
    "toToolSchema closes an object only with all its properties, for %s",
    (provider) => {
        const part = (name: string): object => ({
            type: "object",
            properties: { [name]: { type: "string" } },
            required: [name],
        });
        const $defs = { base: part("id") };
        const reference = { $ref: "#/$defs/base" };
        const closed = (...names: string[]): object => ({
            additionalProperties: false,
            properties: Object.fromEntries(
                names.map((name) => [name, expect.anything() as unknown]),
            ),
        });

        it.each([
            [
                "one allOf branch with $ref and properties",
                { allOf: [{ ...reference, ...part("name") }] },
                ["id", "name"],
            ],
            [
                "$ref beside anyOf",
                { ...reference, anyOf: [part("a"), part("b")] },
                ["id", "a", "b"],
            ],
            [
                "$ref beside oneOf",
                {
                    type: "object",
                    ...reference,
                    oneOf: [part("a"), part("b")],
                },
                ["id", "a", "b"],
            ],
            [
                "$ref beside a union that lists nothing",
                { ...reference, anyOf: [{ type: "object" }] },
                ["id"],
            ],
        ])("merges %s", (_, user, names) => {
            const { schema } = toToolSchema({
                schema: {
                    type: "object",
                    properties: { user },
                    required: ["user"],
                    $defs,
                },
                provider,
            });
            const result = (schema as { properties: { user: object } })
                .properties.user;
            expect(result).toMatchObject(closed(...names));
            expect(Object.keys(closed(...names))).toHaveLength(2);
            expect(result).not.toHaveProperty("$ref");
            expect(result).not.toHaveProperty("anyOf");
        });

        it("merges the single branch at the root and in items", () => {
            const branch = { allOf: [{ ...reference, ...part("name") }] };
            const root = toToolSchema({
                schema: { ...branch, $defs },
                provider,
            });
            expect(root.schema).toMatchObject(closed("id", "name"));
            const items = toToolSchema({
                schema: {
                    type: "object",
                    properties: { list: { type: "array", items: branch } },
                    required: ["list"],
                    $defs,
                },
                provider,
            });
            expect(items.schema).toMatchObject({
                properties: { list: { items: closed("id", "name") } },
            });
        });

        const external = { $ref: "https://example.com/base.json" };
        it.each([
            ["$ref that is removed", { ...external, ...part("name") }],
            ["$ref in allOf", { allOf: [external, part("name")] }],
            [
                "$ref in a union branch",
                { ...part("name"), anyOf: [external, part("a")] },
            ],
            [
                "conditional with properties",
                { ...part("name"), then: part("extra") },
            ],
            [
                "oneOf beside anyOf",
                {
                    ...part("name"),
                    anyOf: [part("a")],
                    oneOf: [part("b")],
                },
            ],
        ])("leaves an object open for a %s", (_, user) => {
            const { schema, warnings } = toToolSchema({
                schema: {
                    type: "object",
                    properties: { user },
                    required: ["user"],
                },
                provider,
            });
            expect(
                (schema as { properties: { user: object } }).properties.user,
            ).not.toHaveProperty("additionalProperties");
            expect(warnings).toContainEqual({
                path: "/properties/user/additionalProperties",
                keyword: "additionalProperties",
                action: "warned",
                message: expect.stringContaining("Left open") as string,
            });
        });
    },
);

describe("toToolSchema with a $ref into a property of the root definition", () => {
    const text = { type: "string" };
    const schema = {
        $ref: "#/definitions/S",
        definitions: {
            S: {
                type: "object",
                properties: {
                    a: text,
                    b: { $ref: "#/definitions/S/properties/a" },
                },
                required: ["a", "b"],
            },
        },
    };

    it.each(["openai", "anthropic", "gemini", "mcp"] as const)(
        "sends the schema once for %s",
        (provider) => {
            const { schema: converted } = toToolSchema({ schema, provider });
            expect(converted).not.toHaveProperty("$defs");
            expect(converted).not.toHaveProperty("definitions");
            expect(converted).toHaveProperty(
                "properties.b",
                provider === "openai" ? text : { $ref: "#/properties/a" },
            );
        },
    );
});

describe("toToolSchema with a long chain of definitions", () => {
    const length = 4000;
    const link = (next: string) => ({
        type: "object",
        properties: { next: { $ref: `#/$defs/${next}` } },
    });
    const chain = (last: object) => ({
        type: "object",
        properties: { first: { $ref: "#/$defs/d0" } },
        $defs: Object.fromEntries(
            Array.from({ length }, (_, at) => [
                `d${at}`,
                at < length - 1 ? link(`d${at + 1}`) : last,
            ]),
        ),
    });
    const removed = (last: object) =>
        toToolSchema({
            schema: chain(last),
            provider: "anthropic",
        }).warnings.filter(({ message }) => message.includes("recursive"))
            .length;

    it("finds no cycle where there is none", () => {
        expect(removed({ type: "string" })).toBe(0);
    });

    it("removes only the references of a cycle at its end", () => {
        expect(removed(link(`d${length - 2}`))).toBe(3);
    });
});

describe("toToolSchema with a property of true", () => {
    it("warns for openai that it says no type", () => {
        const { warnings } = toToolSchema({
            schema: { type: "object", properties: { a: true } },
            provider: "openai",
        });
        expect(warnings).toContainEqual(
            expect.objectContaining({ path: "/properties/a/type" }),
        );
    });
});

describe("toToolSchema merges the limits of allOf", () => {
    it("keeps the stricter bounds and both descriptions", () => {
        expect(
            property("openai", {
                allOf: [
                    { type: "string", minLength: 2, description: "One." },
                    {
                        type: "string",
                        minLength: 5,
                        maxLength: 9,
                        description: "Two.",
                    },
                    { maxLength: 7 },
                ],
            }),
        ).toEqual({
            type: "string",
            minLength: 5,
            maxLength: 7,
            description: "One. Two.",
        });
    });

    it("merges the item schemas and keeps uniqueItems when one asks for it", () => {
        expect(
            property("openai", {
                allOf: [
                    {
                        type: "array",
                        items: { type: "string" },
                        uniqueItems: false,
                    },
                    {
                        type: "array",
                        items: { type: "string", minLength: 3 },
                        uniqueItems: true,
                    },
                ],
            }),
        ).toEqual({
            type: "array",
            items: { type: "string", minLength: 3 },
            description: "Items must be unique.",
        });
    });

    it("merges what two branches say of one property", () => {
        const { schema } = toToolSchema({
            schema: {
                allOf: [
                    {
                        type: "object",
                        properties: { a: { type: "string" } },
                        required: ["a"],
                    },
                    {
                        type: "object",
                        properties: { a: { enum: ["x", "y"] } },
                    },
                ],
            },
            provider: "openai",
        });

        expect(schema).toEqual({
            type: "object",
            properties: { a: { type: "string", enum: ["x", "y"] } },
            required: ["a"],
            additionalProperties: false,
        });
    });
});

describe("toToolSchema with a tuple that has more items", () => {
    const tuple = {
        type: "array",
        description: "A row.",
        items: [{ type: "number" }, { type: "string" }],
        additionalItems: { type: "boolean" },
    };

    it("writes prefixItems and items for Gemini", () => {
        expect(property("gemini", tuple)).toEqual({
            type: "array",
            description: "A row.",
            prefixItems: [{ type: "number" }, { type: "string" }],
            items: { type: "boolean" },
        });
    });

    it("writes one union and tells the order for OpenAI", () => {
        expect(property("openai", tuple)).toEqual({
            type: "array",
            description:
                "A row. The first 2 items follow the listed schemas in order.",
            items: {
                anyOf: [
                    { type: "number" },
                    { type: "string" },
                    { type: "boolean" },
                ],
            },
        });
    });
});

describe("toToolSchema with the names of built-in properties", () => {
    it("keeps a recursive definition named __proto__", () => {
        const { schema } = toToolSchema({
            schema: JSON.parse(`{
                "$ref": "#/$defs/__proto__",
                "$defs": {
                    "__proto__": {
                        "type": "object",
                        "properties": { "next": { "$ref": "#/$defs/__proto__" } }
                    }
                }
            }`) as Record<string, unknown>,
            provider: "gemini",
        });
        expect(Object.keys(schema?.["$defs"] as object)).toEqual(["__proto__"]);
        expect(schema).toHaveProperty("properties.next", {
            $ref: "#/$defs/__proto__",
        });
    });

    it.each(["__proto__", "constructor", "toString"])(
        "says that a $ref to %s names no schema",
        (name) => {
            const { schema, warnings } = toToolSchema({
                schema: {
                    $ref: `#/$defs/${name}`,
                    $defs: { undefined: { type: "string" } },
                },
                provider: "openai",
            });
            expect(schema).toHaveProperty("$ref", `#/$defs/${name}`);
            expect(schema).toHaveProperty("$defs.undefined");
            expect(warnings).toContainEqual({
                path: "/$ref",
                keyword: "$ref",
                action: "warned",
                message: "This $ref names no schema.",
            });
        },
    );
});
