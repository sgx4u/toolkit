import { describe, expect, it, vi } from "vitest";
import { getSubtleCrypto } from "./subtle.util.js";

describe("getSubtleCrypto", () => {
    it("gives crypto.subtle or says why there is none", () => {
        expect(getSubtleCrypto("f")).toBe(crypto.subtle);
        vi.stubGlobal("crypto", undefined);

        expect(() => getSubtleCrypto("f")).toThrow(
            "f: crypto.subtle is not available",
        );
        vi.unstubAllGlobals();
    });
});
