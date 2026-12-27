import { describe, expect, it } from "vitest";
import * as z from "zod";
import { restoreToolArguments } from "./restore-tool-arguments.js";
import { toToolSchema } from "../to-tool-schema/to-tool-schema.js";

const restore = (schema: object, value: unknown) =>
    restoreToolArguments({ schema, arguments: value });
const text = { type: "string" };
const object = (
    properties: Record<string, unknown>,
    required: string[] = [],
) => ({ type: "object", properties, required });

describe("restoreToolArguments", () => {
    it("removes the null of an optional property without mutating", () => {
        const value = Object.freeze({ city: "Pune", unit: null });
        const schema = object({ city: text, unit: text }, ["city"]);
        expect(restore(schema, value)).toEqual({ city: "Pune" });
        expect(value).toEqual({ city: "Pune", unit: null });
    });

    it.each([
        ["a type with null", { type: ["string", "null"] }],
        ["nullable", { type: "string", nullable: true }],
        ["an enum with null", { enum: ["a", null] }],
        ["a null const", { const: null }],
        ["a null branch", { anyOf: [text, { type: "null" }] }],
        ["any value", {}],
        ["true", true],
        ["an outside $ref", { $ref: "https://example.com/a" }],
        ["a $ref to itself", { $ref: "#/properties/a" }],
    ])("keeps a null allowed by %s", (_, property) => {
        const schema = object({ a: property });
        expect(restore(schema, { a: null })).toEqual({ a: null });
    });

    it.each([
        ["an enum", { enum: ["a"] }],
        ["a const", { const: "a" }],
        ["allOf", { allOf: [text] }],
        ["oneOf", { oneOf: [text, { type: "number" }] }],
        ["a $ref", { $ref: "#/$defs/text" }],
    ])("removes a null refused by %s", (_, property) => {
        const schema = { ...object({ a: property }), $defs: { text } };
        expect(restore(schema, { a: null })).toEqual({});
    });

    it("keeps a required null and an unlisted property", () => {
        const schema = object({ a: text }, ["a"]);
        expect(restore(schema, { a: null, b: null })).toEqual({
            a: null,
            b: null,
        });
    });

    it("follows objects, arrays, tuples and references", () => {
        const item = object({ note: text });
        const schema = {
            ...object({
                list: { type: "array", items: { $ref: "#/$defs/item" } },
                pair: { type: "array", prefixItems: [text, item] },
                old: { type: "array", items: [item] },
            }),
            $defs: { item },
        };
        const value = {
            list: [{ note: null }, { note: "x" }],
            pair: ["a", { note: null }],
            old: [{ note: null }, null],
        };
        expect(restore(schema, value)).toEqual({
            list: [{}, { note: "x" }],
            pair: ["a", {}],
            old: [{}, null],
        });
    });

    it("chooses the union branch by its fixed values", () => {
        const schema = object({
            shape: {
                anyOf: [
                    object({ kind: { const: "a" }, size: text }, ["kind"]),
                    object(
                        {
                            kind: { const: "b" },
                            size: { type: ["string", "null"] },
                        },
                        ["kind", "size"],
                    ),
                    { type: "null" },
                ],
            },
        });
        expect(restore(schema, { shape: { kind: "a", size: null } })).toEqual({
            shape: { kind: "a" },
        });
        expect(restore(schema, { shape: { kind: "b", size: null } })).toEqual({
            shape: { kind: "b", size: null },
        });
        expect(restore(schema, { shape: { kind: "c", size: null } })).toEqual({
            shape: { kind: "c", size: null },
        });
    });

    it("reads allOf as one object", () => {
        const schema = {
            allOf: [object({ a: text }), object({ b: text }, ["b"])],
        };
        expect(restore(schema, { a: null, b: "x" })).toEqual({ b: "x" });
    });

    it("undoes what toToolSchema did for OpenAI", () => {
        const schema = object(
            {
                city: text,
                unit: { enum: ["C", "F"] },
                days: { type: "integer" },
            },
            ["city"],
        );
        const converted = toToolSchema({ schema, provider: "openai" }).schema;
        expect(converted?.["required"]).toEqual(["city", "unit", "days"]);
        expect(restore(schema, { city: "Pune", unit: null, days: 2 })).toEqual({
            city: "Pune",
            days: 2,
        });
    });

    it("reads a Standard JSON Schema", () => {
        const write = () => object({ a: text });
        const schema = {
            "~standard": { jsonSchema: { input: write, output: write } },
        };
        expect(restore(schema, { a: null })).toEqual({});
    });

    it.each([null, "text", 4])("gives %j back", (value) => {
        expect(restore(object({ a: text }), value)).toBe(value);
    });

    it("gives the arguments back for an unreadable schema", () => {
        const value = { a: null };
        expect(restore({ "~standard": {} }, value)).toBe(value);
    });

    it("stops 500 levels deep in a recursive union", () => {
        const next = { $ref: "#" };
        const schema = { anyOf: [object({ next }), object({ next, a: text })] };
        const value = JSON.parse(
            `${'{"next":'.repeat(2000)}{}${"}".repeat(2000)}`,
        ) as unknown;
        expect(() => restore(schema, value)).not.toThrow();
    });

    it("finishes unions that refer to each other", () => {
        const names = Array.from({ length: 30 }, (_, index) => `d${index}`);
        const all = names.map((name) => ({ $ref: `#/$defs/${name}` }));
        const chain = names.map((name, index) => {
            const next = { $ref: `#/$defs/d${index + 1}` };
            return [name, { anyOf: [next, next] }] as const;
        });
        for (const $defs of [
            Object.fromEntries(names.map((name) => [name, { anyOf: all }])),
            Object.fromEntries(chain),
        ]) {
            const schema = { ...object({ a: all[0] }), $defs };
            expect(restore(schema, { a: null, b: {} })).toEqual({
                a: null,
                b: {},
            });
        }
    });

    it("follows a $ref to an $anchor", () => {
        const schema = {
            ...object({ a: { $ref: "#text" } }),
            $defs: { text: { $anchor: "text", type: "string" } },
        };
        expect(restore(schema, { a: null })).toEqual({});
    });
});

describe("restoreToolArguments with patterns and repeated unions", () => {
    const entry = { type: "object", properties: { k: { type: "string" } } };

    it("removes added nulls under patternProperties", () => {
        const map = {
            type: "object",
            patternProperties: { "^x": entry, "(": entry, "\\-y": entry },
        };
        expect(
            restoreToolArguments({
                schema: { type: "object", properties: { m: map } },
                arguments: {
                    m: { x1: { k: null }, "-y": { k: null }, z: { k: null } },
                },
            }),
        ).toEqual({ m: { x1: {}, "-y": {}, z: { k: null } } });
    });

    it("keeps a null the model sent for a pattern name itself", () => {
        expect(
            restoreToolArguments({
                schema: { patternProperties: { "^x": { type: "string" } } },
                arguments: { x1: null },
            }),
        ).toEqual({ x1: null });
    });

    it("looks once at a union that lists the same references again", () => {
        const union = [{ $ref: "#/$defs/a" }, { $ref: "#/$defs/b" }];
        expect(
            restoreToolArguments({
                schema: {
                    allOf: [{ anyOf: union }, { anyOf: union }],
                    $defs: { a: entry, b: { type: "string" } },
                },
                arguments: { k: null },
            }),
        ).toEqual({});
    });
});

describe("restoreToolArguments after a union was listed as properties", () => {
    const tagged = (tag: string, name: string) =>
        object({ tag: { const: tag }, [name]: text }, ["tag", name]);
    const schema = {
        ...object({ id: text }, ["id"]),
        anyOf: [tagged("a", "r"), tagged("b", "w")],
    };

    it("removes the null of a property another branch lists", () => {
        const { schema: sent } = toToolSchema({ schema, provider: "openai" });
        expect(sent).toMatchObject({ required: ["id", "tag", "r", "w"] });
        expect(restore(schema, { id: "1", tag: "a", r: "x", w: null })).toEqual(
            {
                id: "1",
                tag: "a",
                r: "x",
            },
        );
    });

    it("removes a null that both branches of a oneOf would take", () => {
        const either = { oneOf: [{ minLength: 1 }, { maxLength: 9 }] };
        expect(restore(object({ a: either }), { a: null })).toEqual({});
    });

    it.each([
        [
            "an override that only describes it",
            {
                allOf: [
                    {
                        type: "object",
                        properties: { name: { type: "string" } },
                    },
                    { properties: { name: { description: "Display name" } } },
                ],
            },
        ],
        [
            "a narrower type beside a nullable one",
            {
                allOf: [
                    { properties: { name: { type: ["string", "null"] } } },
                    { properties: { name: { type: "string" } } },
                ],
            },
        ],
        [
            "a $ref beside properties",
            {
                $ref: "#/$defs/base",
                properties: { name: { description: "Display name" } },
                $defs: { base: { properties: { name: { type: "string" } } } },
            },
        ],
    ])("removes a null refused through %s", (_, schema) => {
        expect(
            restoreToolArguments({ schema, arguments: { name: null } }),
        ).toEqual({});
    });

    it("keeps a nested null that one union branch allows", () => {
        const branch = (type: string) => ({
            properties: {
                list: { items: { properties: { x: { type } } } },
            },
        });
        const value = { list: [{ x: null }] };
        expect(
            restoreToolArguments({
                schema: { anyOf: [branch("string"), branch("null")] },
                arguments: value,
            }),
        ).toEqual(value);
    });
});

describe("restoreToolArguments in a union of objects", () => {
    const number = { type: "integer" };
    const byId = object({ id: text, limit: number }, ["id"]);
    const byText = object({ text, limit: { type: ["integer", "null"] } }, [
        "text",
        "limit",
    ]);
    const union = (first: object, second: object) =>
        object({ q: { anyOf: [first, second] } }, ["q"]);

    it("tells the branches apart by the properties strict mode sends", () => {
        expect(
            restore(union(byId, byText), { q: { id: "1", limit: null } }),
        ).toEqual({ q: { id: "1" } });
        expect(
            restore(union(object({ limit: number }), byText), {
                q: { limit: null },
            }),
        ).toEqual({ q: {} });
        expect(
            restore(union(byId, byText), { q: { text: "a", limit: null } }),
        ).toEqual({ q: { text: "a", limit: null } });
    });

    it.each<[string, object, unknown]>([
        ["a string", text, "1"],
        ["a list", { type: "array", items: text }, []],
        ["an object", object({}), {}],
        ["a number", { type: "number" }, 1.5],
    ])("tells the branches apart by the type of %s", (_, type, id) => {
        const other = id === "1" ? number : text;
        const first = object({ id: type, limit: number }, ["id"]);
        const second = object(
            { id: other, limit: { type: ["integer", "null"] } },
            ["id", "limit"],
        );
        expect(
            restore(union(second, first), { q: { id, limit: null } }),
        ).toEqual({ q: { id } });
    });

    it("counts a whole number as an integer and as a number", () => {
        const schema = union(
            object({ id: number, limit: number }, ["id"]),
            object({ id: text, limit: { type: ["integer", "null"] } }, [
                "id",
                "limit",
            ]),
        );
        expect(restore(schema, { q: { id: 1, limit: null } })).toEqual({
            q: { id: 1 },
        });
    });

    it("counts the properties of $ref and allOf in a branch", () => {
        const schema = {
            ...union({ allOf: [{ $ref: "#/$defs/id" }] }, byText),
            $defs: { id: byId },
        };
        expect(restore(schema, { q: { id: "1", limit: null } })).toEqual({
            q: { id: "1" },
        });
    });

    it("keeps to the fixed values when no branch lists just the keys", () => {
        expect(
            restore(union(byId, byText), { q: { id: "1", limit: null, x: 1 } }),
        ).toEqual({ q: { id: "1", limit: null, x: 1 } });
    });

    it("reads a root $ref, recursive or not", () => {
        const schema = {
            $ref: "#/$defs/node",
            description: "d",
            $defs: {
                node: object({
                    name: text,
                    next: { $ref: "#/$defs/node" },
                }),
            },
        };
        const value = { name: null, next: { name: "a", next: null } };
        expect(restore(schema, value)).toEqual({ next: { name: "a" } });
        const { schema: strict } = toToolSchema({ schema, provider: "openai" });
        expect(strict).toMatchObject({ required: ["name", "next"] });
    });

    it("leaves a branch that refuses a null it requires", () => {
        const first = object({ x: text, y: { type: "number" } });
        const second = object(
            { x: { type: ["string", "null"] }, y: { type: "number" } },
            ["x", "y"],
        );
        const schema = object({ q: { anyOf: [first, second] } }, ["q"]);
        expect(restore(schema, { q: { x: null, y: null } })).toEqual({ q: {} });
        expect(restore(schema, { q: { x: null, y: 1 } })).toEqual({
            q: { x: null, y: 1 },
        });
    });

    it("looks into a union inside a union", () => {
        const a = z.object({ t: z.literal("a"), note: z.string().nullable() });
        const b = z.object({ t: z.literal("b") });
        const c = z.object({ id: z.string(), note: z.string().optional() });
        const inner = z.discriminatedUnion("t", [a, b]);
        const sent = { id: "1", note: null };
        for (const v of [z.union([inner, c]), z.union([z.union([a, b]), c])]) {
            const schema = z.object({ v: z.array(v) });
            expect(
                restoreToolArguments({ schema, arguments: { v: [sent] } }),
            ).toEqual({ v: [{ id: "1" }] });
        }
    });

    it("looks once into a union that leads back to itself", () => {
        const schema = {
            ...union({ $ref: "#/$defs/loop" }, byId),
            $defs: { loop: { anyOf: [{ $ref: "#/$defs/loop" }, byText] } },
        };
        expect(restore(schema, { q: { id: "1", limit: null } })).toEqual({
            q: { id: "1" },
        });
    });

    it("does not judge by keys a union beside properties", () => {
        const schema = {
            ...object({}),
            anyOf: [object({ a: text }), object({ a: text, b: text }, ["b"])],
        };
        expect(restore(schema, { a: null, b: null })).toEqual({});
    });
});

describe("restoreToolArguments with a telling property written indirectly", () => {
    const named = (value: string, id: string) => z.enum([value]).meta({ id });
    const pick = (first: z.ZodType, second: z.ZodType) =>
        z.object({
            p: z.union([
                z.object({ kind: first, label: z.string().optional() }),
                z.object({ kind: second, label: z.string().nullable() }),
            ]),
        });

    it.each([
        [
            "a union of literals",
            pick(
                z.union([z.literal("circle"), z.literal("oval")]),
                z.union([z.literal("rect"), z.literal("box")]),
            ),
            "circle",
        ],
        [
            "a named enum",
            pick(named("circle", "CircleKind"), named("rect", "RectKind")),
            "circle",
        ],
        [
            "another type behind a $ref",
            pick(z.object({ x: z.string() }), z.string().meta({ id: "Id" })),
            { x: "a" },
        ],
    ])("tells branches apart by %s", (_, schema, kind) => {
        expect(
            restoreToolArguments({
                schema,
                arguments: { p: { kind, label: null } },
            }),
        ).toEqual({ p: { kind } });
    });

    it("finishes a telling property that leads back to itself", () => {
        const schema = {
            anyOf: [
                {
                    type: "object",
                    properties: { kind: { $ref: "#/$defs/a" }, x: text },
                },
            ],
            $defs: { a: { anyOf: [{ $ref: "#/$defs/a" }] } },
        };
        expect(
            restoreToolArguments({
                schema,
                arguments: { kind: "a", x: null },
            }),
        ).toEqual({ kind: "a" });
    });
});

describe("restoreToolArguments with an edited z.toJSONSchema result", () => {
    it("reads the edit", () => {
        const schema = z.toJSONSchema(z.object({ city: z.string() }));
        schema.properties!["unit"] = { type: "string" };
        expect(restore(schema, { city: "x", unit: null })).toEqual({
            city: "x",
        });
    });
});

describe("restoreToolArguments with a record of named keys", () => {
    const keys = z.enum(["a", "b"]);
    const item = z.object({ n: z.string().optional() });

    it.each([
        ["plain values", z.partialRecord(keys, z.number()), { a: 1, b: null }],
        [
            "object values",
            z.record(keys, item),
            { a: { n: null }, b: { n: null } },
        ],
        [
            "a record in a property",
            z.object({ m: z.record(z.enum(["a"]), item) }),
            { m: { a: { n: null } } },
        ],
    ])("removes the added nulls of %s", (_, schema, value) => {
        const { schema: sent } = toToolSchema({ schema, provider: "openai" });
        expect(sent).toHaveProperty("properties");
        expect(
            schema.safeParse(restoreToolArguments({ schema, arguments: value }))
                .success,
        ).toBe(true);
    });

    it("follows the extra properties for a required name it does not list", () => {
        const schema = {
            ...object({ k: text }, ["k", "x"]),
            additionalProperties: object({ n: text }),
        };
        expect(restore(schema, { k: "a", x: { n: null } })).toEqual({
            k: "a",
            x: {},
        });
    });
});

describe("restoreToolArguments with two unions for one object", () => {
    it("removes the nulls of the branches that were not picked", () => {
        const union = (key: string, one: string, other: string): object => ({
            oneOf: [one, other].map((value) => ({
                type: "object",
                properties: { [key]: { const: value }, [value]: {} },
                required: [key],
            })),
        });
        const schema = {
            allOf: [union("k", "a", "b"), union("s", "c", "d")],
        };
        const sent = { k: "a", a: 1, b: null, s: "c", c: 2, d: null };
        expect(restoreToolArguments({ schema, arguments: sent })).toEqual({
            k: "a",
            a: 1,
            s: "c",
            c: 2,
        });
    });
});

describe("restoreToolArguments with branches that cannot be told apart", () => {
    const branch = {
        type: "object",
        properties: { k: { type: "string" }, a: { $ref: "#/$defs/n" } },
    };
    const schema = {
        $defs: { n: { anyOf: [branch, { ...branch }] } },
        type: "object",
        properties: { root: { $ref: "#/$defs/n" } },
    };

    it("gives the arguments back when judging them takes too long", () => {
        let root: unknown = { k: "x", a: null };
        for (let level = 0; level < 400; level += 1) {
            root = { k: "x", a: root };
        }
        const sent = { root };
        const started = performance.now();

        expect(restoreToolArguments({ schema, arguments: sent })).toBe(sent);
        expect(performance.now() - started).toBeLessThan(5000);
    });
});
