/** The pieces inside a CSS color function. */
export type ColorFunctionPartsType = {
    /** The three channel texts. */
    channels: readonly [string, string, string];
    /** The alpha text, when the function included one. */
    alpha: string | undefined;
};

/**
 * Splits a CSS color function into channels and an optional alpha.
 *
 * Comma syntax and slash syntax cannot be mixed. Surrounding CSS
 * whitespace is ignored. A no-break space is rejected.
 *
 * @example
 * readColorFunction("rgb(1, 2, 3)", ["rgb", "rgba"])?.channels
 * // ["1", "2", "3"]
 */
export function readColorFunction(
    text: string,
    names: readonly string[],
): ColorFunctionPartsType | undefined {
    // White space that CSS does not know, such as a no-break space.
    if (/[^\S \t\n\f\r]/.test(text)) return undefined;

    const trimmed = text.trim();
    const open = trimmed.indexOf("(");
    if (!names.includes(trimmed.slice(0, Math.max(0, open)).toLowerCase())) {
        return undefined;
    }
    if (!trimmed.endsWith(")")) return undefined;

    const body = trimmed.slice(open + 1, -1).trim();

    return body.includes(",")
        ? readCommaChannels(body)
        : readSpaceChannels(body);
}

/** Whether `alpha` is a number from 0 through 1 or a percentage. */
export function isAlphaComponent(alpha: string): boolean {
    if (alpha.endsWith("%")) return isPercentage(alpha);

    const amount = readDecimal(alpha);

    return amount !== undefined && amount >= 0 && amount <= 1;
}

/** Whether `text` is a percentage from 0% through 100%. */
export function isPercentage(text: string): boolean {
    if (!text.endsWith("%")) return false;

    const amount = readDecimal(text.slice(0, -1));

    return amount !== undefined && amount >= 0 && amount <= 100;
}

/**
 * Parses a plain decimal, with an optional sign and fraction.
 *
 * The digits before the point may be left out, as CSS allows.
 *
 * @example
 * readDecimal(".5") // 0.5
 * readDecimal("5.") // undefined
 */
export function readDecimal(text: string): number | undefined {
    if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return undefined;

    const amount = Number(text);

    return Number.isFinite(amount) ? amount : undefined;
}

/**
 * Drops an optional CSS hue unit from the end of `hue`.
 *
 * @example
 * stripHueUnit("1.5turn") // "1.5"
 */
export function stripHueUnit(hue: string): string {
    return hue.replace(/(?:deg|g?rad|turn)$/i, "");
}

/** Reads three or four comma-separated components. */
function readCommaChannels(body: string): ColorFunctionPartsType | undefined {
    return joinComponents(body.split(",").map((piece) => piece.trim()));
}

/** Reads three space-separated channels and an optional slash alpha. */
function readSpaceChannels(body: string): ColorFunctionPartsType | undefined {
    const [channels = "", ...alpha] = body.split("/");
    const components = channels.trim().split(/\s+/);

    return components.length === 3
        ? joinComponents([...components, ...alpha.map((text) => text.trim())])
        : undefined;
}

/** Three channels and an optional alpha, when that is what the components are. */
function joinComponents(
    components: string[],
): ColorFunctionPartsType | undefined {
    const [first, second, third, alpha, ...rest] = components;
    if (first === undefined || second === undefined || third === undefined) {
        return undefined;
    }

    return rest.length === 0 &&
        components.every((text) => /^[^\s/]+$/.test(text))
        ? { channels: [first, second, third], alpha }
        : undefined;
}
