import { describe, expect, it } from "vitest";
import * as dataFormatPackage from "./topics/data-format.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells that apart from a
 * linear call on a slow machine that also measures coverage.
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
    // A time line first, so the text of a subtitle cue is read.
    `00:00.000 --> 00:01.000\n${"<i ".repeat(Math.floor(hostileLength / 3))}`,
    `00:00.000 --> 00:01.000\n${"{\\".repeat(hostileLength / 2)}`,
];

const functionNames = Object.entries(dataFormatPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("hostile input", () => {
    it.each(functionNames)(
        "%s finishes a 100,000 character hostile input",
        async (name) => {
            const call = (
                dataFormatPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const text of hostileTexts) {
                const started = performance.now();
                const result = call(argumentFor(name, text));
                if (result instanceof TransformStream) {
                    await drain(
                        result,
                        name === "createCsvParseStream" ? text : [text],
                    );
                }
                expect(performance.now() - started).toBeLessThan(timeLimitMs);
            }
        },
    );
});

it("expands a value full of open braces in time", () => {
    const text = `A=${"${".repeat(hostileLength / 2)}`;
    const started = performance.now();

    expect(dataFormatPackage.parseDotenv({ text, expand: true })["A"]).toBe(
        text.slice(2),
    );
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
});

it("reads a contact with many parameters and categories in time", () => {
    const started = performance.now();
    const [card] = dataFormatPackage.parseVcards(
        `BEGIN:VCARD\nTEL${";a".repeat(hostileLength / 2)}:1\nCATEGORIES:${"b,".repeat(200_000)}`,
    );

    expect(card?.phones).toEqual([{ value: "1", types: ["a"] }]);
    expect(card?.categories).toHaveLength(200_000);
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
});

it("reads a contact with many category lines in time", () => {
    const started = performance.now();
    const [card] = dataFormatPackage.parseVcards(
        `BEGIN:VCARD\n${"CATEGORIES:a\n".repeat(80_000)}END:VCARD`,
    );

    expect(card?.categories).toHaveLength(80_000);
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
});

it("streams 100,000 characters in small chunks in time", () => {
    const text = `"${"a\n".repeat(hostileLength / 2)}`;
    const stream = dataFormatPackage.createCsvParseStream();
    const writer = stream.writable.getWriter();
    const started = performance.now();
    for (let index = 0; index < text.length; index += 20) {
        void writer.write(text.slice(index, index + 20));
    }
    void writer.close();

    return new Response(
        stream.readable.pipeThrough(
            new TransformStream<string[], Uint8Array>({
                transform: (row, controller) =>
                    controller.enqueue(new TextEncoder().encode(row[0])),
            }),
        ),
    )
        .text()
        .then((field) => {
            expect(field).toBe(text.slice(1));
            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        });
});

it("finds the problems of a long cell full of quotes in time", () => {
    const text = `"${'""'.repeat(200_000)}"`;
    const started = performance.now();

    expect(dataFormatPackage.findCsvProblems(text)).toEqual([]);
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
});

it("updates many keys of a long file in time", () => {
    const keys = Array.from({ length: 5000 }, (_, index) => `KEY_${index}`);
    const started = performance.now();
    dataFormatPackage.updateDotenv({
        text: keys.map((key) => `${key}=1`).join("\n"),
        values: Object.fromEntries(keys.map((key) => [key, "2"])),
    });

    expect(performance.now() - started).toBeLessThan(timeLimitMs);
});

/** Writes one chunk to a stream and reads all that comes out. */
async function drain(stream: TransformStream, chunk: unknown): Promise<void> {
    const reader = new ReadableStream({
        start(controller) {
            controller.enqueue(chunk);
            controller.close();
        },
    })
        .pipeThrough(stream)
        .getReader();
    while (!(await reader.read()).done);
}

/** Builds a typed argument that carries `text` for `name`. */
function argumentFor(name: string, text: string): unknown {
    if (name === "formatCsv") return { rows: [[text]] };
    if (name === "formatDotenv" || name === "formatLogfmt") {
        return { KEY: text };
    }
    if (name === "formatIni") {
        return { values: { [text]: text }, sections: { [text]: { a: text } } };
    }
    if (name === "castCsvValues") return [{ a: text }];
    if (name === "createCsvFormatStream") return { columns: [text] };
    if (name === "createCsvParseStream") return { delimiter: text };
    if (name === "formatSubtitles") {
        return { cues: [{ start: 0, end: 1, text }], format: "vtt" };
    }
    if (name === "formatVcards") {
        return [{ name: text, photo: `data:image/png;base64,${text}` }];
    }
    if (name === "parseVcards") {
        return `BEGIN:VCARD\nN;ENCODING=QUOTED-PRINTABLE:${text}\n${text}:a`;
    }
    if (name === "matchCsvHeader") {
        return { header: [text], columns: [{ name: text, aliases: [text] }] };
    }
    if (name === "updateDotenv") return { text, values: { A: text } };

    return text;
}
