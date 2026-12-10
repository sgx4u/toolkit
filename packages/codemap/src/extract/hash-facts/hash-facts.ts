import type { Node } from "ts-morph";
import { shortHash } from "../../utils/short-hash.util.js";
import { toStableJson } from "../../utils/stable-json.util.js";
import type { DeclarationDraftType } from "../extract-file-facts/extract-file-facts.type.js";
import { readTokens } from "../read-tokens/read-tokens.js";

/**
 * Hashes a declaration's signature, so its note goes stale when what the
 * declaration promises changes, but not when only its body or position does.
 *
 * The hash covers the facts without `id` and `line` (so a shift in lines
 * changes nothing), and the tokens of the declaration outside its bodies.
 * Those tokens add what the facts leave out: default values, decorators,
 * every overload signature, and the shape of a type.
 *
 * @param options - The facts, the declaration nodes, and their bodies.
 * @returns The 12-character facts hash.
 */
export function hashFacts(options: {
    fact: DeclarationDraftType;
    owners: readonly Node[];
    bodies: readonly (Node | undefined)[];
}): string {
    const { fact, owners, bodies } = options;
    const { id: _id, line: _line, ...signatureFacts } = fact;
    const signature = readTokens({ nodes: owners, exclude: bodies });
    return shortHash(toStableJson({ facts: signatureFacts, signature }));
}
