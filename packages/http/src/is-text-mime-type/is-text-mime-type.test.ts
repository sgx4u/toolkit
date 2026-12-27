import { describe, expect, it } from "vitest";
import { getMimeType } from "../get-mime-type/get-mime-type.js";
import { isTextMimeType } from "./is-text-mime-type.js";

describe("isTextMimeType", () => {
    it.each([
        "text/csv",
        "application/json; charset=utf-8",
        "application/xml",
        "application/atom+xml",
        "application/javascript",
        "application/x-www-form-urlencoded",
        "application/rtf",
        "model/obj",
    ])("gives true for %s", (mimeType) => {
        expect(isTextMimeType(mimeType)).toBe(true);
    });

    it.each(["a.srt", "a.pem", "a.php", "a.m3u8"])(
        "gives true for the type of %s",
        (name) => {
            expect(isTextMimeType(getMimeType(name)!)).toBe(true);
        },
    );

    it.each(["", "text", "image/png", "application/octet-stream"])(
        "gives false for %o",
        (mimeType) => {
            expect(isTextMimeType(mimeType)).toBe(false);
        },
    );
});
