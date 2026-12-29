import type { Node } from "ts-morph";
import { shortHash } from "../../utils/short-hash.util.js";
import { toStableJson } from "../../utils/stable-json.util.js";
import type { DeclarationDraftType } from "../extract-file-facts/extract-file-facts.type.js";
import { readTokens } from "../read-tokens/read-tokens.js";

/**
 * Hashes a declaration's signature, so its note goes stale when what the
 * declaration promises changes, but not when only its body or position does.
 */
export function hashFacts(options: {
    fact: DeclarationDraftType;
    owners: readonly Node[];
    bodies: readonly (Node | undefined)[];
}): string {
    const { fact, owners, bodies } = options;
    // The declared name is in the signature's tokens already.
    const {
        id: _id,
        line: _line,
        declaredName: _declaredName,
        ...signatureFacts
    } = fact;
    const signature = readTokens({ nodes: owners, exclude: bodies });

    return shortHash(toStableJson({ facts: signatureFacts, signature }));
}
