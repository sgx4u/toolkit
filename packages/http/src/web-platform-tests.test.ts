/*
 * The names and values below come from web-platform-tests,
 * https://github.com/web-platform-tests/wpt:
 * html/semantics/forms/form-submission-0/multipart-formdata.window.js and
 * FileAPI/file/send-file-formdata-{controls,punctuation,utf-8}.any.js, under
 * its licence:
 *
 * The 3-Clause BSD License
 *
 * Copyright © web-platform-tests contributors
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice,
 * this list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 * this list of conditions and the following disclaimer in the documentation
 * and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its
 * contributors may be used to endorse or promote products derived from this
 * software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 */
import { describe, expect, it } from "vitest";
import { readMultipart } from "./index.js";
import type { MultipartFieldType } from "./index.js";

/**
 * A browser encodes a `FormData` as the suite describes: line ends of a name
 * or a value become CRLF, and a name and a file name have `"`, CR and LF as
 * `%22`, `%0D` and `%0A`. Each case writes its bytes that way and expects the
 * name back. The cases for forms in another encoding than UTF-8 are not here.
 */

/** A name or a value, and a file name when the entry is a file. */
type EntryType = { name: string; value: string; filename?: string };

const formEntries: EntryType[] = [
    { name: "basic", value: "test" },
    { name: "basic", value: "", filename: "file-test.txt" },
    { name: "a\0b", value: "c" },
    { name: "a", value: "b\0c" },
    { name: "a", value: "", filename: "b\0c" },
    { name: "a\nb", value: "c" },
    { name: "a\rb", value: "c" },
    { name: "a\r\nb", value: "c" },
    { name: "a\n\rb", value: "c" },
    { name: "a", value: "b\nc" },
    { name: "a", value: "b\rc" },
    { name: "a", value: "b\r\nc" },
    { name: "a", value: "b\n\rc" },
    { name: "a", value: "", filename: "b\nc" },
    { name: "a", value: "", filename: "b\rc" },
    { name: "a", value: "", filename: "b\r\nc" },
    { name: "a", value: "", filename: "b\n\rc" },
    { name: 'a"b', value: "c" },
    { name: "a", value: 'b"c' },
    { name: "a", value: "", filename: 'b"c' },
    { name: "a'b", value: "c" },
    { name: "a", value: "b'c" },
    { name: "a", value: "", filename: "b'c" },
    { name: "a\\b", value: "c" },
    { name: "a", value: "b\\c" },
    { name: "a", value: "", filename: "b\\c" },
    { name: "áb", value: "ç" },
    { name: "a", value: "", filename: "ə.txt" },
];

/** The mixed characters the send-file tests use. */
const testCharacters = "ABC~‾¥≈¤･・•∙·☼★星🌟星★☼·∙•・･¤≈¥‾~XYZ";

/** The characters each send-file test puts between `[` and `]`. */
const fileCharacters = [
    "\0",
    "\b",
    "\v",
    "\n",
    "\n\r",
    "\r",
    "\r\n",
    "\t",
    "\f",
    "\x7F",
    "\x1B",
    " ",
    '"',
    "\\",
    ...[..."!$%&'()*+,./:;=?^[]{|}~"],
];

const fileNames = [
    ...fileCharacters.map((character) => `file-[${character}].txt`),
    '"file-for-upload-in-form-double-quoted.txt"',
    "'file-for-upload-in-form-single-quoted.txt'",
    "file-for-upload-in-form.txt",
    "file-for-upload-in-form-\uF7F0\uF793\uF783\uF7A0.txt",
    "file-for-upload-in-form-â˜ºðŸ˜‚.txt",
    "file-for-upload-in-form-★星★.txt",
    "file-for-upload-in-form-☺😂.txt",
    `file-for-upload-in-form-${testCharacters}.txt`,
];

/** Line ends as a browser sends them. */
const toCrlf = (text: string): string => text.replace(/\r\n|\r|\n/g, "\r\n");

/** A name as a browser writes it between quotes. */
const escapeName = (text: string): string =>
    text.replace(
        /["\r\n]/g,
        (character) =>
            ({ '"': "%22", "\r": "%0D", "\n": "%0A" })[character as '"'],
    );

/** Reads one entry written as a browser writes it. */
async function readEntry({ name, value, filename }: EntryType) {
    const disposition = `Content-Disposition: form-data; name="${escapeName(toCrlf(name))}"`;
    const lines =
        filename === undefined
            ? [disposition, "", toCrlf(value)]
            : [
                  `${disposition}; filename="${escapeName(filename)}"`,
                  "Content-Type: text/plain",
                  "",
                  value,
              ];
    const source = new TextEncoder().encode(
        ["--b", ...lines, "--b--", ""].join("\r\n"),
    );
    const { value: part } = await readMultipart({
        source,
        contentType: "multipart/form-data; boundary=b",
    }).next();

    return part?.type === "file"
        ? {
              name: part.name,
              value: await new Response(part.stream).text(),
              filename: part.filename,
          }
        : { name: part?.name, value: (part as MultipartFieldType).value };
}

describe("web-platform-tests", () => {
    it.each(formEntries)("reads the form entry %j", async (entry) => {
        expect(await readEntry(entry)).toEqual({
            ...entry,
            name: toCrlf(entry.name),
            value:
                entry.filename === undefined
                    ? toCrlf(entry.value)
                    : entry.value,
        });
    });

    it.each(fileNames)("reads the uploaded file name %j", async (filename) => {
        const entry = { name: "filename", value: testCharacters, filename };

        expect(await readEntry(entry)).toEqual(entry);
    });
});
