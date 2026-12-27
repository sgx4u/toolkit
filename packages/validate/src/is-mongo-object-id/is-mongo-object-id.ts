/**
 * Reports whether the text is a MongoDB ObjectId.
 *
 * An ObjectId is 24 hexadecimal characters. Matching is case-insensitive.
 * Empty text gives `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isMongoObjectId("507f1f77bcf86cd799439011") // true
 * isMongoObjectId("abc") // false
 * @see {@link isHexadecimal} Checks hexadecimal digits of any length.
 * @see {@link isUuid} Checks a UUID.
 */
export function isMongoObjectId(text: string): boolean {
    return /^[\dA-F]{24}$/i.test(text);
}
