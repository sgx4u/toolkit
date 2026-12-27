import { describe, expect, it } from "vitest";
import { isBase64 } from "./is-base64.js";

describe("isBase64", () => {
    it("accepts padded standard Base64", () => {
        expect(isBase64("YQ==")).toBe(true);
        expect(isBase64("YWI=")).toBe(true);
        expect(isBase64("YWJj")).toBe(true);
        expect(isBase64("+/+/")).toBe(true);
        expect(isBase64("")).toBe(true);
    });

    it("rejects missing padding, whitespace and other characters", () => {
        expect(isBase64("YQ")).toBe(false);
        expect(isBase64("YQ=")).toBe(false);
        expect(isBase64("YW Jj")).toBe(false);
        expect(isBase64("YWJj\n")).toBe(false);
        expect(isBase64("$$$$")).toBe(false);
        expect(isBase64("-_-_")).toBe(false);
    });

    it("reads the URL-safe alphabet when asked", () => {
        expect(isBase64({ text: "YQ", urlSafe: true })).toBe(true);
        expect(isBase64({ text: "-_-_", urlSafe: true })).toBe(true);
        expect(isBase64({ text: "", urlSafe: true })).toBe(true);
        expect(isBase64({ text: "YQ==", urlSafe: true })).toBe(false);
        expect(isBase64({ text: "+/+/", urlSafe: true })).toBe(false);
        expect(isBase64({ text: "Y", urlSafe: true })).toBe(false);
        expect(isBase64({ text: "YQ==", urlSafe: false })).toBe(true);
    });

    it("does not mutate the arguments", () => {
        const input = Object.freeze({ text: "YQ==", urlSafe: false });
        expect(isBase64(input)).toBe(true);
        expect(input).toEqual({ text: "YQ==", urlSafe: false });
    });
});
