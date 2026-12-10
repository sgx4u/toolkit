import type { CheckFindingType } from "../check-map/check-map.type.js";

/**
 * The plain text `check` prints: a one-line summary, then one indented
 * line per finding with its severity, kind, id and reason.
 *
 * @param findings - The findings from `checkMap`, in order.
 * @returns The text, ending in a newline.
 */
export function formatFindingsText(
    findings: readonly CheckFindingType[],
): string {
    return [
        `codemap check: ${formatCounts(findings)}\n`,
        ...findings.map(
            (finding) =>
                `    ${finding.severity.padEnd(9)}${finding.kind.padEnd(9)}${finding.id} (${finding.reason}${finding.from === undefined ? "" : ` from ${finding.from}`})\n`,
        ),
    ].join("");
}

/**
 * The GitHub-flavoured Markdown `check --format markdown` prints and adds
 * to the job summary: a heading, the summary line, and a table with one
 * row per finding. With no findings there is no table.
 *
 * Ids are written as code spans, with `|` escaped so a cell never splits.
 *
 * @param findings - The findings from `checkMap`, in order.
 * @returns The Markdown, ending in a newline.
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
                    `| ${finding.severity} | ${finding.kind} | ${toCodeSpan(finding.id)} | ${finding.reason}${finding.from === undefined ? "" : ` from ${toCodeSpan(finding.from)}`} |`,
            ),
        );
    }
    return `${lines.join("\n")}\n`;
}

/**
 * Counts the errors among the findings.
 *
 * @param findings - The findings from `checkMap`.
 * @returns How many have severity `error`.
 */
export function countErrors(findings: readonly CheckFindingType[]): number {
    return findings.filter((finding) => finding.severity === "error").length;
}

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
