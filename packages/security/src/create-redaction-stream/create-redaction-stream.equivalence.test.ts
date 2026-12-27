import { describe, expect, it } from "vitest";
import { redactText } from "../redact-text/redact-text.js";
import type { RedactTextArgumentsType } from "../redact-text/redact-text.type.js";
import type { RedactionKindType } from "../types/redaction.type.js";
import { createRedactionStream } from "./create-redaction-stream.js";

const kinds: RedactionKindType[] = [
    "secret",
    "namedSecret",
    "email",
    "creditCard",
    "phoneNumber",
    "ipAddress",
    "iban",
    "nationalId",
];
const options: Omit<RedactTextArgumentsType, "text"> = {
    kinds,
    phoneCountries: ["IN"],
    nationalIdCountries: ["BR"],
};

/** Writes the chunks through a stream and joins what comes out. */
async function run(chunks: string[]): Promise<string> {
    const { stream } = createRedactionStream(options);
    const writer = stream.writable.getWriter();
    let output = "";
    const read = (async () => {
        for await (const chunk of stream.readable) output += chunk;
    })();
    for (const chunk of chunks) void writer.write(chunk);
    await writer.close();
    await read;

    return output;
}

/** Cuts text into chunks of one size. */
function cutInto(text: string, size: number): string[] {
    const chunks: string[] = [];
    for (let index = 0; index < text.length; index += size) {
        chunks.push(text.slice(index, index + size));
    }

    return chunks;
}

/** A seeded source of whole numbers from 0 up to, not including, a limit. */
function createRandom(seed: number): (limit: number) => number {
    let state = seed;

    return (limit) => {
        state = (Math.imul(state, 48_271) >>> 0) % 2_147_483_647;

        return state % limit;
    };
}

const words = "the server sent a value and then it failed to log the user ";
const key = "a1B2".repeat(9);
const dashes = "-----";

/** Real shapes, each with room for a run of spaces and a long value. */
const shapes: ((gap: string, long: string) => string)[] = [
    (gap, long) =>
        `app:\n${gap}password: |\n${gap}  ${key}\n${gap}setting: ${long}`,
    (gap, long) => `password:\n${gap}  "${long}"\n  other: 1`,
    (gap) => `  secret:${gap}!!str${gap}hunter2\n  host: db`,
    (gap, long) => `"passwords": [\n${gap}"hunter2",\n  "${long}"\n]`,
    (gap, long) =>
        `secrets:\n${gap}- hunter2\n${gap}# ${long}\n\n${gap}- name: db\n${gap}  note: ${long}\n${gap}- |\n${gap}    ${key}\n${gap}- "${long}"\nnext: 1`,
    (gap) => `export DB_PASSWORD${gap}=${gap}"hunter2"`,
    (gap, long) => `{"token":${gap}"${key}", "note": "${long}"}`,
    (gap) => `curl -H "Authorization:${gap}Bearer ${key}" --password${gap}x9y8`,
    (gap, long) => `Authorization:${gap}Digest${gap}username="bob", a=${long}`,
    (gap, long) => `Cookie:${gap}a=${key};${gap}b=${long}`,
    (gap) => `"name": "Authorization",\n  "value":${gap}"Bearer ${key}"`,
    (gap) => `const password: string | null${gap}=${gap}'hunter2';`,
    (gap) => `GET /a?code=${key} HTTP/1.1\nX-API-Key:${gap}${key}`,
    (gap) => `mail jane@example.com card 4111 1111 1111 1111${gap}ok`,
    (gap) =>
        `ring +91 98765 43210 from 192.168.10.254, CPF${gap}123.456.789-09`,
    (gap) => `IBAN GB82 WEST 1234 5698 7654 32${gap}ghp_${key}`,
    (_, long) => `redis://:${key}@localhost:6379 ${long}`,
    (_, long) =>
        `${dashes}BEGIN note ${dashes}BEGIN PRIVATE KEY${dashes}\n${key}\n${long}\n${key}\n${dashes}END PRIVATE KEY${dashes}`,
    (_, long) => long,
];

/** A text of a few shapes with filler between them. */
function createText(random: (limit: number) => number): string {
    const parts: string[] = [];
    const count = 2 + random(5);
    for (let index = 0; index < count; index += 1) {
        const gap = " ".repeat([0, 1, 2, 9, 70, 400][random(6)]!);
        const long = words.repeat(random(10)).trim();
        parts.push(shapes[random(shapes.length)]!(gap, long));
    }
    const text = parts.join(["\n", "\n\n", " ", "; "][random(4)]!);

    return random(3) === 0 ? text.replaceAll("\n", "\r\n") : text;
}

describe("createRedactionStream, against redactText on the whole text", () => {
    it.each([1, 2, 3, 4])(
        "gives the same for seeded texts and chunks, seed %i",
        async (seed) => {
            const random = createRandom(seed);
            for (let round = 0; round < 60; round += 1) {
                const text = createText(random);
                const whole = redactText({ ...options, text }).text;
                const at = 1 + random(text.length - 1);
                const size = [1, 7, 40, 300][random(4)]!;

                expect(await run([text.slice(0, at), text.slice(at)])).toBe(
                    whole,
                );
                expect(await run(cutInto(text, size))).toBe(whole);
            }
        },
        30_000,
    );

    const filler = words.repeat(8);
    const settings = Array.from(
        { length: 20 },
        (_, index) => `        setting${index}: value${index}\n`,
    ).join("");

    it.each([
        [
            "lines after an indented block value",
            `app:\n        password: |\n          ${"a".repeat(36)}\n${settings}`,
        ],
        [
            "a long quoted value under its name, with CRLF",
            `password:\r\n   "${filler}"\r\n  other: 1`,
        ],
        [
            "a value far from its name",
            `${filler}\npassword:${" ".repeat(3000)}hunter2 ${filler}`,
        ],
        [
            "header credentials far apart",
            `Authorization: t a="1",${" ".repeat(400)}b=u ${filler}`,
        ],
        [
            "a long quoted text after a padded value",
            `Authorization: Basic dXNlcjpwYXNzd29yZDE= "${filler}" ${filler}`,
        ],
        [
            "a key header after another BEGIN line",
            `${dashes}BEGIN note\n${dashes}BEGIN RSA PRIVATE KEY${dashes}\nx\n${dashes}BEGIN PRIVATE KEY${dashes}\n${`${key}\n`.repeat(12)}${dashes}END PRIVATE KEY${dashes} ${filler}`,
        ],
    ])("keeps %s the same", async (_, text) => {
        const whole = redactText({ ...options, text }).text;
        for (const size of [1, 16, 100, 301, 700]) {
            expect(await run(cutInto(text, size))).toBe(whole);
        }
    });
});
