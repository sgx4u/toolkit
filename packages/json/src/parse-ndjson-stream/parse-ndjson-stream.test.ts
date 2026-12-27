import { describe, expect, it } from "vitest";
import { parseNdjsonStream } from "./parse-ndjson-stream.js";

describe("parseNdjsonStream", () => {
    async function* chunks(...parts: string[]) {
        yield* parts;
    }

    async function collect(source: AsyncIterable<unknown>) {
        const values = [];
        for await (const value of source) values.push(value);
        return values;
    }

    it("reads a ReadableStream split anywhere", async () => {
        const source = new ReadableStream<string>({
            start(controller) {
                controller.enqueue('{"a":1}\n{"a"');
                controller.enqueue(":2}");
                controller.close();
            },
        });

        expect(await collect(parseNdjsonStream({ source }))).toEqual([
            { a: 1 },
            { a: 2 },
        ]);
    });

    it("skips blank lines and reports bad ones", async () => {
        const bad: unknown[] = [];
        const values = await collect(
            parseNdjsonStream({
                source: chunks("1\r\n\r\nno", "pe\r\nnull\n", '{"a":'),
                onInvalidLine: (line, lineNumber) => {
                    bad.push([line, lineNumber]);
                },
            }),
        );

        expect(values).toEqual([1, null]);
        expect(bad).toEqual([
            ["nope", 3],
            ['{"a":', 5],
        ]);
    });

    it("ends with the error that a report throws, and cancels the source", async () => {
        let isCancelled = false;
        const source = new ReadableStream<string>({
            start(controller) {
                controller.enqueue("1\noops\n2\n");
            },
            cancel() {
                isCancelled = true;
            },
        });
        const values = parseNdjsonStream({
            source,
            onInvalidLine: (_line, lineNumber) => {
                throw new Error(`bad line ${lineNumber}`);
            },
        });

        expect((await values.next()).value).toBe(1);
        await expect(values.next()).rejects.toThrow("bad line 2");
        expect(isCancelled).toBe(true);
    });

    it("cancels the source when the loop ends early", async () => {
        let isCancelled = false;
        const source = new ReadableStream<string>({
            start(controller) {
                controller.enqueue("1\n2\n");
            },
            cancel() {
                isCancelled = true;
            },
        });
        for await (const value of parseNdjsonStream({ source })) {
            expect(value).toBe(1);
            break;
        }

        expect(isCancelled).toBe(true);
    });

    it("passes on the source's error", async () => {
        const source = new ReadableStream<string>({
            start(controller) {
                controller.error(new Error("lost"));
            },
        });

        await expect(collect(parseNdjsonStream({ source }))).rejects.toThrow(
            "lost",
        );
    });

    it("keeps the first line of a stream with a byte order mark", async () => {
        const source = chunks('\ufeff{"a":1}\n2');

        expect(await collect(parseNdjsonStream({ source }))).toEqual([
            { a: 1 },
            2,
        ]);
    });
});

it("goes on when an async report rejects", async () => {
    async function* source() {
        yield "oops\n1\n";
    }

    const values = [];
    for await (const value of parseNdjsonStream({
        source: source(),
        onInvalidLine: async () => {
            throw new Error("report");
        },
    })) {
        values.push(value);
    }

    expect(values).toEqual([1]);
});

it("reads chunks of UTF-8 bytes, a character split between two chunks", async () => {
    const bytes = new TextEncoder().encode('{"a":"é"}\n{"a":"😀"}\n');
    async function* source() {
        for (const byte of bytes) yield Uint8Array.of(byte);
    }
    const values = [];
    for await (const value of parseNdjsonStream({ source: source() }))
        values.push(value);

    expect(values).toEqual([{ a: "é" }, { a: "😀" }]);
});
