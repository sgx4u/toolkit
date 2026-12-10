import type { Node } from "ts-morph";
import { shortHash } from "../../utils/short-hash.util.js";
import { readTokens } from "../read-tokens/read-tokens.js";

/**
 * Hashes a declaration's body: the tokens of each body node in order,
 * without comments, whitespace or line-ending differences.
 *
 * A declaration with no body (a type, an abstract method, an overload
 * signature) gets the hash of no tokens, the same for all of them.
 *
 * @param bodies - The body nodes, `undefined` where a declaration has none.
 * @returns The 12-character body hash.
 */
export function hashBody(bodies: readonly (Node | undefined)[]): string {
    const nodes = bodies.filter((body) => body !== undefined);
    return shortHash(JSON.stringify(readTokens({ nodes })));
}
