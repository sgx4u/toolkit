/** The most formats kept; the locale and options come from callers. */
const maximumCachedFormats = 200;

const cachedFormats = /* @__PURE__ */ new Map<string, Intl.DateTimeFormat>();

/**
 * Builds an `Intl.DateTimeFormat`, or returns the one built before for the
 * same locale and options.
 *
 * Building one costs far more than using one. The cache is cleared when it
 * reaches {@link maximumCachedFormats} entries, so locales and options that
 * come from user input cannot grow it without bound.
 *
 * @returns The formatter, or `undefined` when `Intl` rejects the locale or the options.
 */
export function cachedDateTimeFormat({
    locale,
    options,
}: {
    locale: string | readonly string[] | undefined;
    options: Intl.DateTimeFormatOptions;
}): Intl.DateTimeFormat | undefined {
    const key = JSON.stringify([locale ?? null, options]);
    const cached = cachedFormats.get(key);
    if (cached !== undefined) return cached;

    if (cachedFormats.size >= maximumCachedFormats) cachedFormats.clear();

    let format: Intl.DateTimeFormat;
    try {
        format = new Intl.DateTimeFormat(locale, options);
    } catch {
        return undefined;
    }

    cachedFormats.set(key, format);

    return format;
}
