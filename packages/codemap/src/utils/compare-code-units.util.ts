/**
 * Orders two strings by UTF-16 code unit, so a sort is the same on every
 * operating system and locale. Use it with `Array.prototype.sort`.
 *
 * @param left - The first string.
 * @param right - The second string.
 * @returns A negative number, zero or a positive number.
 */
export function compareCodeUnits(left: string, right: string): number {
    if (left < right) {
        return -1;
    }
    return left > right ? 1 : 0;
}
