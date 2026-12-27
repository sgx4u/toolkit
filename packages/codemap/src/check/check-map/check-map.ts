import { readFile } from "node:fs/promises";
import path from "node:path";
import type { CodemapConfigType } from "../../config/load-config/load-config.type.js";
import { GRAPH_JSON_FILE } from "../../constants/graph.constants.js";
import { extractProjectFacts } from "../../extract/extract-project-facts/extract-project-facts.js";
import { toRepoPath } from "../../extract/to-repo-path/to-repo-path.js";
import { computeInputsHash } from "../../graph/compute-inputs-hash/compute-inputs-hash.js";
import { classifyNotes } from "../../notes/classify-notes/classify-notes.js";
import type { NoteIssueType } from "../../notes/classify-notes/classify-notes.type.js";
import {
    parseNotesTexts,
    readNotesTexts,
} from "../../notes/read-notes-directory/read-notes-directory.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { findDrift } from "../find-drift/find-drift.js";
import { findImportCycles } from "../find-import-cycles/find-import-cycles.js";
import { findProseIssues } from "../find-prose-issues/find-prose-issues.js";
import { findViewDrift } from "../find-view-drift/find-view-drift.js";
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
    "prose",
    "view",
    "cycle",
];

/**
 * Checks the committed map against the code, reading and never writing.
 * @throws {CodemapConfigError} When a package's tsconfig cannot be read.
 * @throws {CodemapNotesError} When a notes file is not YAML or not a notes file.
 */
export async function checkMap(options: {
    config: CodemapConfigType;
    strict: boolean;
    /** The `--config` a suggested command repeats, with its leading space. */
    configOption?: string | undefined;
    warn?: ((message: string) => void) | undefined;
}): Promise<CheckFindingType[]> {
    const { config, strict, configOption, warn } = options;
    const { cycles } = config;

    const facts = extractProjectFacts(config, warn);
    const drift = await findDrift({ factsDirectory: config.out.facts, facts });

    const notesTexts = await readNotesTexts(config.out.notes);
    const notes = parseNotesTexts({
        notesDirectory: config.out.notes,
        texts: notesTexts,
    });

    const viewDrift = await findViewDrift({
        viewDirectory: config.out.view,
        configOption,
        inputsHash: computeInputsHash({
            configText: await readFile(config.configPath, "utf8"),
            facts,
            notesTexts,
        }),
    });

    const report = classifyNotes({
        facts,
        notes,
        requiredKinds: config.require.summary,
        packagePaths: config.packages.map(({ path }) => path),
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
        ...findProseIssues({ notes, prose: config.prose }).map(
            (issue): CheckFindingType => ({
                kind: "prose",
                severity: "error",
                ...issue,
            }),
        ),
        // Not raised by `strict`: only `cycles: "error"` makes a cycle fail.
        ...(cycles === "off"
            ? []
            : findImportCycles(facts).map(
                  ({ id, reason }): CheckFindingType => ({
                      kind: "cycle",
                      severity: cycles,
                      id,
                      reason,
                  }),
              )),
        ...(viewDrift === undefined
            ? []
            : [
                  {
                      kind: "view",
                      severity: "error",
                      id:
                          toRepoPath({
                              root: config.root,
                              filePath: path.join(
                                  config.out.view,
                                  GRAPH_JSON_FILE,
                              ),
                          }) ?? GRAPH_JSON_FILE,
                      reason: viewDrift,
                  } satisfies CheckFindingType,
              ]),
    ];

    return findings.sort(
        (left, right) =>
            KIND_ORDER.indexOf(left.kind) - KIND_ORDER.indexOf(right.kind) ||
            compareCodeUnits(left.id, right.id) ||
            // Prose findings on one note stay in the order of its fields.
            (left.kind === "prose"
                ? 0
                : compareCodeUnits(left.reason, right.reason)),
    );
}
