import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../test/in-memory-source-files.js";
import type { DeclarationDraftType } from "../extract-file-facts/extract-file-facts.type.js";
import { hashFacts } from "./hash-facts.js";

const fact: DeclarationDraftType = {
    id: "src/subject.ts#subject",
    kind: "function",
    line: 1,
    exported: true,
    params: [{ name: "value", type: "string" }],
    returns: "string",
};

function hashSubject(
    text: string,
    change: Partial<DeclarationDraftType> = {},
): string {
    const subject =
        createInMemorySourceFile(text).getFunctionOrThrow("subject");
    return hashFacts({
        fact: { ...fact, ...change },
        owners: [subject],
        bodies: [subject.getBody()],
    });
}

describe("hashFacts", () => {
    const base = "export function subject(value: string) { return value; }";

    it("ignores the id, the line and the body", () => {
        expect(
            hashSubject(
                "export function subject(value: string) { return value.trim(); }",
                { id: "src/other.ts#subject", line: 40 },
            ),
        ).toBe(hashSubject(base));
    });

    it("sees a change in the facts or in the signature tokens", () => {
        expect(hashSubject(base, { exported: false })).not.toBe(
            hashSubject(base),
        );
        expect(
            hashSubject(
                'export function subject(value: string = "x") { return value; }',
            ),
        ).not.toBe(hashSubject(base));
    });
});
