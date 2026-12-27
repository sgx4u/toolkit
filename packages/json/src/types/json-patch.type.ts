/** One RFC 6902 operation. */
export type JsonPatchOperationType =
    | {
          /** What to do with `value` at `path`. */
          op: "add" | "replace" | "test";
          /** JSON Pointer to the target. */
          path: string;
          /** The value to add, to put in place, or to compare with. */
          value: unknown;
      }
    | {
          /** Removes the value at `path`. */
          op: "remove";
          /** JSON Pointer to the target. */
          path: string;
      }
    | {
          /** Moves or copies the value at `from` to `path`. */
          op: "move" | "copy";
          /** JSON Pointer to the source. */
          from: string;
          /** JSON Pointer to the target. */
          path: string;
      };
