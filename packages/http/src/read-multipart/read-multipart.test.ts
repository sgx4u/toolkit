// eslint-disable-next-line no-restricted-imports -- a Node stream as a source
import { Readable } from "node:stream";
import { describe, expect, it } from "vitest";
import { MultipartError, readMultipart } from "../index.js";
import type {
    MultipartErrorDetailsType,
    MultipartPartType,
    ReadMultipartArgumentsType,
} from "../index.js";

const contentType = "multipart/form-data; boundary=b";
const encoder = new TextEncoder();

/** A body of parts, each its header lines, an empty line and its content. */
function body(...parts: string[]): Uint8Array {
    return encoder.encode(
        parts.map((part) => `--b\r\n${part}\r\n`).join("") + "--b--\r\n",
    );
}

/** One part with a `form-data` disposition of the given parameters. */
function part(
    parameters: string,
    content = "",
    headers: string[] = [],
): string {
    return [
        `Content-Disposition: form-data; ${parameters}`,
        ...headers,
        "",
        content,
    ].join("\r\n");
}

/** A part as plain data, with the text of a file. */
async function plain(value: MultipartPartType) {
    if (value.type === "field") {
        return { name: value.name, value: value.value };
    }

    return {
        name: value.name,
        filename: value.filename,
        text: await new Response(value.stream).text(),
    };
}

/** Every part of a body as plain data. */
async function readAll(
    source: Uint8Array | Iterable<Uint8Array>,
    options: Partial<ReadMultipartArgumentsType> = {},
) {
    const parts = [];
    for await (const value of readMultipart({
        contentType,
        ...options,
        source,
    } as ReadMultipartArgumentsType)) {
        parts.push(await plain(value));
    }

    return parts;
}

/** The details of the `MultipartError` a reading rejects with. */
async function detailsOf(
    reading: Promise<unknown>,
): Promise<MultipartErrorDetailsType> {
    const error = await reading.then(
        () => undefined,
        (reason: unknown) => reason,
    );
    if (!MultipartError.is(error)) throw new Error(`got ${String(error)}`);

    return error.details;
}

/** The bytes one at a time. */
function bytesOf(bytes: Uint8Array): Uint8Array[] {
    return Array.from(bytes, (byte) => Uint8Array.of(byte));
}

/** A stream that counts its pulls and tells whether it was cancelled. */
function countedStream(chunks: Uint8Array[]) {
    const state = { pulls: 0, isCancelled: false };
    let index = 0;
    const stream = new ReadableStream<Uint8Array>(
        {
            pull(controller) {
                state.pulls += 1;
                const chunk = chunks[index++];
                if (chunk) controller.enqueue(chunk);
                else controller.close();
            },
            cancel() {
                state.isCancelled = true;
            },
        },
        { highWaterMark: 0 },
    );

    return { stream, state };
}

const two = body(
    part('name="f"; filename="a.txt"', "0123456789"),
    part('name="t"', "after"),
);

describe("readMultipart", () => {
    it("reads fields and files in order, keeping repeated names", async () => {
        const source = body(
            part('name="a"', "1"),
            part('name="f"; filename="x.bin"', "xyz"),
            part('name="a"', "2"),
        );

        expect(await readAll(source)).toEqual([
            { name: "a", value: "1" },
            { name: "f", filename: "x.bin", text: "xyz" },
            { name: "a", value: "2" },
        ]);
    });

    it("gives the type and headers of a part", async () => {
        const source = body(
            part('name="a"', "{}", [
                "Content-Type: Application/JSON; charset=utf-8",
                "X-Note: one",
                "x-note: two",
                "__proto__: safe",
            ]),
        );
        const { value } = await readMultipart({ source, contentType }).next();

        expect(value?.mimeType).toBe("application/json");
        expect(Object.entries(value!.headers)).toEqual([
            ["content-disposition", 'form-data; name="a"'],
            ["content-type", "Application/JSON; charset=utf-8"],
            ["x-note", "one"],
            ["__proto__", "safe"],
        ]);
    });

    it("reads a Request, a Response, a stream and a plain header record", async () => {
        const headers = { "Content-Type": contentType };
        const sources = [
            new Response(two, { headers }),
            new Request("https://example.com", {
                method: "POST",
                body: two,
                headers,
            }),
            { headers, body: two },
            { headers: { "content-type": [contentType] }, body: [two] },
        ];
        for (const source of sources) {
            const names = [];
            for await (const value of readMultipart({ source })) {
                names.push(value.name);
            }
            expect(names).toEqual(["f", "t"]);
        }
        const stream = new Response(two).body!;

        expect(
            (await readMultipart({ source: stream, contentType }).next()).done,
        ).toBe(false);
    });

    it("decodes a field by its charset and keeps a BOM and line ends", async () => {
        const source = new Uint8Array([
            ...encoder.encode(
                '--b\r\nContent-Disposition: form-data; name="a"\r\nContent-Type: text/plain; charset=latin1\r\n\r\n',
            ),
            0xe9,
            ...encoder.encode(
                '\r\n--b\r\nContent-Disposition: form-data; name="b"\r\n\r\n\uFEFFx\ny\r\n\r\n--b--',
            ),
        ]);

        expect(await readAll(source)).toEqual([
            { name: "a", value: "é" },
            { name: "b", value: "\uFEFFx\ny\r\n" },
        ]);
    });

    it("reads a field with an empty charset as UTF-8", async () => {
        const source = body(
            part('name="a"', "é", ["Content-Type: text/plain; charset="]),
        );

        expect(await readAll(source)).toEqual([{ name: "a", value: "é" }]);
    });

    it("reads bytes of a field that are not text as U+FFFD", async () => {
        const source = body(part('name="a"', "x"));
        source[source.indexOf("x".charCodeAt(0))] = 0xff;

        expect(await readAll(source)).toEqual([{ name: "a", value: "\uFFFD" }]);
    });

    it.each([
        ['filename="a%22b.txt"', 'a"b.txt'],
        ['filename="a\\"b.txt"', 'a"b.txt'],
        ['filename="C:\\new\\t.txt"', "C:\\new\\t.txt"],
        ['filename="a\\\\b"', "a\\b"],
        ['filename="100%25.txt"', "100%25.txt"],
        ['filename="%0D%0A%0a"', "\r\n%0a"],
        ['filename="é;=.txt"', "é;=.txt"],
        ['filename="a\\"', "a\\"],
        ['filename="a\\";b"', 'a";b'],
        ['filename="a\\""', 'a"'],
        ['filename=plain.txt; x="y"', "plain.txt"],
        ["filename*=UTF-8''%E2%82%AC.txt", "€.txt"],
        ["filename=\"a\"; filename*=UTF-8''b%20c", "b c"],
        ["filename*=UTF-8''b; filename=\"a\"", "b"],
        ['filename="a"; filename*=bad', "a"],
        ["filename=\"a\"; filename*=UTF-8''", "a"],
        ["filename*=UTF-8''", ""],
        ['filename="a.txt" \t; ;', "a.txt"],
        ["filename=a.txt;", "a.txt"],
        ["filename*=UTF-8''%FF", ""],
        ['filename="x; name=y; filename=z"', "x; name=y; filename=z"],
        ['filename= \t"a.txt"', "a.txt"],
        ['filename="a" ; filename*="UTF-8\'\'b" ', "b"],
        ['flag; filename="first"; filename="second"', "first"],
        ['filename="/etc/passwd"', "/etc/passwd"],
    ])("reads the file name of %s", async (parameters, filename) => {
        const source = body(part(`name="f"; ${parameters}`, "x"));

        expect(await readAll(source)).toEqual([
            { name: "f", filename, text: "x" },
        ]);
    });

    it("reads a last backslash of a field name before the file name", async () => {
        const source = body(part('name="a\\"; filename="b\\"', "x"));

        expect(await readAll(source)).toEqual([
            { name: "a\\", filename: "b\\", text: "x" },
        ]);
    });

    it("takes application/octet-stream as a file", async () => {
        const source = body(
            part('name="f"', "", ["Content-Type: application/octet-stream"]),
        );

        expect(await readAll(source)).toEqual([
            { name: "f", filename: "", text: "" },
        ]);
    });

    it("says what type a part claims", async () => {
        const source = body(
            part('name="a"', "", ["Content-Type: nonsense"]),
            part('name="b"', "", ["Content-Type:"]),
        );
        const types = [];
        for await (const value of readMultipart({ source, contentType })) {
            types.push([value.type, value.mimeType]);
        }

        expect(types).toEqual([
            ["field", "application/octet-stream"],
            ["field", "text/plain"],
        ]);
    });

    it("leaves out an empty file input and counts it", async () => {
        const empty = part('name="f"; filename=""', "", [
            "Content-Type: application/octet-stream",
        ]);
        const source = body(empty, part('name="a"', "1"));

        expect(await readAll(source)).toEqual([{ name: "a", value: "1" }]);
        expect(
            await detailsOf(readAll(source, { maximumParts: 1 })),
        ).toMatchObject({ limit: "maximumParts" });
        expect(await readAll(body(part('name="f"; filename=""', "x")))).toEqual(
            [{ name: "f", filename: "", text: "x" }],
        );
    });

    it.each([
        ["a preamble and an epilogue", "pre\r\n--b\r\n", "\r\n--b--\r\nepi"],
        ["spaces after a delimiter", "--b \t \r\n", "\r\n--b--"],
        ["a preamble with a near delimiter", "--bx\r\n--b\r\n", "\r\n--b--"],
    ])("accepts %s", async (_what, start, end) => {
        const source = encoder.encode(`${start}${part('name="a"', "1")}${end}`);

        for (const chunks of [[source], bytesOf(source)]) {
            expect(await readAll(chunks)).toEqual([{ name: "a", value: "1" }]);
        }
    });

    it("keeps what only looks like a delimiter", async () => {
        const content =
            "\r\n--bc\r\n--b-\r\n--b x\r\n--b\rx\r\n--\r\r\n-b\n--b";
        const source = body(part('name="a"', content));

        for (const chunks of [[source], bytesOf(source)]) {
            expect(await readAll(chunks)).toEqual([
                { name: "a", value: content },
            ]);
        }
    });

    it("gives no part for a closing delimiter alone", async () => {
        expect(await readAll(encoder.encode("--b--"))).toEqual([]);
    });

    it("rejects every cut body as incomplete", async () => {
        const source = body(part('name="f"; filename="a"', "data\r\n--"));
        for (let length = 0; length < source.length - 2; length += 1) {
            expect(
                await detailsOf(readAll(source.subarray(0, length))),
                `cut at ${length}`,
            ).toEqual({ reason: "incomplete" });
        }
        expect(await readAll(source.subarray(0, -2))).toHaveLength(1);
        expect(await detailsOf(readAll([]))).toEqual({ reason: "incomplete" });
        await expect(
            detailsOf(
                readMultipart({
                    source: {
                        headers: { "content-type": contentType },
                        body: null,
                    },
                }).next(),
            ),
        ).resolves.toEqual({ reason: "incomplete" });
    });

    it.each([
        ["a line without a colon", "nocolon\r\n\r\nx"],
        ["a first line that is folded", " a: b\r\n\r\nx"],
        ["no disposition", "Content-Type: text/plain\r\n\r\nx"],
        ["no header at all", "\r\nx"],
        [
            "another disposition",
            'Content-Disposition: inline; name="a"\r\n\r\n',
        ],
        ["a disposition alone", "Content-Disposition: form-data\r\n\r\n"],
        ["no ; after it", 'Content-Disposition: form-data name="a"\r\n\r\n'],
        ["no kind at all", 'Content-Disposition: name="a"\r\n\r\n'],
        ["no name", part('filename="a"')],
        ["an open quote", part('name="a')],
        [
            "quotes that are not escaped",
            part('name="f"; filename="report "final".pdf"'),
        ],
        ["text after a quoted file name", part('name="f"; filename="a"junk')],
        ["text after a quoted name", part('name="user"admin"')],
        ["a ; in a bare file name", part('name="f"; filename=a;b.txt')],
        ["base64", part('name="a"', "", ["Content-Transfer-Encoding: base64"])],
        ["a charset", part('name="a"', "", ["Content-Type: a/b; charset=no"])],
    ])("rejects %s as malformed", async (_what, text) => {
        expect(await detailsOf(readAll(body(text)))).toEqual({
            reason: "malformed",
        });
    });

    it("accepts the encodings that change nothing and folded headers", async () => {
        const source = body(
            part('name="a"', "1", ["Content-Transfer-Encoding: 8BIT"]),
            'Content-Disposition: form-data;\r\n name="b"\r\n\r\n2',
            'Content-Disposition: form-data;\r\n\tname="c"\r\n\r\n3',
        );

        expect(await readAll(source)).toEqual([
            { name: "a", value: "1" },
            { name: "b", value: "2" },
            { name: "c", value: "3" },
        ]);
    });

    it.each([
        undefined,
        "text/plain",
        "multipart/mixed; boundary=b",
        "multipart/form-data",
        "multipart/form-data; boundary=",
        `multipart/form-data; boundary=${"b".repeat(71)}`,
    ])("rejects the content type %s", async (value) => {
        const headers = { "content-type": value };

        expect(
            await detailsOf(
                readMultipart({ source: { headers, body: two } }).next(),
            ),
        ).toEqual({ reason: "content-type" });
    });

    it("leaves the body of another content type to the caller", async () => {
        const source = new Response("{}");
        await expect(readMultipart({ source }).next()).rejects.toThrow(
            "content type",
        );

        await expect(source.text()).resolves.toBe("{}");
    });

    it.each([
        ["maximumFileSize", 10, "f"],
        ["maximumFieldSize", 5, "t"],
        ["maximumParts", 2, undefined],
        ["maximumTotalSize", two.length, undefined],
        ["maximumHeaderSize", 60, undefined],
    ] as const)("allows %s of %i and not more", async (limit, at, name) => {
        for (const chunks of [[two], bytesOf(two)]) {
            expect(await readAll(chunks, { [limit]: at })).toHaveLength(2);
            const details = await detailsOf(
                readAll(chunks, { [limit]: at - 1 }),
            );
            expect(details).toMatchObject({
                reason: "too-large",
                limit,
                maximum: at - 1,
                ...(name ? { name } : {}),
            });
        }
    });

    it("counts delimiter spaces as header size", async () => {
        const header = 'Content-Disposition: form-data; name="a"\r\n';
        const source = encoder.encode(`--b    \r\n${header}\r\n\r\n--b--`);
        const size = header.length + 4;

        for (const chunks of [[source], bytesOf(source)]) {
            expect(
                await readAll(chunks, { maximumHeaderSize: size }),
            ).toHaveLength(1);
            expect(
                await detailsOf(
                    readAll(chunks, { maximumHeaderSize: size - 1 }),
                ),
            ).toMatchObject({ limit: "maximumHeaderSize" });
        }
        expect(
            await detailsOf(
                readAll(encoder.encode(`--b${" ".repeat(20)}`), {
                    maximumHeaderSize: 10,
                }),
            ),
        ).toMatchObject({ limit: "maximumHeaderSize" });
    });

    it("refuses too many spaces after a delimiter in content too", async () => {
        const source = body(part('name="a"', `\r\n--b${" ".repeat(60)}x`));

        for (const chunks of [[source], bytesOf(source)]) {
            expect(
                await detailsOf(readAll(chunks, { maximumHeaderSize: 50 })),
            ).toMatchObject({ limit: "maximumHeaderSize" });
        }
    });

    it("applies the default limits", async () => {
        const field = body(part('name="a"', "x".repeat(1024 * 1024 + 1)));
        const many = body(
            ...Array.from({ length: 1001 }, () => part('name="a"')),
        );

        expect(await detailsOf(readAll(field))).toMatchObject({
            maximum: 1024 * 1024,
        });
        expect(await detailsOf(readAll(many))).toMatchObject({
            maximum: 1000,
        });
    });

    it("applies the default limit of a header block", async () => {
        // The block is its header lines with their line ends.
        const lines = 'Content-Disposition: form-data; name="a"\r\nX: \r\n';
        const block = (size: number) =>
            body(
                part('name="a"', "", [`X: ${"y".repeat(size - lines.length)}`]),
            );

        await expect(readAll(block(16 * 1024))).resolves.toHaveLength(1);
        expect(await detailsOf(readAll(block(16 * 1024 + 1)))).toMatchObject({
            reason: "too-large",
            limit: "maximumHeaderSize",
            maximum: 16 * 1024,
        });
    });

    it("refuses a declared length above the total before reading", async () => {
        const { stream, state } = countedStream([two]);
        const source = {
            headers: {
                "content-type": contentType,
                "content-length": "200000000",
            },
            body: stream,
        };

        expect(await detailsOf(readMultipart({ source }).next())).toMatchObject(
            {
                limit: "maximumTotalSize",
                maximum: 100 * 1024 * 1024,
            },
        );
        expect(state.pulls).toBe(0);
        expect(state.isCancelled).toBe(true);
    });

    it("names no part for a total that later headers cross", async () => {
        const at = new TextDecoder().decode(two).indexOf('name="t"');

        expect(
            await detailsOf(readAll(bytesOf(two), { maximumTotalSize: at })),
        ).toEqual({
            reason: "too-large",
            limit: "maximumTotalSize",
            maximum: at,
        });
    });

    it("goes on after a file that is cancelled during a read", async () => {
        const source = (async function* () {
            for (const byte of bytesOf(two)) {
                await new Promise((resolve) => setTimeout(resolve));
                yield byte;
            }
        })();
        const reading = readMultipart({ source, contentType });
        const { value } = await reading.next();
        if (value?.type !== "file") throw new Error("not a file");
        const reader = value.stream.getReader();
        const read = reader.read();
        await reader.cancel();
        await read;

        expect((await reading.next()).value).toMatchObject({ name: "t" });
    });

    it("applies the limits to a skipped file", async () => {
        const reading = readMultipart({
            source: two,
            contentType,
            maximumFileSize: 9,
        });
        await reading.next();

        expect(await detailsOf(reading.next())).toMatchObject({
            limit: "maximumFileSize",
            name: "f",
        });
    });

    it.each([
        "maximumFileSize",
        "maximumFieldSize",
        "maximumTotalSize",
        "maximumParts",
        "maximumHeaderSize",
    ])("refuses a %s below 0 or NaN", async (limit) => {
        for (const value of [-1, Number.NaN]) {
            await expect(readAll(two, { [limit]: value })).rejects.toThrow(
                new RangeError(
                    `readMultipart: ${limit} must be 0 or more, received ${value}`,
                ),
            );
        }
    });

    it("refuses a source that was read or is locked", async () => {
        const headers = { "content-type": contentType };
        const used = new Response(two, { headers });
        await used.arrayBuffer();
        const locked = new Response(two, { headers });
        locked.body!.getReader();
        const stream = new Response(two).body!;
        stream.getReader();
        const reads = [
            readMultipart({ source: used }),
            readMultipart({ source: locked }),
            readMultipart({ source: stream, contentType }),
        ];

        for (const reading of reads) {
            await expect(reading.next()).rejects.toThrow(
                /^readMultipart: source must be unread and unlocked/,
            );
        }
    });

    it("refuses a string chunk", async () => {
        const source = ["--b--"] as unknown as Uint8Array[];

        await expect(readAll(source)).rejects.toThrow(RangeError);
    });

    it("reads no more of the source than was asked for", async () => {
        const { stream, state } = countedStream(bytesOf(two));
        const reading = readMultipart({ source: stream, contentType });
        const { value } = await reading.next();
        const headerEnd = new TextDecoder().decode(two).indexOf("\r\n\r\n") + 4;
        expect(state.pulls).toBe(headerEnd);
        await Promise.resolve();
        expect(state.pulls).toBe(headerEnd);

        if (value?.type !== "file") throw new Error("not a file");
        const reader = value.stream.getReader();
        const first = await reader.read();
        expect(first.value).toEqual(encoder.encode("0"));
        expect(state.pulls).toBe(headerEnd + 1);
        await reading.return();
    });

    it.each(["skipped", "half read", "cancelled"])(
        "goes on after a file that is %s",
        async (how) => {
            const reading = readMultipart({
                source: bytesOf(two),
                contentType,
            });
            const { value } = await reading.next();
            if (value?.type !== "file") throw new Error("not a file");
            if (how === "half read") {
                const reader = value.stream.getReader();
                await reader.read();
                reader.releaseLock();
            }
            if (how === "cancelled") await value.stream.cancel();
            const next = await reading.next();

            expect(next.value).toMatchObject({ name: "t", value: "after" });
            expect((await reading.next()).done).toBe(true);
        },
    );

    it("fails a stream that is read after the next part was asked for", async () => {
        const parts = [];
        for await (const value of readMultipart({ source: two, contentType })) {
            parts.push(value);
        }
        const [file] = parts;
        if (file?.type !== "file") throw new Error("not a file");

        await expect(new Response(file.stream).text()).rejects.toThrow(
            new RangeError(
                "readMultipart: stream must be read before the next part is asked for",
            ),
        );
    });

    it("lets a read that is under way finish before skipping", async () => {
        const source = (async function* () {
            for (const byte of bytesOf(two)) {
                await new Promise((resolve) => setTimeout(resolve));
                yield byte;
            }
        })();
        const reading = readMultipart({ source, contentType });
        const { value } = await reading.next();
        if (value?.type !== "file") throw new Error("not a file");
        const reader = value.stream.getReader();
        await new Promise((resolve) => setTimeout(resolve));
        const first = reader.read();
        const second = expect(reader.read()).rejects.toThrow(RangeError);
        const next = reading.next();

        await expect(first).resolves.toMatchObject({ done: false });
        await second;
        expect((await next).value).toMatchObject({ name: "t" });
    });

    it("closes the source and fails the stream when the loop is left", async () => {
        const { stream, state } = countedStream(bytesOf(two));
        let file: ReadableStream<Uint8Array> | undefined;
        for await (const value of readMultipart({
            source: stream,
            contentType,
        })) {
            if (value.type === "file") file = value.stream;
            break;
        }

        expect(state.isCancelled).toBe(true);
        await expect(new Response(file).text()).rejects.toThrow(RangeError);
    });

    it("destroys a Node stream that is not a server request", async () => {
        const source = Readable.from(bytesOf(two));
        for await (const _part of readMultipart({ source, contentType })) {
            break;
        }

        expect(source.destroyed).toBe(true);
    });

    it("closes the source after an error", async () => {
        const { stream, state } = countedStream([two]);

        await expect(
            detailsOf(
                (async () => {
                    for await (const _part of readMultipart({
                        source: stream,
                        contentType,
                        maximumFileSize: 1,
                    }));
                })(),
            ),
        ).resolves.toMatchObject({ reason: "too-large" });
        expect(state.isCancelled).toBe(true);
    });

    it("closes the source at once when a file stream fails", async () => {
        const { stream, state } = countedStream([two]);
        const reading = readMultipart({
            source: stream,
            contentType,
            maximumFileSize: 1,
        });
        const { value } = await reading.next();
        if (value?.type !== "file") throw new Error("not a file");

        await expect(new Response(value.stream).text()).rejects.toThrow(
            "maximumFileSize",
        );
        expect(state.isCancelled).toBe(true);
    });

    it("fails the stream and the loop with the same error", async () => {
        const reading = readMultipart({
            source: two.subarray(0, two.indexOf(0x35)),
            contentType,
        });
        const { value } = await reading.next();
        if (value?.type !== "file") throw new Error("not a file");
        const streamError = await new Response(value.stream)
            .text()
            .catch((error: unknown) => error);

        expect(MultipartError.is(streamError)).toBe(true);
        await expect(reading.next()).rejects.toBe(streamError);
    });

    it("passes on the error of the source", async () => {
        const failure = new Error("socket gone");
        const source = (async function* () {
            yield two.subarray(0, 70);
            throw failure;
        })();

        await expect(
            (async () => {
                for await (const value of readMultipart({
                    source,
                    contentType,
                })) {
                    await plain(value);
                }
            })(),
        ).rejects.toBe(failure);
    });

    it("rejects at once on an abort during a stalled read", async () => {
        for (const isInFile of [false, true]) {
            let isCancelled = false;
            const source = new ReadableStream<Uint8Array>({
                start(controller) {
                    controller.enqueue(two.subarray(0, isInFile ? 80 : 20));
                },
                cancel() {
                    isCancelled = true;
                    return new Promise(() => undefined);
                },
            });
            const controller = new AbortController();
            const reading = readMultipart({
                source,
                contentType,
                signal: controller.signal,
            });
            const reason = new Error("stop");
            let pending: Promise<unknown>;
            if (isInFile) {
                const { value } = await reading.next();
                if (value?.type !== "file") throw new Error("not a file");
                pending = new Response(value.stream).text();
            } else {
                pending = reading.next();
            }
            setTimeout(() => controller.abort(reason), 10);

            await expect(pending).rejects.toBe(reason);
            if (isInFile) await expect(reading.next()).rejects.toBe(reason);
            expect(isCancelled).toBe(true);
        }
    });

    it("stops on an abort also when the rest is buffered", async () => {
        const controller = new AbortController();
        const reading = readMultipart({
            source: body(part('name="a"'), part('name="b"')),
            contentType,
            signal: controller.signal,
        });
        await reading.next();
        controller.abort("stop");

        await expect(reading.next()).rejects.toBe("stop");
    });

    it("rejects a signal that has aborted and closes the source", async () => {
        const { stream, state } = countedStream([two]);

        await expect(
            readMultipart({
                source: stream,
                contentType,
                signal: AbortSignal.abort("stop"),
            }).next(),
        ).rejects.toBe("stop");
        await new Promise((resolve) => setTimeout(resolve));
        expect(state.isCancelled).toBe(true);
    });

    it("reads with a signal that never aborts", async () => {
        const { signal } = new AbortController();

        expect(await readAll(two, { signal })).toHaveLength(2);
    });

    it("does not change the source and gives copies", async () => {
        const source = two.slice();
        const reading = readMultipart({ source, contentType });
        const { value } = await reading.next();
        if (value?.type !== "file") throw new Error("not a file");
        const { value: chunk } = await value.stream.getReader().read();
        chunk!.fill(0);

        expect(source).toEqual(two);
        await reading.return();
    });
});
