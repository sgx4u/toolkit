/** What a docs file is: the brain's entry page, the product page, a module's README or one of its tasks. */
export type DocKindType = "brain" | "product" | "module" | "task";

/** One docs file of the module layout. */
export type DocFileType = {
    kind: DocKindType;

    /** The file's path relative to the docs folder, with `/`. */
    path: string;

    /** The folder under `brain/modules/`, such as `bookmarks/tags`; empty for the brain and product pages. */
    modulePath: string;

    /** For a task, the three digits of its file name. */
    taskNumber?: string;
};

/** One problem in the docs, printed as `path: message` or `path:line: message`. */
export type DocsFindingType = {
    /** The file or folder, relative to the docs folder, with `/`. */
    path: string;

    /** The line, counted from 1, when the problem is at one. */
    line?: number;
    message: string;

    /** More lines to print below the message, such as a diff. */
    details?: string[];
};
