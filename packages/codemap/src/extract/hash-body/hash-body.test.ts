import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import { shortHash } from "../../utils/short-hash.util.js";
import { hashBody } from "./hash-body.js";

function bodyOf(text: string): ReturnType<typeof hashBody> {
    const subject =
        createInMemorySourceFile(text).getFunctionOrThrow("subject");
    return hashBody([subject.getBody()]);
}

describe("hashBody", () => {
    it("hashes no body to the hash of no tokens", () => {
        expect(hashBody([])).toBe(shortHash("[]"));
        expect(hashBody([undefined])).toBe(shortHash("[]"));
    });

    it("ignores comments and whitespace, and sees a renamed local", () => {
        const base = "function subject() { const a = 1; return a; }";
        expect(
            bodyOf(
                "function subject() {\n    // why\n    const a = 1;\n\n    return a;\n}",
            ),
        ).toBe(bodyOf(base));
        expect(bodyOf(base.replace(/\ba\b/g, "b"))).not.toBe(bodyOf(base));
    });

    it("ignores the signature", () => {
        expect(bodyOf("function subject(value: string) { return 1; }")).toBe(
            bodyOf("function subject(value: number) { return 1; }"),
        );
    });
});
