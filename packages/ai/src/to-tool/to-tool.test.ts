import { describe, expect, it } from "vitest";
import * as z from "zod";
import { toTool } from "./to-tool.js";

const schema = Object.freeze({ type: "object" });
const closed = { type: "object", additionalProperties: false };
const strict = { ...closed, properties: {}, required: [] };

const city = { type: "string" };
const place = { type: "object", properties: { city } };
const tree = (key: string) => ({
    type: "object",
    properties: {
        name: city,
        children: { type: "array", items: { $ref: `#/${key}/Node` } },
    },
});
const providers = [
    "openai",
    "openai-chat",
    "anthropic",
    "gemini",
    "mcp",
] as const;

/** The schema of a tool definition, wherever its provider keeps it. */
function readInput(tool: unknown): Record<string, unknown> {
    const node = tool as Record<string, unknown>;
    const holder = (node["function"] ?? node) as Record<string, unknown>;

    return (holder["parameters"] ??
        holder["input_schema"] ??
        holder["parametersJsonSchema"] ??
        holder["inputSchema"]) as Record<string, unknown>;
}

describe("toTool with a root $ref", () => {
    const cases = providers.flatMap((provider) =>
        ["$defs", "definitions"].map((key) => [provider, key] as const),
    );

    it.each(cases)(
        "copies in a plain model for %s from %s",
        (provider, key) => {
            const schema = {
                $ref: `#/${key}/Args`,
                description: "d",
                [key]: { Args: place },
            };
            const { tool, warnings } = toTool({ name: "a", schema, provider });
            const input = readInput(tool);

            expect(input).toMatchObject({ type: "object", description: "d" });
            expect(input).toHaveProperty("properties.city.type");
            expect(input).not.toHaveProperty("$ref");
            expect(input).not.toHaveProperty("$defs");
            expect(input).not.toHaveProperty("definitions");
            expect(warnings.map((warning) => warning.message)).toContain(
                "Copied in the referenced schema.",
            );
        },
    );

    it.each(cases)("copies in a tree model for %s from %s", (provider, key) => {
        const schema = { $ref: `#/${key}/Node`, [key]: { Node: tree(key) } };
        const input = readInput(toTool({ name: "a", schema, provider }).tool);

        expect(input).toMatchObject({ type: "object" });
        expect(input).not.toHaveProperty("$ref");
        expect(input).toHaveProperty("properties.name");
        expect(input).toHaveProperty("properties.children.type");
        const kept =
            provider === "mcp" || (provider === "anthropic" && key !== "$defs")
                ? key
                : "$defs";
        expect(input).toHaveProperty(`${kept}.Node.properties.name`);
        if (provider !== "anthropic") {
            expect(input).toHaveProperty(
                "properties.children.items.$ref",
                `#/${kept}/Node`,
            );
        } else {
            expect(input).not.toHaveProperty("properties.children.items.$ref");
        }
    });

    it("follows a chain and keeps what stands beside each $ref", () => {
        const schema = {
            $ref: "#/$defs/A",
            title: "t",
            $defs: {
                A: { $ref: "#/$defs/B", description: "d" },
                B: { ...place, description: "own", $anchor: "b" },
            },
        };
        expect(toTool({ name: "a", schema, provider: "mcp" }).tool).toEqual({
            name: "a",
            inputSchema: { ...place, description: "d", title: "t" },
        });
    });

    it.each([
        ["an $anchor", "#node", "Node", "node"],
        ["a pointer written another way", "#/$defs/a%20b", "a b", undefined],
    ])("keeps a definition that is named by %s", (_, inner, name, anchor) => {
        const node = {
            ...(anchor !== undefined && { $anchor: anchor }),
            type: "object",
            properties: { next: { $ref: inner } },
        };
        const schema = { $ref: `#/$defs/${name}`, $defs: { [name]: node } };
        const input = readInput(
            toTool({ name: "a", schema, provider: "mcp" }).tool,
        );
        expect(input).toHaveProperty(["$defs", name, "properties", "next"]);
    });

    it("follows a root $ref to an $anchor", () => {
        const schema = {
            $ref: "#args",
            $defs: { Args: { $anchor: "args", ...place } },
        };
        expect(toTool({ name: "a", schema, provider: "mcp" }).tool).toEqual({
            name: "a",
            inputSchema: place,
        });
    });

    it("keeps both where a keyword beside the $ref disagrees", () => {
        const beside = { properties: { unit: city }, required: ["unit"] };
        const schema = {
            $ref: "#/$defs/A",
            ...beside,
            $defs: { A: { ...place, required: ["city"] } },
        };
        const input = readInput(
            toTool({ name: "a", schema, provider: "openai" }).tool,
        );
        expect(input["required"]).toEqual(["city", "unit"]);
        expect(input).toHaveProperty("properties.city.type", "string");
    });

    it.each([
        ["itself", { $ref: "#" }],
        ["itself through a definition", { $ref: "#/$defs/A" }],
        ["nothing", { $ref: "#/$defs/missing" }],
        ["another file", { $ref: "https://example.com/a.json" }],
    ])("warns for a root $ref that leads to %s", (_, root) => {
        const schema = { ...root, $defs: { A: { $ref: "#/$defs/A" } } };
        for (const provider of providers) {
            const { tool, warnings } = toTool({ name: "a", schema, provider });
            expect(tool).toBeDefined();
            expect(warnings).not.toEqual([]);
        }
    });
});

describe("toTool", () => {
    it.each([
        [
            "openai",
            { type: "function", name: "a", parameters: strict, strict: true },
        ],
        [
            "openai-chat",
            {
                type: "function",
                function: { name: "a", parameters: strict, strict: true },
            },
        ],
        ["anthropic", { name: "a", input_schema: closed, strict: true }],
        ["gemini", { name: "a", parametersJsonSchema: schema }],
        ["mcp", { name: "a", inputSchema: schema }],
    ] as const)("builds the %s tool", (provider, expected) => {
        expect(toTool({ name: "a", schema, provider }).tool).toEqual(expected);
    });

    it.each(["openai", "anthropic"] as const)(
        "copies the schema unchanged for %s without strict",
        (provider) => {
            const free = {
                properties: { a: { type: "string", minLength: 1 } },
            };
            const result = toTool({
                name: "a",
                schema: free,
                provider,
                strict: false,
            });
            const sent = { ...free, type: "object" };
            expect(result.tool).toMatchObject(
                provider === "openai"
                    ? { parameters: sent, strict: false }
                    : { input_schema: sent, strict: false },
            );
            expect(result.warnings).toEqual([]);
        },
    );

    it("keeps a root that is not an object", () => {
        const { tool } = toTool({
            name: "a",
            schema: { type: "string" },
            provider: "mcp",
        });
        expect(tool?.inputSchema).toEqual({ type: "string" });
    });

    it.each(["openai", "anthropic", "mcp"] as const)(
        "keeps a root enum as it is for %s and warns",
        (provider) => {
            const result = toTool({
                name: "a",
                schema: { enum: ["a"] },
                provider,
            });
            expect(readInput(result.tool)).toEqual({ enum: ["a"] });
            expect(result.warnings.map(({ path }) => path)).toEqual([""]);
        },
    );

    it("adds the description", () => {
        const { tool } = toTool({
            name: "a",
            description: "Does a.",
            schema,
            provider: "mcp",
        });
        expect(tool?.description).toBe("Does a.");
    });

    it.each([
        ["openai", "a".repeat(65)],
        ["openai-chat", "a.b"],
        ["anthropic", "a.b"],
        ["gemini", "1a"],
        ["mcp", "a b"],
    ] as const)("warns about a name %s rejects", (provider, name) => {
        const result = toTool({ name, schema, provider });
        expect(result.warnings.at(-1)?.keyword).toBe("name");
        expect(result.tool).toBeDefined();
    });

    it.each([
        ["openai", "a".repeat(64)],
        ["anthropic", "a-b_1"],
        ["gemini", "_a.b:c-d"],
        ["mcp", "a.b-c"],
    ] as const)("accepts a name %s takes", (provider, name) => {
        const { warnings } = toTool({ name, schema, provider });
        expect(warnings.map((warning) => warning.keyword)).not.toContain(
            "name",
        );
    });

    it("gives no tool when the schema cannot be read", () => {
        const result = toTool({
            name: "a",
            schema: { "~standard": {} },
            provider: "openai",
        });
        expect(result.tool).toBeUndefined();
        expect(result.warnings).toHaveLength(1);
    });
});

describe("toTool with a schema that says nothing", () => {
    it.each(["openai", "openai-chat", "anthropic"] as const)(
        "gives %s a closed object and no root warning",
        (provider) => {
            const { tool, warnings } = toTool({
                name: "ping",
                schema: {},
                provider,
            });
            expect(JSON.stringify(tool)).toContain(
                '"additionalProperties":false',
            );
            expect(warnings.every(({ path }) => path !== "")).toBe(true);
        },
    );
});

describe("toTool with a union at the root", () => {
    it("does not warn about a type the root keeps", () => {
        const { tool, warnings } = toTool({
            name: "a",
            schema: {
                type: "object",
                anyOf: [{ type: "object", properties: { r: {} } }],
            },
            provider: "anthropic",
        });
        expect(tool?.input_schema.type).toBe("object");
        expect(warnings.map(({ path }) => path)).not.toContain("/type");
        expect(warnings.map(({ path }) => path)).toContain("");
    });
});

describe("toTool with an edited z.toJSONSchema result", () => {
    const edited = z.toJSONSchema(z.object({ city: z.string() }));
    edited.properties!["unit"] = { type: "string" };

    it.each([
        { provider: "openai", isStrict: true },
        { provider: "anthropic", isStrict: false },
        { provider: "mcp", isStrict: true },
    ] as const)("keeps the edit for $provider", ({ provider, isStrict }) => {
        const { tool } = toTool({
            name: "a",
            schema: edited,
            provider,
            strict: isStrict,
        });
        expect(readInput(tool)).toHaveProperty("properties.unit");
    });
});
