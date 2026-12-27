import { describe, expect, it } from "vitest";
import { PublicUrlError } from "../node.js";

describe("PublicUrlError", () => {
    it("carries its name, code and details", () => {
        const error = new PublicUrlError("Refused", {
            details: { reason: "port", hostname: "a.test" },
        });

        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe("PublicUrlError");
        expect(error.code).toBe("PUBLIC_URL");
        expect(error.details).toEqual({ reason: "port", hostname: "a.test" });
        expect(PublicUrlError.is(error)).toBe(true);
        expect(PublicUrlError.is(new Error("Refused"))).toBe(false);
    });
});
