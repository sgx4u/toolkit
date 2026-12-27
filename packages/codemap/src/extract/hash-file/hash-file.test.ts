import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { hashFile } from "./hash-file.js";

function hashText(text: string): string {
    return hashFile(createInMemorySourceFile(text));
}

describe("hashFile", () => {
    const lf = "// header\nexport const a = 1;\n\nexport const b = `x\ny`;\n";

    it("gives CRLF and LF the same hash", () => {
        expect(hashText(lf.replace(/\n/g, "\r\n"))).toBe(hashText(lf));
    });

    it("ignores comments and blank lines, and sees a code change", () => {
        expect(
            hashText("export const a = 1;\nexport const b = `x\ny`; // tail\n"),
        ).toBe(hashText(lf));
        expect(hashText(lf.replace("= 1", "= 2"))).not.toBe(hashText(lf));
    });
});
