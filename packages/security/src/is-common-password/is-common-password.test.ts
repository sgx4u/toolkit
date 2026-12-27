import { describe, expect, it } from "vitest";
import { isCommonPassword } from "./is-common-password.js";

describe("isCommonPassword", () => {
    it("accepts list entries without regard to ASCII case", () => {
        expect(isCommonPassword("password")).toBe(true);
        expect(isCommonPassword("123456")).toBe(true);
        expect(isCommonPassword("PASSWORD")).toBe(true);
        expect(isCommonPassword("Password")).toBe(true);
        expect(isCommonPassword("qwerty")).toBe(true);
    });

    it("rejects a password that is not on the list", () => {
        expect(isCommonPassword("correct horse battery staple")).toBe(false);
        expect(isCommonPassword("")).toBe(false);
        expect(isCommonPassword("this-is-not-on-the-common-list-9f3a")).toBe(
            false,
        );
    });
});
