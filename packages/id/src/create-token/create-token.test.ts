import { describe, expect, it } from "vitest";
import { createToken } from "./create-token.js";

describe("createToken", () => {
    it("gives 32 bytes as URL-safe Base64 by default", () => {
        expect(createToken()).toMatch(/^[\w-]{43}$/);
        expect(createToken()).not.toBe(createToken());
    });

    it("writes hex", () => {
        expect(createToken({ encoding: "hex" })).toMatch(/^[0-9a-f]{64}$/);
    });

    it("writes the shortest and the longest token", () => {
        expect(createToken({ byteLength: 1, encoding: "hex" })).toMatch(
            /^[0-9a-f]{2}$/,
        );
        const hex = createToken({ byteLength: 65_536, encoding: "hex" });

        expect(hex).toHaveLength(131_072);
    });

    it("leaves the bytes of the source as they are", () => {
        const source = new Uint8Array([1, 2, 3]);

        expect(
            createToken({
                byteLength: 2,
                encoding: "hex",
                random: () => source,
            }),
        ).toBe("0102");
        expect([...source]).toEqual([1, 2, 3]);
    });

    it.each([0, 1.5, Number.NaN, 65_537])("refuses %s bytes", (byteLength) => {
        expect(() => createToken({ byteLength })).toThrow(RangeError);
    });
});
