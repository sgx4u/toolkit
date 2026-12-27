import { describe, expect, it } from "vitest";
import { isIdempotentMethod } from "./is-idempotent-method.js";

describe("isIdempotentMethod", () => {
    it.each(["GET", "head", "Options", "TRACE", "PUT", "delete"])(
        "gives true for %s",
        (method) => {
            expect(isIdempotentMethod(method)).toBe(true);
        },
    );

    it.each(["POST", "PATCH", "CONNECT", ""])(
        "gives false for %o",
        (method) => {
            expect(isIdempotentMethod(method)).toBe(false);
        },
    );
});
