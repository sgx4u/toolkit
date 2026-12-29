import { escapeControls } from "../../utils/escape-controls.util.js";
import type { CheckFindingType } from "../check-map/check-map.type.js";

/**
 * The plain text `check` prints: a one-line summary, then one indented line per
 * finding with its severity, kind, id and reason.
 */
export function formatFindingsText(
    findings: readonly CheckFindingType[],
): string {
    return [
        `codemap check: ${formatCounts(findings)}\n`,
        ...findings.map(
            (finding) =>
                `    ${finding.severity.padEnd(9)}${finding.kind.padEnd(9)}${escapeControls(finding.id)}${finding.field === undefined ? "" : ` ${escapeControls(finding.field)}`} (${escapeControls(finding.reason)}${finding.from === undefined ? "" : ` from ${escapeControls(finding.from)}`})\n`,
        ),
    ].join("");
}

/**
 * The GitHub-flavoured Markdown `check --format markdown` prints and adds to
 * the job summary: a heading, the summary line, and a table with one row per
 * finding.
 */
export function formatFindingsMarkdown(
    findings: readonly CheckFindingType[],
): string {
    const lines = ["## codemap check", "", formatCounts(findings)];
    if (findings.length > 0) {
        lines.push(
            "",
            "| Severity | Finding | Id | Reason |",
            "| -------- | ------- | -- | ------ |",
            ...findings.map(
                (finding) =>
                    `| ${finding.severity} | ${finding.kind} | ${toCodeSpan(finding.id)}${finding.field === undefined ? "" : ` ${toCodeSpan(finding.field)}`} | ${toPlainMarkdown(finding.reason)}${finding.from === undefined ? "" : ` from ${toCodeSpan(finding.from)}`} |`,
            ),
        );
    }

    return `${lines.join("\n")}\n`;
}

/** Counts the errors among the findings. */
export function countErrors(findings: readonly CheckFindingType[]): number {
    return findings.filter((finding) => finding.severity === "error").length;
}

/** The counts of errors and warnings as one sentence. */
function formatCounts(findings: readonly CheckFindingType[]): string {
    const errors = countErrors(findings);
    const warnings = findings.length - errors;

    return `${errors} ${errors === 1 ? "error" : "errors"}, ${warnings} ${warnings === 1 ? "warning" : "warnings"}.`;
}

/** A Markdown code span that holds any text on one line, inside a table cell. */
function toCodeSpan(text: string): string {
    const oneLine = text.replace(/[\r\n]+/gu, " ").replaceAll("|", "\\|");
    const longestRun = Math.max(
        0,
        ...[...oneLine.matchAll(/`+/gu)].map((match) => match[0].length),
    );
    const fence = "`".repeat(longestRun + 1);
    const padding = /^`|`$/u.test(oneLine) ? " " : "";

    return `${fence}${padding}${oneLine}${padding}${fence}`;
}

/**
 * Text with the characters Markdown or a table cell would read escaped, so a
 * forbidden token shows as itself.
 */
function toPlainMarkdown(text: string): string {
    return text
        .replaceAll(/[\r\n]+/gu, " ")
        .replaceAll(/[\\`*_~<>[\]|]/gu, "\\$&");
}
