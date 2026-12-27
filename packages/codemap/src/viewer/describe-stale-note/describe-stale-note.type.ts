/** One hash that no longer matches, in words. */
export type StaleChangeType = {
    /** The hash's name in the facts file, such as `bodyHash`. */
    hash: "factsHash" | "bodyHash" | "fileHash";

    /** What changed, as a sentence. */
    reason: string;

    /** The short hash the note was reviewed against. */
    reviewed: string;

    /** The short hash of the code now. */
    current: string;
};

/** A command to run, and why. */
export type StaleStepType = { command: string; text: string };

/** Why a note is stale and how to make it fresh again. */
export type StaleNoteType = {
    changes: StaleChangeType[];
    steps: StaleStepType[];
};
