import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";

/** What `checkDocs` found. */
export type CheckDocsResultType = {
    /** Every problem, sorted by path and then line. */
    findings: DocsFindingType[];

    /** One sentence, without a full stop, for each check that was skipped and why. */
    notices: string[];
};
