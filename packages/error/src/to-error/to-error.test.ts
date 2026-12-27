import { describe, expect, it } from "vitest";
import { toError } from "./to-error.js";

describe("toError", () => {
    it("keeps an error as it is", () => {
        const error = new TypeError("x");
        expect(toError(error)).toBe(error);
    });

    it("keeps an error of another realm", () => {
        // Such an error is not `instanceof Error`, only tagged as one.
        const foreign = { [Symbol.toStringTag]: "Error", message: "far" };
        expect(toError(foreign)).toBe(foreign);
    });

    it("wraps a text, a number and null without a cause", () => {
        expect(toError("Disk full").message).toBe("Disk full");
        expect("cause" in toError(42)).toBe(false);
        expect("cause" in toError(null)).toBe(false);
    });

    it("keeps an object as the cause", () => {
        const body = { error: "Not found", status: 404 };
        const error = toError(body);
        expect(error.message).toBe("Not found");
        expect(error.cause).toBe(body);
    });

    it("never throws", () => {
        const { proxy, revoke } = Proxy.revocable({}, {});
        revoke();
        expect(toError(proxy)).toBeInstanceOf(Error);
        expect(toError(Object.create(null)).message).toBe("{}");
    });
});
