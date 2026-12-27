import { describe, expect, it } from "vitest";
import { MultipartError } from "../index.js";

describe("MultipartError", () => {
    it("has a fixed name and code and the given details", () => {
        const error = new MultipartError("cut off", {
            details: { reason: "incomplete" },
        });

        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe("MultipartError");
        expect(error.code).toBe("MULTIPART");
        expect(error.details).toEqual({ reason: "incomplete" });
        expect(MultipartError.is(error)).toBe(true);
    });

    it("does not take another error for one", () => {
        expect(MultipartError.is(new Error("cut off"))).toBe(false);
        expect(MultipartError.is(undefined)).toBe(false);
    });
});
