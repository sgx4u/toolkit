import { isAlias, isScalar, visit } from "yaml";
import type { Document } from "yaml";

/**
 * Whether a parsed YAML document holds an anchor (`&name`), an alias (`*name`)
 * or a merge key (a plain `<<`).
 */
export function hasAnchorOrAlias(document: Document): boolean {
    let found = false;
    visit(document, {
        Alias() {
            found = true;

            return visit.BREAK;
        },
        Node(_key, node) {
            if (!isAlias(node) && "anchor" in node && node.anchor) {
                found = true;
                return visit.BREAK;
            }

            return undefined;
        },
        Pair(_key, pair) {
            if (
                isScalar(pair.key) &&
                pair.key.type === "PLAIN" &&
                pair.key.value === "<<"
            ) {
                found = true;
                return visit.BREAK;
            }

            return undefined;
        },
    });

    return found;
}
