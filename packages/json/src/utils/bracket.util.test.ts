import { describe, expect, it } from "vitest";
import { createJsonStream } from "../create-json-stream/create-json-stream.js";
import { extractJson } from "../extract-json/extract-json.js";
import { parseLlmJson } from "../parse-llm-json/parse-llm-json.js";
import { repairJson } from "../repair-json/repair-json.js";

const shapes: unknown[] = [
    { user: { name: "Ada" }, ok: true },
    { a: { b: 1 } },
    { a: 1 },
    ["a", "b"],
    ["a", { x: 1 }],
    [{ a: 1 }, { b: 2 }],
    [["a"], ["b"]],
    [1, [2, 3]],
    { "": { a: 1 } },
    { " k": { a: 1 } },
    { "-x": [1] },
    { $ref: { a: 1 } },
    { ":": { a: 1 } },
    ["", { a: 1 }],
    [" ", { a: 1 }],
    [", ", { a: 1 }],
    [".env", { a: 1 }],
    ["?", ["y"]],
    [") x", { a: 1 }],
    [" and ", { a: 1 }],
    ['? "x"', { a: 1 }],
    ["x\ny", { a: 1 }],
    { a: "}", b: { c: 1 } },
    { t: 'say "hi"', u: { v: 1 } },
];

/** Wrappers around JSON text, with its quotes as they are. */
const plain: Record<string, (json: string) => string> = {
    quoted: (json) => `"${json}"`,
    prose: (json) => `Reply: "${json}" done.`,
    fenced: (json) => `\`\`\`json\n"${json}"\n\`\`\``,
    assigned: (json) => `body="${json}"`,
};

/** Wrappers that may give the value, the text that holds it, or nothing. */
const other: Record<string, (json: string) => string> = {
    single: (json) => `'${json}'`,
    backticked: (json) => `\`${json}\``,
    curly: (json) => `“${json}”`,
    escaped: (json) => JSON.stringify(json),
    escapedProse: (json) => `Reply: ${JSON.stringify(json)}`,
    escapedBare: (json) => JSON.stringify(json).slice(1, -1),
    escapedFenced: (json) => `\`\`\`json\n${JSON.stringify(json)}\n\`\`\``,
    twice: (json) => JSON.stringify(JSON.stringify(json)),
};

/** Returns what each reader answers for `text`. */
async function readAll(text: string): Promise<unknown[]> {
    const found = extractJson(text);
    const repaired = repairJson(text);
    const parsed = await parseLlmJson(text);
    const streams = [1, 3, text.length].map((size) => {
        const stream = createJsonStream();
        for (let index = 0; index < text.length; index += size) {
            stream.push(text.slice(index, index + size));
        }

        return stream.read()?.value;
    });

    return [
        found === undefined ? undefined : JSON.parse(repairJson(found)!),
        repaired === undefined ? undefined : JSON.parse(repaired),
        parsed.success ? parsed.value : undefined,
        ...streams,
    ];
}

/** Takes the value out of the texts that hold it. */
function unwrap(value: unknown): unknown {
    if (typeof value !== "string") return value;

    const repaired = repairJson(value);

    return repaired === undefined ? value : unwrap(JSON.parse(repaired));
}

describe.each(shapes)("a wrapped %j", (shape) => {
    const json = JSON.stringify(shape);

    it.each(Object.keys(plain))("is read whole when %s", async (name) => {
        for (const value of await readAll(plain[name]!(json))) {
            expect(unwrap(value)).toEqual(shape);
        }
    });

    it.each(Object.keys(other))("gives no part when %s", async (name) => {
        for (const value of await readAll(other[name]!(json))) {
            if (value !== undefined) expect(unwrap(value)).toEqual(shape);
        }
    });
});

describe("a bracket that prose puts in quotes", () => {
    it.each([
        'Press "[" then {"a":1}',
        'Press "[" then\n{a: 1}',
        'Press "["\n{a: 1}',
        'Use "[" and "]" for {"a":1}',
        'Use "{"/"}" around {"a":1}',
        'Keys "[", "{" open {"a":1}',
        'Type "[". Then {"a":1}',
        'A ("[") or "[": {"a":1}',
    ])("opens nothing in %j", async (text) => {
        for (const value of await readAll(text)) {
            expect(value).toEqual({ a: 1 });
        }
    });

    it("shows nothing until the text tells what the quote is", () => {
        const stream = createJsonStream();
        stream.push('"[" ');
        expect(stream.read()).toBeUndefined();
        stream.push("]");
        expect(stream.read()).toBeUndefined();
    });
});

describe("a value that goes on after its last bracket", () => {
    it.each([
        '{"users":[{"name":"Ada"}},{"name":"Bo"}],"total":2}',
        '{"users":[{"name":"Ada"}},{"name":"Bo"}],"total":2,"meta":{"page":1}}',
        '{"a":{"b":1}},"c":2}',
        '{"a":{"b":1}},"c":2',
        "{a:{b:1}},c:2}",
        "[[1,2]],[3]]",
        "[[1,2]],3]",
        '{"text":"type "}" now","ok":true}',
        '{"text":"type "}" now"}',
        '{"text":"type "}","ok":true}',
        '{"text":"type "}"}',
    ])("is read as broken: %j", async (text) => {
        for (const reply of [
            text,
            `Reply: ${text}`,
            `\`\`\`json\n${text}\n\`\`\``,
        ]) {
            expect(extractJson(reply)).toBeUndefined();
            expect(repairJson(reply)).toBeUndefined();
            expect((await parseLlmJson(reply)).success).toBe(false);
        }
        if (/[}\]]$/.test(text)) {
            expect(extractJson(`${text} Fixed: {"ok":true}`)).toBe(
                '{"ok":true}',
            );
        }
    });

    it.each([
        ['{"a":1}}', '{"a":1}'],
        ['{"a":1}, then', '{"a":1}'],
        ['{"a":1}, {"b":2}', '{"a":1}'],
        ['{"a":1}, note: this', '{"a":1}'],
        ['{"a": [1, 2}, as said', '{"a": [1, 2}'],
        ['See [the {"a":1}, ok]', '{"a":1}'],
        ['Reply: "{"a":"b"}" or "x", ok', '{"a":"b"}'],
        ['Reply: "{"a":"b"}", "{"c":"d"}"', '{"a":"b"}'],
    ])("is told from the prose after it: %j", (text, expected) => {
        expect(extractJson(text)).toBe(expected);
    });
});
