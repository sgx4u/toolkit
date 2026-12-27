import { describe, expect, it } from "vitest";
import { isXid } from "./is-xid.js";

describe("isXid", () => {
    it("accepts 20 characters in either case", () => {
        expect(isXid("9m4e2mr0ui3e8a215n4g")).toBe(true);
        expect(isXid("9M4E2MR0UI3E8A215N4G")).toBe(true);
    });

    it("rejects a wrong length and empty text", () => {
        expect(isXid("9m4e2mr0ui3e8a215n4")).toBe(false);
        expect(isXid("")).toBe(false);
    });
});
