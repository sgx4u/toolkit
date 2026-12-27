/** One "replace this passage with that one" edit of {@link applyTextEdits}. */
export type TextEditType = {
    /**
     * Passage to replace, as it is in the text. An empty string is for an empty
     * text only, which then becomes `newText`.
     */
    oldText: string;
    /**
     * Text put in its place, taken literally: `$` has no special meaning. Its
     * line breaks are written as those of the text it replaces.
     */
    newText: string;
    /**
     * Replaces every exact match, from left to right without overlap, in place
     * of failing when there are several.
     *
     * @defaultValue `false`
     */
    replaceAll?: boolean;
};

export type ApplyTextEditsArgumentsType = {
    /** Text the edits are applied to. */
    text: string;
    /**
     * Edits in the order they are applied. Each one sees the result of the one
     * before it.
     */
    edits: readonly TextEditType[];
};

/** Result of {@link applyTextEdits}. */
export type ApplyTextEditsResultType =
    | {
          /** `true` when every edit was applied. */
          applied: true;
          /** Text after the edits. */
          text: string;
      }
    | {
          /** `false` when an edit cannot be applied; no edit is then kept. */
          applied: false;
          /** Index of the first edit that cannot be applied. */
          editIndex: number;
          /**
           * `"not-found"` when `oldText` is not in the text, and `"empty"` when
           * it is an empty string and the text is not empty.
           */
          reason: "not-found" | "empty";
      }
    | {
          /** `false` when an edit cannot be applied; no edit is then kept. */
          applied: false;
          /** Index of the first edit that cannot be applied. */
          editIndex: number;
          /** `oldText` is at several places, so the edit does not say which. */
          reason: "ambiguous";
          /** How many places matched. Places that overlap each count. */
          matchCount: number;
      };
