import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { NoteIssueType } from "../../notes/classify-notes/classify-notes.type.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";

/**
 * Pairs a missing note with an orphaned one when the orphan was reviewed
 * against the same code the missing node has now: a likely rename.
 *
 * A declaration pairs by `bodyHash` against the orphan's `reviewed.body`,
 * and a file by `fileHash` against the orphaned file note's
 * `reviewed.file`. A pair is made only when exactly one missing id and
 * exactly one orphan share the hash, so an empty body shared by many
 * nodes never pairs. A note without `reviewed` never pairs. Paired ids
 * leave the missing and orphan lists.
 *
 * @param options - The missing and orphan lists from `classifyNotes`, every file's facts, and every notes file.
 * @returns The pairs, and the two lists without the paired ids.
 */
export function suggestRenames(options: {
    missing: readonly NoteIssueType[];
    orphan: readonly NoteIssueType[];
    facts: readonly FileFactsType[];
    notes: readonly NotesFileType[];
}): {
    renames: Array<{ from: string; to: string }>;
    missing: NoteIssueType[];
    orphan: NoteIssueType[];
} {
    const { missing, orphan, facts, notes } = options;
    const currentHashes = new Map<string, string>();
    for (const fileFacts of facts) {
        for (const node of fileFacts.nodes) {
            currentHashes.set(
                node.id,
                node.kind === "file"
                    ? `file:${fileFacts.fileHash}`
                    : `body:${node.bodyHash}`,
            );
        }
    }
    const reviewedHashes = new Map<string, string>();
    for (const notesFile of notes) {
        if (notesFile.kind !== "file") {
            continue;
        }
        const file = notesFile.fileEntry?.reviewed.file;
        if (file !== undefined) {
            reviewedHashes.set(notesFile.file, `file:${file}`);
        }
        for (const [id, entry] of notesFile.nodes) {
            if (entry.reviewed.body !== undefined) {
                reviewedHashes.set(id, `body:${entry.reviewed.body}`);
            }
        }
    }
    const missingByHash = groupByHash(missing, currentHashes);
    const orphanByHash = groupByHash(orphan, reviewedHashes);
    const renames: Array<{ from: string; to: string }> = [];
    const paired = new Set<string>();
    for (const [hash, missingIds] of missingByHash) {
        const orphanIds = orphanByHash.get(hash) ?? [];
        const [to] = missingIds;
        const [from] = orphanIds;
        if (
            missingIds.length === 1 &&
            orphanIds.length === 1 &&
            to !== undefined &&
            from !== undefined
        ) {
            renames.push({ from, to });
            paired.add(from).add(to);
        }
    }
    return {
        renames: renames.sort((left, right) =>
            compareCodeUnits(left.to, right.to),
        ),
        missing: missing.filter((issue) => !paired.has(issue.id)),
        orphan: orphan.filter((issue) => !paired.has(issue.id)),
    };
}

/** Ids by hash, each id once; ids without a hash are left out. */
function groupByHash(
    issues: readonly NoteIssueType[],
    hashes: ReadonlyMap<string, string>,
): Map<string, string[]> {
    const groups = new Map<string, string[]>();
    for (const id of new Set(issues.map((issue) => issue.id))) {
        const hash = hashes.get(id);
        if (hash !== undefined) {
            groups.set(hash, [...(groups.get(hash) ?? []), id]);
        }
    }
    return groups;
}
