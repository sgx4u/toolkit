import type { ResolvedPackageType } from "../../config/load-config/load-config.type.js";
import type {
    DeclarationNodeFactType,
    FileFactsType,
} from "../../extract/extract-file-facts/extract-file-facts.type.js";
import type { NotesReportType } from "../../notes/classify-notes/classify-notes.type.js";
import type { NotesFileType } from "../../notes/read-notes-file/read-notes-file.type.js";

/** One project, package, folder, file or declaration, with everything in it. */
export type OutlineNodeType = {
    /** The map's id: `project:root`, `pkg:…`, `dir:…`, a path or `path#Name`. */
    id: string;

    kind:
        | "project"
        | "package"
        | "folder"
        | "file"
        | DeclarationNodeFactType["kind"];

    /** The repository path of a folder, file or package; `""` otherwise. */
    path: string;

    /** The facts of a declaration and the name it is shown by. */
    declaration?: { node: DeclarationNodeFactType; name: string };

    /** Packages, folders and files by path, declarations by line. */
    children: OutlineNodeType[];
};

/** The whole outline, and where to find the nodes a command may name. */
export type OutlineTreeType = {
    project: OutlineNodeType;

    /** The packages that hold a mapped file, by id. */
    packages: Map<string, OutlineNodeType>;

    /** Every folder below a package, by path. */
    folders: Map<string, OutlineNodeType>;

    files: Map<string, OutlineNodeType>;
};

/** What the tree is built from. */
export type OutlineSourceType = {
    facts: readonly FileFactsType[];
    packages: ReadonlyArray<Pick<ResolvedPackageType, "id" | "path">>;
};

/** One entry of an outline, as `codemap outline --json` prints it. */
export type OutlineEntryType = {
    id: string;
    kind: OutlineNodeType["kind"];

    /** The 1-based line, on a declaration. */
    line?: number;

    /** Whether the file exports it, on a declaration. */
    exported?: boolean;

    /** The signature from the facts, on a declaration. */
    signature?: string;

    /** The note's summary; `""` when it has none. */
    summary: string;

    /** Why the note is missing or stale; empty when it is neither. */
    attention: string[];

    entries: OutlineEntryType[];

    /** How many entries directly in it the depth leaves out. */
    hidden: number;

    /** How many declarations of a file are left out because it does not export them. */
    notExported: number;
};

/** What decorates and cuts a node of the tree. */
export type OutlineViewType = {
    /** How many levels to show below the node; `undefined` for the default. */
    depth: number | undefined;

    /** Whether to list the declarations of this file that it does not export. */
    isNamedFile: boolean;

    notes: readonly NotesFileType[];
    report: NotesReportType;

    /** Whether to cut long signatures. */
    isShort: boolean;
};
