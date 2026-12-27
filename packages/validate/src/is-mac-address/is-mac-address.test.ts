import { describe, expect, it } from "vitest";
import { isMacAddress } from "./is-mac-address.js";
import type { MacAddressDelimiterType } from "./is-mac-address.type.js";

describe("isMacAddress", () => {
    it("accepts six pairs joined by colons", () => {
        expect(isMacAddress("aa:bb:cc:dd:ee:ff")).toBe(true);
        expect(isMacAddress("00:1A:2B:3C:4D:5E")).toBe(true);
        expect(
            isMacAddress({ text: "aa:bb:cc:dd:ee:ff", delimiter: ":" }),
        ).toBe(true);
    });

    it("reads another delimiter when asked", () => {
        expect(
            isMacAddress({ text: "00-1A-2B-3C-4D-5E", delimiter: "-" }),
        ).toBe(true);
        expect(
            isMacAddress({ text: "aa.bb.cc.dd.ee.ff", delimiter: "." }),
        ).toBe(true);
        expect(
            isMacAddress({ text: "aaxbbxccxddxeexff", delimiter: "." }),
        ).toBe(false);
        expect(
            isMacAddress({ text: "aa:bb:cc:dd:ee:ff", delimiter: "-" }),
        ).toBe(false);
        expect(isMacAddress("aa-bb-cc-dd-ee-ff")).toBe(false);
    });

    it("rejects mixed letter case and other shapes", () => {
        expect(isMacAddress("aa:BB:cc:dd:ee:ff")).toBe(false);
        expect(isMacAddress("aabb.ccdd.eeff")).toBe(false);
        expect(isMacAddress("aabbccddeeff")).toBe(false);
        expect(isMacAddress("aa:bb:cc:dd:ee:ff:00:11")).toBe(false);
        expect(isMacAddress("gg:bb:cc:dd:ee:ff")).toBe(false);
        expect(isMacAddress("")).toBe(false);
    });

    it("gives false for a delimiter outside the type", () => {
        for (const delimiter of ["", " ", "::", undefined, null, 1]) {
            if (delimiter === undefined) continue;
            expect(
                isMacAddress({
                    text: "aa:bb:cc:dd:ee:ff",
                    delimiter: delimiter as MacAddressDelimiterType,
                }),
            ).toBe(false);
        }
    });
});
