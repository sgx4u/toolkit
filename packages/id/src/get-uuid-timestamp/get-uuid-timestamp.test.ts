import { describe, expect, it } from "vitest";
import { getUuidTimestamp } from "./get-uuid-timestamp.js";

describe("getUuidTimestamp", () => {
    it.each([
        "C232AB00-9414-11EC-B3C8-9F6BDECED846",
        "1EC9414C-232A-6B00-B3C8-9F6BDECED846",
        "017F22E2-79B0-7CC3-98C4-DC0C0C07398F",
    ])("reads the time of the RFC 9562 example %s", (id) => {
        expect(getUuidTimestamp(id)?.getTime()).toBe(1645557742000);
    });

    it("reads a time before 1970", () => {
        expect(
            getUuidTimestamp(
                "00000000-0000-1000-8000-000000000000",
            )?.toISOString(),
        ).toBe("1582-10-15T00:00:00.000Z");
    });

    it("rounds a time before 1970 down, not toward zero", () => {
        expect(
            getUuidTimestamp(
                "00000001-0000-1000-8000-000000000000",
            )?.toISOString(),
        ).toBe("1582-10-15T00:00:00.000Z");
    });

    it.each([
        "",
        "not a uuid",
        "017f22e279b07cc398c4dc0c0c07398f",
        "017f22e2-79b0-7cc3-18c4-dc0c0c07398f",
        "2ed6657d-e927-568b-95e1-2665a8aea6a2",
        "550e8400-e29b-41d4-a716-446655440000",
        "00000000-0000-0000-0000-000000000000",
    ])("gives undefined for %j", (text) => {
        expect(getUuidTimestamp(text)).toBeUndefined();
    });
});
