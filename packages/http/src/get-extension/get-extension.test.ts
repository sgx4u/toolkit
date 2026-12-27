import { describe, expect, it } from "vitest";
import { getExtension } from "./get-extension.js";

describe("getExtension", () => {
    it.each([
        ["IMAGE/PNG", "png"],
        ["image/jpg", "jpg"],
        ["application/javascript; charset=utf-8", "js"],
        ["application/x-zip-compressed", "zip"],
        ["audio/mpeg", "mp3"],
        ["application/x-apple-diskimage", "dmg"],
        ["application/x-msdownload", "exe"],
        ["application/vnd.microsoft.portable-executable", "exe"],
        ["video/matroska", "mkv"],
        ["audio/x-aiff", "aif"],
    ])("reads %s", (mimeType, expected) => {
        expect(getExtension(mimeType)).toBe(expected);
    });

    it.each(["", "png", "image/unknown"])("gives undefined for %o", (value) => {
        expect(getExtension(value)).toBeUndefined();
    });
});
