import type { AcceptLanguageEntryType } from "../parse-accept-language/parse-accept-language.type.js";
import { readQuality } from "./header-text.util.js";

/**
 * Reads an `Accept-Language` header. When `keepZero` is `true`, `q=0`
 * entries are kept so a negotiation can exclude those tags.
 */
export function readAcceptLanguage(
    header: string,
    keepZero: boolean,
): AcceptLanguageEntryType[] {
    const entries: AcceptLanguageEntryType[] = [];
    for (const part of header.split(",")) {
        const [tag = "", ...rest] = part.split(";").map((text) => text.trim());
        // A trailing `;` leaves an empty parameter, which says nothing.
        const parameters = rest.filter((text) => text !== "");
        const quality = readLanguageQuality(parameters);
        if (quality === undefined || !isLanguageRange(tag)) continue;
        if (quality === 0 && !keepZero) continue;

        entries.push({ tag, quality });
    }

    return entries.sort((first, second) => second.quality - first.quality);
}

/** The `q` of a range, 1 without one, or `undefined` for anything else. */
function readLanguageQuality(
    parameters: readonly string[],
): number | undefined {
    const [parameter, ...others] = parameters;
    if (parameter === undefined) return 1;
    if (others.length > 0 || !/^q\s*=/i.test(parameter)) return undefined;

    return readQuality(parameter.slice(parameter.indexOf("=") + 1).trim());
}

/** Whether `tag` is `*` or a language range of RFC 4647. */
function isLanguageRange(tag: string): boolean {
    return /^(?:\*|[a-z]{1,8}(?:-[a-z0-9]{1,8})*)$/i.test(tag);
}
