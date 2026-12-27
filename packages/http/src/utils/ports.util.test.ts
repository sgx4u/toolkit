import { describe, expect, it } from "vitest";
import { assertPorts } from "./ports.util.js";

describe("assertPorts", () => {
    it("accepts the first and the last port", () => {
        expect(() => assertPorts("fn", [1, 65_535])).not.toThrow();
    });

    it.each([0, 65_536, 80.5, -1, Number.NaN])("refuses %s", (port) => {
        expect(() => assertPorts("fn", [port])).toThrow(
            new RangeError(
                `fn: allowedPorts must be ports from 1 to 65535, received ${port}`,
            ),
        );
    });
});
