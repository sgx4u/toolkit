/**
 * Whether `text` starts with whitespace that a line or an excerpt may break
 * on, so not a no-break space.
 */
export function isBreakingSpace(text: string): boolean {
    return /^[^\S\u00a0\u2007\u202f]/u.test(text);
}
