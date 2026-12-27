const userAgentPattern = /^(?:\*|[\w.-]+)$/;

/**
 * Whether the text is `*` or a product token: letters, digits, `_`, `.` and
 * `-`.
 */
export function isUserAgentToken(text: string): boolean {
    return userAgentPattern.test(text);
}

/** Throws unless the user agent is `*` or a product token. */
export function assertUserAgentToken(
    functionName: string,
    userAgent: string,
): void {
    if (isUserAgentToken(userAgent)) return;

    throw new RangeError(
        `${functionName}: userAgent must be "*" or a product token such as "Googlebot", received ${JSON.stringify(userAgent)}`,
    );
}
