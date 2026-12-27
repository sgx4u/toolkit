import { describe, expect, it } from "vitest";
import { isJsonMimeType } from "./is-json-mime-type.js";

describe("isJsonMimeType", () => {
    it.each([
        "application/json",
        "Application/JSON; charset=utf-8",
        "text/json",
        "application/ld+json",
    ])("gives true for %s", (mimeType) => {
        expect(isJsonMimeType(mimeType)).toBe(true);
    });

    it.each(["", "json", "application/jsonp", "application/x-ndjson"])(
        "gives false for %o",
        (mimeType) => {
            expect(isJsonMimeType(mimeType)).toBe(false);
        },
    );
});
