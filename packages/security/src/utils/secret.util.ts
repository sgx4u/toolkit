import { secretPatterns } from "../data/secret-patterns.data.js";
import type { SecretKindType } from "../redact-secrets/redact-secrets.type.js";
import type { RedactionRangeType } from "../types/redaction.type.js";
import { toAsciiLowerCase } from "./ascii-case.util.js";
import { separateRanges } from "./range.util.js";

/** One secret found in a text. */
export type SecretMatchType = RedactionRangeType & { kind: SecretKindType };

const beginMarker = "-----begin";
const endMarker = "-----end";
// The start of the body of a key, after its header: Base64, or the first field
// of an encrypted or PGP block. Line breaks may be written escaped.
const keyBody =
    /(?:\s|\\+[rn])*(?:[a-z0-9+/]{16}|proc-type:|version:|comment:|charset:)/y;

/**
 * Finds every secret with a shape of its own, left to right. Matches do not
 * overlap: one that runs past another starts where that one ends.
 *
 * @example
 * findSecrets("no secret here") // []
 */
export function findSecrets(text: string): SecretMatchType[] {
    return separateRanges([
        ...findPrivateKeyMatches(text),
        ...findPatternMatches(text),
    ]);
}

/**
 * PEM private-key blocks, found with a linear scan. A block whose END line is
 * missing, as in a cut-off log, runs to the end of the text.
 */
function findPrivateKeyMatches(text: string): SecretMatchType[] {
    const matches: SecretMatchType[] = [];
    const lower = toAsciiLowerCase(text);
    let searchFrom = 0;
    // The next END marker, kept so that many headers without one stay linear.
    let nextEnd = 0;
    while (searchFrom < text.length) {
        const begin = lower.indexOf(beginMarker, searchFrom);
        if (begin === -1) break;
        const headerEnd = readPrivateKeyHeaderEnd(
            lower,
            begin + beginMarker.length,
        );
        if (headerEnd === undefined) {
            searchFrom = begin + beginMarker.length;
            continue;
        }

        if (nextEnd !== -1 && nextEnd < headerEnd) {
            nextEnd = lower.indexOf(endMarker, headerEnd);
        }

        let footerEnd =
            nextEnd === -1
                ? undefined
                : readPrivateKeyHeaderEnd(lower, nextEnd + endMarker.length);
        // A header with no key after it is only a mention.
        keyBody.lastIndex = headerEnd;
        if (footerEnd === undefined && keyBody.test(lower)) {
            footerEnd = text.length;
        } else if (footerEnd === undefined || footerEnd - headerEnd < 64) {
            // Every header before this END marker would stop at it too.
            searchFrom = footerEnd === undefined ? headerEnd : nextEnd + 1;
            continue;
        }

        matches.push({ start: begin, end: footerEnd, kind: "privateKey" });
        searchFrom = footerEnd;
    }

    return matches;
}

/**
 * The index after the header of a private key whose BEGIN or END marker ends
 * at `from`, or `undefined` when the marker is of something else.
 */
function readPrivateKeyHeaderEnd(
    lower: string,
    from: number,
): number | undefined {
    const close = lower.indexOf("-----", from);
    if (close === -1 || close - from > 100) return undefined;
    const header = lower.slice(from, close);

    return /^[ a-z0-9_-]*private key(?: block)?$/.test(header)
        ? close + 5
        : undefined;
}

/** Matches of the shape patterns in `secretPatterns`. */
function findPatternMatches(text: string): SecretMatchType[] {
    const matches: SecretMatchType[] = [];
    for (const pattern of secretPatterns) {
        if (pattern.needs !== undefined && !text.includes(pattern.needs)) {
            continue;
        }

        pattern.expression.lastIndex = 0;
        let match = pattern.expression.exec(text);
        while (match !== null) {
            const captured =
                pattern.kind === "authorization"
                    ? // It may run into the mark that ends a clause.
                      match[1]?.replace(/(?<![.:!])[.:!]+$/, "")
                    : match[1];
            const matched = captured ?? match[0];
            const start = match.indices?.[1]?.[0] ?? match.index;
            if (matched !== "" && (pattern.isSecret?.(matched) ?? true)) {
                matches.push({
                    start,
                    end: start + matched.length,
                    kind: pattern.kind,
                });
            }

            match = pattern.expression.exec(text);
        }
    }

    return matches;
}
