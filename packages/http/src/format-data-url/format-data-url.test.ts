import { describe, expect, it } from "vitest";
import { parseDataUrl } from "../parse-data-url/parse-data-url.js";
import { formatDataUrl } from "./format-data-url.js";

describe("formatDataUrl", () => {
    it("writes text and bytes", () => {
        expect(formatDataUrl({ data: "é" })).toBe(
            "data:text/plain;charset=utf-8;base64,w6k=",
        );
        expect(formatDataUrl({ data: new Uint8Array([0, 255]).buffer })).toBe(
            "data:application/octet-stream;base64,AP8=",
        );
        expect(formatDataUrl({ data: "a", mediaType: "text/csv" })).toBe(
            "data:text/csv;charset=utf-8;base64,YQ==",
        );
        expect(
            formatDataUrl({
                data: new Uint8Array([97, 0, 35, 255]),
                encoding: "percent",
            }),
        ).toBe("data:application/octet-stream,a%00%23%FF");
    });

    it.each(["base64", "percent"] as const)(
        "reads back what it writes with %s",
        (encoding) => {
            const bytes = Uint8Array.from({ length: 256 }, (_, index) => index);

            expect(
                parseDataUrl(formatDataUrl({ data: bytes, encoding }))?.bytes,
            ).toEqual(bytes);
        },
    );

    it.each(["a/b,c", "a/b#", "a/b\n", "a/b; base64"])(
        "refuses the media type %j",
        (mediaType) => {
            expect(() => formatDataUrl({ data: "", mediaType })).toThrow(
                RangeError,
            );
        },
    );
});
