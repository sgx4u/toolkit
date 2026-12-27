import { describe, expect, it } from "vitest";
import { safeDecode } from "./decode.util.js";

describe("safeDecode", () => {
    it("decodes what is valid and keeps the rest", () => {
        expect(safeDecode("a%20b%zz")).toBe("a b%zz");
        expect(safeDecode("%C3%A9 %FF")).toBe("é %FF");
    });
});
