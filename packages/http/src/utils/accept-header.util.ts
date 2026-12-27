import type { AcceptEntryType } from "../parse-accept-header/parse-accept-header.type.js";
import {
    isToken,
    readParameters,
    readQuality,
    splitUnquoted,
} from "./header-text.util.js";

/**
 * Reads the ranges of an `Accept` header in header order, `q=0` ones
 * included. A range with a bad type or a bad `q` is left out.
 */
export function readAcceptEntries(header: string): AcceptEntryType[] {
    const entries: AcceptEntryType[] = [];
    for (const part of splitUnquoted(header, ",")) {
        const [head = "", ...rest] = splitUnquoted(part, ";");
        // A lone `*` is what some old clients send for `*/*`.
        const range = head.trim().toLowerCase();
        const mediaType = range === "*" ? "*/*" : range;
        if (!isMediaRange(mediaType)) continue;

        const qualityAt = rest.findIndex((item) => /^\s*q\s*=/i.test(item));
        const quality = readQuality(
            rest[qualityAt]?.split("=")[1]?.trim() ?? "1",
        );
        if (quality === undefined) continue;

        entries.push({
            mediaType,
            quality,
            parameters: readParameters(
                qualityAt === -1 ? rest : rest.slice(0, qualityAt),
            ),
        });
    }

    return entries;
}

/** Whether `range` is `type/subtype`, `type/*` or `*\/*`. */
function isMediaRange(range: string): boolean {
    const [type, subtype, ...others] = range.split("/");

    return (
        others.length === 0 &&
        subtype !== undefined &&
        isToken(type!) &&
        isToken(subtype) &&
        (type !== "*" || subtype === "*")
    );
}

/** How exact a range is: 0 for `*\/*`, 1 for `type/*`, 2 for a full type. */
export function readSpecificity(mediaType: string): number {
    if (mediaType === "*/*") return 0;

    return mediaType.endsWith("/*") ? 1 : 2;
}
