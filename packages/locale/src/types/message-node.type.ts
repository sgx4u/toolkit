/** One branch of a `plural` or `select`. */
export type MessageBranchType = {
    /** The key as written, such as `one`, `=0` or `female`. */
    key: string;
    /** The message of the branch. */
    nodes: MessageNodeType[];
};

/** One part of a parsed message. */
export type MessageNodeType =
    | { type: "text"; text: string }
    | { type: "argument"; name: string }
    | {
          type: "number";
          name: string;
          options: Intl.NumberFormatOptions;
          /** What the value is multiplied by before it is formatted. */
          scale: number;
      }
    | {
          type: "date" | "time";
          name: string;
          options: Intl.DateTimeFormatOptions;
      }
    | { type: "select"; name: string; branches: MessageBranchType[] }
    | {
          type: "plural";
          name: string;
          /** `true` for `selectordinal`. */
          isOrdinal: boolean;
          /** What is taken from the value before the plural rule and `#`. */
          offset: number;
          branches: MessageBranchType[];
      }
    /** The `#` of a plural. */
    | { type: "count" }
    | { type: "tag"; name: string; children: MessageNodeType[] };
