import { describe, expect, it } from "vitest";
import { stripDiacritics } from "./diacritics.util.js";

describe("stripDiacritics", () => {
    it("maps Latin letters and leaves other scripts", () => {
        expect(stripDiacritics("Éric")).toBe("Eric");
        expect(stripDiacritics("Søren")).toBe("Soren");
        expect(stripDiacritics("e\u0301")).toBe("e");
        expect(stripDiacritics("مرحبا")).toBe("مرحبا");
        expect(stripDiacritics("")).toBe("");
    });
});
