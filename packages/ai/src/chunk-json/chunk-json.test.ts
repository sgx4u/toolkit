import { describe, expect, it } from "vitest";
import type { CountTokensType } from "../types/chunk.type.js";
import { chunkJson } from "./chunk-json.js";
import type { JsonValueType } from "./chunk-json.type.js";

const countChars: CountTokensType = (text) => text.length;

describe("chunkJson", () => {
    it("returns a value that fits as one chunk", () => {
        const value = { a: 1, b: 2 };
        const chunks = chunkJson({
            value,
            maxTokens: 40,
            countTokens: countChars,
        });

        expect(chunks).toHaveLength(1);
        expect(JSON.parse(chunks[0]!.text)).toEqual(value);
    });

    it("splits an object between keys and keeps the path", () => {
        const chunks = chunkJson({
            value: { user: { name: "Ada", city: "Paris" } },
            maxTokens: 24,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            const parsed = JSON.parse(chunk.text) as {
                user: Record<string, string>;
            };
            expect(parsed.user).toBeTypeOf("object");
            expect(chunk.tokenCount).toBeLessThanOrEqual(24);
        }
    });

    it("splits an array between items and does not keep the index", () => {
        const chunks = chunkJson({
            value: { items: ["alpha", "beta", "gamma"] },
            maxTokens: 22,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        const items = chunks.flatMap((chunk) => {
            const parsed = JSON.parse(chunk.text) as { items: string[] };
            return parsed.items;
        });
        expect(items).toEqual(["alpha", "beta", "gamma"]);
        expect(chunks[0]!.text.includes('"0"')).toBe(false);
    });

    it("splits a long string only as a last resort", () => {
        const chunks = chunkJson({
            value: { text: "abcdefghij" },
            maxTokens: 16,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        const joined = chunks
            .map((chunk) => (JSON.parse(chunk.text) as { text: string }).text)
            .join("");
        expect(joined).toBe("abcdefghij");
    });

    it("splits an array item that does not fit alone", () => {
        const chunks = chunkJson({
            value: [{ name: "Ada Lovelace", city: "London" }],
            maxTokens: 20,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.tokenCount).toBeLessThanOrEqual(20);
            JSON.parse(chunk.text);
        }
    });

    it("splits a root array and a nested array path", () => {
        const chunks = chunkJson({
            value: [
                ["one", "two", "three"],
                ["four", "five"],
            ],
            maxTokens: 16,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) JSON.parse(chunk.text);
    });

    it("throws when a number with its path does not fit", () => {
        expect(() =>
            chunkJson({
                value: { n: 123456 },
                maxTokens: 4,
                countTokens: countChars,
            }),
        ).toThrow(RangeError);
    });

    it("marks keys, items and string parts with start and end", () => {
        const value = { a: "b", b: ["x", "y"], c: 'q"\n rs' };
        const source = JSON.stringify(value);
        const chunks = chunkJson({
            value,
            maxTokens: 12,
            countTokens: countChars,
        });

        expect(
            chunks.map((chunk) => [
                chunk.text,
                source.slice(chunk.start, chunk.end),
            ]),
        ).toEqual([
            ['{"a":"b"}', '"a":"b"'],
            ['{"b":["x"]}', '"x"'],
            ['{"b":["y"]}', '"y"'],
            ['{"c":"q"}', "q"],
            [String.raw`{"c":"\"\n"}`, String.raw`\"\n`],
            ['{"c":" rs"}', " rs"],
        ]);
    });

    it("keeps a __proto__ key", () => {
        const chunks = chunkJson({
            value: JSON.parse('{"__proto__":{"x":1},"b":2}') as JsonValueType,
            maxTokens: 21,
            countTokens: countChars,
        });

        expect(chunks.map((chunk) => chunk.text)).toEqual([
            '{"__proto__":{"x":1}}',
            '{"b":2}',
        ]);
    });

    it("throws when an empty array with its path does not fit", () => {
        expect(() =>
            chunkJson({
                value: { list: [] },
                maxTokens: 5,
                countTokens: countChars,
            }),
        ).toThrow(
            new RangeError(
                "chunkJson: maxTokens must be at least the token count of a value with its path, received 5",
            ),
        );
    });

    it("throws a RangeError for a bad maxTokens", () => {
        expect(() => chunkJson({ value: 1, maxTokens: 0 })).toThrow(
            new RangeError(
                "chunkJson: maxTokens must be a positive integer, received 0",
            ),
        );
    });

    it("splits a long object", () => {
        const value: Record<string, number> = {};
        for (let index = 0; index < 50; index += 1) value[`k${index}`] = index;
        const chunks = chunkJson({
            value,
            maxTokens: 40,
            countTokens: countChars,
        });

        expect(chunks.length).toBeGreaterThan(1);
        const merged: Record<string, number> = {};
        for (const chunk of chunks) {
            Object.assign(
                merged,
                JSON.parse(chunk.text) as Record<string, number>,
            );
            expect(chunk.tokenCount).toBeLessThanOrEqual(40);
        }
        expect(merged).toEqual(value);
    });

    it.each([" ", "   ", "\n \n", "a      b", "word        "])(
        "keeps every space of %j",
        (text) => {
            for (let maxTokens = 10; maxTokens < 30; maxTokens += 1) {
                const chunks = chunkJson({
                    value: { a: text },
                    maxTokens,
                    countTokens: countChars,
                });
                const pieces = chunks.map(
                    (chunk) => (JSON.parse(chunk.text) as { a: string }).a,
                );

                expect(pieces.join("")).toBe(text);
                for (const { tokenCount } of chunks) {
                    expect(tokenCount).toBeLessThanOrEqual(maxTokens);
                }
            }
        },
    );

    it("throws a RangeError for an empty string that does not fit", () => {
        expect(() => chunkJson({ value: { a: "" }, maxTokens: 2 })).toThrow(
            new RangeError(
                "chunkJson: maxTokens must be at least the token count of a value with its path, received 2",
            ),
        );
        expect(chunkJson({ value: { a: "" }, maxTokens: 3 })).toHaveLength(1);
    });

    it("accepts a value typed as an interface, with an undefined key", () => {
        // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
        interface UserType {
            name: string;
            nickname?: string | undefined;
        }
        const user: UserType = { name: "Ada", nickname: undefined };

        expect(chunkJson({ value: user })[0]!.text).toBe('{"name":"Ada"}');
    });
});

describe("chunkJson with a locale the engine does not accept", () => {
    it("throws a RangeError when a text has to be cut", () => {
        expect(() =>
            chunkJson({
                value: "one two three four five six",
                maxTokens: 10,
                locale: "not a tag",
                countTokens: (text) => text.length,
            }),
        ).toThrow(RangeError);
    });
});
