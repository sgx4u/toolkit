import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import { extractProjectFacts } from "../../extract/extract-project-facts/extract-project-facts.js";
import { classifyNotes } from "../../notes/classify-notes/classify-notes.js";
import type { NoteIssueType } from "../../notes/classify-notes/classify-notes.type.js";
import {
    parseNotesTexts,
    readNotesTexts,
} from "../../notes/read-notes-directory/read-notes-directory.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { findDrift } from "../find-drift/find-drift.js";
import { suggestRenames } from "../suggest-renames/suggest-renames.js";
import type {
    CheckFindingType,
    FindingKindType,
    FindingSeverityType,
} from "./check-map.type.js";

const KIND_ORDER: readonly FindingKindType[] = [
    "drift",
    "rename",
    "missing",
    "stale",
    "orphan",
];

/**
 * Checks the committed map against the code, reading and never writing.
 *
 * Facts are extracted in memory and compared with the facts files
 * (`findDrift`). The notes are sorted with `classifyNotes`, and a missing
 * note and an orphan reviewed against the same code become one likely
 * rename (`suggestRenames`). Drift, renames, missing and orphan notes are
 * errors. A stale note follows the config: `staleness.facts` when its
 * signature changed, `staleness.body` when its body or, for a file note,
 * its file changed. `strict` turns every warning into an error.
 *
 * @param options - The loaded config, and whether warnings count as errors.
 * @returns Every finding, sorted by kind (drift, rename, missing, stale, orphan), then id and reason.
 * @throws {CodemapConfigError} When a package's tsconfig cannot be read.
 * @throws {CodemapNotesError} When a notes file is not YAML or not a notes file.
 */
export async function checkMap(options: {
    config: CodemapConfigType;
    strict: boolean;
}): Promise<CheckFindingType[]> {
    const { config, strict } = options;
    const facts = extractProjectFacts(config);
    const drift = await findDrift({ factsDirectory: config.out.facts, facts });
    const notes = parseNotesTexts({
        notesDirectory: config.out.notes,
        texts: await readNotesTexts(config.out.notes),
    });
    const report = classifyNotes({
        facts,
        notes,
        requiredKinds: config.require.summary,
    });
    const { renames, missing, orphan } = suggestRenames({
        missing: report.missing,
        orphan: report.orphan,
        facts,
        notes,
    });
    const severity = (configured: FindingSeverityType): FindingSeverityType =>
        strict ? "error" : configured;
    const toFindings = (
        kind: FindingKindType,
        issues: readonly NoteIssueType[],
    ): CheckFindingType[] =>
        issues.map((issue) => ({
            kind,
            severity: "error",
            id: issue.id,
            reason: issue.reason,
        }));
    const findings: CheckFindingType[] = [
        ...drift.map((entry): CheckFindingType => ({
            kind: "drift",
            severity: "error",
            id: entry.id,
            reason: entry.reason,
        })),
        ...renames.map((rename): CheckFindingType => ({
            kind: "rename",
            severity: "error",
            id: rename.to,
            reason: "likely renamed",
            from: rename.from,
        })),
        ...toFindings("missing", missing),
        ...report.stale.map((issue): CheckFindingType => ({
            kind: "stale",
            severity: severity(
                issue.reason === "facts changed"
                    ? config.staleness.facts
                    : config.staleness.body,
            ),
            id: issue.id,
            reason: issue.reason,
        })),
        ...toFindings("orphan", orphan),
    ];
    return findings.sort(
        (left, right) =>
            KIND_ORDER.indexOf(left.kind) - KIND_ORDER.indexOf(right.kind) ||
            compareCodeUnits(left.id, right.id) ||
            compareCodeUnits(left.reason, right.reason),
    );
}
