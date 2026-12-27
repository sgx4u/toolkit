import { describe, expect, it } from "vitest";
import { readMultipart } from "./index.js";

/**
 * What the platform writes for a `FormData` is read as the platform reads it,
 * wherever the body is split.
 */

/** A form with names and values that need care. */
function createForm(): FormData {
    const form = new FormData();
    form.append("title", "Hello");
    form.append("title", "two\r\nlines");
    form.append('a"b\n', "é ☺ %22 100%");
    form.append("photo", new File(["abc"], 'my "cat".txt'));
    form.append("photo", new File([], "C:\\new\\t.txt", { type: "a/b" }));
    form.append("bytes", new File([new Uint8Array([0, 13, 10, 45, 45])], "é"));

    return form;
}

/** The entries of a form, with files as their name, type and bytes. */
async function entriesOf(form: FormData) {
    const entries = [];
    for (const [name, value] of form) {
        entries.push(
            typeof value === "string"
                ? [name, value]
                : [
                      name,
                      value.name,
                      value.type,
                      [...new Uint8Array(await value.arrayBuffer())],
                  ],
        );
    }

    return entries;
}

describe("round trip with FormData", () => {
    it("gives the parts of Response.formData, split at every byte", async () => {
        const response = new Response(createForm());
        const contentType = response.headers.get("content-type")!;
        const bytes = new Uint8Array(await response.clone().arrayBuffer());
        const expected = await entriesOf(await response.formData());

        for (let split = 0; split <= bytes.length; split += 1) {
            const entries = [];
            for await (const part of readMultipart({
                source: [bytes.subarray(0, split), bytes.subarray(split)],
                contentType,
            })) {
                entries.push(
                    part.type === "field"
                        ? [part.name, part.value]
                        : [
                              part.name,
                              part.filename,
                              part.mimeType,
                              [
                                  ...new Uint8Array(
                                      await new Response(
                                          part.stream,
                                      ).arrayBuffer(),
                                  ),
                              ],
                          ],
                );
            }
            expect(entries, `split at ${split}`).toEqual(expected);
        }
    });
});
