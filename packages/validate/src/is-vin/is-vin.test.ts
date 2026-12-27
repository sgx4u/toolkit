import { describe, expect, it } from "vitest";
import { isVin } from "./is-vin.js";

describe("isVin", () => {
    it("accepts published North American examples", () => {
        expect(isVin("1HGCM82633A004352")).toBe(true);
        expect(isVin("1hgcm82633a004352")).toBe(true);
        expect(isVin("11111111111111111")).toBe(true);
        expect(isVin("1M8GDM9AXKP042788")).toBe(true);
        expect(isVin("1HGCM82633A004353")).toBe(false);
        expect(isVin("LHGCM82683A004352")).toBe(true);
        expect(isVin("WVWZZZ3CZWE123456")).toBe(true);
    });

    it("rejects I, O, Q, a wrong length and empty text", () => {
        expect(isVin("1HGCM8263IA004352")).toBe(false);
        expect(isVin("1HGCM8263OA004352")).toBe(false);
        expect(isVin("1HGCM8263QA004352")).toBe(false);
        expect(isVin("1HGCM82633A00435")).toBe(false);
        expect(isVin("")).toBe(false);
        expect(isVin(" 1HGCM82633A004352")).toBe(false);
    });
});
