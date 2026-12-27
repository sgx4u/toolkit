import { describe, expect, it } from "vitest";
import * as jsonPackage from "./index.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return. Any
 * throw fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    editJsonText: { text: "{}", edits: [{ pointer: "/a", value: 1 }] },
    applyJsonMergePatch: { document: { a: 1 }, patch: { b: "x" } },
    applyJsonPatch: {
        document: { a: ["x"] },
        patch: [{ op: "add", path: "/a/0", value: "y" }],
    },
    canonicalizeJson: { a: "x", b: 1 },
    createJsonMergePatch: { before: { a: 1 }, after: { a: "x" } },
    createJsonPatch: { before: { a: ["x"] }, after: { a: ["y"] } },
    createJsonStream: undefined,
    extractJson: 'x {"a": 1}',
    formatJsonPointer: ["a", 0],
    getJsonPointerValue: { document: { a: "x" }, pointer: "/a" },
    hashJson: { value: { a: "x" } },
    isJsonValue: { a: 1 },
    isValidJsonPatch: [{ op: "remove", path: "/a" }],
    findJsonError: '{"a":1}',
    findJsonPointerPosition: { text: '{"a":1}', pointer: "/a", target: "key" },
    parseJson: '{"a":1}',
    parseJsonc: '{"a":1,} // x',
    parseJsonArrayStream: { source: ['{"a":[1,', "2]}"], pointer: "/a" },
    parseTypedJson: '{"typedJson":[1]}',
    queryJson: { document: { a: ["x"] }, path: "$.a[*]" },
    serializeTypedJson: { a: "x" },
    toJsonValue: { value: { a: "x" }, maximumDepth: 2, maximumItems: 2 },
    parseJsonPointer: "/a/b",
    parseLlmJson: "{a: 1}",
    parseNdjsonStream: { source: ['{"a":1}\n', "x"] },
    parsePartialJson: '{"a": "x',
    repairJson: "{a: 1,}",
    stringifyJson: { value: { a: "x" }, space: 2, sortKeys: true },
};

/** Exports whose one argument is text. */
const bareStringFunctions = new Set([
    "extractJson",
    "findJsonError",
    "parseJson",
    "parseJsonc",
    "parseJsonPointer",
    "parseLlmJson",
    "parsePartialJson",
    "parseTypedJson",
    "repairJson",
]);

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

const functionNames = Object.entries(jsonPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)("%s returns", async (name) => {
        const call = (
            jsonPackage as unknown as Record<
                string,
                (...arguments_: unknown[]) => unknown
            >
        )[name]!;

        for (const argument of listArguments(name, ordinaryArguments[name])) {
            await expect(consume(call(argument))).resolves.toBeUndefined();
        }
    });
});

/** Pushes to a returned stream reader, or reads a returned generator. */
async function consume(result: unknown): Promise<void> {
    if (typeof result !== "object" || result === null) return;

    if ("push" in result && !Array.isArray(result)) {
        const stream = result as ReturnType<
            typeof jsonPackage.createJsonStream
        >;
        for (const text of awkwardTexts) {
            stream.push(text);
            stream.read();
        }
    } else if (Symbol.asyncIterator in result) {
        for await (const item of result as AsyncIterable<unknown>) void item;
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
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    // A patch is a list of operations, so only the empty list is another one.
    if (field === "patch" || field === "edits") return [[]];
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    if (value instanceof ReadableStream) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
