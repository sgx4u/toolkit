import { describe, expect, it } from "vitest";
import { parseIfsc } from "./parse-ifsc.js";

describe("parseIfsc", () => {
    it("reads the bank and branch codes", () => {
        expect(parseIfsc(" sbin0001234 ")).toEqual({
            ifsc: "SBIN0001234",
            bankCode: "SBIN",
            branchCode: "001234",
        });
        expect(parseIfsc("HDFC0ABC123")?.branchCode).toBe("ABC123");
    });

    it.each(["", "SBIN1001234", "SBI00001234", "SBIN000123"])(
        "rejects %j",
        (text) => {
            expect(parseIfsc(text)).toBeUndefined();
        },
    );
});
