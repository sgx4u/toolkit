import { describe, expect, it } from "vitest";
import { ID_ALPHABETS } from "./id-alphabets.constant.js";
import { UUID_NAMESPACES } from "./uuid-namespaces.constant.js";

describe("the constants stored ids depend on", () => {
    it("keeps the namespaces of RFC 9562", () => {
        expect(UUID_NAMESPACES).toEqual({
            dns: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
            url: "6ba7b811-9dad-11d1-80b4-00c04fd430c8",
            oid: "6ba7b812-9dad-11d1-80b4-00c04fd430c8",
            x500: "6ba7b814-9dad-11d1-80b4-00c04fd430c8",
        });
    });

    it("keeps the characters of the other alphabets", () => {
        const { base62, digits, lowercase, urlSafe } = ID_ALPHABETS;
        expect(digits).toBe("0123456789");
        expect(lowercase).toBe(`${digits}abcdefghijklmnopqrstuvwxyz`);
        expect(base62).toBe(
            `${digits}ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz`,
        );
        expect(urlSafe).toBe(`${base62}_-`);
    });

    it("leaves the characters that look alike out of two alphabets", () => {
        const { base62, base58, noLookAlikes } = ID_ALPHABETS;
        expect(base58).toBe(
            [...base62].filter((c) => !"0OIl".includes(c)).join(""),
        );
        expect(noLookAlikes).toBe(
            [...base62.slice(0, 36)]
                .filter((c) => !"0O1IL".includes(c))
                .join(""),
        );
    });
});
