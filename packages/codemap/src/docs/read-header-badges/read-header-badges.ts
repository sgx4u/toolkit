import { lineNumberAt } from "../../utils/line-number.util.js";
import type { HeaderBadgeType } from "./read-header-badges.type.js";

/** Reads the shields badges in a page's header, which is everything before its first `<h2`. */
export function readHeaderBadges(maskedText: string): HeaderBadgeType[] {
    const end = maskedText.indexOf("<h2");
    const header = end === -1 ? maskedText : maskedText.slice(0, end);

    return [
        ...header.matchAll(/img\.shields\.io\/badge\/([^?"\s]+)-[^-?"\s]+/gu),
    ].map((match) => ({
        text: match[1] as string,
        line: lineNumberAt(header, match.index),
    }));
}
