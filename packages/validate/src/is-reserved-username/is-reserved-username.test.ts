import { describe, expect, it } from "vitest";
import { isReservedUsername } from "./is-reserved-username.js";

describe("isReservedUsername", () => {
    it("accepts a reserved name without regard to ASCII case", () => {
        expect(isReservedUsername("admin")).toBe(true);
        expect(isReservedUsername("Admin")).toBe(true);
        expect(isReservedUsername("root")).toBe(true);
        expect(isReservedUsername("api")).toBe(true);
        expect(isReservedUsername("www")).toBe(true);
        expect(isReservedUsername("login")).toBe(true);
        expect(isReservedUsername("support")).toBe(true);
        expect(isReservedUsername("settings")).toBe(true);
    });

    it("rejects a free name and empty text", () => {
        expect(isReservedUsername("jane")).toBe(false);
        expect(isReservedUsername("")).toBe(false);
        expect(isReservedUsername("jane-doe")).toBe(false);
    });
});
