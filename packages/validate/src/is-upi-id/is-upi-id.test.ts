import { describe, expect, it } from "vitest";
import { isUpiId } from "./is-upi-id.js";

describe("isUpiId", () => {
    it.each([
        "sample.user@oksbi",
        "a.b-c_d1@OkSbi",
        "ab@ok",
        `${"a".repeat(256)}@${"b".repeat(64)}`,
    ])("accepts %s", (text) => {
        expect(isUpiId(text)).toBe(true);
    });

    it.each([
        "",
        "sample.user",
        "user@gmail.com",
        "a@ok",
        "ab@o",
        "ab@@ok",
        "ab@ok1",
        " ab@ok",
        `${"a".repeat(257)}@ok`,
        `ab@${"b".repeat(65)}`,
    ])("rejects %j", (text) => {
        expect(isUpiId(text)).toBe(false);
    });
});
