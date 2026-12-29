import {
    FOLDER_NODE_ID_PREFIX,
    PROJECT_NODE_ID,
} from "../../constants/notes.constants.js";
import type { FileFactsType } from "../../extract/extract-file-facts/extract-file-facts.type.js";
import { compareCodeUnits } from "../../utils/compare-code-units.util.js";
import { isNoteRequired } from "../is-note-required/is-note-required.js";
import { listFolders } from "../list-folders/list-folders.js";
import type {
    FolderNotesType,
    NoteEntryType,
    NotesFileType,
    SourceNotesType,
} from "../read-notes-file/read-notes-file.type.js";
import type {
    NoteIssueReasonType,
    NoteIssueType,
    NotesReportType,
} from "./classify-notes.type.js";

/** Sorts the notes against the facts into three lists. */
export function classifyNotes(options: {
    facts: readonly FileFactsType[];
    notes: readonly NotesFileType[];
    requiredKinds: readonly string[];
    packagePaths?: readonly string[];
}): NotesReportType {
    const { facts, notes, requiredKinds, packagePaths = [] } = options;
    const report: NotesReportType = { missing: [], stale: [], orphan: [] };
    const sourceNotes = new Map<string, SourceNotesType>();
    const folderNotes = new Map<string, FolderNotesType>();
    let projectSummary: string | undefined;

    for (const notesFile of notes) {
        if (notesFile.kind === "file") {
            sourceNotes.set(notesFile.file, notesFile);
        } else if (notesFile.kind === "folder") {
            folderNotes.set(notesFile.folder, notesFile);
        } else {
            projectSummary = notesFile.summary;
        }
    }

    for (const fileFacts of facts) {
        classifySourceFile({
            fileFacts,
            notesFile: sourceNotes.get(fileFacts.file),
            requiredKinds,
            report,
        });
    }

    const files = new Set(facts.map((fileFacts) => fileFacts.file));
    for (const file of sourceNotes.keys()) {
        if (!files.has(file)) {
            report.orphan.push({ id: file, reason: "source file deleted" });
        }
    }

    const folders = listFolders(files);
    if (requiredKinds.includes("folder")) {
        for (const folder of listFolders(files, packagePaths)) {
            addMissing(
                report,
                `${FOLDER_NODE_ID_PREFIX}${folder}`,
                folderNotes.get(folder)?.summary,
            );
        }
    }

    const folderSet = new Set(folders);
    for (const folder of folderNotes.keys()) {
        if (!folderSet.has(folder)) {
            report.orphan.push({
                id: `${FOLDER_NODE_ID_PREFIX}${folder}`,
                reason: "node removed",
            });
        }
    }

    addMissing(report, PROJECT_NODE_ID, projectSummary);

    for (const list of [report.missing, report.stale, report.orphan]) {
        list.sort(
            (left, right) =>
                compareCodeUnits(left.id, right.id) ||
                compareCodeUnits(left.reason, right.reason),
        );
    }

    return report;
}

/** Reports the notes of one source file. */
function classifySourceFile(options: {
    fileFacts: FileFactsType;
    notesFile: SourceNotesType | undefined;
    requiredKinds: readonly string[];
    report: NotesReportType;
}): void {
    const { fileFacts, notesFile, requiredKinds, report } = options;
    const ids = new Set<string>();
    for (const node of fileFacts.nodes) {
        if (node.kind === "file") {
            const entry = notesFile?.fileEntry;
            if (isNoteRequired(node, requiredKinds)) {
                addMissing(report, node.id, entry?.summary);
            }

            addStale(report, node.id, entry, [
                ["file", fileFacts.fileHash, "file changed"],
            ]);
            continue;
        }

        ids.add(node.id);
        const entry = notesFile?.nodes.get(node.id);
        if (isNoteRequired(node, requiredKinds)) {
            addMissing(report, node.id, entry?.summary);
        }

        addStale(report, node.id, entry, [
            ["facts", node.factsHash, "facts changed"],
            ["body", node.bodyHash, "body changed"],
        ]);
    }

    for (const id of notesFile?.nodes.keys() ?? []) {
        if (!ids.has(id)) {
            report.orphan.push({ id, reason: "node removed" });
        }
    }
}

/** Reports a note that is not there or has an empty summary. */
function addMissing(
    report: NotesReportType,
    id: string,
    summary: string | undefined,
): void {
    if (summary === undefined) {
        report.missing.push({ id, reason: "no note" });
    } else if (summary.trim() === "") {
        report.missing.push({ id, reason: "empty summary" });
    }
}

/** Reports each reviewed hash that differs from the current one. */
function addStale(
    report: NotesReportType,
    id: string,
    entry: NoteEntryType | undefined,
    checks: readonly (readonly [
        keyof NoteEntryType["reviewed"],
        string,
        NoteIssueReasonType,
    ])[],
): void {
    for (const [key, current, reason] of checks) {
        const reviewed = entry?.reviewed[key];
        if (reviewed !== undefined && reviewed !== current) {
            report.stale.push({ id, reason } satisfies NoteIssueType);
        }
    }
}
