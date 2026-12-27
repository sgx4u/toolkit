import { describe, expect, it } from "vitest";
import { isImei } from "./is-imei.js";

describe("isImei", () => {
    it("accepts published 15-digit IMEI numbers", () => {
        expect(isImei("352099001761481")).toBe(true);
        expect(isImei("35-209900-176148-1")).toBe(true);
        expect(isImei("490154203237518")).toBe(true);
    });

    it("rejects a failed checksum, a wrong length and empty text", () => {
        expect(isImei("35-209900-176148-2")).toBe(false);
        expect(isImei("35209900176148")).toBe(false);
        expect(isImei("3520990017614812")).toBe(false);
        expect(isImei("")).toBe(false);
    });
});
