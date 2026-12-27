import { describe, expect, it } from "vitest";
import { joinBytes, toBytes } from "./bytes.util.js";

describe("toBytes", () => {
    it("copies bytes and writes text as UTF-8", () => {
        const bytes = new Uint8Array([1, 2]);
        const copy = toBytes(bytes, "f", "data");
        copy[0] = 9;

        expect(bytes[0]).toBe(1);
        expect(toBytes(bytes.buffer, "f", "data")).toEqual(bytes);
        expect(toBytes("é", "f", "data")).toEqual(new Uint8Array([195, 169]));
    });

    it("reads any view by its bytes", () => {
        const buffer = new Uint8Array([1, 2, 3, 4]).buffer;

        expect(toBytes(new Uint16Array(buffer) as never, "f", "data")).toEqual(
            new Uint8Array([1, 2, 3, 4]),
        );
        expect(
            toBytes(new DataView(buffer, 1, 2) as never, "f", "data"),
        ).toEqual(new Uint8Array([2, 3]));
    });

    it.each([undefined, null, 5, { length: 2 }, [1, 2]])(
        "throws for %j, which is no text or bytes",
        (value) => {
            expect(() =>
                toBytes(value as unknown as string, "f", "data"),
            ).toThrow(RangeError);
            expect(() =>
                toBytes(value as unknown as string, "f", "data"),
            ).toThrow("f: data must be text or bytes, received ");
        },
    );
});

describe("joinBytes", () => {
    it("joins the parts in order into new bytes", () => {
        const first = new Uint8Array([1, 2]);
        const joined = joinBytes(first, new Uint8Array(), new Uint8Array([3]));

        expect(joined).toEqual(new Uint8Array([1, 2, 3]));
        joined[0] = 9;
        expect(first[0]).toBe(1);
        expect(joinBytes()).toEqual(new Uint8Array());
    });
});
