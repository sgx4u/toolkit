import { encodeBase64Url } from "@sgx4u/string";
import { describe, expect, it } from "vitest";
import { parseCursor } from "./parse-cursor.js";

describe("parseCursor", () => {
    it.each([
        undefined,
        null,
        "",
        "not a cursor",
        "a+b/",
        encodeBase64Url("{"),
        encodeBase64Url('{"id":1}'),
    ])("gives undefined for %j", (cursor) => {
        expect(parseCursor(cursor)).toBeUndefined();
    });
});
