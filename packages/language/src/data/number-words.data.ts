/** English number words from 0 to 19. */
export const ones: readonly string[] = [
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
];

/** Ordinals of {@link ones}, in the same order. */
export const ordinalOnes: readonly string[] = [
    "zeroth",
    "first",
    "second",
    "third",
    "fourth",
    "fifth",
    "sixth",
    "seventh",
    "eighth",
    "ninth",
    "tenth",
    "eleventh",
    "twelfth",
    "thirteenth",
    "fourteenth",
    "fifteenth",
    "sixteenth",
    "seventeenth",
    "eighteenth",
    "nineteenth",
];

/** The tens from twenty, at the index of their first digit. */
export const tens: readonly string[] = [
    "",
    "",
    "twenty",
    "thirty",
    "forty",
    "fifty",
    "sixty",
    "seventy",
    "eighty",
    "ninety",
];

/** Short-scale names and their sizes, largest first. */
export const internationalScales: ReadonlyArray<readonly [string, bigint]> =
    /* @__PURE__ */ (() => [
        ["decillion", 10n ** 33n],
        ["nonillion", 10n ** 30n],
        ["octillion", 10n ** 27n],
        ["septillion", 10n ** 24n],
        ["sextillion", 10n ** 21n],
        ["quintillion", 10n ** 18n],
        ["quadrillion", 10n ** 15n],
        ["trillion", 10n ** 12n],
        ["billion", 10n ** 9n],
        ["million", 10n ** 6n],
        ["thousand", 10n ** 3n],
    ])();

/** Indian scale names and their sizes, largest first. */
export const indianScales: ReadonlyArray<readonly [string, bigint]> =
    /* @__PURE__ */ (() => [
        ["crore", 10n ** 7n],
        ["lakh", 10n ** 5n],
        ["thousand", 10n ** 3n],
    ])();
