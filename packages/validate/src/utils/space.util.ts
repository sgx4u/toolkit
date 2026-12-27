/**
 * Removes the spaces between the groups of a typed number: a space, a no-break
 * space and a narrow no-break space. Other characters stay.
 *
 * @example
 * stripSpaces("GB82 WEST") // "GB82WEST"
 */
export function stripSpaces(text: string): string {
    return text.replace(/[ \u00a0\u202f]/g, "");
}

/**
 * Removes the characters `stripSpaces` removes, and hyphens.
 *
 * @example
 * stripSpacesAndHyphens("0-306 40615-2") // "0306406152"
 */
export function stripSpacesAndHyphens(text: string): string {
    return stripSpaces(text).replaceAll("-", "");
}
