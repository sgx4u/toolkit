import { describe, expect, it } from "vitest";
import { isIsoTime } from "./is-iso-time.js";

describe("isIsoTime", () => {
    it("accepts the default Zod time forms", () => {
        expect(isIsoTime("03:15")).toBe(true);
        expect(isIsoTime("03:15:00")).toBe(true);
        expect(isIsoTime("03:15:00.9999999")).toBe(true);
        expect(isIsoTime("00:00")).toBe(true);
        expect(isIsoTime({ text: "03:15:00", precision: 0 })).toBe(true);
        expect(isIsoTime({ text: "03:15", precision: -1 })).toBe(true);
        expect(isIsoTime({ text: "03:15:00.1", precision: 1 })).toBe(true);
    });

    it("rejects a zone, a leap second and a precision mismatch", () => {
        expect(isIsoTime("03:15:00Z")).toBe(false);
        expect(isIsoTime("24:00:00")).toBe(false);
        expect(isIsoTime("23:59:60")).toBe(false);
        expect(isIsoTime("3:15")).toBe(false);
        expect(isIsoTime({ text: "03:15", precision: 0 })).toBe(false);
        expect(isIsoTime({ text: "03:15:00", precision: -1 })).toBe(false);
        expect(isIsoTime("")).toBe(false);
    });

    it("gives false when the precision does not match", () => {
        expect(isIsoTime({ text: "03:15:00", precision: 3 })).toBe(false);
        expect(isIsoTime("03:15")).toBe(true);
    });
});
