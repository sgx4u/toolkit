import { describe, expect, it } from "vitest";
import { isUuid } from "./is-uuid.js";
import type { UuidVersionType } from "./is-uuid.type.js";

const version4 = "550e8400-e29b-41d4-a716-446655440000";
const version7 = "018f4e1a-7b3c-7d2e-9f10-123456789abc";
const nil = "00000000-0000-0000-0000-000000000000";
const max = "ffffffff-ffff-ffff-ffff-ffffffffffff";

describe("isUuid", () => {
    it("accepts any version, the nil UUID and the max UUID", () => {
        expect(isUuid(version4)).toBe(true);
        expect(isUuid(version7)).toBe(true);
        expect(isUuid(version4.toUpperCase())).toBe(true);
        expect(isUuid(nil)).toBe(true);
        expect(isUuid(max)).toBe(true);
        expect(isUuid({ text: version4, version: "any" })).toBe(true);
    });

    it("checks the version digit", () => {
        expect(isUuid({ text: version4, version: 4 })).toBe(true);
        expect(isUuid({ text: version4, version: 7 })).toBe(false);
        expect(isUuid({ text: version7, version: 7 })).toBe(true);
        expect(isUuid({ text: version7, version: 7 })).toBe(true);
        expect(isUuid({ text: nil, version: 4 })).toBe(false);
    });

    it("rejects a wrong variant, version 0 and version 9", () => {
        expect(isUuid("550e8400-e29b-41d4-c716-446655440000")).toBe(false);
        expect(isUuid("550e8400-e29b-01d4-a716-446655440000")).toBe(false);
        expect(isUuid("550e8400-e29b-91d4-a716-446655440000")).toBe(false);
    });

    it("rejects other shapes", () => {
        expect(isUuid(`{${version4}}`)).toBe(false);
        expect(isUuid(`urn:uuid:${version4}`)).toBe(false);
        expect(isUuid(version4.replaceAll("-", ""))).toBe(false);
        expect(isUuid(`${version4}\n`)).toBe(false);
        expect(isUuid("")).toBe(false);
    });

    it("gives false for a version outside the type", () => {
        const versions = [0, 9, 4.5, Number.NaN, "nil", "4", null];
        for (const version of versions) {
            expect(
                isUuid({ text: version4, version: version as UuidVersionType }),
            ).toBe(false);
        }
    });
});
