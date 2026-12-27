import { describe, expect, it } from "vitest";
import { getOwn } from "./transition.util.js";

describe("getOwn", () => {
    it("reads own properties only", () => {
        const table: Record<string, number> = { a: 1 };

        expect(getOwn(table, "a")).toBe(1);
        expect(getOwn(table, "toString")).toBeUndefined();
        expect(
            getOwn(undefined as typeof table | undefined, "a"),
        ).toBeUndefined();
    });
});
