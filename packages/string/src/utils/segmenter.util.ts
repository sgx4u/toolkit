/** The most segmenters kept; the oldest is dropped past it. */
const maximumSegmenters = 32;

const segmenters = new Map<string, Intl.Segmenter>();

/**
 * Returns the `Intl.Segmenter` for a granularity and a locale read by
 * `readLocale`, creating it on first use. Without a locale it uses `"en"`,
 * so the result does not depend on the machine.
 */
export function getSegmenter(
    granularity: "grapheme" | "word" | "sentence",
    locale?: string[],
): Intl.Segmenter {
    const tags = locale ?? ["en"];
    const key = `${granularity} ${tags.join(",")}`;
    const cached = segmenters.get(key);
    if (cached !== undefined) return cached;

    if (segmenters.size >= maximumSegmenters) {
        segmenters.delete(segmenters.keys().next().value as string);
    }

    const segmenter = new Intl.Segmenter(tags, { granularity });
    segmenters.set(key, segmenter);

    return segmenter;
}
