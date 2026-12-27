/**
 * Where a truncation keeps the original text.
 *
 * `"end"` keeps the start and marks the cut at the end. `"start"` keeps
 * the end and marks the cut at the start. `"middle"` keeps both ends and
 * marks the cut in the middle.
 */
export type TruncationLocationType = "end" | "start" | "middle";
