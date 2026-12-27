import { describe, expect, it } from "vitest";
import type { CheckFindingType } from "../check-map/check-map.type.js";
import {
    countErrors,
    formatFindingsMarkdown,
    formatFindingsText,
} from "./format-findings.js";

const findings: CheckFindingType[] = [
    {
        kind: "rename",
        severity: "error",
        id: "src/a.ts#b|c",
        reason: "likely renamed",
        from: "src/a.ts#`odd`",
    },
    {
        kind: "stale",
        severity: "warning",
        id: "src/a.ts#x",
        reason: "body changed",
    },
];

describe("formatFindingsText", () => {
    it("writes a summary line and one aligned line per finding", () => {
        expect(formatFindingsText(findings)).toBe(
            [
                "codemap check: 1 error, 1 warning.",
                "    error    rename   src/a.ts#b|c (likely renamed from src/a.ts#`odd`)",
                "    warning  stale    src/a.ts#x (body changed)",
                "",
            ].join("\n"),
        );
        expect(formatFindingsText([])).toBe(
            "codemap check: 0 errors, 0 warnings.\n",
        );
    });
});

describe("formatFindingsText with control characters", () => {
    it("shows a control character of an id, reason or field as an escape, so one finding stays on one line", () => {
        const text = formatFindingsText([
            {
                kind: "orphan",
                severity: "error",
                id: "a\nerror   fake\u001b[31m\u007f\u009b",
                field: "f\r",
                reason: "r\u0000",
                from: "x\ty",
            },
        ]);
        expect(text).toBe(
            "codemap check: 1 error, 0 warnings.\n    error    orphan   a\\nerror   fake\\u001b[31m\\u007f\\u009b f\\r (r\\u0000 from x\\ty)\n",
        );
    });
});

describe("formatFindingsMarkdown", () => {
    it("writes a table whose cells never split on a pipe or a backtick", () => {
        expect(formatFindingsMarkdown(findings)).toBe(
            [
                "## codemap check",
                "",
                "1 error, 1 warning.",
                "",
                "| Severity | Finding | Id | Reason |",
                "| -------- | ------- | -- | ------ |",
                "| error | rename | `src/a.ts#b\\|c` | likely renamed from `` src/a.ts#`odd` `` |",
                "| warning | stale | `src/a.ts#x` | body changed |",
                "",
            ].join("\n"),
        );
    });

    it("writes no table when there is nothing to report", () => {
        expect(formatFindingsMarkdown([])).toBe(
            "## codemap check\n\n0 errors, 0 warnings.\n",
        );
    });
});

describe("a finding with a field", () => {
    const proseFindings: CheckFindingType[] = [
        {
            kind: "prose",
            severity: "error",
            id: "src/a.ts#x",
            field: "rules[0]",
            reason: 'contains "`"',
        },
    ];

    it("names the field after the id in text", () => {
        expect(formatFindingsText(proseFindings)).toContain(
            '    error    prose    src/a.ts#x rules[0] (contains "`")\n',
        );
    });

    it("names the field and escapes the reason in Markdown", () => {
        expect(formatFindingsMarkdown(proseFindings)).toContain(
            '| error | prose | `src/a.ts#x` `rules[0]` | contains "\\`" |\n',
        );
    });
});

describe("countErrors", () => {
    it("counts only errors", () => {
        expect(countErrors(findings)).toBe(1);
    });
});
