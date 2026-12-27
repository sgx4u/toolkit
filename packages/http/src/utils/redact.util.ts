/** A URL without the parts that may hold secrets. */
export function describeUrl(url: string): string {
    // The URL parser also reads `//u:pw@host` and `https:u:pw@host` as a login.
    return url
        .split(/[?#]/, 1)[0]!
        .replace(
            /^(\s*(?:https?:[/\\]*|(?:[a-z][a-z\d+.-]*:)?[/\\]{2}))[^/\\]*@/i,
            "$1",
        );
}

/**
 * The platform and the libraries may quote what they were given in an error.
 * An error that quotes a secret is replaced by one without it and without its
 * cause, which keeps its name and code; any other value is returned as it is.
 */
export function redactError(
    error: unknown,
    secrets: readonly (readonly [secret: string, shown: string])[],
): unknown {
    if (!(error instanceof Error)) return error;
    // The longest first, so that a shorter one cannot leave part of a longer.
    const message = [...secrets]
        .sort(([first], [second]) => second.length - first.length)
        .reduce(
            (text, [secret, shown]) =>
                secret === "" ? text : text.replaceAll(secret, () => shown),
            error.message,
        );
    if (message === error.message) return error;

    const Kind = error instanceof RangeError ? RangeError : TypeError;
    const { code } = error as { code?: unknown };

    return Object.assign(
        new Kind(message),
        { name: error.name },
        code === undefined ? {} : { code },
    );
}

/** Hides the secrets of `url` in an error that quotes it as given or as parsed. */
export function redactUrlError(error: unknown, url: string): unknown {
    const quoted = URL.canParse(url) ? [url, new URL(url).href] : [url];

    return redactError(
        error,
        quoted.map((secret) => [secret, describeUrl(url)] as const),
    );
}
