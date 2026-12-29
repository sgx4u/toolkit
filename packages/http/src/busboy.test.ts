/*
 * The cases below come from the tests of busboy,
 * https://github.com/mscdex/busboy/blob/master/test/test-types-multipart.js,
 * under its licence:
 *
 * Copyright Brian White. All rights reserved.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to
 * deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
 * sell copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
 * IN THE SOFTWARE.
 */
import { describe, expect, it } from "vitest";
import { MultipartError, readMultipart } from "./index.js";
import type { MultipartLimitsType } from "./index.js";

/**
 * Every case is read whole and one byte at a time. Where the result differs
 * from busboy's, it is on purpose: a crossed limit is an error and never a cut
 * value, a path is kept, and a part without a `form-data` disposition is an
 * error.
 */

/** A part read: its kind, name, content, type and, for a file, its file name. */
type ResultType = (string | undefined)[];

type CaseType = {
    what: string;
    boundary?: string;
    body: string;
    limits?: MultipartLimitsType;
    parts: ResultType[];
    /** The `limit` or the `reason` of the error that ends the reading. */
    error?: string;
};

const paz = "---------------------------paZqsnEHRufoShdX6fh0lUhXBP4k";
const web = "----WebKitFormBoundaryTB2MiQ36fnSJlrhY";
const disposition = "Content-Disposition: form-data; ";
const octet = "Content-Type: application/octet-stream";

/** The lines of a body with the usual boundary, closed. */
function closed(...parts: string[][]): string {
    return `${opened(...parts)}\r\n--${paz}--`;
}

/** The lines of a body with the usual boundary, not closed. */
function opened(...parts: string[][]): string {
    return parts
        .map((lines) => [`--${paz}`, ...lines].join("\r\n"))
        .join("\r\n");
}

/** The lines of a field. */
function field(name: string, value: string, ...headers: string[]): string[] {
    return [`${disposition}name="${name}"`, ...headers, "", value];
}

/** The lines of a file. */
function file(
    name: string,
    filename: string,
    content: string,
    type = octet,
): string[] {
    return [
        `${disposition}name="${name}"; filename="${filename}"`,
        type,
        "",
        content,
    ];
}

const binary = "application/octet-stream";
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const textType = "Content-Type: text/plain; charset=utf8";
const foldedType = "Content-Type: \r\n text/plain; charset=utf8";
const two = closed(
    field("file_name_0", "a"),
    file("upload_file_0", "notes.txt", "bc", foldedType),
);
const long = (letter: string) => `${letter.repeat(8 * 1024)}.txt`;

const cases: CaseType[] = [
    {
        what: "fields and files",
        body: closed(
            field("file_name_0", "super alpha file"),
            field("file_name_1", "super beta file"),
            file("upload_file_0", "1k_a.dat", "A".repeat(1023)),
            file("upload_file_1", "1k_b.dat", "B".repeat(1023)),
        ),
        parts: [
            ["field", "file_name_0", "super alpha file", "text/plain"],
            ["field", "file_name_1", "super beta file", "text/plain"],
            ["file", "upload_file_0", "A".repeat(1023), binary, "1k_a.dat"],
            ["file", "upload_file_1", "B".repeat(1023), binary, "1k_b.dat"],
        ],
    },
    {
        what: "fields only",
        boundary: web,
        body: [
            `--${web}`,
            `${disposition}name="cont"`,
            "",
            "some random content",
            `--${web}`,
            `${disposition}name="pass"`,
            "",
            "some random pass",
            `--${web}`,
            `${disposition}name=bit`,
            "",
            "2",
            `--${web}--`,
        ].join("\r\n"),
        parts: [
            ["field", "cont", "some random content", "text/plain"],
            ["field", "pass", "some random pass", "text/plain"],
            ["field", "bit", "2", "text/plain"],
        ],
    },
    {
        what: "no fields and no files",
        boundary: web,
        body: "",
        parts: [],
        error: "incomplete",
    },
    {
        what: "a file size limit",
        body: closed(
            field("file_name_0", "super alpha file"),
            file("upload_file_0", "1k_a.dat", alphabet),
        ),
        limits: { maximumFileSize: 13 },
        parts: [["field", "file_name_0", "super alpha file", "text/plain"]],
        error: "maximumFileSize",
    },
    {
        what: "a field size limit",
        body: closed(field("file_name_0", "super alpha file")),
        limits: { maximumFieldSize: 5 },
        parts: [],
        error: "maximumFieldSize",
    },
    {
        what: "paths in file names",
        body: closed(
            file("upload_file_0", "/tmp/1k_a.dat", alphabet),
            file("upload_file_1", "C:\\files\\1k_b.dat", alphabet),
            file("upload_file_2", "relative/1k_c.dat", alphabet),
        ),
        parts: [
            ["file", "upload_file_0", alphabet, binary, "/tmp/1k_a.dat"],
            ["file", "upload_file_1", alphabet, binary, "C:\\files\\1k_b.dat"],
            ["file", "upload_file_2", alphabet, binary, "relative/1k_c.dat"],
        ],
    },
    {
        what: "an empty content type and an empty disposition",
        boundary: web,
        body: [
            `--${web}`,
            `${disposition}name="cont"`,
            "Content-Type: ",
            "",
            "some random content",
            `--${web}`,
            "Content-Disposition: ",
            "",
            "some random pass",
            `--${web}--`,
        ].join("\r\n"),
        parts: [["field", "cont", "some random content", "text/plain"]],
        error: "malformed",
    },
    {
        what: "a Unicode filename",
        body: closed([
            `${disposition}name="file"; filename*=utf-8''n%C3%A4me.txt`,
            octet,
            "",
            alphabet,
        ]),
        parts: [["file", "file", alphabet, binary, "näme.txt"]],
    },
    {
        what: "stopped mid-header",
        boundary: "asdasdasdasd",
        body: [
            "--asdasdasdasd\r\n",
            "Content-Type: text/plain\r\n",
            'Content-Disposition: form-data; name="foo"\r\n',
            "\r\n",
            "asd\r\n",
            "--asdasdasdasd--",
        ].join(":)"),
        parts: [],
        error: "incomplete",
    },
    {
        what: "a content type for a field",
        body: closed(field("cont", "{}", "Content-Type: application/json")),
        parts: [["field", "cont", "{}", "application/json"]],
    },
    { what: "an empty form", body: `--${paz}--`, parts: [] },
    {
        what: "stopped mid-file, before any content",
        body: `${opened([
            `${disposition}name=upload_file_0; filename="1k_a.dat"`,
            octet,
            "Content-Transfer-Encoding: binary",
            "",
            "",
        ])}`,
        parts: [],
        error: "incomplete",
    },
    {
        what: "stopped mid-file",
        body: opened(file("upload_file_0", "1k_a.dat", "a")),
        parts: [],
        error: "incomplete",
    },
    {
        what: "a text file with a charset",
        body: closed(file("upload_file_0", "notes.txt", "a", textType)),
        parts: [["file", "upload_file_0", "a", "text/plain", "notes.txt"]],
    },
    {
        what: "a folded header value",
        body: closed(file("upload_file_0", "notes.txt", "a", foldedType)),
        parts: [["file", "upload_file_0", "a", "text/plain", "notes.txt"]],
    },
    {
        what: "no disposition",
        body: closed([textType, "", "a"]),
        parts: [],
        error: "malformed",
    },
    {
        what: "a long field before a file",
        body: closed(
            field("file_name_0", "a".repeat(64 * 1024)),
            file("upload_file_0", "notes.txt", "bc", foldedType),
        ),
        limits: { maximumFieldSize: Infinity },
        parts: [
            ["field", "file_name_0", "a".repeat(64 * 1024), "text/plain"],
            ["file", "upload_file_0", "bc", "text/plain", "notes.txt"],
        ],
    },
    {
        what: "a parts limit",
        body: two,
        limits: { maximumParts: 1 },
        parts: [["field", "file_name_0", "a", "text/plain"]],
        error: "maximumParts",
    },
    {
        what: "an oversized part header",
        body: closed(
            file("upload_file_0", `${"a".repeat(64 * 1024)}.txt`, "ab"),
        ),
        parts: [],
        error: "maximumHeaderSize",
    },
    {
        what: "a CR held back before more content",
        body: closed(
            file(
                "upload_file_0",
                "notes.txt",
                `${"a".repeat(31)}\r${"b".repeat(40)}`,
                textType,
            ),
        ),
        parts: [
            [
                "file",
                "upload_file_0",
                `${"a".repeat(31)}\r${"b".repeat(40)}`,
                "text/plain",
                "notes.txt",
            ],
        ],
    },
    {
        what: "a header size limit for each part",
        body: closed(
            file("upload_file_0", long("a"), "ab", textType),
            file("upload_file_1", long("b"), "cd", textType),
            file("upload_file_2", long("c"), "ef", textType),
        ),
        parts: [
            ["file", "upload_file_0", "ab", "text/plain", long("a")],
            ["file", "upload_file_1", "cd", "text/plain", long("b")],
            ["file", "upload_file_2", "ef", "text/plain", long("c")],
        ],
    },
    {
        what: "an empty part",
        boundary: "d1bf46b3-aa33-4061-b28d-6c5ced8b08ee",
        body: [
            "\r\n--d1bf46b3-aa33-4061-b28d-6c5ced8b08ee\r\n",
            "Content-Type: application/gzip\r\n" +
                "Content-Encoding: gzip\r\n" +
                "Content-Disposition: form-data; name=batch-1; filename=batch-1" +
                "\r\n\r\n",
            "\r\n--d1bf46b3-aa33-4061-b28d-6c5ced8b08ee--",
        ].join(""),
        parts: [["file", "batch-1", "", "application/gzip", "batch-1"]],
    },
];

/** Reads a case: the whole parts and what ended the reading. */
async function run(
    { boundary = paz, limits }: CaseType,
    source: Uint8Array | Uint8Array[],
) {
    const parts: ResultType[] = [];
    try {
        for await (const part of readMultipart({
            source,
            contentType: `multipart/form-data; boundary=${boundary}`,
            ...limits,
        })) {
            parts.push(
                part.type === "field"
                    ? ["field", part.name, part.value, part.mimeType]
                    : [
                          "file",
                          part.name,
                          await new Response(part.stream).text(),
                          part.mimeType,
                          part.filename,
                      ],
            );
        }
    } catch (error) {
        if (!MultipartError.is(error)) throw error;
        const { details } = error;

        return {
            parts,
            error:
                details.reason === "too-large" ? details.limit : details.reason,
        };
    }

    return { parts };
}

describe("the busboy cases", () => {
    it.each(cases)("$what", async (given) => {
        const bytes = new TextEncoder().encode(given.body);
        const expected = {
            parts: given.parts,
            ...(given.error ? { error: given.error } : {}),
        };

        expect(await run(given, bytes)).toEqual(expected);
        expect(
            await run(
                given,
                Array.from(bytes, (byte) => Uint8Array.of(byte)),
            ),
        ).toEqual(expected);
    });
});
