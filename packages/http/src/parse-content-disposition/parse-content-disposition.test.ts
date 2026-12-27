import { describe, expect, it } from "vitest";
import { parseContentDisposition } from "./parse-content-disposition.js";

describe("parseContentDisposition", () => {
    it("reads a quoted name with ; and escapes", () => {
        expect(
            parseContentDisposition('Attachment; filename="a;\\"b\\".txt"'),
        ).toEqual({
            type: "attachment",
            filename: 'a;"b".txt',
            parameters: { filename: 'a;"b".txt' },
        });
    });

    it("falls back when filename* is bad", () => {
        expect(
            parseContentDisposition(
                "attachment; filename*=UTF-8''%E2; filename=x.txt",
            )?.filename,
        ).toBe("x.txt");
    });

    it("reads a disposition alone", () => {
        expect(parseContentDisposition("inline")).toEqual({
            type: "inline",
            parameters: {},
        });
    });

    it.each(["", "filename=a", "a b; filename=x"])(
        "gives undefined for %o",
        (value) => {
            expect(parseContentDisposition(value)).toBeUndefined();
        },
    );
});
