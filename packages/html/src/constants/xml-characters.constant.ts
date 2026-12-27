/** Every character that no XML 1.0 document can hold. */
export const disallowedXmlCharacters: RegExp =
    /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;
