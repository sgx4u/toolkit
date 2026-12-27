/** Thrown when a notes file is not YAML, or not the shape the data contract gives notes. */
export class CodemapNotesError extends Error {
    /** The absolute path of the notes file. */
    readonly notesFilePath: string;

    constructor(message: string, notesFilePath: string) {
        super(message);
        this.name = "CodemapNotesError";
        this.notesFilePath = notesFilePath;
    }
}
