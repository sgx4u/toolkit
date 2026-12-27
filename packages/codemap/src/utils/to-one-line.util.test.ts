import { describe, expect, it } from "vitest";
import { toOneLine } from "./to-one-line.util.js";

describe("toOneLine", () => {
    it("joins the lines of a text with one space", () => {
        expect(toOneLine("  Adds the tax\r\n\n   to a  price.\n")).toBe(
            "Adds the tax to a  price.",
        );
        expect(toOneLine("")).toBe("");
    });
});
