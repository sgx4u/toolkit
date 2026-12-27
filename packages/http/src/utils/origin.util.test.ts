import { describe, expect, it } from "vitest";
import { isListedOrigin } from "./origin.util.js";

describe("isListedOrigin", () => {
    const list = ["https://App.example.com/", "http://localhost:3000"];

    it.each([
        ["https://app.example.com", true],
        ["HTTP://LOCALHOST:3000", true],
        ["http://localhost", false],
        ["https://app.example.com.evil.example", false],
        ["null", false],
    ])("compares %s", (origin, expected) => {
        expect(isListedOrigin(origin, list)).toBe(expected);
    });
});
