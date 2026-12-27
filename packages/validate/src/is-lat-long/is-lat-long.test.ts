import { describe, expect, it } from "vitest";
import { isLatLong } from "./is-lat-long.js";

describe("isLatLong", () => {
    it("matches every documented example", () => {
        expect(isLatLong("12.5, 77.5")).toBe(true);
        expect(isLatLong("91, 0")).toBe(false);
        expect(isLatLong("+12.5,-77.5")).toBe(true);
    });

    it("checks ranges, signs and decimals", () => {
        expect(isLatLong("-90, -180")).toBe(true);
        expect(isLatLong("90, 180")).toBe(true);
        expect(isLatLong("0, 181")).toBe(false);
        expect(isLatLong("-91, 0")).toBe(false);
        expect(isLatLong("12.5,77.5")).toBe(true);
        expect(isLatLong("12.5 , 77.5")).toBe(true);
        expect(isLatLong(" 12.5, 77.5")).toBe(false);
        expect(isLatLong(".5, 0")).toBe(false);
        expect(isLatLong("12., 0")).toBe(false);
        expect(isLatLong("12, 0, 1")).toBe(false);
        expect(isLatLong(`${"1".repeat(400)}, 0`)).toBe(false);
        expect(isLatLong("12,")).toBe(false);
        expect(isLatLong(",0")).toBe(false);
        expect(isLatLong("12a, 0")).toBe(false);
        expect(isLatLong("12,\t77")).toBe(true);
        expect(isLatLong("12,\n77")).toBe(true);
        expect(isLatLong("12,\u00a077")).toBe(true);
        expect(isLatLong("+, 0")).toBe(false);
    });

    it("covers empty text, emoji, combining marks, CRLF and a lone surrogate", () => {
        expect(isLatLong("")).toBe(false);
        expect(isLatLong("👨‍👩‍👧")).toBe(false);
        expect(isLatLong("e\u0301")).toBe(false);
        expect(isLatLong("مرحبا")).toBe(false);
        expect(isLatLong("你好")).toBe(false);
        expect(isLatLong("12,\r\n77")).toBe(true);
        expect(isLatLong("\uD800")).toBe(false);
    });

    it("finishes a long hostile input quickly", () => {
        const started = Date.now();
        expect(isLatLong(`${"1".repeat(100_000)},0`)).toBe(false);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
