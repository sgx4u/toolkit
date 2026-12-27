import { describe, expect, it } from "vitest";
import {
    mimeTypeAliases,
    mimeTypeExtensions,
} from "../data/mime-types.data.js";
import { getMimeType } from "./get-mime-type.js";

describe("getMimeType", () => {
    it.each([
        ["photo.jpeg", "image/jpeg"],
        ["C:\\files\\Report.PDF", "application/pdf"],
        ["/a.b/archive.tar.gz", "application/gzip"],
        [".env.json", "application/json"],
        [".png", "image/png"],
        [
            "docx",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ],
        ["app.mjs", "text/javascript"],
        ["App.dmg", "application/x-apple-diskimage"],
        ["installer.pkg", "application/octet-stream"],
        ["setup.exe", "application/x-msdownload"],
        ["setup.msi", "application/octet-stream"],
        ["server.cer", "application/pkix-cert"],
    ])("reads %s", (name, expected) => {
        expect(getMimeType(name)).toBe(expected);
    });

    it.each(["", "README", "/srv/json", "a.unknown", "a.", "constructor"])(
        "gives undefined for %o",
        (name) => {
            expect(getMimeType(name)).toBeUndefined();
        },
    );

    it("has each extension once and each alias point into the table", () => {
        const all = [...mimeTypeExtensions.values()].flat();

        expect(new Set(all).size).toBe(all.length);
        for (const [alias, target] of mimeTypeAliases) {
            expect(mimeTypeExtensions.has(alias)).toBe(false);
            expect(mimeTypeExtensions.has(target)).toBe(true);
        }
    });
});
