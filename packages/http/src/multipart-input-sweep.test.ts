import { describe, expect, it } from "vitest";
import { createFormData, parseFormData } from "./index.js";
import * as multipartTopic from "./topics/multipart.topic.js";
import { MultipartError, readMultipart } from "./index.js";

/**
 * The input sweep: every export is called with awkward values its types allow,
 * on frozen arguments. Reading gives parts or rejects with a `MultipartError`.
 *
 * A new export needs an entry in `swept`; the first test fails until it has
 * one.
 */

const swept = [
    "MultipartError",
    "createFormData",
    "parseFormData",
    "readMultipart",
];

const contentType = "multipart/form-data; boundary=b";

const awkwardTexts = [
    "",
    " ",
    "\u0000",
    "\r\n",
    "\r",
    "--b",
    "--b--",
    "--b-",
    "--b\r\n",
    "--b\r\n\r\n",
    "--b\r\n\r\n\r\n--b--",
    '--b\r\nContent-Disposition: form-data; name="',
    '--b\r\nContent-Disposition: form-data; name="\\',
    "--b\r\nContent-Disposition: form-data; =;;name\r\n\r\n",
    '--b\r\nContent-Disposition: form-data; name=""; filename*=\r\n\r\n\r\n--b--',
    '--b\r\ncontent-disposition: form-data; name="__proto__"\r\n\r\n👨‍👩‍👧‍👦\r\n--b--',
    "x".repeat(10_000),
];

/** Reads every part and every file of a body. */
async function readAll(
    argument: Parameters<typeof readMultipart>[0],
): Promise<void> {
    for await (const part of readMultipart(argument)) {
        if (part.type === "file") await new Response(part.stream).text();
    }
}

describe("input sweep", () => {
    it("sweeps every export", () => {
        expect(Object.keys(multipartTopic).sort()).toEqual(swept);
    });

    it("MultipartError takes any message", () => {
        for (const message of awkwardTexts) {
            const details = Object.freeze({ reason: "malformed" } as const);

            expect(
                () => new MultipartError(message, { details }),
            ).not.toThrow();
        }
    });

    it.each(awkwardTexts)("a form keeps %j", (text) => {
        const values = Object.freeze({ [text]: text, list: [text, "a"] });
        const formData = createFormData({ values });
        const nested = "bracket";

        expect(parseFormData(formData)?.["list"]).toHaveLength(2);
        expect(() => createFormData({ values, nested })).not.toThrow();
        expect(() => parseFormData({ formData, nested })).not.toThrow();
    });

    it.each(awkwardTexts)("readMultipart reads or refuses %j", async (text) => {
        const source = new TextEncoder().encode(text);
        for (const argument of [
            { source, contentType },
            { source: Object.freeze([source]), contentType },
            { source, contentType: text },
            { source: { headers: {}, body: null } },
            {
                source,
                contentType,
                maximumFileSize: 0,
                maximumFieldSize: 0.5,
                maximumTotalSize: Infinity,
                maximumParts: 0,
                maximumHeaderSize: 0,
            },
        ]) {
            await readAll(Object.freeze(argument)).catch((error: unknown) => {
                expect(MultipartError.is(error), String(error)).toBe(true);
            });
        }
    });
});
