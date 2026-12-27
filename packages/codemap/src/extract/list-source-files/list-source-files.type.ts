import type { SourceFile } from "ts-morph";

/** One file the map covers. */
export type SourceFileEntryType = {
    /** The repository-relative path with `/`, which is also the file's node id. */
    path: string;

    /** The file in the package's ts-morph project. */
    sourceFile: SourceFile;

    /** The repository-relative path of the package folder the file was listed for, `.` for the root. */
    packagePath?: string;
};
