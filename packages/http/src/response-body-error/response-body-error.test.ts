import { describe, expect, it } from "vitest";
import { ResponseBodyError } from "../index.js";

describe("ResponseBodyError", () => {
    it("carries its name, code and details", () => {
        const error = new ResponseBodyError("Too large", {
            details: { reason: "too-large", maximumSize: 2 },
        });

        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe("ResponseBodyError");
        expect(error.code).toBe("RESPONSE_BODY");
        expect(error.details).toEqual({ reason: "too-large", maximumSize: 2 });
        expect(ResponseBodyError.is(error)).toBe(true);
        expect(ResponseBodyError.is(new Error("Too large"))).toBe(false);
    });
});
