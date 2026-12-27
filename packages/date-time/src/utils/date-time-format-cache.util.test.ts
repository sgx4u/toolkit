import { describe, expect, it } from "vitest";
import { cachedDateTimeFormat } from "./date-time-format-cache.util.js";

describe("cachedDateTimeFormat", () => {
    it("returns the same formatter for the same locale and options", () => {
        const options = { month: "long", timeZone: "UTC" } as const;
        const first = cachedDateTimeFormat({ locale: "en-US", options });

        expect(
            cachedDateTimeFormat({ locale: "en-US", options: { ...options } }),
        ).toBe(first);
        expect(cachedDateTimeFormat({ locale: "de", options })).not.toBe(first);
        expect(cachedDateTimeFormat({ locale: undefined, options })).toBe(
            cachedDateTimeFormat({ locale: undefined, options }),
        );
        expect(first?.format(Date.UTC(2026, 4, 1))).toBe("May");
    });

    it("tells a locale list from a single locale", () => {
        const options = { month: "long", timeZone: "UTC" } as const;

        expect(
            cachedDateTimeFormat({ locale: ["de", "en"], options }),
        ).not.toBe(cachedDateTimeFormat({ locale: "de", options }));
    });

    it("is cleared when it is full, so input cannot grow it without bound", () => {
        const options = { year: "numeric", timeZone: "UTC" } as const;
        const before = cachedDateTimeFormat({ locale: "en-US", options });
        const zones = Intl.supportedValuesOf("timeZone").slice(0, 250);
        expect(zones.length).toBe(250);
        for (const timeZone of zones) {
            cachedDateTimeFormat({
                locale: "en-US",
                options: { year: "numeric", timeZone },
            });
        }

        const after = cachedDateTimeFormat({ locale: "en-US", options });

        expect(after).not.toBe(before);
        expect(after?.format(Date.UTC(2026, 0, 1))).toBe("2026");
    });

    it("returns undefined when Intl rejects the locale or the time zone", () => {
        expect(
            cachedDateTimeFormat({
                locale: "not a locale",
                options: { timeZone: "UTC" },
            }),
        ).toBeUndefined();
        expect(
            cachedDateTimeFormat({
                locale: "en-US",
                options: { timeZone: "Not/AZone" },
            }),
        ).toBeUndefined();
    });
});
