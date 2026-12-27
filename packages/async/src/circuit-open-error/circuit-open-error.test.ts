import { expect, it } from "vitest";
import { CircuitOpenError } from "./circuit-open-error.js";

it("is an error that says how long to wait", () => {
    const error = new CircuitOpenError({ retryAfter: 20 });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("CircuitOpenError");
    expect(error.retryAfter).toBe(20);
});
