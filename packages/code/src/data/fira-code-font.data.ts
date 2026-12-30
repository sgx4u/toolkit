/** Where Google Fonts keeps version 27 of Fira Code, up to the part each file names. */
const folder =
    "https://fonts.gstatic.com/s/firacode/v27/uU9eCBsR6Z2vfE9aq3bL0fxyUs4tcw4W_D1sJ";

/**
 * The files of Fira Code in its regular weight, each with the characters it
 * draws. A browser loads only the files whose characters are on the page.
 */
const files: [file: string, characters: string][] = [
    // Cyrillic-ext
    [
        "V37Nv7g",
        "U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F",
    ],
    // Cyrillic
    ["VT7Nv7g", "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116"],
    // Greek-ext
    ["Vz7Nv7g", "U+1F00-1FFF"],
    // Greek
    [
        "VP7Nv7g",
        "U+0370-0377,U+037A-037F,U+0384-038A,U+038C,U+038E-03A1,U+03A3-03FF",
    ],
    // Symbols2
    ["eraE8PZqw", "U+2000-2001,U+2004-2008,U+200A,U+23B8-23BD,U+2500-259F"],
    // Latin-ext
    [
        "V77Nv7g",
        "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF",
    ],
    // Latin
    [
        "VD7Ng",
        "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    ],
];

/** The CSS that loads Fira Code from Google Fonts. It works anywhere in a stylesheet, also inside `@media`, where an `@import` does not. */
export const firaCodeCss: string = files
    .map(
        ([file, characters]) =>
            `@font-face{font-family:"Fira Code";font-style:normal;font-weight:400;font-display:swap;src:url(${folder}${file}.woff2) format("woff2");unicode-range:${characters}}`,
    )
    .join("\n");
