/** The hashes to write under a note's `reviewed`, in the order they are written. */
export type StampedHashesType = readonly (readonly [
    "body" | "facts" | "file" | "text",
    string,
])[];
