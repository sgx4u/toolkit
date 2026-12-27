import { describe, expect, it } from "vitest";
import { toHeaderValue } from "./header-value.util.js";

describe("toHeaderValue", () => {
    it("gives one character for each UTF-8 byte", () => {
        expect(toHeaderValue("a-1")).toBe("a-1");
        expect(toHeaderValue("é")).toBe("\u00c3\u00a9");
    });
});
