/**
 * Spaces, brackets, dots, slashes, hyphens, dashes and invisible marks that
 * people and programs put between the digits of a phone number. A line break
 * is not one of them.
 */
const separatorPattern =
    /^[\t ()\-./\u00a0\u00ad\u061c\u1680\u2000-\u2015\u202a-\u202f\u205f\u2060\u2066-\u2069\u2212\u3000\u30fc\uff08\uff09\uff0d-\uff0f]$/;

const decimalDigitPattern = /^\p{Nd}$/u;

/**
 * What one character of a phone number stands for: a digit `"0"` to `"9"`,
 * `"+"`, or `" "` for a separator. Any other character gives `undefined`.
 *
 * Full-width forms and the digits of every script in the basic plane count as
 * their plain forms. The answer is for one UTF-16 code unit, so positions in
 * the text stay the same.
 *
 * @example
 * readPhoneCharacter("\u0663", 0) // "3"
 */
export function readPhoneCharacter(
    text: string,
    index: number,
): string | undefined {
    const character = text.charAt(index);
    if (character >= "0" && character <= "9") return character;
    if (character === " " || character === "-") return " ";
    if (character === "+" || character === "\uff0b") return "+";
    if (separatorPattern.test(character)) return " ";
    if (!decimalDigitPattern.test(character)) return undefined;

    // Decimal digits stand in runs of ten that start at zero.
    let start = text.charCodeAt(index);
    while (decimalDigitPattern.test(String.fromCharCode(start - 1))) start -= 1;

    return String((text.charCodeAt(index) - start) % 10);
}

/**
 * The digits of a number that is still being typed, and whether a `+` stands
 * before them. Every other character is dropped.
 */
export function readTypedDigits(text: string): {
    plus: boolean;
    digits: string;
} {
    let plus = false;
    let digits = "";
    for (let index = 0; index < text.length; index += 1) {
        const character = readPhoneCharacter(text, index);
        if (character === undefined || character === " ") continue;
        if (character !== "+") digits += character;
        else if (digits === "") plus = true;
    }

    return { plus, digits };
}
