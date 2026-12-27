export type SeverityType = "error" | "warning";

/** How import cycles are reported; `"off"` leaves them out. */
export type CyclesLevelType = SeverityType | "off";

export type PackageEntryType = { id: string; name: string; path: string };

/** `codemap.config.json` as written: keys with a default may be left out. */
export type ConfigFileInputType = {
    $schema?: string | undefined;
    schema: 1;
    root: string;
    tsconfig: string;
    packages: PackageEntryType[];
    include: string[];
    exclude: string[];
    out: { facts: string; notes: string; view: string };
    require?:
        | {
              summary?: string[] | undefined;
          }
        | undefined;
    staleness?:
        | {
              facts?: SeverityType | undefined;
              body?: SeverityType | undefined;
          }
        | undefined;
    cycles?: CyclesLevelType | undefined;
    prose?:
        | {
              maxSentenceLength?: number | undefined;
              forbid?: string[] | undefined;
          }
        | undefined;
    layout?: { maxNodesPerLayer?: number | undefined } | undefined;
};

/** `codemap.config.json` after parsing, with every default filled. */
export type ConfigFileOutputType = {
    $schema?: string | undefined;
    schema: 1;
    root: string;
    tsconfig: string;
    packages: PackageEntryType[];
    include: string[];
    exclude: string[];
    out: { facts: string; notes: string; view: string };
    require: { summary: string[] };
    staleness: { facts: SeverityType; body: SeverityType };
    cycles: CyclesLevelType;
    prose: { maxSentenceLength: number; forbid: string[] };
    layout: { maxNodesPerLayer: number };
};
