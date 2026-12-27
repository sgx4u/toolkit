import { describe, expect, it } from "vitest";
import {
    computeOneTimeCode,
    getOneTimePasswordSecretBytes,
} from "./one-time-password.util.js";

describe("one-time password utils", () => {
    it("reads a secret and computes its code", async () => {
        const secret = getOneTimePasswordSecretBytes(
            "f",
            "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
        );

        expect(
            await computeOneTimeCode({
                functionName: "f",
                secret,
                counter: 0,
                digits: 6,
                algorithm: "SHA-1",
            }),
        ).toBe("755224");
    });
});
