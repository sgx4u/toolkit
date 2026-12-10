/**
 * Thrown when a notes file is not YAML, or not the shape the data contract
 * gives notes. `message` names the file and the problem. A `codemap`
 * command that meets this error exits `2`, as for a bad config.
 */
export class CodemapNotesError extends Error {
    /** The absolute path of the notes file. */
    readonly notesFilePath: string;

    /**
     * @param message - The full message, naming the file.
     * @param notesFilePath - The absolute path of the notes file.
     */
    constructor(message: string, notesFilePath: string) {
        super(message);
        this.name = "CodemapNotesError";
        this.notesFilePath = notesFilePath;
    }
}
