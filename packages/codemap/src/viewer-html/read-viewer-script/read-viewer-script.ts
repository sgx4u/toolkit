import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Relative to the package's `dist` folder, where this code runs.
const VIEWER_SCRIPT = "./viewer/viewer.js";

/**
 * Reads the bundled browser script the package ships beside this code.
 * @throws {Error} When the package was built without it.
 */
export function readViewerScript(
    from: string = import.meta.url,
): Promise<string> {
    return readFile(fileURLToPath(new URL(VIEWER_SCRIPT, from)), "utf8");
}
