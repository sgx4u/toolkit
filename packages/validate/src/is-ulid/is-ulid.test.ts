import { describe, expect, it } from "vitest";
import { isUlid } from "./is-ulid.js";

describe("isUlid", () => {
    it("accepts 26 Crockford characters in either case", () => {
        expect(isUlid("01ARZ3NDEKTSV4RRFFQ69G5FAV")).toBe(true);
        expect(isUlid("01arz3ndektsv4rrffq69g5fav")).toBe(true);
        expect(isUlid("7ZZZZZZZZZZZZZZZZZZZZZZZZZ")).toBe(true);
    });

    it("rejects excluded letters, an overflow and a wrong length", () => {
        expect(isUlid("01ARZ3NDEKTSV4RRFFQ69G5FAI")).toBe(false);
        expect(isUlid("01ARZ3NDEKTSV4RRFFQ69G5FAU")).toBe(false);
        expect(isUlid("8ZZZZZZZZZZZZZZZZZZZZZZZZZ")).toBe(false);
        expect(isUlid("01ARZ3NDEKTSV4RRFFQ69G5FA")).toBe(false);
        expect(isUlid("01ARZ3NDEKTSV4RRFFQ69G5FAVV")).toBe(false);
        expect(isUlid("01ARZ3NDEKTSV4RRFFQ69G5FA\u212A")).toBe(false);
        expect(isUlid("")).toBe(false);
    });
});
