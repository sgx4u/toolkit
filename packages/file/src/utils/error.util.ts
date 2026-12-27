/** Whether `error` is an error with one of these `code` values. */
export function hasCode(error: unknown, ...codes: string[]): boolean {
    return codes.includes((error as NodeJS.ErrnoException | null)?.code ?? "");
}

/** An error with a `code`, as Node's own file errors have. */
export function createSystemError(
    code: string,
    message: string,
): NodeJS.ErrnoException {
    return Object.assign(new Error(`${code}: ${message}`), { code });
}
