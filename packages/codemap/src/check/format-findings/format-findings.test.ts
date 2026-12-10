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

describe("countErrors", () => {
    it("counts only errors", () => {
        expect(countErrors(findings)).toBe(1);
    });
});
