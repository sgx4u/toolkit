export type ApplyV4aDiffArgumentsType = {
    /** Text of the file the diff is for; `""` for a new file. */
    text: string;
    /**
     * The V4A diff of this one file, such as the `diff` of an `apply_patch`
     * operation, without `*** Begin Patch` or `*** Update File:` lines.
     */
    diff: string;
};

/** Result of {@link applyV4aDiff}. */
export type ApplyV4aDiffResultType =
    | {
          /** `true` when every section was applied. */
          applied: true;
          /** Text after the diff. */
          text: string;
      }
    | {
          /** `false` when a section cannot be applied; none is then kept. */
          applied: false;
          /**
           * Index of the first section that cannot be applied, counted from 0.
           * `@@` lines that follow each other open one section.
           */
          hunkIndex: number;
          /**
           * `"invalid"` when the section cannot be read, and `"not-found"` when
           * its lines or its `@@` lines are not in the text after the section
           * before it.
           */
          reason: "invalid" | "not-found";
      }
    | {
          /** `false` when a section cannot be applied; none is then kept. */
          applied: false;
          /** Index of the first section that cannot be applied. */
          hunkIndex: number;
          /** The section fits several places and nothing says which. */
          reason: "ambiguous";
          /** How many places fit. Places that overlap each count. */
          matchCount: number;
      };
