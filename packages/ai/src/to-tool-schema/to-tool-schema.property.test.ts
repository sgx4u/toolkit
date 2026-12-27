import { describe, expect, it } from "vitest";
import * as z from "zod";
import { toToolSchema } from "./to-tool-schema.js";
import { restoreToolArguments } from "../restore-tool-arguments/restore-tool-arguments.js";
import { resolvePointer } from "../utils/json-pointer.util.js";
import { isNode } from "../utils/node.util.js";
import type { NodeType } from "../utils/node.util.js";

const text = z.string();
const num = z.number();
const id = z.object({ id: text });
const a = z.object({ a: text });
const b = z.object({ b: num });
const c = z.object({ c: z.boolean() });
const cat = z.object({ kind: z.literal("cat"), lives: num });
const dog = z.object({ kind: z.literal("dog"), name: text.optional() });
const pet = z.discriminatedUnion("kind", [cat, dog]);
const circle = z.object({ shape: z.literal("circle"), radius: num });
const square = z.object({ shape: z.literal("square"), side: num });
const shape = z.discriminatedUnion("shape", [circle, square]);
const address = z.object({ street: text, zip: text.optional() }).meta({
    id: "Address",
});
const base = z.object({ id: text }).meta({ id: "Base" });
type TreeType = { name: string; children: TreeType[] };
const tree: z.ZodType<TreeType> = z.lazy(() =>
    z.object({ name: text, children: z.array(tree) }),
);
type ListType = { value: number; next?: ListType | undefined };
const list: z.ZodType<ListType> = z.lazy(() =>
    z.object({ value: num, next: list.optional() }),
);
const node = z
    .object({
        label: text,
        get parent() {
            return node.nullable();
        },
    })
    .meta({ id: "Node" });

const catValue = { kind: "cat", lives: 9 };
const dogValue = { kind: "dog", name: "Rex" };
const bareDog = { kind: "dog" };

/** A schema of one property `v`, and values that the property takes. */
const cases: [string, z.ZodType, unknown[]][] = [
    ["string", text, ["x"]],
    ["object", a, [{ a: "x" }]],
    ["optional in object", z.object({ a: text.optional() }), [{}, { a: "x" }]],
    ["nullable", a.nullable(), [null, { a: "x" }]],
    ["nullable property", z.object({ a: text.nullable() }), [{ a: null }]],
    ["nullish property", z.object({ a: text.nullish() }), [{}, { a: null }]],
    ["default", z.object({ a: text.default("d") }), [{}, { a: "x" }]],
    ["enum", z.enum(["a", "b"]), ["a"]],
    ["literal", z.literal("a"), ["a"]],
    ["array", z.array(a), [[], [{ a: "x" }]]],
    ["tuple", z.tuple([text, num]), [["x", 1]]],
    ["tuple of objects", z.tuple([a, b]), [[{ a: "x" }, { b: 1 }]]],
    ["tuple with rest", z.tuple([text], num), [["x", 1, 2]]],
    ["union", z.union([text, num]), ["x", 1]],
    ["object union", z.union([a, b]), [{ a: "x" }, { b: 1 }]],
    [
        "union with shared key",
        z.union([
            z.object({ k: text, a: text.optional() }),
            z.object({ k: num, b: num }),
        ]),
        [{ k: "x" }, { k: 1, b: 2 }],
    ],
    ["nested union", z.union([z.union([a, b]), c]), [{ c: true }, { a: "x" }]],
    ["nullable union", z.union([a, b]).nullable(), [null, { b: 1 }]],
    ["discriminated union", pet, [catValue, dogValue, bareDog]],
    ["optional union", z.object({ p: pet.optional() }), [{}, { p: bareDog }]],
    ["array of unions", z.array(pet), [[catValue, bareDog]]],
    ["extend", id.extend({ a: text }), [{ id: "1", a: "x" }]],
    [
        "extend of a named object",
        base.extend({ a: text }),
        [{ id: "1", a: "x" }],
    ],
    ["pick and partial", id.extend({ a: text }).partial(), [{}, { id: "1" }]],
    ["strict object", z.strictObject({ a: text }), [{ a: "x" }]],
    ["loose object", z.looseObject({ a: text }), [{ a: "x" }]],
    ["intersection", z.intersection(a, b), [{ a: "x", b: 1 }]],
    ["and chain", a.and(b).and(c), [{ a: "x", b: 1, c: true }]],
    [
        "intersection of optional parts",
        z.intersection(a.partial(), b),
        [{ b: 1 }, { a: "x", b: 1 }],
    ],
    [
        "intersection sharing a key",
        z.intersection(id.extend({ a: text }), id.extend({ b: num })),
        [{ id: "1", a: "x", b: 1 }],
    ],
    [
        "intersection of nested objects",
        z.intersection(z.object({ o: a }), z.object({ o: b })),
        [{ o: { a: "x", b: 1 } }],
    ],
    [
        "intersection with a union",
        z.intersection(id, z.union([a, b])),
        [
            { id: "1", a: "x" },
            { id: "1", b: 1 },
        ],
    ],
    [
        "intersection with a discriminated union",
        z.intersection(id, pet),
        [
            { id: "1", ...catValue },
            { id: "1", ...bareDog },
        ],
    ],
    [
        "intersection of two unions",
        z.intersection(pet, shape),
        [{ ...catValue, shape: "circle", radius: 1 }],
    ],
    [
        "intersection with a named object",
        z.intersection(base, a),
        [{ id: "1", a: "x" }],
    ],
    [
        "intersection of named objects",
        z.intersection(base, address),
        [{ id: "1", street: "s" }],
    ],
    [
        "named object with a union",
        z.intersection(base, z.union([a, b])),
        [
            { id: "1", a: "x" },
            { id: "1", b: 1 },
        ],
    ],
    [
        "named object in a union",
        z.union([base.extend({ a: text }), b]),
        [{ id: "1", a: "x" }, { b: 1 }],
    ],
    [
        "union of named objects",
        z.union([base, address]),
        [{ id: "1" }, { street: "s" }],
    ],
    [
        "union of intersections",
        z.union([base.and(a), base.and(b)]),
        [
            { id: "1", a: "x" },
            { id: "1", b: 1 },
        ],
    ],
    ["array of intersections", z.array(base.and(a)), [[{ id: "1", a: "x" }]]],
    [
        "optional intersection",
        z.object({ p: base.and(a).optional() }),
        [{}, { p: { id: "1", a: "x" } }],
    ],
    [
        "nullable intersection",
        base.and(a).nullable(),
        [null, { id: "1", a: "x" }],
    ],
    [
        "named object used twice",
        z.object({ home: address, work: address.optional() }),
        [{ home: { street: "s" } }],
    ],
    [
        "named object and a wider use",
        z.object({ x: address, y: z.intersection(address, a) }),
        [{ x: { street: "s" }, y: { street: "s", a: "x" } }],
    ],
    ["named nullable", address.nullable(), [null, { street: "s", zip: "1" }]],
    ["recursive tree", tree, [{ name: "r", children: [] }]],
    [
        "recursive tree two deep",
        tree,
        [{ name: "r", children: [{ name: "c", children: [] }] }],
    ],
    ["recursive list", list, [{ value: 1 }]],
    ["recursive getter", node, [{ label: "x", parent: null }]],
    [
        "recursive with an intersection",
        z.intersection(list, a),
        [{ value: 1, a: "x" }],
    ],
    [
        "recursive in a union",
        z.union([tree, b]),
        [{ b: 1 }, { name: "r", children: [] }],
    ],
    [
        "record with enum keys",
        z.record(z.enum(["x", "y"]), num),
        [{ x: 1, y: 2 }],
    ],
    [
        "partial record",
        z.partialRecord(z.enum(["x", "y"]), num),
        [{}, { x: 1 }],
    ],
    [
        "object and keyed record",
        z.intersection(a, z.record(z.enum(["x"]), num)),
        [{ a: "x", x: 1 }],
    ],
    ["empty object", z.object({}), [{}]],
    ["empty record value", z.record(text, num), [{}]],
    ["record property", z.object({ r: z.record(text, a) }), [{ r: {} }]],
    ["lazy", z.lazy(() => a), [{ a: "x" }]],
    ["readonly", a.readonly(), [{ a: "x" }]],
    ["described", base.describe("The base.").and(a), [{ id: "1", a: "x" }]],
    [
        "deep mix",
        z.object({
            items: z.array(
                z.intersection(base, z.object({ p: pet.nullable() })),
            ),
        }),
        [
            {
                items: [
                    { id: "1", p: null },
                    { id: "2", p: bareDog },
                ],
            },
        ],
    ],
];

/** Whether a value fits the keywords a converted schema can hold. */
function fits(value: unknown, schema: unknown, root: unknown): boolean {
    if (!isNode(schema)) return schema !== false;
    const each = (one: unknown): boolean => fits(value, one, root);
    const { $ref: reference, anyOf, oneOf, allOf, type } = schema;
    if (
        typeof reference === "string" &&
        !each(resolvePointer(reference, root))
    ) {
        return false;
    }
    if (Array.isArray(anyOf) && !anyOf.some(each)) return false;
    if (Array.isArray(oneOf) && oneOf.filter(each).length !== 1) return false;
    if (Array.isArray(allOf) && !allOf.every(each)) return false;
    if ("const" in schema && schema["const"] !== value) return false;
    const values = schema["enum"];
    if (Array.isArray(values) && !values.includes(value)) return false;
    const kind =
        value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
    const isTyped =
        type === undefined ||
        [type].flat().includes(kind) ||
        (Number.isInteger(value) && [type].flat().includes("integer"));
    if (!isTyped) return false;
    if (Array.isArray(value)) {
        const prefix = (schema["prefixItems"] ?? []) as unknown[];
        return value.every((item, index) =>
            fits(item, prefix[index] ?? schema["items"] ?? true, root),
        );
    }

    return kind !== "object" || fitsObject(value as NodeType, schema, root);
}

/** Whether an object fits the object keywords of a schema. */
function fitsObject(value: NodeType, schema: NodeType, root: unknown): boolean {
    const properties = (schema["properties"] ?? {}) as NodeType;
    const patterns = Object.entries(
        (schema["patternProperties"] ?? {}) as NodeType,
    );
    const required = (schema["required"] ?? []) as string[];

    return (
        required.every((name) => Object.hasOwn(value, name)) &&
        Object.entries(value).every(([name, item]) => {
            const matching = patterns
                .filter(([pattern]) => new RegExp(pattern, "u").test(name))
                .map(([, one]) => one);
            if (Object.hasOwn(properties, name))
                matching.push(properties[name]);
            const extra = schema["additionalProperties"] ?? true;

            return (matching.length > 0 ? matching : [extra]).every((one) =>
                fits(item, one, root),
            );
        })
    );
}

/**
 * The value as a strict OpenAI model sends it: what it left out is `null`.
 * `choose` picks among the union branches that take the value.
 */
function asSent(
    value: unknown,
    schema: unknown,
    root: unknown,
    choose: (count: number) => number = () => 0,
): unknown {
    if (!isNode(schema) || typeof value !== "object" || value === null) {
        return value;
    }
    const { $ref: reference, anyOf, properties, items } = schema;
    if (typeof reference === "string") {
        return asSent(value, resolvePointer(reference, root), root, choose);
    }
    if (Array.isArray(anyOf)) {
        const fitting = anyOf
            .map((branch) => ({
                branch: branch as unknown,
                sent: asSent(value, branch, root, choose),
            }))
            .filter(({ branch, sent }) => fits(sent, branch, root));
        return fitting.length > 0
            ? fitting[choose(fitting.length)]!.sent
            : value;
    }
    if (Array.isArray(value)) {
        const prefix = (schema["prefixItems"] ?? []) as unknown[];
        return value.map((item, index) =>
            asSent(item, prefix[index] ?? items, root, choose),
        );
    }
    if (!isNode(properties)) return value;
    const required = (schema["required"] ?? []) as string[];

    return Object.fromEntries(
        // An object left open does not list every property as required.
        [...new Set([...required, ...Object.keys(value)])].map((name) => {
            const item = (value as NodeType)[name];
            return [
                name,
                item === undefined
                    ? null
                    : asSent(item, properties[name], root, choose),
            ];
        }),
    );
}

describe.each(["openai", "anthropic", "gemini"] as const)(
    "toToolSchema keeps valid Zod values valid for %s",
    (provider) => {
        it("has at least 60 schemas", () => {
            expect(cases.length).toBeGreaterThanOrEqual(60);
        });

        it.each(cases)("%s", (name, inner, values) => {
            const schema = z.object({ v: inner });
            const { schema: converted } = toToolSchema({ schema, provider });
            for (const value of values) {
                const given = { v: value };
                expect(schema.safeParse(given).success).toBe(true);
                const sent =
                    provider === "openai"
                        ? asSent(given, converted, converted)
                        : given;
                expect(
                    fits(sent, converted, converted),
                    JSON.stringify({ sent, converted }),
                ).toBe(true);
                // A `null` the schema allows stays, so an absent nullish
                // property comes back as `null`.
                const isNullish =
                    name === "nullish property" && !("a" in (value as object));
                if (provider !== "openai" || isNullish) continue;

                expect(
                    restoreToolArguments({ schema, arguments: sent }),
                ).toEqual(given);
            }
        });
    },
);

const string = { type: "string" };
const has = (name: string): object => ({
    properties: { [name]: string },
    required: [name],
});
const when = (kind: string, name: string): object => ({
    if: { properties: { kind: { const: kind } }, required: ["kind"] },
    then: has(name),
});
const kind = {
    type: "object",
    properties: { kind: string },
    required: ["kind"],
};
const kinds = [when("a", "x"), when("b", "y")];
const aValue = { kind: "a", x: "1" };
const bValue = { kind: "b", y: "1" };
const dependents = [
    { dependentSchemas: { kind: has("x") } },
    { dependentSchemas: { kind: has("y") } },
];
const unions = [
    { anyOf: [{ required: ["kind"] }, { required: ["id"] }] },
    { anyOf: [has("x"), has("y")] },
];
const both = { kind: "a", x: "1", y: "1" };
const patterns = { patternProperties: { "^x-": string } };
const header = { "x-a": "1" };
const toBase = { $ref: "#/$defs/base" };
const inObject = (schema: object): object => ({
    type: "object",
    properties: { v: schema },
    required: ["v"],
});

/** A JSON Schema, and values that are valid under it. */
const combined: [string, object, object[]][] = [
    ["two conditionals in allOf", { ...kind, allOf: kinds }, [aValue, bValue]],
    ["one conditional", { ...kind, ...when("a", "x") }, [aValue]],
    [
        "then and else",
        { ...kind, ...when("a", "x"), else: has("y") },
        [aValue, { kind: "b", y: "1" }],
    ],
    [
        "a conditional beside one in allOf",
        { ...kind, ...when("a", "x"), allOf: [when("b", "y")] },
        [aValue, bValue],
    ],
    [
        "a name only in if",
        { ...kind, if: has("x"), then: { required: ["x"] } },
        [{ kind: "a", x: "1" }],
    ],
    [
        "a name only required by then",
        { ...kind, then: { required: ["x"] }, if: { required: ["kind"] } },
        [{ kind: "a", x: "1" }],
    ],
    ["two dependentSchemas in allOf", { ...kind, allOf: dependents }, [both]],
    ["dependencies", { ...kind, dependencies: { kind: has("x") } }, [aValue]],
    ["two unions in allOf", { ...kind, allOf: unions }, [aValue, both]],
    [
        "a union beside a oneOf",
        { ...kind, anyOf: unions[0]!.anyOf, oneOf: [has("x"), has("y")] },
        [aValue],
    ],
    [
        "a conditional beside a union without properties",
        {
            type: "object",
            anyOf: [has("p"), has("q")],
            ...when("a", "x"),
        },
        [{ p: "1", kind: "a", x: "1" }],
    ],
    [
        "a conditional beside an untyped union",
        { anyOf: [has("p"), has("q")], allOf: kinds },
        [{ p: "1", ...aValue }],
    ],
    [
        "a conditional in a union branch",
        { ...kind, anyOf: [when("a", "x"), has("y")] },
        [aValue],
    ],
    [
        "a union in a conditional",
        {
            ...kind,
            if: { required: ["kind"] },
            then: { anyOf: [has("x"), has("y")] },
        },
        [aValue, bValue],
    ],
    [
        "a $ref beside a conditional",
        {
            type: "object",
            ...toBase,
            ...when("a", "x"),
            $defs: { base: kind },
        },
        [aValue],
    ],
    [
        "a conditional behind a $ref in allOf",
        {
            type: "object",
            allOf: [toBase, { dependentSchemas: { kind: has("y") } }],
            $defs: { base: { ...kind, ...when("a", "x") } },
        },
        [both],
    ],
    [
        "a conditional behind a root $ref",
        { ...toBase, $defs: { base: { ...kind, allOf: kinds } } },
        [aValue, bValue],
    ],
    [
        "nested conditionals",
        inObject({ ...kind, allOf: kinds }),
        [{ v: aValue }],
    ],
    [
        "nested in two allOf branches",
        {
            type: "object",
            allOf: [
                inObject({ ...kind, ...when("a", "x") }),
                inObject({ ...kind, ...when("b", "y") }),
            ],
        },
        [{ v: aValue }, { v: bValue }],
    ],
    [
        "patternProperties",
        { type: "object", ...patterns },
        [{ "x-a": "1" }, {}],
    ],
    [
        "patternProperties with no other properties",
        { ...kind, ...patterns, additionalProperties: false },
        [{ kind: "a", ...header }],
    ],
    [
        "patternProperties in allOf",
        {
            ...kind,
            allOf: [patterns, { patternProperties: { "^y-": string } }],
        },
        [{ kind: "a", ...header, "y-a": "1" }],
    ],
    [
        "patternProperties in a union",
        { ...kind, anyOf: [patterns, has("y")] },
        [{ kind: "a", ...header }],
    ],
    [
        "patternProperties behind a $ref",
        { ...kind, ...toBase, $defs: { base: patterns } },
        [{ kind: "a", ...header }],
    ],
];

describe.each(["openai", "openai-chat", "anthropic", "gemini"] as const)(
    "toToolSchema keeps a combined schema possible for %s",
    (provider) => {
        it.each(combined)("%s", (_, schema, values) => {
            const { schema: converted } = toToolSchema({ schema, provider });
            for (const value of values) {
                const sent = provider.startsWith("openai")
                    ? asSent(value, converted, converted)
                    : value;
                expect(
                    fits(sent, converted, converted),
                    JSON.stringify({ sent, converted }),
                ).toBe(true);
            }
        });
    },
);

type ChooseType = (count: number) => number;

/** A schema and a way to make values it takes. */
type MadeType = { schema: z.ZodType; make: () => unknown };

/** A repeatable source of choices: a number below `count`. */
function createChoose(seed: number): ChooseType {
    let state = seed;

    return (count) => {
        state = (state * 48_271) % 2_147_483_647;

        return state % count;
    };
}

/**
 * Makes objects, unions, intersections and named schemas inside each other.
 * Every object has a key of its own, so the keys tell the branches of a union
 * apart. A shared key is optional or nullable the same way everywhere, or, with
 * `isMixed`, as each object likes.
 */
function createSchemas(choose: ChooseType, isMixed: boolean): () => MadeType {
    let serial = 0;
    const named: MadeType[] = [];
    const modes = ["required", "optional", "nullable", "nullish"] as const;

    return () => makeSchema(3);

    function makeSchema(depth: number): MadeType {
        const kind = depth === 0 ? 0 : choose(8);
        if (kind === 0) return makeObject(depth);
        if (kind === 1 || kind === 2) return makeUnion(depth);
        if (kind === 3) return makeDiscriminated(depth);
        if (kind === 4) return makeNamed(depth);
        if (kind === 5) {
            const inner = makeSchema(depth - 1);

            return {
                schema: inner.schema.nullable(),
                make: () => (choose(3) === 0 ? null : inner.make()),
            };
        }
        if (kind === 6) {
            const inner = makeSchema(depth - 1);

            return {
                schema: z.array(inner.schema),
                make: () => [inner.make()],
            };
        }

        return makeIntersection(depth);
    }

    function makeObject(depth: number, tag?: string): MadeType {
        serial += 1;
        const own = `k${serial}`;
        const shape: Record<string, z.ZodType> = { [own]: text };
        const fields: [string, string, () => unknown][] = [
            [own, "required", () => "k"],
        ];
        if (tag !== undefined) {
            shape["t"] = z.literal(tag);
            fields.push(["t", "required", () => tag]);
        }
        for (const [index, key] of ["x", "y", "z"].entries()) {
            if (choose(2) === 0) continue;

            const mode = modes[isMixed ? choose(4) : index + 1]!;
            shape[key] = wrap(text, mode);
            fields.push([key, mode, () => "s"]);
        }
        if (depth > 0 && choose(2) === 0) {
            const inner = makeSchema(depth - 1);
            const mode = modes[choose(4)]!;
            shape[`o${serial}`] = wrap(inner.schema, mode);
            fields.push([`o${serial}`, mode, inner.make]);
        }

        return {
            schema: z.object(shape),
            make: () =>
                Object.fromEntries(
                    fields.flatMap(([key, mode, make]) => {
                        const isLeftOut =
                            (mode === "optional" || mode === "nullish") &&
                            choose(2) === 0;
                        const isNull =
                            (mode === "nullable" || mode === "nullish") &&
                            choose(2) === 0;

                        return isLeftOut ? [] : [[key, isNull ? null : make()]];
                    }),
                ),
        };
    }

    function wrap(schema: z.ZodType, mode: (typeof modes)[number]): z.ZodType {
        if (mode === "optional") return schema.optional();
        if (mode === "nullable") return schema.nullable();

        return mode === "nullish" ? schema.nullish() : schema;
    }

    function makeUnion(depth: number): MadeType {
        const options = Array.from({ length: 2 + choose(2) }, () =>
            makeSchema(depth - 1),
        );

        return {
            schema: z.union(options.map((option) => option.schema)),
            make: () => options[choose(options.length)]!.make(),
        };
    }

    function makeDiscriminated(depth: number): MadeType {
        const options = ["a", "b"].map((tag) => {
            serial += 1;
            return makeObject(depth - 1, `${tag}${serial}`);
        });

        return {
            schema: z.discriminatedUnion(
                "t",
                options.map((option) => option.schema) as [
                    z.ZodObject,
                    z.ZodObject,
                ],
            ),
            make: () => options[choose(2)]!.make(),
        };
    }

    function makeNamed(depth: number): MadeType {
        if (named.length > 0 && choose(2) === 0) {
            return named[choose(named.length)]!;
        }
        const inner = makeSchema(depth - 1);
        serial += 1;
        const made = {
            schema: inner.schema.meta({ id: `N${serial}` }),
            make: inner.make,
        };
        named.push(made);

        return made;
    }

    function makeIntersection(depth: number): MadeType {
        const first = makeSchema(depth - 1);
        const second = makeObject(depth - 1);

        return {
            schema: z.intersection(first.schema, second.schema),
            make: () => {
                const one = first.make();
                const other = second.make() as object;

                return Array.isArray(one) || one === null
                    ? one
                    : { ...(one as object), ...other };
            },
        };
    }
}

describe.each([
    ["shared keys that agree, with intersections", false],
    ["shared keys that differ, in unions only", true],
])("restoreToolArguments on nested unions: %s", (_, isMixed) => {
    it("gives back valid arguments for 1500 schemas", () => {
        const failures: unknown[] = [];
        let checked = 0;
        for (let seed = 1; seed <= 1500; seed += 1) {
            const choose = createChoose(seed * 7919);
            const made = createSchemas(choose, isMixed)();
            const schema = z.object({ v: made.schema });
            const { schema: strict } = toToolSchema({
                schema,
                provider: "openai",
            });
            for (let round = 0; round < 6; round += 1) {
                const given = { v: made.make() };
                // An intersection of arrays or nulls takes no merged value.
                if (!schema.safeParse(given).success) continue;
                const sent = asSent(given, strict, strict, choose);
                if (!fits(sent, strict, strict)) continue;

                checked += 1;
                const restored = restoreToolArguments({
                    schema,
                    arguments: sent,
                });
                if (!schema.safeParse(restored).success) {
                    failures.push({
                        seed,
                        sent,
                        restored,
                        schema: z.toJSONSchema(schema),
                    });
                }
            }
        }

        expect(checked).toBeGreaterThan(7000);
        expect(failures.length, JSON.stringify(failures.slice(0, 2))).toBe(0);
    }, 120_000);
});
