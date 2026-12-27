import { readFile } from "node:fs/promises";
import { toLf } from "./line-ending.util.js";
import { removeBom } from "./remove-bom.util.js";

/**
 * Reads a Markdown page the way every docs check sees it: without a byte order
 * mark, and with `\n` line endings.
 */
export async function readPage(filePath: string): Promise<string> {
    return toLf(removeBom(await readFile(filePath, "utf8")));
}
