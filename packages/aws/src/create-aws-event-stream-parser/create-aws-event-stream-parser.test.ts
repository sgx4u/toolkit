/*
 * The vectors below are the event stream test vectors of smithy-typescript,
 * https://github.com/smithy-lang/smithy-typescript, directory
 * packages/eventstream-codec/test_vectors, written here as Base64.
 *
 * Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
 * SPDX-License-Identifier: Apache-2.0.
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not
 * use this file except in compliance with the License. You may obtain a copy of
 * the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
 * License for the specific language governing permissions and limitations under
 * the License.
 */
// eslint-disable-next-line no-restricted-imports -- Node checks the result as a second implementation
import { crc32 } from "node:zlib";
import { describe, expect, it } from "vitest";
import { createAwsEventStreamParser } from "../index.js";

const vectors = {
    allHeaders:
        "AAAAzAAAAK8PrmTKCmV2ZW50LXR5cGUEAACgDAxjb250ZW50LXR5cGUHABBhcHBsaWNhdGlvbi9qc29uCmJvb2wgZmFsc2UBCWJvb2wgdHJ1ZQAEYnl0ZQLPCGJ5dGUgYnVmBgAUSSdtIGEgbGl0dGxlIHRlYXBvdCEJdGltZXN0YW1wCAAAAAAAhF/tBWludDE2AwAqBWludDY0BQAAAAACh1eyBHV1aWQJAQIDBAUGBwgJCgsMDQ4PEHsnZm9vJzonYmFyJ32rpfEM",
    emptyMessage: "AAAAEAAAAAAFwkjrfZjI/w==",
    int32Header: "AAAALQAAABBBxCS4CmV2ZW50LXR5cGUEAACgDHsnZm9vJzonYmFyJ3029ICg",
    payloadNoHeaders: "AAAAHQAAAAD9Uoxaeydmb28nOidiYXInfcNlOTY=",
    payloadOneStringHeader:
        "AAAAPQAAACAH/YOWDGNvbnRlbnQtdHlwZQcAEGFwcGxpY2F0aW9uL2pzb257J2Zvbyc6J2Jhcid9jZwIsQ==",
    corruptedHeaderLength:
        "AAAAPQAAACEH/YOWDGNvbnRlbnQtdHlwZQcAEGFwcGxpY2F0aW9uL2pzb257J2Zvbyc6J2Jhcid9jZwIsQ==",
    corruptedHeaders:
        "AAAAPQAAACAH/YOWDGNvbnRlbnQtdHlwZQcAEGFwcGxpY2F0aW9uL2pzb257YWZvbyc6J2Jhcid9jZwIsQ==",
    corruptedLength:
        "AAAAPgAAACAH/YOWDGNvbnRlbnQtdHlwZQcAEGFwcGxpY2F0aW9uL2pzb257J2Zvbyc6J2Jhcid9jZwIsQ==",
    corruptedPayload: "AAAAHQAAAAD9UoxaWydmb28nOidiYXInfcNlOTY=",
};

/** The bytes of a vector. */
function bytesOf(vector: string): Uint8Array {
    return new Uint8Array(Buffer.from(vector, "base64"));
}

/** A view of part of a larger buffer that holds the bytes. */
function viewOf<View>(
    bytes: Uint8Array,
    View: new (buffer: ArrayBuffer, offset: number, length: number) => View,
): View {
    const larger = new Uint8Array(bytes.length + 2);
    larger.set(bytes, 1);

    return new View(larger.buffer, 1, bytes.length);
}

/** Builds a message with correct checksums around any header bytes. */
function build(headers: number[], payload: number[] = []): Uint8Array {
    const size = 16 + headers.length + payload.length;
    const bytes = Buffer.alloc(size);
    bytes.writeUInt32BE(size, 0);
    bytes.writeUInt32BE(headers.length, 4);
    bytes.writeUInt32BE(crc32(bytes.subarray(0, 8)), 8);
    bytes.set([...headers, ...payload], 12);
    bytes.writeUInt32BE(crc32(bytes.subarray(0, size - 4)), size - 4);

    return new Uint8Array(bytes);
}

/** The start of a message that announces its size, with its checksum. */
function prelude(size: number): Uint8Array {
    const bytes = Buffer.alloc(12);
    bytes.writeUInt32BE(size, 0);
    bytes.writeUInt32BE(crc32(bytes.subarray(0, 8)), 8);

    return bytes;
}

const json = new TextEncoder().encode("{'foo':'bar'}");
const positive = [
    vectors.allHeaders,
    vectors.emptyMessage,
    vectors.int32Header,
    vectors.payloadNoHeaders,
    vectors.payloadOneStringHeader,
].map(bytesOf);
const expected = [
    {
        headers: {
            "event-type": 40_972,
            "content-type": "application/json",
            "bool false": false,
            "bool true": true,
            byte: -49,
            "byte buf": new TextEncoder().encode("I'm a little teapot!"),
            timestamp: new Date(8_675_309),
            int16: 42,
            int64: 42_424_242n,
            uuid: "01020304-0506-0708-090a-0b0c0d0e0f10",
        },
        payload: json,
    },
    { headers: {}, payload: new Uint8Array() },
    { headers: { "event-type": 40_972 }, payload: json },
    { headers: {}, payload: json },
    { headers: { "content-type": "application/json" }, payload: json },
];

describe("createAwsEventStreamParser", () => {
    it("reads the positive vectors however they are cut", () => {
        const stream = Buffer.concat(positive);
        for (let size = 1; size <= stream.length; size += 1) {
            const parser = createAwsEventStreamParser();
            const messages = [];
            for (let start = 0; start < stream.length; start += size) {
                messages.push(
                    ...parser.feed(stream.subarray(start, start + size)),
                );
            }

            parser.flush();
            expect(messages).toEqual(expected);
        }
    });

    it("copies what it is fed", () => {
        const chunk = positive[3]!.slice();
        const parser = createAwsEventStreamParser();
        const [message] = parser.feed(chunk);
        chunk.fill(0);

        expect(message!.payload).toEqual(json);
    });

    it.each([
        ["corruptedHeaderLength", "a prelude that does not match"],
        ["corruptedLength", "a prelude that does not match"],
        ["corruptedHeaders", "a message that does not match"],
        ["corruptedPayload", "a message that does not match"],
    ] as const)("refuses the %s vector", (name, reason) => {
        const parser = createAwsEventStreamParser();
        const call = () => parser.feed(bytesOf(vectors[name]));

        expect(call).toThrow(RangeError);
        expect(call).toThrow(reason);
        expect(() => parser.flush()).toThrow(reason);
        parser.reset();
        expect(parser.feed(positive[1]!)).toHaveLength(1);
    });

    it.each([
        ["an ArrayBuffer", (bytes: Uint8Array) => bytes.slice().buffer],
        ["a DataView", (bytes: Uint8Array) => viewOf(bytes, DataView)],
        [
            "a Uint8ClampedArray",
            (bytes: Uint8Array) => viewOf(bytes, Uint8ClampedArray),
        ],
    ])("reads the bytes of %s", (_, wrap) => {
        const parser = createAwsEventStreamParser();

        expect(parser.feed(wrap(positive[3]!))).toEqual([expected[3]]);
        parser.flush();
    });

    it.each([
        ["Blob", new Blob(["sekret"])],
        ["String", "sekret"],
        ["Array", [1, 2]],
        ["Null", null],
        ["Undefined", undefined],
    ])("refuses a chunk that is a %s until reset", (kind, chunk) => {
        const parser = createAwsEventStreamParser();
        const reason = new RegExp(
            `^createAwsEventStreamParser: chunk must be .*, received ${kind}$`,
        );

        expect(() => parser.feed(chunk as unknown as Uint8Array)).toThrow(
            reason,
        );
        expect(() => parser.feed(positive[1]!)).toThrow(reason);
        expect(() => parser.flush()).toThrow(reason);
        parser.reset();
        expect(parser.feed(positive[1]!)).toHaveLength(1);
    });

    it("returns an exception message as a message", () => {
        const name = [...new TextEncoder().encode(":message-type")];
        const value = [...new TextEncoder().encode("exception")];
        const [message] = createAwsEventStreamParser().feed(
            build([name.length, ...name, 7, 0, value.length, ...value]),
        );

        expect(message!.headers).toEqual({ ":message-type": "exception" });
    });

    it.each([
        ["an unknown type", [1, 97, 10]],
        ["past the headers", [1, 97, 4, 0]],
        ["past the headers", [9, 97]],
        ["not UTF-8", [1, 0xff, 0]],
    ])("refuses a header with %s", (reason, headers) => {
        expect(() => createAwsEventStreamParser().feed(build(headers))).toThrow(
            reason,
        );
    });

    it("refuses a message over the limit from its prelude", () => {
        const parser = createAwsEventStreamParser({ maximumMessageSize: 16 });

        expect(parser.feed(positive[1]!)).toHaveLength(1);
        expect(() => parser.feed(positive[3]!.subarray(0, 12))).toThrow(
            "createAwsEventStreamParser: maximumMessageSize must be at least the 29 bytes",
        );
    });

    it("takes a message of up to 24 MiB unless told otherwise", () => {
        const limit = 24 * 1024 * 1024;
        expect(createAwsEventStreamParser().feed(prelude(limit))).toEqual([]);
        expect(() =>
            createAwsEventStreamParser().feed(prelude(limit + 1)),
        ).toThrow("maximumMessageSize must be at least");
    });

    it("takes a message of any size when the limit is Infinity", () => {
        const parser = createAwsEventStreamParser({
            maximumMessageSize: Infinity,
        });

        expect(parser.feed(prelude(24 * 1024 * 1024 + 1))).toEqual([]);
    });

    it("keeps the last of two headers with one name", () => {
        const [message] = createAwsEventStreamParser().feed(
            build([1, 97, 0, 1, 97, 1]),
        );

        expect(message!.headers).toEqual({ a: false });
    });

    it("refuses lengths that cannot be", () => {
        const bytes = Buffer.alloc(12);
        bytes.writeUInt32BE(15, 0);
        bytes.writeUInt32BE(crc32(bytes.subarray(0, 8)), 8);

        expect(() => createAwsEventStreamParser().feed(bytes)).toThrow(
            "lengths that do not fit",
        );
    });

    it("refuses a stream that is cut short", () => {
        const parser = createAwsEventStreamParser();
        parser.feed(positive[0]!.subarray(0, 3));

        expect(() => parser.flush()).toThrow("3 bytes of a message");
        parser.reset();
        expect(() => parser.flush()).not.toThrow();
    });

    it.each([0, -1, Number.NaN])("refuses a limit of %d", (limit) => {
        expect(() =>
            createAwsEventStreamParser({ maximumMessageSize: limit }),
        ).toThrow(RangeError);
    });
});
