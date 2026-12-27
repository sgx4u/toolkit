import { describe, expect, it } from "vitest";
import { decodeVector } from "./decode-vector.js";

describe("decodeVector", () => {
    it("reads floats", () => {
        expect(decodeVector("AACAPwAAAMA=")).toEqual(Float32Array.of(1, -2));
        expect(decodeVector("")).toEqual(new Float32Array());
    });

    it.each(["AAA=", "@@@@", "AACAPwA"])("gives undefined for %s", (text) => {
        expect(decodeVector(text)).toBeUndefined();
    });
});
