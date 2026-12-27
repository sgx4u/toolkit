import { describe, expect, it } from "vitest";
import { parseContentType } from "./parse-content-type.js";

describe("parseContentType", () => {
    it("reads a form upload type", () => {
        expect(
            parseContentType('multipart/form-data; boundary="--a;B" ; x'),
        ).toEqual({
            mediaType: "multipart/form-data",
            type: "multipart",
            subtype: "form-data",
            boundary: "--a;B",
            parameters: { boundary: "--a;B" },
        });
    });

    it("reads a suffix", () => {
        expect(parseContentType("application/vnd.api+json")?.suffix).toBe(
            "json",
        );
    });

    it.each(["", "json", "text/", "/html", "text/html, text/plain", "a b/c"])(
        "gives undefined for %o",
        (value) => {
            expect(parseContentType(value)).toBeUndefined();
        },
    );
});
