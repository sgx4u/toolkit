/** The keys a new key goes between. An omitted one means the start or the end of the list. */
export type OrderKeyBoundsType = {
    before: string | undefined;
    after: string | undefined;
};

/** Digits in code-unit order, so a key compares with `<` the same way it sorts. */
const digits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** The integer that sits below every key; it is not itself a key. Written out, because a call here would stay in every import. */
const smallestInteger = "A00000000000000000000000000";

/**
 * Checks the bounds of a new order key.
 *
 * @throws {@link RangeError} When `before` or `after` is not an order key, or when `before` is not less than `after`.
 */
export function assertOrderKeyBounds({
    functionName,
    before,
    after,
}: OrderKeyBoundsType & { functionName: string }): void {
    if (before !== undefined && !isOrderKey(before)) {
        throw orderKeyError({ functionName, name: "before", key: before });
    }
    if (after !== undefined && !isOrderKey(after)) {
        throw orderKeyError({ functionName, name: "after", key: after });
    }
    if (before !== undefined && after !== undefined && before >= after) {
        throw new RangeError(
            `${functionName}: before must be less than after, received ${before}`,
        );
    }
}

/** Whether `key` has the shape of an order key. */
function isOrderKey(key: string): boolean {
    if (!/^[A-Za-z][0-9A-Za-z]*$/.test(key) || key === smallestInteger) {
        return false;
    }

    const integerLength = getIntegerLength(key);

    return (
        integerLength <= key.length && !key.slice(integerLength).endsWith("0")
    );
}

/** Builds the error for a bound that is not an order key. */
function orderKeyError({
    functionName,
    name,
    key,
}: {
    functionName: string;
    name: "before" | "after";
    key: string;
}): RangeError {
    return new RangeError(
        `${functionName}: ${name} must be a key made by getOrderKeyBetween, received ${key}`,
    );
}

/**
 * Returns a key strictly between two bounds that {@link assertOrderKeyBounds}
 * has checked.
 */
export function createOrderKey({ before, after }: OrderKeyBoundsType): string {
    if (before === undefined) {
        if (after === undefined) return `a${digits[0]}`;

        const integerAfter = getIntegerPart(after);
        const fractionAfter = after.slice(integerAfter.length);
        if (integerAfter === smallestInteger) {
            return integerAfter + midpoint("", fractionAfter);
        }
        if (integerAfter < after) return integerAfter;

        const previousInteger = decrementInteger(integerAfter);

        return previousInteger === smallestInteger
            ? smallestInteger + midpoint("", undefined)
            : previousInteger;
    }

    if (after === undefined) {
        const integerBefore = getIntegerPart(before);
        const fractionBefore = before.slice(integerBefore.length);
        const nextInteger = incrementInteger(integerBefore);
        if (nextInteger === undefined) {
            return integerBefore + midpoint(fractionBefore, undefined);
        }

        return nextInteger;
    }

    const integerBefore = getIntegerPart(before);
    const integerAfter = getIntegerPart(after);
    if (integerBefore === integerAfter) {
        return (
            integerBefore +
            midpoint(
                before.slice(integerBefore.length),
                after.slice(integerAfter.length),
            )
        );
    }

    const nextInteger = incrementInteger(integerBefore);
    if (nextInteger !== undefined && nextInteger < after) return nextInteger;

    return (
        integerBefore + midpoint(before.slice(integerBefore.length), undefined)
    );
}

/** The integer part of a key already known to be valid. */
function getIntegerPart(key: string): string {
    return key.slice(0, getIntegerLength(key));
}

/**
 * A fractional part strictly between `left` and `right`. `right` omitted means
 * no upper bound. A digit past the end of `left` counts as 0.
 */
function midpoint(left: string, right: string | undefined): string {
    let upper = right;
    let prefix = "";
    for (let position = 0; ; position += 1) {
        const low =
            position < left.length
                ? digits.indexOf(left[position] as string)
                : 0;
        const high =
            upper === undefined
                ? digits.length
                : digits.indexOf(upper[position] as string);
        if (high - low > 1) {
            return prefix + digits[Math.round((low + high) / 2)];
        }
        if (high !== low) {
            // Neighbouring digits: the upper one fits when more follow it there.
            if (upper !== undefined && upper.length > position + 1) {
                return prefix + digits[high];
            }

            upper = undefined;
        }

        prefix += digits[low];
    }
}

/** The previous integer. The smallest integer has none, so do not pass it. */
function decrementInteger(integer: string): string {
    const head = integer[0] as string;
    const digitsPart = integer.slice(1).split("");
    let borrow = true;
    for (let index = digitsPart.length - 1; borrow && index >= 0; index -= 1) {
        const next = digits.indexOf(digitsPart[index] as string) - 1;
        if (next === -1)
            digitsPart[index] = digits[digits.length - 1] as string;
        else {
            digitsPart[index] = digits[next] as string;
            borrow = false;
        }
    }

    if (!borrow) return head + digitsPart.join("");
    if (head === "a") return `Z${digits[digits.length - 1]}`;

    const previousHead = String.fromCharCode(head.charCodeAt(0) - 1);
    if (previousHead < "Z") {
        digitsPart.push(digits[digits.length - 1] as string);
    } else digitsPart.pop();

    return previousHead + digitsPart.join("");
}

/** The next integer, or `undefined` when the integer part cannot grow further. */
function incrementInteger(integer: string): string | undefined {
    const head = integer[0] as string;
    const digitsPart = integer.slice(1).split("");
    let carry = true;
    for (let index = digitsPart.length - 1; carry && index >= 0; index -= 1) {
        const next = digits.indexOf(digitsPart[index] as string) + 1;
        if (next === digits.length) digitsPart[index] = digits[0] as string;
        else {
            digitsPart[index] = digits[next] as string;
            carry = false;
        }
    }

    if (!carry) return head + digitsPart.join("");
    if (head === "Z") return `a${digits[0]}`;
    if (head === "z") return undefined;

    const nextHead = String.fromCharCode(head.charCodeAt(0) + 1);
    if (nextHead > "a") digitsPart.push(digits[0] as string);
    else digitsPart.pop();

    return nextHead + digitsPart.join("");
}

/** Length of the integer part of a key, which its first letter gives. */
function getIntegerLength(key: string): number {
    const head = key.charCodeAt(0);

    return head >= "a".charCodeAt(0)
        ? head - "a".charCodeAt(0) + 2
        : "Z".charCodeAt(0) - head + 2;
}
