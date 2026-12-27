import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { NoteIssueType } from "../../notes/classify-notes/classify-notes.type.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { shortHash } from "../../utils/short-hash.util.js";

/** The hashes of no tokens and of `{}`, which say nothing about the code. */
const EMPTY_HASHES = new Set(
    [[], ["{", "}"]].map((tokens) => shortHash(JSON.stringify(tokens))),
);

/**
 * Pairs a missing note with an orphaned one when the orphan was reviewed
 * against the same code the missing node has now: a likely rename. The orphan
 * list names a deleted file once, so the notes of its declarations are looked up
 * here. An empty body, or a hash more than one node of the project has, gives no
 * pair.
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
    const nodeCounts = new Map<string, number>();
    for (const fileFacts of facts) {
        for (const node of fileFacts.nodes) {
            const [prefix, hash] =
                node.kind === "file"
                    ? ["file", fileFacts.fileHash]
                    : ["body", node.bodyHash];
            if (EMPTY_HASHES.has(hash)) {
                continue;
            }
            const key = `${prefix}:${hash}`;
            currentHashes.set(node.id, key);
            nodeCounts.set(key, (nodeCounts.get(key) ?? 0) + 1);
        }
    }

    const files = new Set(facts.map((fileFacts) => fileFacts.file));
    const orphanIds = new Set(orphan.map((issue) => issue.id));
    const reviewedHashes = new Map<string, string>();
    for (const notesFile of notes) {
        if (notesFile.kind !== "file") {
            continue;
        }
        const file = notesFile.fileEntry?.reviewed.file;
        if (file !== undefined) {
            reviewedHashes.set(notesFile.file, `file:${file}`);
        }
        const isFileDeleted = !files.has(notesFile.file);
        for (const [id, entry] of notesFile.nodes) {
            if (isFileDeleted) {
                orphanIds.add(id);
            }
            if (entry.reviewed.body !== undefined) {
                reviewedHashes.set(id, `body:${entry.reviewed.body}`);
            }
        }
    }

    const missingByHash = groupByHash(
        new Set(missing.map((issue) => issue.id)),
        currentHashes,
    );
    const orphanByHash = groupByHash(orphanIds, reviewedHashes);

    const renames: Array<{ from: string; to: string }> = [];
    const paired = new Set<string>();
    for (const [hash, missingIds] of missingByHash) {
        const sameHashOrphanIds = orphanByHash.get(hash) ?? [];
        const [to] = missingIds;
        const [from] = sameHashOrphanIds;
        if (
            nodeCounts.get(hash) === 1 &&
            missingIds.length === 1 &&
            sameHashOrphanIds.length === 1 &&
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

/** Ids by hash; ids without a hash are left out. */
function groupByHash(
    ids: ReadonlySet<string>,
    hashes: ReadonlyMap<string, string>,
): Map<string, string[]> {
    const groups = new Map<string, string[]>();
    for (const id of ids) {
        const hash = hashes.get(id);
        if (hash !== undefined) {
            groups.set(hash, [...(groups.get(hash) ?? []), id]);
        }
    }
    return groups;
}
