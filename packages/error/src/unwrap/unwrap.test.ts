import { describe, expect, it } from "vitest";
import { unwrap } from "./unwrap.js";

describe("unwrap", () => {
    it("returns the value of a success", () => {
        expect(unwrap({ ok: true, value: 5 })).toBe(5);
    });

    it("throws the error of a failure as it is", () => {
        const error = new Error("x");
        expect(() => unwrap({ ok: false, error })).toThrow(error);
    });
});
