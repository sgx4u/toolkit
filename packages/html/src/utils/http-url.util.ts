/** Parses an absolute `http` or `https` URL, or gives `undefined`. */
export function parseHttpUrl(text: string): URL | undefined {
    if (!URL.canParse(text)) return undefined;
    const url = new URL(text);

    return url.protocol === "http:" || url.protocol === "https:"
        ? url
        : undefined;
}

/**
 * Whether the text is an `http` or `https` address written in full, so it can
 * be kept as it is. Stricter than `parseHttpUrl`, which also repairs
 * `http:a.com` and takes space at the ends.
 */
export function isFullHttpUrl(text: string): boolean {
    return /^https?:\/\//i.test(text) && URL.canParse(text);
}
