/** One note field that breaks a prose rule. */
export type ProseIssueType = {
    /** The id of the note. */
    id: string;

    /** The field, such as `summary`, `inputs.body`, `outputs` or `rules[1]`. */
    field: string;

    /** The rule it breaks, from `lintProse`. */
    reason: string;
};
