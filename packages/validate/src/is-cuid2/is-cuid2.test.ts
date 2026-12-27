import { describe, expect, it } from "vitest";
import { isCuid2 } from "./is-cuid2.js";

describe("isCuid2", () => {
    it("accepts lowercase letters and digits of any length", () => {
        expect(isCuid2("tz4a98xxat96iws9zmbrgj3a")).toBe(true);
        expect(isCuid2("abc")).toBe(true);
        expect(isCuid2("1abc")).toBe(true);
    });

    it("rejects upper case, punctuation and empty text", () => {
        expect(isCuid2("Value")).toBe(false);
        expect(isCuid2("tz4a98xx-at96")).toBe(false);
        expect(isCuid2("tz4a98xx at96")).toBe(false);
        expect(isCuid2("")).toBe(false);
    });
});
