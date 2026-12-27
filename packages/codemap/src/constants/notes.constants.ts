/** The notes file format version, written as `schema` in every notes file. */
export const NOTES_SCHEMA_VERSION = 1;

/** The folder inside `out.notes` that holds one notes file per source folder. */
export const FOLDER_NOTES_DIRECTORY = "_folders";

/** The project's notes file name, inside `out.notes`. */
export const PROJECT_NOTES_FILE = "_project.yml";

/** The extension of every notes file. */
export const NOTES_FILE_EXTENSION = ".yml";

/** The node id of the project, as `graph.json` writes it. */
export const PROJECT_NODE_ID = "project:root";

/** The start of a folder's node id, such as `dir:src/bookmarks`. */
export const FOLDER_NODE_ID_PREFIX = "dir:";

/** One level of indentation in a notes file. */
export const NOTES_INDENT = "    ";
