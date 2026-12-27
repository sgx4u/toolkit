import type { LlmSourceType } from "../read-llm-response/read-llm-response.type.js";

/**
 * The key by which two sources are the same one: the URL, or else the
 * document and its title, or else the cited text.
 */
export function toSourceKey({
    url,
    title,
    citedText,
    documentId,
    documentIndex,
}: LlmSourceType): string {
    if (url !== undefined) return JSON.stringify([url]);

    return JSON.stringify([
        documentId,
        documentIndex,
        title ?? null,
        title === undefined ? citedText : null,
    ]);
}
