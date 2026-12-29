/**
 * Orders two strings by UTF-16 code unit, so a sort is the same on every
 * operating system and locale.
 */
export function compareCodeUnits(left: string, right: string): number {
    if (left < right) {
        return -1;
    }

    return left > right ? 1 : 0;
}
