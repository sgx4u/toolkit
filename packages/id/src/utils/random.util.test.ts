import { afterEach, describe, expect, it, vi } from "vitest";
import * as idPackage from "../index.js";
import { readAlphabet, readRandomBytes } from "./random.util.js";

/** One call of every function that draws random bytes. */
const randomCreators: Record<string, () => string> = {
    createNanoId: idPackage.createNanoId,
    createNumericCode: idPackage.createNumericCode,
    createObjectId: idPackage.createObjectId,
    createPrefixedId: () => idPackage.createPrefixedId("user"),
    createReadableCode: idPackage.createReadableCode,
    createToken: idPackage.createToken,
    createUlid: idPackage.createUlid,
    createUlidFactory: () => idPackage.createUlidFactory()(),
    createUuidV7: idPackage.createUuidV7,
    createUuidV7Factory: () => idPackage.createUuidV7Factory()(),
};

describe("random utilities", () => {
    afterEach(() => vi.unstubAllGlobals());

    it.each(Object.keys(randomCreators))(
        "%s throws without a secure random source",
        (name) => {
            vi.stubGlobal("crypto", undefined);

            expect(() => randomCreators[name]!()).toThrow(
                `${name}: crypto.getRandomValues is missing`,
            );
        },
    );

    it("fills the most bytes one call of the source gives", () => {
        const bytes = readRandomBytes({
            byteLength: 65_536,
            functionName: "f",
        });

        expect(bytes).toHaveLength(65_536);
        expect(bytes.subarray(65_000).some((byte) => byte !== 0)).toBe(true);
    });

    it("splits an alphabet by character", () => {
        expect(readAlphabet({ alphabet: "a😀", functionName: "f" })).toEqual([
            "a",
            "😀",
        ]);
    });
});
