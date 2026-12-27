import { describe, expect, it } from "vitest";
import { getObjectIdTimestamp } from "./get-object-id-timestamp.js";

describe("getObjectIdTimestamp", () => {
    it("reads the seconds in either case", () => {
        expect(
            getObjectIdTimestamp("507F1F77BCF86CD799439011")?.toISOString(),
        ).toBe("2012-10-17T21:13:27.000Z");
        expect(
            getObjectIdTimestamp("ffffffff0000000000000000")?.getTime(),
        ).toBe((2 ** 32 - 1) * 1000);
    });

    it.each(["", "507f1f77", "507f1f77bcf86cd79943901g"])(
        "gives undefined for %j",
        (text) => {
            expect(getObjectIdTimestamp(text)).toBeUndefined();
        },
    );
});
