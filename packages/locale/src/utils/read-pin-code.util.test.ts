import { describe, expect, it } from "vitest";
import { readPinCode } from "./read-pin-code.util.js";

describe("readPinCode", () => {
    it("reads the six digits", () => {
        expect(readPinCode("110001")).toBe("110001");
        expect(readPinCode(" 110 001 ")).toBe("110001");
    });

    it.each(["", "070001", "11000", "1100011", "110  001", "110-001"])(
        "rejects %j",
        (text) => {
            expect(readPinCode(text)).toBeUndefined();
        },
    );
});
