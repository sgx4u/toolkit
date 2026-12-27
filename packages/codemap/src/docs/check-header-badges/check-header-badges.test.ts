import { describe, expect, it } from "vitest";
import type { DocType } from "../read-docs/read-docs.type.js";
import { checkHeaderBadges } from "./check-header-badges.js";

function task(badges: string[], status: unknown = "todo"): DocType {
    const text = badges
        .map(
            (badge) =>
                `<img src="https://img.shields.io/badge/${badge}-0d9488?x" />`,
        )
        .join("\n");
    return {
        kind: "task",
        path: "task.md",
        modulePath: "to-markdown/html",
        taskNumber: "012",
        text,
        maskedText: text,
        docsPath: "docs",
        frontmatter: { kind: "frontmatter", values: { status } },
    };
}

describe("checkHeaderBadges", () => {
    it("writes / as _ and a hyphen as --", () => {
        expect(
            checkHeaderBadges(
                task(["T--012", "TO--MARKDOWN_HTML", "STATUS_-_TODO"]),
            ),
        ).toEqual([]);
    });

    it("names each badge that is missing", () => {
        expect(
            checkHeaderBadges(task([])).map(({ message }) => message),
        ).toEqual([
            'the header has no id badge "T--012"',
            'the header has no module badge "TO--MARKDOWN_HTML"',
            'the header has no status badge "STATUS_-_TODO"',
        ]);
    });

    it("leaves a status that is not text, and pages that are no task, to the other checks", () => {
        expect(
            checkHeaderBadges(task(["T--012", "TO--MARKDOWN_HTML"], 3)),
        ).toEqual([]);
        expect(checkHeaderBadges({ ...task([]), kind: "module" })).toEqual([]);
        expect(
            checkHeaderBadges({
                ...task([]),
                frontmatter: { kind: "problem", message: "none" },
            }),
        ).toEqual([]);
    });
});
