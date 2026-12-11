import { describe, expect, it, vi } from "vitest";
import { assertLocale, createCollator } from "./locale.util.js";

const options = {
    functionName: "test",
    numeric: false,
    sensitivity: "variant",
} as const;

describe("createCollator", () => {
    it("returns the cached collator for the same options", () => {
        const first = createCollator({ ...options, locale: "en" });
        expect(createCollator({ ...options, locale: "en" })).toBe(first);
        expect(
            createCollator({ ...options, locale: "en", numeric: true }),
        ).not.toBe(first);
        expect(
            createCollator({ ...options, locale: "en", sensitivity: "base" }),
        ).not.toBe(first);
    });

    it("keys a tag apart from a one-tag list and from no locale", () => {
        const tag = createCollator({ ...options, locale: "de" });
        const list = createCollator({ ...options, locale: ["de"] });
        const none = createCollator({ ...options, locale: undefined });
        expect(list).not.toBe(tag);
        expect(none).not.toBe(tag);
        expect(createCollator({ ...options, locale: ["de"] })).toBe(list);
        expect(createCollator({ ...options, locale: undefined })).toBe(none);
    });

    it("lets the locale check fill the cache", () => {
        const spy = vi.spyOn(Intl, "Collator");
        assertLocale("fr", "test");
        createCollator({ ...options, locale: "fr" });
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it("never caches a rejected locale", () => {
        const invalid = { ...options, locale: "not a tag" };
        expect(() => createCollator(invalid)).toThrow(
            new RangeError(
                'test: expected "locale" to be a BCP 47 language tag or a list of tags, but received "not a tag".',
            ),
        );
        expect(() => createCollator(invalid)).toThrow(RangeError);
    });

    it("passes a locale that is not a list of strings straight to Intl", () => {
        const spy = vi.spyOn(Intl, "Collator");
        const locale = {} as unknown as readonly string[];
        createCollator({ ...options, locale });
        createCollator({ ...options, locale });
        expect(spy).toHaveBeenCalledTimes(2);
        spy.mockRestore();
    });

    it("empties a full cache instead of growing it", () => {
        const first = createCollator({ ...options, locale: "en-AA" });
        for (let code = 0; code < 64; code += 1) {
            const region = String.fromCharCode(
                66 + Math.floor(code / 26),
                65 + (code % 26),
            );
            createCollator({ ...options, locale: `en-${region}` });
        }

        expect(createCollator({ ...options, locale: "en-AA" })).not.toBe(first);
    });
});
