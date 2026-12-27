/** Which notes to stamp: every one edited since the last commit, or the named ones. */
export type NotesSelectionType =
    { kind: "edited" } | { kind: "ids"; ids: readonly string[] };

/** What `acknowledgeNotes` did, or why it did nothing. */
export type AcknowledgeNotesResultType =
    | {
          kind: "acknowledged";

          /** Notes whose `reviewed` hashes now match the code, edited since the last commit. */
          edited: string[];

          /** Notes stamped because they were named, though not edited since the last commit. */
          unedited: string[];

          /** Selected notes with an empty summary, never stamped. */
          empty: string[];

          /** Edited notes left alone: the code changed since their review and their words did not. */
          skipped: string[];
      }
    | { kind: "no-repository" }
    | {
          kind: "unknown";

          /** Named ids that have no note on a file or declaration of the code. */
          ids: string[];
      };
