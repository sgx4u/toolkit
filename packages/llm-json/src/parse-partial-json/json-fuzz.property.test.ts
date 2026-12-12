import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
    createLlmJson,
    extractJson,
    parseLlmJson,
    parsePartialJson,
    repairJson,
} from "../index.js";
import { createJsonStream, parseNdjsonStream } from "../stream.js";

/** Fixed seed so a passing local run and CI see the same inputs. */
const propertySeed = 20_261_203;

const fuzzRuns = 200;
const streamRuns = 80;

const jsonValue = fc.jsonValue({ maxDepth: 4 });
const jsonText = fc.json({ maxDepth: 4 });
const whitespace = fc.constantFrom("", " ", "  ", "\n", "\t", " \n\t ");
const indent = fc.constantFrom(undefined, 2, 4, "\t");

async function collect<Value>(source: AsyncIterable<Value>): Promise<Value[]> {
    const values: Value[] = [];
    for await (const value of source) values.push(value);
    return values;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Own-property, Object.is equality, so `-0` and `"__proto__"` are visible. */
function jsonDeepEqual(left: unknown, right: unknown): boolean {
    if (Object.is(left, right)) return true;
    if (Array.isArray(left) && Array.isArray(right)) {
        if (left.length !== right.length) return false;
        return left.every((item, index) => jsonDeepEqual(item, right[index]));
    }
    if (isRecord(left) && isRecord(right)) {
        const leftKeys = Object.getOwnPropertyNames(left);
        const rightKeys = Object.getOwnPropertyNames(right);
        if (leftKeys.length !== rightKeys.length) return false;
        return leftKeys.every(
            (key) =>
                Object.hasOwn(right, key) &&
                jsonDeepEqual(left[key], right[key]),
        );
    }
    return false;
}

/** True when `next` only adds keys, elements, or string characters. */
function isExtension(previous: unknown, next: unknown): boolean {
    if (typeof previous === "string" && typeof next === "string") {
        return next.startsWith(previous);
    }
    if (Array.isArray(previous) && Array.isArray(next)) {
        if (previous.length > next.length) return false;
        return previous.every((item, index) => isExtension(item, next[index]));
    }
    if (isRecord(previous) && isRecord(next)) {
        return Object.keys(previous).every(
            (key) =>
                Object.hasOwn(next, key) &&
                isExtension(previous[key], next[key]),
        );
    }
    return Object.is(previous, next);
}

function splitText(text: string, widths: readonly number[]): string[] {
    const chunks: string[] = [];
    let index = 0;
    for (const width of widths) {
        if (index >= text.length) break;
        const size = Math.max(1, width);
        chunks.push(text.slice(index, index + size));
        index += size;
    }
    if (index < text.length) chunks.push(text.slice(index));
    if (chunks.length === 0) chunks.push(text);
    return chunks;
}

function splitBytes(
    bytes: Uint8Array,
    widths: readonly number[],
): Uint8Array[] {
    const chunks: Uint8Array[] = [];
    let index = 0;
    for (const width of widths) {
        if (index >= bytes.length) break;
        const size = Math.max(1, width);
        chunks.push(bytes.subarray(index, index + size));
        index += size;
    }
    if (index < bytes.length) chunks.push(bytes.subarray(index));
    if (chunks.length === 0) chunks.push(bytes);
    return chunks;
}

function mutateText(text: string, salt: number, mode: 0 | 1 | 2 | 3): string {
    if (text.length === 0) return mode === 2 ? "x" : text;
    const at = Math.abs(salt) % text.length;
    if (mode === 0) return text.slice(0, at);
    if (mode === 1) return text.slice(0, at) + text.slice(at + 1);
    if (mode === 2) {
        return text.slice(0, at) + "*" + text.slice(at);
    }
    const code = 32 + (Math.abs(salt * 7) % 95);
    return text.slice(0, at) + String.fromCharCode(code) + text.slice(at + 1);
}

describe("large JSON fuzz", () => {
    it("matches JSON.parse for valid, pretty, and padded JSON", () => {
        fc.assert(
            fc.property(
                jsonValue,
                whitespace,
                whitespace,
                indent,
                (value, leading, trailing, space) => {
                    const serialized = JSON.stringify(value, null, space);
                    if (serialized === undefined) return;
                    const text = `${leading}${serialized}${trailing}`;
                    const expected = JSON.parse(text);

                    const parsed = parsePartialJson(text);
                    expect(parsed?.complete).toBe(true);
                    expect(jsonDeepEqual(parsed?.value, expected)).toBe(true);
                    expect(parsed).not.toHaveProperty("truncatedAt");

                    const repaired = repairJson(text);
                    expect(repaired).toBeDefined();
                    expect(
                        jsonDeepEqual(JSON.parse(repaired ?? ""), expected),
                    ).toBe(true);

                    if (
                        serialized.startsWith("{") ||
                        serialized.startsWith("[")
                    ) {
                        const extracted = extractJson(text);
                        expect(extracted).toBeDefined();
                        expect(
                            jsonDeepEqual(
                                JSON.parse(extracted ?? ""),
                                expected,
                            ),
                        ).toBe(true);
                    }
                },
            ),
            { numRuns: fuzzRuns, seed: propertySeed },
        );
    });

    it("matches JSON.parse for fc.json text, including __proto__ keys", () => {
        fc.assert(
            fc.property(jsonText, (text) => {
                const expected = JSON.parse(text);
                const parsed = parsePartialJson(text);
                expect(parsed?.complete).toBe(true);
                expect(jsonDeepEqual(parsed?.value, expected)).toBe(true);
                if (Array.isArray(parsed?.value)) {
                    expect(Object.getPrototypeOf(parsed.value)).toBe(
                        Array.prototype,
                    );
                } else if (
                    parsed?.value !== null &&
                    typeof parsed?.value === "object"
                ) {
                    expect(Object.getPrototypeOf(parsed.value)).toBe(
                        Object.prototype,
                    );
                }
            }),
            { numRuns: fuzzRuns, seed: propertySeed },
        );
    });

    it("agrees across parseLlmJson and createLlmJson for valid JSON", async () => {
        const parser = createLlmJson();
        await fc.assert(
            fc.asyncProperty(jsonValue, async (value) => {
                const text = JSON.stringify(value);
                const expected = JSON.parse(text);
                const direct = await parseLlmJson({ text });
                const viaFactory = await parser.parseLlmJson({ text });
                expect(direct?.complete).toBe(true);
                expect(viaFactory?.complete).toBe(true);
                expect(jsonDeepEqual(direct?.value, expected)).toBe(true);
                expect(jsonDeepEqual(viaFactory?.value, expected)).toBe(true);
                expect(direct?.issues).toEqual([]);
                expect(viaFactory?.issues).toEqual([]);
            }),
            { numRuns: fuzzRuns, seed: propertySeed },
        );
    });

    it("never throws an unexpected error for arbitrary, truncated, or mutated text", async () => {
        const parser = createLlmJson();
        await fc.assert(
            fc.asyncProperty(
                fc.oneof(
                    fc.string({ maxLength: 80 }),
                    jsonText,
                    fc
                        .tuple(
                            jsonText,
                            fc.integer({ min: 0, max: 10_000 }),
                            fc.integer({ min: 0, max: 3 }),
                        )
                        .map(([text, salt, mode]) =>
                            mutateText(text, salt, mode as 0 | 1 | 2 | 3),
                        ),
                    jsonText.map((text) =>
                        text.slice(0, Math.ceil(text.length / 2)),
                    ),
                ),
                async (text) => {
                    extractJson(text);
                    repairJson(text);
                    parsePartialJson(text);
                    await parseLlmJson({ text });
                    await parser.parseLlmJson({ text });
                },
            ),
            { numRuns: fuzzRuns, seed: propertySeed },
        );
    });

    it("returns valid JSON whenever repairJson claims success", () => {
        fc.assert(
            fc.property(
                fc.oneof(
                    fc.string({ maxLength: 80 }),
                    jsonText,
                    fc
                        .tuple(
                            jsonText,
                            fc.integer({ min: 0, max: 10_000 }),
                            fc.integer({ min: 0, max: 3 }),
                        )
                        .map(([text, salt, mode]) =>
                            mutateText(text, salt, mode as 0 | 1 | 2 | 3),
                        ),
                ),
                (text) => {
                    const repaired = repairJson(text);
                    if (repaired === undefined) return;
                    const parsed = JSON.parse(repaired);
                    expect(parsePartialJson(repaired)?.complete).toBe(true);
                    expect(
                        jsonDeepEqual(
                            parsePartialJson(repaired)?.value,
                            parsed,
                        ),
                    ).toBe(true);
                },
            ),
            { numRuns: fuzzRuns, seed: propertySeed },
        );
    });

    it("keeps a truncated prefix of valid JSON consistent with the documented partial rules", () => {
        fc.assert(
            fc.property(
                jsonValue,
                fc.integer({ min: 0, max: 10_000 }),
                (value, salt) => {
                    const text = JSON.stringify(value);
                    const expected = JSON.parse(text);
                    const end =
                        text.length === 0
                            ? 0
                            : Math.abs(salt) % (text.length + 1);
                    const prefix = text.slice(0, end);
                    const parsed = parsePartialJson(prefix);
                    if (prefix.trim().length === 0) {
                        expect(parsed).toBeUndefined();
                        return;
                    }
                    if (parsed === undefined) return;
                    if (parsed.complete) {
                        expect(
                            jsonDeepEqual(parsed.value, JSON.parse(prefix)),
                        ).toBe(true);
                        expect(parsed).not.toHaveProperty("truncatedAt");
                    } else {
                        expect(typeof parsed.truncatedAt).toBe("string");
                        expect(isExtension(parsed.value, expected)).toBe(true);
                    }
                },
            ),
            { numRuns: fuzzRuns, seed: propertySeed },
        );
    });

    it("matches a one-shot parse however string or UTF-8 chunks are split", async () => {
        await fc.assert(
            fc.asyncProperty(
                jsonValue,
                fc.array(fc.integer({ min: 1, max: 8 }), { maxLength: 24 }),
                fc.boolean(),
                async (value, widths, asBytes) => {
                    const text = JSON.stringify(value);
                    const expected = JSON.parse(text);
                    const parsed = parsePartialJson(text);
                    const source = asBytes
                        ? splitBytes(new TextEncoder().encode(text), widths)
                        : splitText(text, widths);
                    async function* chunks() {
                        for (const chunk of source) yield chunk;
                    }
                    const updates = await collect(
                        createJsonStream().read(chunks()),
                    );
                    expect(updates.at(-1)?.complete).toBe(true);
                    expect(jsonDeepEqual(updates.at(-1)?.value, expected)).toBe(
                        true,
                    );
                    expect(
                        jsonDeepEqual(updates.at(-1)?.value, parsed?.value),
                    ).toBe(true);
                },
            ),
            { numRuns: streamRuns, seed: propertySeed },
        );
    });

    it("matches parsePartialJson for a truncated stream, including mid-UTF-8 splits", async () => {
        await fc.assert(
            fc.asyncProperty(
                jsonValue,
                fc.integer({ min: 0, max: 10_000 }),
                fc.array(fc.integer({ min: 1, max: 6 }), { maxLength: 20 }),
                async (value, salt, widths) => {
                    const text = JSON.stringify(value);
                    const end =
                        text.length === 0
                            ? 0
                            : 1 + (Math.abs(salt) % text.length);
                    const prefix = text.slice(0, end);
                    const parsed = parsePartialJson(prefix);
                    const source = splitBytes(
                        new TextEncoder().encode(prefix),
                        widths,
                    );
                    async function* chunks() {
                        for (const chunk of source) yield chunk;
                    }
                    const updates = await collect(
                        createJsonStream().read(chunks()),
                    );
                    if (parsed === undefined) {
                        expect(updates.at(-1)?.complete ?? false).toBe(false);
                        return;
                    }
                    if (parsed.complete) {
                        expect(updates.at(-1)?.complete).toBe(true);
                        expect(
                            jsonDeepEqual(updates.at(-1)?.value, parsed.value),
                        ).toBe(true);
                        return;
                    }
                    const last = updates.at(-1);
                    if (last === undefined) return;
                    expect(last.complete).toBe(false);
                    expect(jsonDeepEqual(last.value, parsed.value)).toBe(true);
                },
            ),
            { numRuns: streamRuns, seed: propertySeed },
        );
    });

    it("parses each complete NDJSON line the same way however the bytes split", async () => {
        await fc.assert(
            fc.asyncProperty(
                fc.array(jsonValue, { minLength: 1, maxLength: 4 }),
                fc.array(fc.integer({ min: 1, max: 7 }), { maxLength: 24 }),
                async (values, widths) => {
                    const text = values
                        .map((value) => JSON.stringify(value))
                        .join("\n");
                    const source = splitBytes(
                        new TextEncoder().encode(`${text}\n`),
                        widths,
                    );
                    async function* chunks() {
                        for (const chunk of source) yield chunk;
                    }
                    const items = await collect(
                        parseNdjsonStream({ source: chunks() }),
                    );
                    const complete = items.filter((item) => item.complete);
                    expect(complete.length).toBe(values.length);
                    complete.forEach((item, index) => {
                        expect(
                            jsonDeepEqual(
                                item.value,
                                JSON.parse(JSON.stringify(values[index])),
                            ),
                        ).toBe(true);
                    });
                },
            ),
            { numRuns: streamRuns, seed: propertySeed },
        );
    });
});
