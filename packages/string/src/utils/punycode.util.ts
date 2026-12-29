const punycodeBase = 36;
const punycodeTmin = 1;
const punycodeTmax = 26;
const punycodeSkew = 38;
const punycodeDamp = 700;
const punycodeInitialBias = 72;
const punycodeInitialN = 128;

const maximumAsciiLabelLength = 63;
const maximumAsciiDomainLength = 253;
const maximumDomainInputLength = maximumAsciiDomainLength * 6;

// The lunate and mathematical forms of the final sigma map to `σ`, not `ς`.
const finalSigmaForms =
    /[\u03F2\u{1D6D3}\u{1D70D}\u{1D747}\u{1D781}\u{1D7BB}]/gu;

// The zero-width joiner and non-joiner are not here: a name with one is
// rejected, not changed.
const ignoredCharacters =
    /\p{Variation_Selector}|\u034F|\u17B4|\u17B5|[\u00AD\u115F\u1160\u180E\u200B\u2060-\u2064\u206A-\u206F\uFEFF\u{1BCA0}-\u{1BCA3}\u{1D173}-\u{1D17A}]/gu;

// Lowercase ASCII letters, digits and hyphens, and any other character that is
// not a control, a space or a stand-in: U+FFFD is text that was decoded
// wrongly, U+FFFC an object. No mark starts it and no hyphen is at an end.
const domainLabelExpression =
    /^(?![-\p{M}])(?:[a-z\d-]|[^\0-\x7f\p{C}\p{Z}\ufffc\ufffd])+(?<!-)$/u;

/**
 * Reads a domain or label in both of its forms, or gives `undefined` when it
 * is not one.
 *
 * @example
 * readDomain("bücher.example")
 * // { ascii: "xn--bcher-kva.example", unicode: "bücher.example" }
 */
export function readDomain(
    text: string,
): { ascii: string; unicode: string } | undefined {
    const domain = splitDomain(text);
    if (domain === undefined) return undefined;

    const ascii: string[] = [];
    const unicode: string[] = [];
    for (const label of domain.labels) {
        const decoded = label.startsWith("xn--")
            ? decodePunycodeLabel(label)
            : label;
        if (decoded === undefined) return undefined;

        ascii.push(encodeDomainLabel(label));
        unicode.push(decoded);
    }

    if (!isValidEncodedDomain(ascii)) return undefined;

    return {
        ascii: ascii.join(".") + domain.rootDot,
        unicode: unicode.join(".") + domain.rootDot,
    };
}

/**
 * Splits a domain into mapped labels and the dot at its end, if it has one.
 *
 * A label that cannot be part of a domain gives `undefined`. `*` is a label
 * only at the start of a longer name.
 */
function splitDomain(
    text: string,
): { labels: string[]; rootDot: string } | undefined {
    const mapped = mapDomainInput(text);
    const rootDot = mapped.endsWith(".") ? "." : "";
    const labels = mapped.slice(0, mapped.length - rootDot.length).split(".");
    const isValid = labels.every(
        (label, index) =>
            isDomainLabel(label) ||
            (label === "*" && index === 0 && labels.length > 1),
    );

    return isValid ? { labels, rootDot } : undefined;
}

/**
 * Maps a domain the way browsers do before they encode it.
 *
 * NFKC and case folding apply, invisible characters that carry no meaning
 * are dropped, and `。` becomes a dot. Text that is too long to become a
 * domain maps to an empty string.
 */
function mapDomainInput(text: string): string {
    if (text.length > maximumDomainInputLength) return "";

    // NFKC would turn these sigmas into a final sigma, so they go first.
    const normalized = text
        .replace(finalSigmaForms, "σ")
        .normalize("NFKC")
        .replace(ignoredCharacters, "");

    return Array.from(normalized, foldCharacter)
        .join("")
        .normalize("NFKC")
        .replaceAll("\u3002", ".");
}

/** Folds the case of one character, keeping `ß`, `ς` and dotless `ı`. */
function foldCharacter(character: string): string {
    if (character === "ß" || character === "ς" || character === "ı") {
        return character;
    }

    // Cherokee is the one script that folds to its capitals.
    if (/^\p{Script=Cherokee}$/u.test(character)) {
        return character.toUpperCase();
    }

    // Lower case first turns `ẞ` into `ß`, which must not become `ss`.
    const lower = character.toLowerCase();

    return lower === "ß" ? lower : lower.toUpperCase().toLowerCase();
}

/** Whether one mapped label can be part of a domain. */
function isDomainLabel(label: string): boolean {
    // DNS service names such as `_dmarc` start with one underscore.
    if (label.startsWith("_")) {
        const name = label.slice(1);
        return (
            label.length <= maximumAsciiLabelLength &&
            isBasicAscii(name) &&
            !name.startsWith("_") &&
            isDomainLabel(name)
        );
    }

    return (
        [...label].length <= maximumAsciiLabelLength &&
        domainLabelExpression.test(label)
    );
}

/**
 * Decodes one `xn--` label.
 *
 * The result must be a domain label and must encode back to the same text.
 */
function decodePunycodeLabel(label: string): string | undefined {
    const decoded = decodePunycodeBody(label.slice(4));
    if (
        decoded === undefined ||
        !isDomainLabel(decoded) ||
        mapDomainInput(decoded) !== decoded ||
        encodeDomainLabel(decoded) !== label
    ) {
        return undefined;
    }

    return decoded;
}

/** Encodes one mapped domain label when it is not already ASCII. */
function encodeDomainLabel(label: string): string {
    return isBasicAscii(label) ? label : `xn--${encodePunycodeBody(label)}`;
}

/** Whether the ASCII labels stay within the DNS length limits. */
function isValidEncodedDomain(labels: readonly string[]): boolean {
    return (
        labels.every((label) => label.length <= maximumAsciiLabelLength) &&
        labels.join(".").length <= maximumAsciiDomainLength
    );
}

/**
 * Decodes one punycode label body, without the `xn--` prefix.
 */
function decodePunycodeBody(text: string): string | undefined {
    if (!isBasicAscii(text)) return undefined;

    const delimiter = text.lastIndexOf("-");
    const output = Array.from(
        text.slice(0, Math.max(delimiter, 0)),
        (character) => character.charCodeAt(0),
    );
    let index = delimiter + 1;
    let codePoint = punycodeInitialN;
    let bias = punycodeInitialBias;
    let insertion = 0;
    while (index < text.length) {
        const previousInsertion = insertion;
        let weight = 1;
        for (let base = punycodeBase; ; base += punycodeBase) {
            if (index >= text.length) return undefined;

            const digit = punycodeDigit(text.charAt(index));
            index += 1;
            insertion += digit * weight;
            const threshold =
                base <= bias
                    ? punycodeTmin
                    : base >= bias + punycodeTmax
                      ? punycodeTmax
                      : base - bias;
            if (digit < threshold) {
                break;
            }

            weight *= punycodeBase - threshold;
        }

        const length = output.length + 1;
        bias = adaptPunycodeBias({
            delta: insertion - previousInsertion,
            pointCount: length,
            firstTime: previousInsertion === 0,
        });
        codePoint += Math.floor(insertion / length);
        insertion %= length;
        if (codePoint > 0x10ffff) return undefined;

        output.splice(insertion, 0, codePoint);
        insertion += 1;
    }

    return String.fromCodePoint(...output);
}

/** Whether every character in `text` is a basic ASCII code point. */
function isBasicAscii(text: string): boolean {
    return /^[\0-\x7f]*$/u.test(text);
}

/**
 * Encodes one Unicode label body, without the `xn--` prefix.
 */
function encodePunycodeBody(text: string): string {
    const input = Array.from(
        text,
        (character) => character.codePointAt(0) as number,
    );
    let output = "";
    for (const codePoint of input) {
        if (codePoint < punycodeInitialN) {
            output += String.fromCharCode(codePoint);
        }
    }

    const basicCount = output.length;
    let handledCount = basicCount;
    if (basicCount > 0) {
        output += "-";
    }

    let codePoint = punycodeInitialN;
    let delta = 0;
    let bias = punycodeInitialBias;
    while (handledCount < input.length) {
        let next = Number.POSITIVE_INFINITY;
        for (const current of input) {
            if (current >= codePoint && current < next) {
                next = current;
            }
        }

        delta += (next - codePoint) * (handledCount + 1);
        codePoint = next;
        for (const current of input) {
            if (current < codePoint) {
                delta += 1;
            }

            if (current === codePoint) {
                let remainder = delta;
                for (let base = punycodeBase; ; base += punycodeBase) {
                    const threshold =
                        base <= bias
                            ? punycodeTmin
                            : base >= bias + punycodeTmax
                              ? punycodeTmax
                              : base - bias;
                    if (remainder < threshold) {
                        output += punycodeCharacter(remainder);
                        break;
                    }

                    output += punycodeCharacter(
                        threshold +
                            ((remainder - threshold) %
                                (punycodeBase - threshold)),
                    );
                    remainder = Math.floor(
                        (remainder - threshold) / (punycodeBase - threshold),
                    );
                }

                bias = adaptPunycodeBias({
                    delta,
                    pointCount: handledCount + 1,
                    firstTime: handledCount === basicCount,
                });
                delta = 0;
                handledCount += 1;
            }
        }

        delta += 1;
        codePoint += 1;
    }

    return output;
}

/** Decodes one punycode digit from a mapped domain label. */
function punycodeDigit(character: string): number {
    const code = character.charCodeAt(0);
    if (code >= 48 && code <= 57) return code - 22;

    return code - 97;
}

/** Adapts the punycode bias the way RFC 3492 specifies. */
function adaptPunycodeBias({
    delta,
    pointCount,
    firstTime,
}: {
    delta: number;
    pointCount: number;
    firstTime: boolean;
}): number {
    let current = firstTime ? Math.floor(delta / punycodeDamp) : delta >> 1;
    current += Math.floor(current / pointCount);
    let threshold = 0;
    while (
        current > Math.floor(((punycodeBase - punycodeTmin) * punycodeTmax) / 2)
    ) {
        current = Math.floor(current / (punycodeBase - punycodeTmin));
        threshold += punycodeBase;
    }

    return (
        threshold +
        Math.floor(
            ((punycodeBase - punycodeTmin + 1) * current) /
                (current + punycodeSkew),
        )
    );
}

/** Encodes one punycode digit as `a`–`z` or `0`–`9`. */
function punycodeCharacter(digit: number): string {
    return String.fromCharCode(digit + 22 + (digit < 26 ? 75 : 0));
}
