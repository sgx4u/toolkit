import { describe, expect, it } from "vitest";
import { formatUpiLink } from "./format-upi-link.js";
import type { FormatUpiLinkArgumentsType } from "./format-upi-link.type.js";

const payment: FormatUpiLinkArgumentsType = {
    payeeAddress: "shop@okaxis",
    payeeName: "Tea Shop",
};

describe("formatUpiLink", () => {
    it("writes every field", () => {
        expect(
            formatUpiLink({
                ...payment,
                amount: 0.1 + 0.2,
                note: "Tea & snacks + 50%",
                reference: "INV/42",
                merchantCode: "5814",
            }),
        ).toBe(
            "upi://pay?pa=shop@okaxis&pn=Tea%20Shop&mc=5814&tr=INV%2F42" +
                "&tn=Tea%20%26%20snacks%20%2B%2050%25&am=0.30&cu=INR",
        );
    });

    it("leaves out what is not given or empty", () => {
        expect(formatUpiLink({ ...payment, note: "", reference: "" })).toBe(
            "upi://pay?pa=shop@okaxis&pn=Tea%20Shop&cu=INR",
        );
    });

    it("writes a name that is the word null as it is", () => {
        expect(formatUpiLink({ ...payment, payeeName: "Null" })).toBe(
            "upi://pay?pa=shop@okaxis&pn=Null&cu=INR",
        );
    });

    it("writes the largest amount below a trillion rupees", () => {
        expect(
            formatUpiLink({ ...payment, amount: 999_999_999_999.99 }),
        ).toContain("&am=999999999999.99&");
    });

    it.each<Partial<FormatUpiLinkArgumentsType>>([
        { payeeAddress: "user@gmail.com" },
        { payeeName: "  " },
        { amount: 0 },
        { amount: 0.004 },
        { amount: -5 },
        { amount: Number.NaN },
        { amount: 1e12 },
        { merchantCode: "58" },
        { note: "\uD800" },
    ])("gives nothing for %j", (change) => {
        expect(formatUpiLink({ ...payment, ...change })).toBeUndefined();
    });
});
