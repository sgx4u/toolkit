/** What a finding is about. */
export type FindingKindType =
    "drift" | "rename" | "missing" | "stale" | "orphan";

/** An error fails `check`; a warning fails it only with `--strict`. */
export type FindingSeverityType = "error" | "warning";

/** One problem `check` reports. */
export type CheckFindingType = {
    kind: FindingKindType;

    severity: FindingSeverityType;

    /** A source file path, a node id, `dir:<folder>` or `project:root`. For a rename, the new id. */
    id: string;

    /** Why, such as `facts file differs` or `body changed`. */
    reason: string;

    /** For a rename, the old id whose note is now an orphan. */
    from?: string;
};
