import { describe, expect, it } from "vitest";
import { truncateJsonToTokens } from "./truncate-json-to-tokens.js";
import type { JsonValueType } from "../chunk-json/chunk-json.type.js";

const countChars = (text: string): number => text.length;

describe("truncateJsonToTokens", () => {
    it("returns JSON that fits unchanged", () => {
        const value = { a: 1, b: [true, null] };

        expect(
            truncateJsonToTokens({
                value,
                maxTokens: 40,
                countTokens: countChars,
            }),
        ).toEqual({
            json: JSON.stringify(value),
            truncated: false,
            tokenCount: JSON.stringify(value).length,
        });
    });

    it("cuts a long string and says how much was left out", () => {
        const result = truncateJsonToTokens({
            value: { text: "abcdefghijklmnopqrstuvwxyz0123456789" },
            maxTokens: 40,
            countTokens: countChars,
        });

        expect(result.truncated).toBe(true);
        expect(result.tokenCount).toBeLessThanOrEqual(40);
        const parsed = JSON.parse(result.json) as { text: string };
        expect(parsed.text).toMatch(/more characters\)$/);
        expect(parsed.text.startsWith("abc")).toBe(true);
    });

    it("cuts a long array and keeps early items", () => {
        const result = truncateJsonToTokens({
            value: { items: ["one", "two", "three", "four", "five"] },
            maxTokens: 42,
            countTokens: countChars,
        });

        expect(result.truncated).toBe(true);
        const parsed = JSON.parse(result.json) as { items: string[] };
        expect(parsed.items[0]).toBe("one");
        expect(parsed.items.at(-1)).toMatch(/more items\)$/);
        expect(result.tokenCount).toBeLessThanOrEqual(42);
    });

    it("keeps object keys and nested structure", () => {
        const result = truncateJsonToTokens({
            value: { user: { name: "Ada Lovelace", city: "London" } },
            maxTokens: 48,
            countTokens: countChars,
        });
        const parsed = JSON.parse(result.json) as {
            user: { name: string; city: string };
        };

        expect(parsed.user).toHaveProperty("name");
        expect(parsed.user).toHaveProperty("city");
        expect(result.tokenCount).toBeLessThanOrEqual(48);
    });

    it("drops a key whose value is undefined, as JSON.stringify does", () => {
        const result = truncateJsonToTokens({
            value: { a: 1, b: undefined } as unknown as JsonValueType,
            maxTokens: 20,
            countTokens: countChars,
        });

        expect(result.json).toBe('{"a":1}');
    });

    it("throws when the smallest form does not fit", () => {
        expect(() =>
            truncateJsonToTokens({
                value: { n: 123456 },
                maxTokens: 2,
                countTokens: countChars,
            }),
        ).toThrow(
            new RangeError(
                "truncateJsonToTokens: maxTokens must be at least the token count of the smallest JSON form, received 2",
            ),
        );
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() => truncateJsonToTokens({ value: 1, maxTokens: 0 })).toThrow(
            new RangeError(
                "truncateJsonToTokens: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("stays within the limit and is deterministic on random values", () => {
        for (let seed = 1; seed <= 30; seed += 1) {
            const value = randomValue(seed);
            const maxTokens = 30 + (seed % 20);
            let first;
            try {
                first = truncateJsonToTokens({
                    value,
                    maxTokens,
                    countTokens: countChars,
                });
            } catch (error) {
                expect(error).toBeInstanceOf(RangeError);
                continue;
            }
            const second = truncateJsonToTokens({
                value,
                maxTokens,
                countTokens: countChars,
            });
            expect(first).toEqual(second);
            expect(first.tokenCount).toBeLessThanOrEqual(maxTokens);
            JSON.parse(first.json);
        }
    });

    it("does not call countTokens a wildly large number of times on a 1 MB value", () => {
        const value = { blob: "x".repeat(1_000_000), items: [1, 2, 3] };
        let calls = 0;
        const counting = (text: string): number => {
            calls += 1;

            return text.length;
        };
        const result = truncateJsonToTokens({
            value,
            maxTokens: 200,
            countTokens: counting,
        });

        expect(result.tokenCount).toBeLessThanOrEqual(200);
        expect(calls).toBeLessThan(80);
        JSON.parse(result.json);
    });

    it("keeps whole early records of a long list instead of emptying every string", () => {
        const { json } = truncateJsonToTokens({
            value: Array.from({ length: 500 }, (_, id) => ({
                id,
                name: `Name ${id}`,
            })),
            maxTokens: 120,
            countTokens: (text) => text.length,
        });

        expect(JSON.parse(json).slice(0, 2)).toEqual([
            { id: 0, name: "Name 0" },
            { id: 1, name: "Name 1" },
        ]);
        expect(json).toMatch(/… \(\d+ more items\)"\]$/);
    });

    it("keeps the first record with cut strings when no record fits whole", () => {
        const record = Object.fromEntries(
            Array.from({ length: 20 }, (_, index) => [
                `field_${index}`,
                "x".repeat(100),
            ]),
        );
        const { json, tokenCount } = truncateJsonToTokens({
            value: [record, record, record],
            maxTokens: 300,
        });
        const [first, note] = JSON.parse(json) as [object, string];

        expect(Object.keys(first)).toEqual(Object.keys(record));
        expect(note).toBe("… (2 more items)");
        expect(tokenCount).toBeLessThanOrEqual(300);
    });

    it("does not let a string it dropped keep later items out", () => {
        const { json } = truncateJsonToTokens({
            value: [[271, "s".repeat(10), "s".repeat(70), 199]],
            maxTokens: 89,
            countTokens: countChars,
        });

        expect(json).toBe(
            `[[271,"${"s".repeat(10)}","${"s".repeat(40)}… (30 more characters)",199]]`,
        );
    });

    it("gives what the items leave to longer strings", () => {
        const { tokenCount } = truncateJsonToTokens({
            value: ["ss", "s".repeat(70), []],
            maxTokens: 61,
            countTokens: countChars,
        });

        expect(tokenCount).toBe(61);
    });

    it("does not cut inside a surrogate pair", () => {
        for (let maxTokens = 40; maxTokens < 60; maxTokens += 1) {
            const { json } = truncateJsonToTokens({
                value: "😀".repeat(100),
                maxTokens,
                countTokens: (text) => text.length,
            });

            expect(json).not.toContain("\\ud83d");
        }
    });

    it("keeps a key named __proto__", () => {
        const { json } = truncateJsonToTokens({
            value: JSON.parse(`{"__proto__":"${"x".repeat(200)}"}`),
            maxTokens: 60,
            countTokens: (text) => text.length,
        });

        expect(json).toMatch(/^\{"__proto__":"x+… /);
    });

    it("leaves an array whole when the note would be longer", () => {
        const value = {
            a: [1],
            b: [2],
            c: [3],
            d: [4],
            note: "x".repeat(300),
        };
        const { json, tokenCount } = truncateJsonToTokens({
            value,
            maxTokens: 80,
            countTokens: (text) => text.length,
        });

        expect(tokenCount).toBeLessThanOrEqual(80);
        expect(JSON.parse(json)).toMatchObject({ a: [1], b: [2] });
    });

    it("keeps short strings whole when the note would count more", () => {
        const value: Record<string, string> = { log: "x".repeat(8000) };
        for (let index = 0; index < 100; index += 1) {
            value[`key${index}`] = "open the settings panel";
        }
        const { json, tokenCount } = truncateJsonToTokens({
            value,
            maxTokens: 1129,
        });
        expect(tokenCount).toBeLessThanOrEqual(1129);
        expect(JSON.parse(json)).toEqual({
            ...value,
            log: "… (8000 more characters)",
        });
    });
});

/** Builds a nested JSON value from a seed. */
function randomValue(seed: number): JsonValueType {
    let state = seed;
    const next = (): number => {
        state = (state * 1664525 + 1013904223) >>> 0;

        return state;
    };

    return {
        title: "t".repeat(5 + (next() % 40)),
        items: Array.from({ length: 2 + (next() % 8) }, (_, index) =>
            index % 2 === 0 ? next() % 100 : "w".repeat(next() % 12),
        ),
        nested: { ok: true, note: "n".repeat(next() % 20) },
    };
}
