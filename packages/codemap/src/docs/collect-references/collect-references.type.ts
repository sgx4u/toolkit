/** What the frontmatter of one task or module README points at. */
export type DocReferencesType = {
    /** The page, relative to the docs folder, with `/`. */
    path: string;

    /** The task's own id; absent for a module README. */
    taskId?: string;

    /** The task ids under `depends_on`. */
    dependsOn: string[];

    /** The paths under `links`, relative to the docs folder. */
    links: string[];

    /** The graph ids under `graph`. */
    graph: string[];
};
