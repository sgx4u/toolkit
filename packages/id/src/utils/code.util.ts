import { crockfordAlphabet } from "../constants/crockford.constant.js";
import { readInteger } from "./integer.util.js";

/**
 * Checks the length of a readable code.
 *
 * @throws {RangeError} When it is not from 1, or 2 with a check character, to
 * 128.
 * @example
 * readCodeLength({ length: 8, hasCheckCharacter: false, functionName: "parseReadableCode" }) // 8
 */
export function readCodeLength({
    functionName,
    hasCheckCharacter,
    length,
}: {
    functionName: string;
    hasCheckCharacter: boolean;
    length: number;
}): number {
    return readInteger({
        functionName,
        name: "length",
        value: length,
        minimum: hasCheckCharacter ? 2 : 1,
        maximum: 128,
    });
}

/**
 * Returns the check character of a code.
 *
 * It is a weighted sum in the field of 32 elements, so changing one character,
 * or swapping two that are less than 31 apart, changes the result.
 *
 * @example
 * getCheckCharacter("7KQ4M9X") // "8"
 */
export function getCheckCharacter(code: string): string {
    let sum = 0;
    for (const character of code) {
        sum = double(sum) ^ crockfordAlphabet.indexOf(character);
    }

    return crockfordAlphabet.charAt(double(sum));
}

/** Multiplies by 2 in the field built on x^5 + x^2 + 1. */
function double(value: number): number {
    const shifted = value << 1;

    return shifted < 32 ? shifted : shifted ^ 0b100101;
}
