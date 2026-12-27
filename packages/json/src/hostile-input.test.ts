import { describe, expect, it } from "vitest";
import * as jsonPackage from "./index.js";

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
    "```\n".repeat(25_000),
    "[a ".repeat(33_000),
    `["${"\\".repeat(hostileLength)}`,
    `[${"1".repeat(hostileLength)}x`,
    "{}".repeat(50_000),
    "/*".repeat(50_000),
    `[?${"(".repeat(hostileLength)}`,
    `${"..*".repeat(30_000)}`,
    `[1,${"...,".repeat(25_000)}`,
    `["a"${' + "a"'.repeat(16_000)}`,
    `{\\"${"\\".repeat(hostileLength)}`,
    '["a" x [" '.repeat(9000),
    "['{".repeat(33_000),
    `[1${" ".repeat(hostileLength)}]`,
    `"${'\\"'.repeat(hostileLength / 2)}`,
    `[1${",".repeat(hostileLength)}]`,
    "//".repeat(50_000),
    `["a" "x${",".repeat(hostileLength)}`,
    `["a" "${" ".repeat(hostileLength / 2)}x${"}".repeat(hostileLength / 2)}`,
    `["a"${"]".repeat(hostileLength / 2)}${', "b":['.repeat(6000)}`,
];

const functionNames = Object.entries(jsonPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        async (name) => {
            const call = (
                jsonPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                await expect(
                    consume(call(argumentFor(name, text)), text),
                ).resolves.toBeUndefined();
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

/** Feeds a returned stream reader, or reads a returned generator to its end. */
async function consume(result: unknown, text: string): Promise<void> {
    if (typeof result !== "object" || result === null) return;

    if ("push" in result && !Array.isArray(result)) {
        const stream = result as ReturnType<
            typeof jsonPackage.createJsonStream
        >;
        stream.push(text);
        stream.read();
    } else if (Symbol.asyncIterator in result) {
        for await (const item of result as AsyncIterable<unknown>) void item;
    }
}

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(name: string, text: string): unknown {
    const value = { [text.slice(0, 50)]: text };
    if (name === "stringifyJson") return { value, sortKeys: true };
    if (name === "hashJson" || name === "toJsonValue") return { value };
    if (name === "queryJson") return { document: value, path: `$${text}` };
    if (name === "serializeTypedJson") return value;
    if (name === "parseJsonArrayStream" || name === "parseNdjsonStream") {
        return { source: streamOf(text) };
    }
    if (name === "isJsonValue" || name === "canonicalizeJson") return value;
    if (name === "isValidJsonPatch") return [{ op: "remove", path: text }];
    if (name === "formatJsonPointer") return [text];
    if (name === "getJsonPointerValue") return { document: {}, pointer: text };
    if (name === "createJsonStream") return undefined;
    if (name === "editJsonText") {
        return { text, edits: [{ pointer: "/a", value: 1 }] };
    }
    if (name === "findJsonPointerPosition") return { text, pointer: "/0" };
    if (name === "applyJsonPatch") {
        return { document: {}, patch: [{ op: "remove", path: text }] };
    }
    if (name === "applyJsonMergePatch") return { document: {}, patch: value };
    if (name.startsWith("create")) return { before: {}, after: value };

    return text;
}

/** Returns a stream of one chunk. */
function streamOf(text: string): ReadableStream<string> {
    return new ReadableStream({
        start(controller) {
            controller.enqueue(text);
            controller.close();
        },
    });
}

it("applies a patch of many operations in time", () => {
    const keys = Array.from({ length: 20_000 }, (_, index) => `k${index}`);
    const full = Object.fromEntries(keys.map((key) => [key, 1]));
    const list = keys.map(() => 1);
    const started = performance.now();
    const added = jsonPackage.applyJsonPatch({
        document: { full: {}, list: [] },
        patch: [
            ...keys.map((key) => ({
                op: "add" as const,
                path: `/full/${key}`,
                value: 1,
            })),
            ...keys.map(() => ({
                op: "add" as const,
                path: "/list/-",
                value: 1,
            })),
        ],
    });
    expect(added).toEqual({ full, list });
    const removed = jsonPackage.applyJsonPatch({
        document: added,
        patch: keys.map((key) => ({ op: "remove", path: `/full/${key}` })),
    });
    expect(removed).toEqual({ full: {}, list });
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
});

it("keeps the large integers of a long text in time", () => {
    const started = performance.now();
    for (const text of [
        "1".repeat(hostileLength),
        `[${"12345678901234567890,".repeat(5000)}1]`,
    ]) {
        const value = jsonPackage.parseJson({
            text,
            isKeepingLargeIntegers: true,
        });
        expect(
            jsonPackage.stringifyJson({
                value,
                sortKeys: true,
                isKeepingLargeIntegers: true,
            }),
        ).toBe(text);
    }

    expect(performance.now() - started).toBeLessThan(timeLimitMs);
});

it("streams 100,000 characters in small chunks in time", () => {
    const text = JSON.stringify(
        Array.from({ length: 2000 }, (_, id) => ({ id, name: "a".repeat(30) })),
    );
    const stream = jsonPackage.createJsonStream();
    const started = performance.now();
    for (let index = 0; index < text.length; index += 20) {
        stream.push(text.slice(index, index + 20));
        stream.read();
    }

    expect(stream.read()?.complete).toBe(true);
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
});
