import { describe, expect, it, vi } from "vitest";
import { sortBy } from "../sort-by/sort-by.js";
import { cachedCollator } from "./locale.util.js";

const options = {
    functionName: "test",
    numeric: false,
    sensitivity: "variant",
} as const;

describe("cachedCollator", () => {
    it("returns the cached collator for the same options", () => {
        const first = cachedCollator({ ...options, locale: "en" });
        expect(cachedCollator({ ...options, locale: "en" })).toBe(first);
        expect(
            cachedCollator({ ...options, locale: "en", numeric: true }),
        ).not.toBe(first);
        expect(
            cachedCollator({ ...options, locale: "en", sensitivity: "base" }),
        ).not.toBe(first);
    });

    it("keys a tag apart from a one-tag list and from no locale", () => {
        const tag = cachedCollator({ ...options, locale: "de" });
        const list = cachedCollator({ ...options, locale: ["de"] });
        const none = cachedCollator({ ...options, locale: undefined });
        expect(list).not.toBe(tag);
        expect(none).not.toBe(tag);
        expect(cachedCollator({ ...options, locale: ["de"] })).toBe(list);
        expect(cachedCollator({ ...options, locale: undefined })).toBe(none);
    });

    it("builds one collator for a sort whose locale check runs first", () => {
        const spy = vi.spyOn(Intl, "Collator");
        expect(
            sortBy({ array: [2, 1], keys: [(item) => item], locale: "fr" }),
        ).toEqual([1, 2]);
        sortBy({ array: [2, 1], keys: [(item) => item], locale: "fr" });
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });

    it("never caches a rejected locale", () => {
        const invalid = { ...options, locale: "not a tag" };
        const error = new RangeError(
            'test: expected "locale" to be a BCP 47 language tag or a list of tags, but received "not a tag".',
        );
        expect(() => cachedCollator(invalid)).toThrow(error);
        expect(() => cachedCollator(invalid)).toThrow(error);
    });

    it("empties a full cache instead of growing it", () => {
        const first = cachedCollator({ ...options, locale: "en-AA" });
        for (let code = 0; code < 64; code += 1) {
            const region = String.fromCharCode(
                66 + Math.floor(code / 26),
                65 + (code % 26),
            );
            cachedCollator({ ...options, locale: `en-${region}` });
        }

        expect(cachedCollator({ ...options, locale: "en-AA" })).not.toBe(first);
    });
});
