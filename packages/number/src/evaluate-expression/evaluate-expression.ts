import type { EvaluateExpressionArgumentsType } from "./evaluate-expression.type.js";
import {
    addDecimals,
    alignDecimals,
    divideDecimals,
    multiplyDecimals,
    toNumber,
} from "../utils/decimal.util.js";
import { toFinite } from "../utils/number.util.js";
import { roundNumber } from "../round-number/round-number.js";

/** Where the reader is in the tokens of one expression. */
type ReaderType = {
    tokens: string[];
    index: number;
    depth: number;
    variables: Readonly<Record<string, number>>;
};

/** A number, a name or one sign, after any spaces. */
const tokenPattern =
    /\s*((?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z_]\w*|[-+*/%^(),])/iy;

/** The longest expression that is read. */
const maximumLength = 1000;

/** The deepest that brackets, signs and powers may nest. */
const maximumDepth = 100;

/** The largest whole exponent that is worked out in decimal. */
const maximumExactExponent = 100;

/**
 * Works out arithmetic written as text, without running it as code.
 *
 * It reads numbers, `+ - * / % ^`, brackets, a leading `-` or `+`, named
 * variables and the functions `min`, `max`, `round`, `abs` and `sqrt`.
 * `round(x, places)` rounds to decimal places. `^` binds tighter than a leading
 * minus and groups from the right, so `-2^2` is `-4`. `%` is the remainder,
 * with the sign of the number on its left. `+ - * / %` and whole powers up to
 * 100 are worked out in decimal, so `0.1 + 0.2` is `0.3`.
 *
 * Anything else gives `undefined`: a malformed expression, an unknown name, a
 * division by zero, a result that is not a finite number, more than 1000
 * characters, or nesting deeper than 100 levels.
 *
 * @example
 * evaluateExpression("(2 + 3) * 4") // 20
 * evaluateExpression("0.1 + 0.2") // 0.3
 * evaluateExpression({ expression: "price * 1.18", variables: { price: 1200 } }) // 1416
 * evaluateExpression("1 / 0") // undefined
 * @see {@link parseNumber} Reads one number.
 */
export function evaluateExpression(
    input: string | EvaluateExpressionArgumentsType,
): number | undefined {
    const { expression, variables = {} } =
        typeof input === "string" ? { expression: input } : input;
    if (expression.length > maximumLength) return undefined;

    const tokens = splitTokens(expression.trimEnd());
    if (tokens === undefined) return undefined;

    const reader = { tokens, index: 0, depth: 0, variables };
    const value = readSum(reader);

    return reader.index === tokens.length ? value : undefined;
}

/** The tokens of `text`, or `undefined` when it holds anything else. */
function splitTokens(text: string): string[] | undefined {
    const tokens: string[] = [];
    let index = 0;
    while (index < text.length) {
        tokenPattern.lastIndex = index;
        const match = tokenPattern.exec(text);
        if (match === null) return undefined;
        tokens.push(match[1] as string);
        index = tokenPattern.lastIndex;
    }

    return tokens;
}

/** Terms joined by `+` and `-`. */
function readSum(reader: ReaderType): number | undefined {
    let value = readProduct(reader);
    for (;;) {
        const sign = reader.tokens[reader.index];
        if (value === undefined || (sign !== "+" && sign !== "-")) {
            return value;
        }

        reader.index += 1;
        const next = readProduct(reader);
        if (next === undefined) return undefined;
        value = addDecimals(value, sign === "+" ? next : -next);
    }
}

/** Factors joined by `*`, `/` and `%`. */
function readProduct(reader: ReaderType): number | undefined {
    let value = readSigned(reader);
    for (;;) {
        const sign = reader.tokens[reader.index];
        if (
            value === undefined ||
            (sign !== "*" && sign !== "/" && sign !== "%")
        ) {
            return value;
        }

        reader.index += 1;
        const next = readSigned(reader);
        if (next === undefined) return undefined;
        if (sign === "*") value = multiplyDecimals(value, next);
        else if (sign === "/") value = divideDecimals([value], [next]);
        else value = takeRemainder(value, next);
    }
}

/** A power with any leading signs. Every level of nesting passes here. */
function readSigned(reader: ReaderType): number | undefined {
    if (reader.depth > maximumDepth) return undefined;

    reader.depth += 1;
    const sign = reader.tokens[reader.index];
    let value: number | undefined;
    if (sign === "-" || sign === "+") {
        reader.index += 1;
        const operand = readSigned(reader);
        value = sign === "-" && operand !== undefined ? 0 - operand : operand;
    } else {
        value = readPower(reader);
    }

    reader.depth -= 1;

    return value;
}

/** A value, raised to a power when `^` follows. */
function readPower(reader: ReaderType): number | undefined {
    const base = readValue(reader);
    if (base === undefined || reader.tokens[reader.index] !== "^") return base;

    reader.index += 1;
    const exponent = readSigned(reader);

    return exponent === undefined ? undefined : raise(base, exponent);
}

/** A number, a variable, a function call or a bracketed sum. */
function readValue(reader: ReaderType): number | undefined {
    const token = reader.tokens[reader.index];
    if (token === undefined) return undefined;
    reader.index += 1;

    if (token === "(") {
        const value = readSum(reader);
        if (reader.tokens[reader.index] !== ")") return undefined;
        reader.index += 1;

        return value;
    }
    if (/^[\d.]/.test(token)) return toFinite(Number(token));
    if (reader.tokens[reader.index] === "(") return readCall(reader, token);
    if (!Object.hasOwn(reader.variables, token)) return undefined;

    return toFinite(reader.variables[token]!);
}

/** The result of the function `name`, read from its opening bracket. */
function readCall(reader: ReaderType, name: string): number | undefined {
    const values: number[] = [];
    do {
        reader.index += 1;
        const value = readSum(reader);
        if (value === undefined) return undefined;
        values.push(value);
    } while (reader.tokens[reader.index] === ",");

    if (reader.tokens[reader.index] !== ")") return undefined;
    reader.index += 1;

    return callFunction(name, values);
}

/** Applies one of the fixed functions to its values. */
function callFunction(name: string, values: number[]): number | undefined {
    const [first = 0, second] = values;
    if (name === "min") return Math.min(...values);
    if (name === "max") return Math.max(...values);
    if (name === "round" && values.length <= 2) {
        return roundNumber({ value: first, precision: second ?? 0 });
    }
    if (values.length !== 1) return undefined;
    if (name === "abs") return Math.abs(first);
    if (name === "sqrt" && first >= 0) return Math.sqrt(first);

    return undefined;
}

/** The remainder of `first / second` in decimal. */
function takeRemainder(first: number, second: number): number | undefined {
    const aligned = alignDecimals([first, second]);
    if (aligned === undefined || second === 0) return undefined;

    const [dividend, divisor] = aligned.digits;

    return toNumber({ digits: dividend % divisor, scale: aligned.scale });
}

/** `base` to the power `exponent`, in decimal for a small whole exponent. */
function raise(base: number, exponent: number): number | undefined {
    const times = Math.abs(exponent);
    if (!Number.isInteger(times) || times > maximumExactExponent) {
        return toFinite(base ** exponent);
    }

    const factors = Array.from({ length: times }, () => base);

    return exponent < 0
        ? divideDecimals([1], factors)
        : divideDecimals(factors, [1]);
}
