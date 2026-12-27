import { describe, expect, it } from "vitest";
import type { JsonErrorType } from "../find-json-error/find-json-error.type.js";
import { parseJsonArrayStream } from "./parse-json-array-stream.js";

describe("parseJsonArrayStream", () => {
    /** Reads `text` in chunks of `size`, and returns the items and errors. */
    async function read(text: string, pointer?: string, size = 1000) {
        async function* source() {
            for (let index = 0; index < text.length; index += size) {
                yield text.slice(index, index + size);
            }
        }
        const items: unknown[] = [];
        const errors: JsonErrorType[] = [];
        for await (const item of parseJsonArrayStream({
            source: source(),
            ...(pointer === undefined ? {} : { pointer }),
            onInvalidJson: (error) => errors.push(error),
        })) {
            items.push(item);
        }

        return {
            items,
            messages: errors.map((error) => error.message),
            errors,
        };
    }

    const document = JSON.stringify({
        skip: { list: [9] },
        data: [{ list: [1, "a]", null, true, -2.5, [], { b: [{}] }] }],
    });

    it.each([1, 2, 7, 1000])(
        "yields the items of a nested array in chunks of %i",
        async (size) => {
            const result = await read(document, "/data/0/list", size);

            expect(result.items).toEqual([
                1,
                "a]",
                null,
                true,
                -2.5,
                [],
                { b: [{}] },
            ]);
            expect(result.messages).toEqual([]);
        },
    );

    it("reads the whole document by default, after a byte order mark", async () => {
        expect((await read('\ufeff [1, {"__proto__": 1}] ')).items).toEqual([
            1,
            {},
        ]);
        expect((await read("[]")).items).toEqual([]);
    });

    it("matches escaped keys and pointer escapes", async () => {
        const result = await read('{"a\\/b": {"\\u0063": [3]}}', "/a~1b/c", 2);

        expect(result.items).toEqual([3]);
    });

    it("yields the whole items of a cut-off text and reports it", async () => {
        const result = await read('[{"a":1},{"a":2', "", 3);

        expect(result.items).toEqual([{ a: 1 }]);
        expect(result.messages).toEqual([
            "Expected ',' or '}', but the text ends",
        ]);
    });

    it("reports where the text stops being JSON", async () => {
        const result = await read("[1,\n2 3]", "", 2);

        expect(result.items).toEqual([1, 2]);
        expect(result.errors).toEqual([
            { message: "Expected ',' or ']'", offset: 6, line: 2, column: 3 },
        ]);
    });

    it.each([1, 3, 4, 100])(
        "counts offsets across chunks of %i after a byte order mark",
        async (size) => {
            const result = await read("\ufeff[1,\n22,x]", "", size);

            expect(result.items).toEqual([1, 22]);
            expect(result.errors).toEqual([
                { message: "Expected a value", offset: 8, line: 2, column: 4 },
            ]);
        },
    );

    it.each([
        ['{"a": 1}', "/a"],
        ['{"a": 1}', ""],
        ["[[1]]", "/1"],
        ['{"a": {"b": []}}', "/b"],
    ])("reports no array in %s at %j", async (text, pointer) => {
        const result = await read(text, pointer);

        expect(result.items).toEqual([]);
        expect(result.messages).toEqual(["No array is at the pointer"]);
    });

    it("reports a pointer that is not one", async () => {
        expect((await read("[1]", "a")).messages).toEqual([
            "The pointer is not a JSON Pointer",
        ]);
    });

    it("stops at the end of the array and cancels the source", async () => {
        let isCancelled = false;
        const source = new ReadableStream<string>({
            start(controller) {
                controller.enqueue("[1] nonsense");
            },
            cancel() {
                isCancelled = true;
            },
        });
        const items = [];
        for await (const item of parseJsonArrayStream({ source })) {
            items.push(item);
        }

        expect(items).toEqual([1]);
        expect(isCancelled).toBe(true);
    });

    it("passes on the errors of the source and of a report", async () => {
        const source = new ReadableStream<string>({
            start(controller) {
                controller.error(new Error("lost"));
            },
        });
        await expect(parseJsonArrayStream({ source }).next()).rejects.toThrow(
            "lost",
        );

        const items = parseJsonArrayStream({
            source: new ReadableStream({
                start(controller) {
                    controller.enqueue("x");
                    controller.close();
                },
            }),
            onInvalidJson: () => {
                throw new Error("bad text");
            },
        });
        await expect(items.next()).rejects.toThrow("bad text");
    });

    it("reads a long item in small chunks in time", async () => {
        const text = JSON.stringify([{ text: "a".repeat(200_000) }, 1]);
        const started = performance.now();
        const result = await read(text, "", 20);

        expect(result.items).toHaveLength(2);
        expect(performance.now() - started).toBeLessThan(2000);
    });

    it("reports an item that nests too deep to parse", async () => {
        const item = `${"[".repeat(20_000)}"\\u0061"${"]".repeat(20_000)}`;

        expect((await read(`[${item}]`)).messages).toEqual([
            "An item nests too deep to parse",
        ]);
    });
});

it("cancels the source when the pointer is bad", async () => {
    let isCancelled = false;
    const source = new ReadableStream<string>({
        cancel() {
            isCancelled = true;
        },
    });
    for await (const item of parseJsonArrayStream({
        source,
        pointer: "items",
    })) {
        void item;
    }

    expect(isCancelled).toBe(true);
});

it("does not touch another source when the pointer is bad", async () => {
    let isCancelled = false;
    const source = {
        async *[Symbol.asyncIterator]() {
            yield "[1]";
        },
        cancel() {
            isCancelled = true;
        },
    };
    const errors: string[] = [];
    for await (const item of parseJsonArrayStream({
        source,
        pointer: "items",
        onInvalidJson: ({ message }) => errors.push(message),
    })) {
        void item;
    }

    expect(errors).toEqual(["The pointer is not a JSON Pointer"]);
    expect(isCancelled).toBe(false);
});

it("reads the first of two equal keys that holds an array", async () => {
    async function* source() {
        yield '{"items": 1, "items": [2], "items": [3]}';
    }

    const items = [];
    for await (const item of parseJsonArrayStream({
        source: source(),
        pointer: "/items",
    })) {
        items.push(item);
    }

    expect(items).toEqual([2]);
});

it("ends the loop when an async report rejects", async () => {
    async function* source() {
        yield "[1, oops]";
    }

    const items = [];
    for await (const item of parseJsonArrayStream({
        source: source(),
        onInvalidJson: async () => {
            throw new Error("report");
        },
    })) {
        items.push(item);
    }

    expect(items).toEqual([1]);
});

it("reads chunks of UTF-8 bytes, a character split between two chunks", async () => {
    const bytes = new TextEncoder().encode('[{"a":"é"},{"a":"😀"}]');
    async function* source() {
        for (const byte of bytes) yield Uint8Array.of(byte);
    }
    const values = [];
    for await (const value of parseJsonArrayStream({ source: source() }))
        values.push(value);

    expect(values).toEqual([{ a: "é" }, { a: "😀" }]);
});

describe("a pointer through arrays and objects", () => {
    /** Reads the items at `pointer`, two characters at a time. */
    async function readItems(text: string, pointer: string) {
        async function* source() {
            // An empty chunk before the byte order mark changes nothing.
            yield "";
            for (let index = 0; index < text.length; index += 2) {
                yield text.slice(index, index + 2);
            }
        }
        const items: unknown[] = [];
        for await (const item of parseJsonArrayStream({
            source: source(),
            pointer,
        })) {
            items.push(item);
        }

        return items;
    }

    it.each([
        ["[[5],[1,[2,3]]]", "/1", [1, [2, 3]]],
        ["[[5],[1,[2,3]]]", "/1/1", [2, 3]],
        ["[[5],[1,[2,3]]]", "/2", []],
        ['[{"a":[1]},{"a":[2]}]', "/1/a", [2]],
        ['{"a":{"b":0},"b":[3]}', "/b", [3]],
        ['{"a":{"b":0},"b":[3]}', "/a/b", []],
        ['{"x":{"a":[0]},"a":[1]}', "/a", [1]],
        ['{"a":[5],"a":[[6]]}', "/a/0", [6]],
        ['{"a":{"c":[1]}}', "/a", []],
        ["\ufeff[1]", "", [1]],
    ])("reads %j at %j", async (text, pointer, expected) => {
        expect(await readItems(text, pointer)).toEqual(expected);
    });

    it("counts the column of an error without the byte order mark", async () => {
        const errors: JsonErrorType[] = [];
        for await (const item of parseJsonArrayStream({
            source: (async function* () {
                yield "\ufeff[1 x";
            })(),
            onInvalidJson: (error) => errors.push(error),
        })) {
            expect(item).toBe(1);
        }
        expect(errors).toEqual([
            { message: "Expected ',' or ']'", offset: 4, line: 1, column: 4 },
        ]);
    });
});

it("tells the line and column of an error over several chunks", async () => {
    const errors: JsonErrorType[] = [];
    const source = ["[1,\n", " 2", ",\n", "  x]"];
    const chunks = (async function* () {
        yield* source;
    })();
    for await (const item of parseJsonArrayStream({
        source: chunks,
        onInvalidJson: (error) => errors.push(error),
    })) {
        void item;
    }

    expect(errors).toEqual([
        { message: "Expected a value", offset: 10, line: 3, column: 3 },
    ]);
});

it("takes no array under the same key of another parent", async () => {
    const text = '{"a": {"b": 1}, "z": {"b": [1]}}';
    const items: unknown[] = [];
    const source = new Response(text).body!;
    for await (const item of parseJsonArrayStream({
        source,
        pointer: "/a/b",
    })) {
        items.push(item);
    }

    expect(items).toEqual([]);
});
