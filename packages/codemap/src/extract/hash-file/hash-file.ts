import type { SourceFile } from "ts-morph";
import { shortHash } from "../../utils/short-hash.util.js";
import { readTokens } from "../read-tokens/read-tokens.js";

/**
 * Hashes a whole source file by its tokens, so comments, whitespace,
 * indentation and CRLF or LF line endings do not change it.
 *
 * @param sourceFile - The source file.
 * @returns The 12-character file hash.
 */
export function hashFile(sourceFile: SourceFile): string {
    return shortHash(JSON.stringify(readTokens({ nodes: [sourceFile] })));
}
