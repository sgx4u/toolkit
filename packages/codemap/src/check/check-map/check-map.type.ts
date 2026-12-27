/** What a finding is about. */
export type FindingKindType =
    | "drift"
    | "rename"
    | "missing"
    | "stale"
    | "orphan"
    | "prose"
    | "view"
    | "cycle";

/**
 * An error fails `check`; a warning fails it only with `--strict`, which leaves
 * a `cycle` warning as it is.
 */
export type FindingSeverityType = "error" | "warning";

/** One problem `check` reports. */
export type CheckFindingType = {
    kind: FindingKindType;

    severity: FindingSeverityType;

    /** A source file path, a node id, `dir:<folder>`, `project:root`, or the path of `graph.json`. */
    id: string;

    /** For a prose finding, the note's field, such as `rules[1]`. */
    field?: string;

    /** Why, such as `facts file differs` or `body changed`. */
    reason: string;

    /** For a rename, the old id whose note is now an orphan. */
    from?: string;
};
