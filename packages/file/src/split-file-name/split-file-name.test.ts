import { describe, expect, it } from "vitest";
import { splitFileName } from "./split-file-name.js";

describe("splitFileName", () => {
    it.each([
        ["photo.png", "photo", ".png"],
        ["Report.final.DOCX", "Report.final", ".DOCX"],
        ["archive.tar.gz", "archive.tar", ".gz"],
        [".env", ".env", ""],
        [".env.local", ".env", ".local"],
        ["README", "README", ""],
        ["a.", "a.", ""],
        ["", "", ""],
        [".", ".", ""],
        ["..", "..", ""],
        ["v1.2/README", "v1.2/README", ""],
        ["C:\\a.b\\.env", "C:\\a.b\\.env", ""],
        ["docs/a.md", "docs/a", ".md"],
    ])("splits %o", (name, stem, extension) => {
        expect(splitFileName(name)).toEqual({ stem, extension });
        expect(stem + extension).toBe(name);
    });
});
