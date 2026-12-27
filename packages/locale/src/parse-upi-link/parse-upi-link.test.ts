import { describe, expect, it } from "vitest";
import { formatUpiLink } from "../format-upi-link/format-upi-link.js";
import { parseUpiLink } from "./parse-upi-link.js";

describe("parseUpiLink", () => {
    it("reads what formatUpiLink writes", () => {
        const payment = {
            payeeAddress: "shop@okaxis",
            payeeName: "चाय Shop & Co",
            amount: 40.5,
            note: "1 + 1 = 2?",
            reference: "INV/42",
            merchantCode: "5814",
        };

        expect(parseUpiLink(formatUpiLink(payment)!)).toEqual(payment);
    });

    it("reads a scanned code with other fields", () => {
        expect(
            parseUpiLink(
                " UPI://pay?pa=shop@okaxis&pn=Tea+Shop&am=&cu=inr&tn=Null&mode=02&sign=abc ",
            ),
        ).toEqual({
            payeeAddress: "shop@okaxis",
            payeeName: "Tea Shop",
            amount: undefined,
            note: undefined,
            reference: undefined,
            merchantCode: undefined,
        });
    });

    it.each([
        ["10", 10],
        ["10.5", 10.5],
        ["10.000", 10],
    ])("reads the amount %j", (written, amount) => {
        expect(
            parseUpiLink(`upi://pay?pa=shop@okaxis&am=${written}`)?.amount,
        ).toBe(amount);
    });

    it.each([
        "",
        "https://pay?pa=shop@okaxis",
        "upi://collect?pa=shop@okaxis",
        "upi://pay?pn=Shop",
        "upi://pay?pa=shop",
        "upi://pay?pa=shop@okaxis&pa=other@okaxis",
        "upi://pay?pa=shop@okaxis&pn=%E0%A4",
        "upi://pay?pa=shop@okaxis&cu=USD",
        "upi://pay?pa=shop@okaxis&am=0",
        "upi://pay?pa=shop@okaxis&am=1e3",
        "upi://pay?pa=shop@okaxis&am=10.005",
        "upi://pay?pa=shop@okaxis&am=-1",
    ])("rejects %j", (text) => {
        expect(parseUpiLink(text)).toBeUndefined();
    });

    it("reads an amount below ten trillion", () => {
        const read = (amount: string) =>
            parseUpiLink(`upi://pay?pa=shop@okaxis&pn=A&am=${amount}`)?.amount;
        expect(read("9999999999999.99")).toBe(9_999_999_999_999.99);
        expect(read("10000000000000")).toBeUndefined();
    });
});
