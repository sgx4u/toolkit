import { describe, expect, it } from "vitest";
import { countSmsSegments } from "./count-sms-segments.js";

describe("countSmsSegments", () => {
    it("counts an ordinary GSM text", () => {
        expect(countSmsSegments("Hello")).toEqual({
            encoding: "gsm7",
            length: 5,
            segments: 1,
            remaining: 155,
            unsupported: [],
        });
        expect(countSmsSegments("Ça va? £5 @ Ünal\r\n").encoding).toBe("gsm7");
    });

    it("has no part for an empty text", () => {
        expect(countSmsSegments("")).toMatchObject({
            encoding: "gsm7",
            segments: 0,
            remaining: 160,
        });
    });

    it("splits GSM text at 160 and then by 153", () => {
        expect(countSmsSegments("a".repeat(160))).toMatchObject({
            segments: 1,
            remaining: 0,
        });
        expect(countSmsSegments("a".repeat(161))).toMatchObject({
            segments: 2,
            remaining: 145,
        });
        expect(countSmsSegments("a".repeat(306)).segments).toBe(2);
        expect(countSmsSegments("a".repeat(307)).segments).toBe(3);
    });

    it("counts an extension character twice and never splits it", () => {
        expect(countSmsSegments("\f^{}\\[~]|€")).toMatchObject({
            encoding: "gsm7",
            length: 20,
        });
        // 152 + 2 does not fit a part of 153.
        const text = `${"a".repeat(152)}€${"a".repeat(152)}`;
        expect(countSmsSegments(text)).toMatchObject({
            length: 306,
            segments: 3,
            remaining: 152,
        });
    });

    it("switches to UCS-2 and names the characters that force it", () => {
        expect(countSmsSegments("“It’s” ’ ok")).toMatchObject({
            encoding: "ucs2",
            length: 11,
            segments: 1,
            remaining: 59,
            unsupported: ["“", "’", "”"],
        });
        expect(countSmsSegments("नमस्ते").encoding).toBe("ucs2");
        expect(countSmsSegments("e\u0301 👨‍👩‍👧").unsupported).toEqual([
            "e\u0301",
            "👨‍👩‍👧",
        ]);
    });

    it("splits UCS-2 at 70 and then by 67, keeping surrogate pairs", () => {
        expect(countSmsSegments("я".repeat(70)).segments).toBe(1);
        expect(countSmsSegments("я".repeat(71))).toMatchObject({
            segments: 2,
            remaining: 63,
        });
        const text = `${"я".repeat(66)}😀${"я".repeat(66)}`;
        expect(countSmsSegments(text)).toMatchObject({
            length: 134,
            segments: 3,
            remaining: 66,
        });
    });
});
