import { describe, expect, it } from "vitest";
import type { DocType } from "../read-docs/read-docs.type.js";
import { readDecisions } from "./read-decisions.js";
import type { DecisionType } from "./read-decisions.type.js";

const path = "brain/modules/shelf/README.md";
const badge = (status: string): string =>
    `<img src="https://img.shields.io/badge/STATUS_-_${status}-16a34a?x" alt="Status" />`;

function read(...sections: string[]): DecisionType[] {
    const text = [
        '<h2 id="decisions">Decisions</h2>',
        ...sections.map(
            (section, index) =>
                `<h3 id="d-00${index + 1}">D-00${index + 1} · Title</h3>\n\n${section}`,
        ),
        '<h2 id="next">Next</h2>',
        badge("DONE"),
    ].join("\n\n");
    const doc: DocType = {
        kind: "module",
        path,
        modulePath: "shelf",
        text,
        maskedText: text,
        docsPath: "docs",
        frontmatter: { kind: "frontmatter", values: {} },
    };
    return readDecisions(doc);
}

describe("readDecisions", () => {
    it.each([
        ["proposed 2026-12-10, waiting for the Owner", "proposed"],
        ["accepted 2026-12-10, by the Owner", "accepted"],
        ['decided 2026-12-10: "cancelled is what I meant"', "accepted"],
        ["cancelled 2026-12-10 by the Owner", "cancelled"],
        ["accepted for the first release", "accepted"],
        ["decided 2026-12-10 · superseded by [D-002](#d-002)", "superseded"],
        [
            "decided 2026-12-10 · superseded on 2026-12-12 by D-002",
            "superseded",
        ],
        [
            "decided 2026-12-10 · superseded for holidays by [D-002](#d-002)",
            "accepted",
        ],
        [
            "decided 2026-12-10 · superseded for holidays by D-002 · superseded by D-003",
            "superseded",
        ],
        ["2026-12-10", undefined],
    ])("reads the status of %s", (line, status) => {
        const [decision] = read(`${badge("ACCEPTED")} ${line}`);
        expect(decision).toMatchObject({
            path,
            line: 3,
            name: "D-001",
            key: `${path}#d-001`,
            badgeStatus: "accepted",
        });
        expect(decision?.lineStatus).toBe(status);
    });

    it("reads links and plain ids, one or several", () => {
        const [first, second, third] = read(
            `${badge("ACCEPTED")} decided 2026-12-10 · supersedes [D-002](#d-002), [x](../shop/README.md#d-001) and product/D-004 **Context.** It supersedes D-009.`,
            `${badge("SUPERSEDED")}\ndecided 2026-12-10 · superseded by bookmarks/tags/D-003`,
            `${badge("ACCEPTED")} decided 2026-12-10; supersedes the figures of [D-002](#d-002)`,
        );

        expect(first?.supersedes).toEqual([
            `${path}#d-002`,
            "brain/modules/shop/README.md#d-001",
            "brain/product.md#d-004",
        ]);
        expect(second?.supersededBy).toEqual([
            "brain/modules/bookmarks/tags/README.md#d-003",
        ]);
        expect(third?.supersedes).toEqual([]);
    });

    it("gives a decision without a badge no status", () => {
        expect(read("**Context.** None.")).toEqual([
            {
                path,
                line: 3,
                name: "D-001",
                key: `${path}#d-001`,
                supersedes: [],
                supersededBy: [],
            },
        ]);
    });
});
