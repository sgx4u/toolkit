import type { PartialJsonType } from "../parse-partial-json/parse-partial-json.type.js";

/** A reader of one JSON object or array that arrives in pieces. */
export type JsonStreamType = {
    /** Adds the next piece of text. */
    push: (chunk: string) => void;
    /** Returns the value so far, or `undefined` before it starts. */
    read: () => PartialJsonType | undefined;
};
