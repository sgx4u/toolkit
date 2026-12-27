import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";

/** What `writeBlocks` did: the pages it changed, or why it wrote nothing. */
export type WriteBlocksResultType =
    | { kind: "written"; changed: string[]; blocks: number }
    | { kind: "blocked"; findings: DocsFindingType[] };
