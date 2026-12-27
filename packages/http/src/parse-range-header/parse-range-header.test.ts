import { describe, expect, it } from "vitest";
import { parseRangeHeader } from "./parse-range-header.js";

describe("parseRangeHeader", () => {
    it.each<[string, { start: number; end: number }[]]>([
        ["bytes=0-", [{ start: 0, end: 999 }]],
        ["Bytes = 990-2000", [{ start: 990, end: 999 }]],
        ["bytes=-5000", [{ start: 0, end: 999 }]],
        [
            "bytes=500-599,0-9, 10-19, 5-7,, 2000-",
            [
                { start: 0, end: 19 },
                { start: 500, end: 599 },
            ],
        ],
        ["bytes=-0", []],
        ["bytes=1000-1001", []],
    ])("reads %s", (header, expected) => {
        expect(parseRangeHeader({ header, size: 1000 })).toEqual(expected);
    });

    it("cannot serve a range of an empty body", () => {
        expect(parseRangeHeader({ header: "bytes=0-", size: 0 })).toEqual([]);
    });

    it.each([
        undefined,
        null,
        "",
        "items=0-1",
        "bytes=",
        "bytes=-",
        "bytes=5-1",
        "bytes=a-b",
        "bytes=0-1, x",
    ])("gives undefined for %o", (header) => {
        expect(parseRangeHeader({ header, size: 1000 })).toBeUndefined();
    });

    it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "gives undefined for the size %d",
        (size) => {
            expect(
                parseRangeHeader({ header: "bytes=0-1", size }),
            ).toBeUndefined();
        },
    );

    const lastModified = new Date("2026-11-26T22:00:00.500Z");
    const date = "Thu, 26 Nov 2026 22:00:00 GMT";

    it.each<[string | null | undefined, string | undefined]>([
        [undefined, undefined],
        [null, undefined],
        ['"v1"', '"v1"'],
        [' "v1" ', '"v1"'],
        [date, undefined],
        ["Thursday, 26-Nov-26 22:00:00 GMT", undefined],
    ])("reads the range when If-Range is %o", (ifRange, etag) => {
        expect(
            parseRangeHeader({
                header: "bytes=0-1",
                size: 10,
                ifRange,
                etag,
                lastModified,
            }),
        ).toEqual([{ start: 0, end: 1 }]);
    });

    it.each<[string, string | undefined, Date | undefined]>([
        ['"v2"', '"v1"', lastModified],
        ['W/"v1"', '"v1"', lastModified],
        ['"v1"', 'W/"v1"', lastModified],
        ['W/"v1"', 'W/"v1"', lastModified],
        ['"v1"', undefined, lastModified],
        ["v1", "v1", lastModified],
        ['"v1", "v2"', '"v1"', lastModified],
        ["*", '"v1"', lastModified],
        ["", '"v1"', lastModified],
        ["Thu, 26 Nov 2026 22:00:01 GMT", undefined, lastModified],
        ["Thu, 26 Nov 2026 21:59:59 GMT", undefined, lastModified],
        [date, '"v1"', undefined],
        [date, '"v1"', new Date(Number.NaN)],
        ["yesterday", '"v1"', lastModified],
    ])(
        "gives undefined for If-Range %o with the tag %o and the date %o",
        (ifRange, etag, changed) => {
            for (const header of ["bytes=0-1", "bytes=20-"]) {
                expect(
                    parseRangeHeader({
                        header,
                        size: 10,
                        ifRange,
                        etag,
                        lastModified: changed,
                    }),
                ).toBeUndefined();
            }
        },
    );
});
