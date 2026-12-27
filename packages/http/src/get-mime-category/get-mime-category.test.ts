import { describe, expect, it } from "vitest";
import { getMimeCategory } from "./get-mime-category.js";

describe("getMimeCategory", () => {
    it.each([
        ["image/png", "image"],
        ["video/mp4", "video"],
        ["audio/mpeg", "audio"],
        ["text/csv", "text"],
        ["application/ld+json", "text"],
        ["font/woff2", "font"],
        ["application/vnd.ms-fontobject", "font"],
        ["application/msword", "document"],
        [
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "document",
        ],
        ["text/rtf", "document"],
        ["application/zip", "archive"],
        ["application/octet-stream", "other"],
        ["nothing", "other"],
    ])("puts %s in %s", (mimeType, expected) => {
        expect(getMimeCategory(mimeType)).toBe(expected);
    });
});
