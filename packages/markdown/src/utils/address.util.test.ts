import { describe, expect, it } from "vitest";
import { encodeUnpairedParentheses } from "./address.util.js";

describe("encodeUnpairedParentheses", () => {
    it.each([
        ["a(b)", "a(b)"],
        ["a)", "a%29"],
        ["(a", "%28a"],
        [")(", "%29%28"],
    ])("writes %j as %j", (url, expected) => {
        expect(encodeUnpairedParentheses(url)).toBe(expected);
    });
});
