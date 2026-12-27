import { describe, expect, it } from "vitest";
import type { DocType } from "../read-docs/read-docs.type.js";
import { validateSections } from "./validate-sections.js";

function validate(text: string, kind: DocType["kind"] = "module"): string[] {
    return validateSections({
        kind,
        path: "a.md",
        modulePath: "a",
        text,
        maskedText: text,
        docsPath: "docs",
        frontmatter: { kind: "problem", message: "" },
    }).map(({ line, message }) => `${line}: ${message}`);
}

describe("validateSections", () => {
    it("allows gaps, checks each section on its own, and names the line", () => {
        const page = [
            '<h3 id="other">Not in a section</h3>',
            '<h2 id="decisions">Decisions</h2>',
            '<h3 id="d-002">D-002 · Two</h3>',
            '<h3 id="d-007">D-007 · Seven</h3>',
            '<h3 id="d-008">D-009 · Eight</h3>',
            '<h2 id="open-questions">Questions</h2>',
            "- 🟠 **Q-002 — What?** Like this:",
            "    - a nested bullet",
            "- ✅ **Q-02 — What?**",
        ].join("\n");

        expect(validate(page)).toEqual([
            '5: the decision heading is not <h3 id="d-<nnn>"> with three digits and the same D-<nnn> in its text',
            "9: the open question does not start with 🟠 or ✅ and a bold Q-<nnn> with three digits",
        ]);
        expect(validate(page, "task")).toEqual([]);
        expect(validate("")).toEqual([]);
    });

    it("finds a decision heading written in Markdown", () => {
        const page = [
            '<h2 id="decisions">Decisions</h2>',
            "### D-001 · One",
            "#### A part of it",
        ].join("\n");

        expect(validate(page)).toEqual([
            '2: the decision heading is not <h3 id="d-<nnn>"> with three digits and the same D-<nnn> in its text',
        ]);
    });
});
