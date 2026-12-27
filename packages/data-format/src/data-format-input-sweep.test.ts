import { describe, expect, it } from "vitest";
import * as dataFormatPackage from "./topics/data-format.topic.js";

/**
 * The input sweep: every export is called with one ordinary argument and
 * with the awkward values its types allow. A call may only return, and a
 * stream it returns is written to with the same awkward texts. Any throw
 * fails, and every argument is frozen so a mutation fails too.
 *
 * A new export needs one entry in `ordinaryArguments`; the first test fails
 * until it has one.
 */

/** One ordinary argument for each export, keyed by its name. */
const ordinaryArguments: Record<string, unknown> = {
    formatIni: { values: { a: "1" }, sections: { b: { c: ["2", "3"] } } },
    parseIni: "[a]\nb = 1",
    castCsvValues: { records: [{ a: "1" }] },
    createCsvFormatStream: { delimiter: ",", columns: ["a"] },
    createCsvParseStream: { delimiter: ",", header: true },
    detectDelimiter: "a,b",
    escapeCsv: "Hello",
    findCsvProblems: "a,b",
    formatCsv: { rows: [["Hello"]] },
    formatDotenv: { Hello: "world" },
    formatLogfmt: { Hello: "world" },
    formatSubtitles: {
        cues: [{ start: 0, end: 1, text: "Hello" }],
        format: "vtt",
    },
    formatVcards: [{ name: "Hello", phones: [{ value: "1" }] }],
    matchCsvHeader: { header: ["a"], columns: [{ name: "a" }] },
    parseCsv: "Hello",
    parseDotenv: "Hello=world",
    parseLogfmt: "Hello=world",
    parseSubtitles: "00:01.000 --> 00:02.000\nHello",
    parseVcards: "BEGIN:VCARD\nFN:Hello\nEND:VCARD",
    updateDotenv: { text: "A=1", values: { A: "2" } },
};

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

const bareStringFunctions = new Set([
    "detectDelimiter",
    "escapeCsv",
    "findCsvProblems",
    "parseCsv",
    "parseDotenv",
    "parseIni",
]);

const functionNames = Object.entries(dataFormatPackage)
    .filter(([, value]) => typeof value === "function")
    .map(([name]) => name)
    .sort();

describe("input sweep", () => {
    it("has an ordinary argument for every export", () => {
        expect(Object.keys(ordinaryArguments).sort()).toEqual(functionNames);
    });

    it.each(functionNames)(
        "%s returns for ordinary and awkward input",
        async (name) => {
            const call = (
                dataFormatPackage as unknown as Record<
                    string,
                    (...arguments_: unknown[]) => unknown
                >
            )[name]!;

            for (const argument of listArguments(
                name,
                ordinaryArguments[name],
            )) {
                const result = call(argument);
                if (result instanceof TransformStream) {
                    await drain(result, listChunks(name));
                }
            }
        },
    );
});

/** The chunks written to the stream that `name` creates, all frozen. */
function listChunks(name: string): unknown[] {
    if (name === "createCsvParseStream") {
        return ['a,"b\r\n', ...awkwardTexts];
    }

    return ["a", ...awkwardTexts].flatMap((text) =>
        [[text, null], { a: text }, { [text]: 1 }].map(freezeDeep),
    );
}

/** Writes `chunks` to a stream and reads all that comes out. */
async function drain(
    stream: TransformStream,
    chunks: readonly unknown[],
): Promise<void> {
    const reader = new ReadableStream({
        start(controller) {
            for (const chunk of chunks) controller.enqueue(chunk);
            controller.close();
        },
    })
        .pipeThrough(stream)
        .getReader();
    while (!(await reader.read()).done);
}

/** Lists the ordinary argument and its awkward forms, all deeply frozen. */
function listArguments(name: string, ordinary: unknown): unknown[] {
    if (name === "formatVcards") {
        return [ordinary, [], ...awkwardTexts.map(listContact)].map(freezeDeep);
    }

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
    if (Array.isArray(ordinary)) {
        variants.push([], [""], ["\uD800"], ["x".repeat(10_000)]);
    }

    return variants.map((variant) => freezeDeep(variant));
}

/** A list of one contact with `text` in every kind of field. */
function listContact(text: string): unknown[] {
    const value = { value: text, types: [text], isPreferred: true };
    return [
        {
            name: text,
            nameParts: { family: text },
            organization: text,
            phones: [value],
            addresses: [{ street: text, types: [text] }],
            urls: [text],
            birthday: text,
            photo: text,
            categories: [text],
        },
    ];
}

/** Awkward forms of one value, chosen from the field name and the value's kind. */
function listAwkwardValues(value: unknown, field: string): unknown[] {
    // A list of columns holds objects, so only the empty list is awkward.
    if (field === "columns") return [[]];
    // Objects whose keys and values come from outside, such as file cells.
    if (field === "values") {
        return awkwardTexts.flatMap((text) => [{ A: text }, { [text]: "1" }]);
    }
    if (field === "records") {
        return awkwardTexts.flatMap((text) => [
            [{ a: text }],
            [{ [text]: "1" }],
        ]);
    }
    if (typeof value === "string") return awkwardTexts;
    if (typeof value === "number") return awkwardNumbers;
    if (Array.isArray(value)) return [[], [""], ["\uD800"]];

    return [];
}

/** Freezes `value` and every nested object and array. */
function freezeDeep(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (Object.isFrozen(value)) return value;
    for (const nested of Object.values(value)) freezeDeep(nested);
    return Object.freeze(value);
}
