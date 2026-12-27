/** The rows a worksheet can have, which Excel sets. */
export const maximumRows = 1_048_576;
/** The columns a worksheet can have, the last one `XFD`. */
export const maximumColumns = 16_384;
/** The characters a sheet name can have. */
export const maximumNameLength = 31;
/** The punctuation a sheet name cannot hold. */
export const forbiddenPunctuation: RegExp = /[/\\?*:[\]]/u;
/** The control characters and lone surrogates a sheet name cannot hold. */
export const forbiddenControls: RegExp =
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u001F\uFFFE\uFFFF]|\p{Surrogate}/u;
