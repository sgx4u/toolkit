import { expect, it } from "vitest";
import { isStreamBody } from "./stream-body.util.js";

it.each([
    ["a ReadableStream", new ReadableStream(), true],
    ["an async iterable", (async function* () {})(), true],
    ["a text", "a", false],
    ["bytes", new Uint8Array(1), false],
    ["a form", new FormData(), false],
    ["a Blob", new Blob(["a"]), false],
    ["null", null, false],
    ["undefined", undefined, false],
])("tells whether %s can be read only once", (_kind, body, expected) => {
    expect(isStreamBody(body)).toBe(expected);
});
